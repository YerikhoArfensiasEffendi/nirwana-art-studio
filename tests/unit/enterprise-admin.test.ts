import { describe, expect, it } from "vitest";
import type {
  BlobJsonSnapshot,
  BlobJsonStoreAdapter
} from "@/infrastructure/database/vercel-blob-store";
import {
  createAdminSessionToken,
  getSessionDisplayName,
  getSessionRole,
  hashAdminPassword,
  verifyAdminSessionToken,
  verifyScryptPasswordHash
} from "@/infrastructure/security/admin-auth";
import {
  canDeleteRecords,
  canManageFinance,
  canManageStudents,
  canManageUsers,
  canViewAudit,
  type AdminUserRecord
} from "@/modules/admin-users/domain/admin-user";
import { BlobAdminUserRepository } from "@/modules/admin-users/infrastructure/admin-user-repository";
import type { AuditLogRecord } from "@/modules/audit/domain/audit-log";
import { BlobAuditLogRepository } from "@/modules/audit/infrastructure/audit-log-repository";
import type { EmailRecipientRecord } from "@/modules/notifications/domain/email-recipient";
import { BlobEmailRecipientRepository } from "@/modules/notifications/infrastructure/email-recipient-repository";
import {
  buildMonthlySppLedger,
  buildStudentYearSppMatrix,
  computeStudentMonthlySppDue,
  isValidSppPeriod,
  type MonthlySppRecord
} from "@/modules/spp/domain/spp-record";
import { BlobSppRepository } from "@/modules/spp/infrastructure/spp-repository";
import type { StudentRecord } from "@/modules/students/domain/entities/student";
import {
  buildInitialBillReminderWaLink,
  buildPaymentReceiptWaLink,
  buildSppReminderWaLink,
  formatPeriodIndonesian
} from "@/shared/utils/whatsapp-templates";

function createMemoryAdapter<T>(): BlobJsonStoreAdapter<T> {
  let value: T | null = null;
  let ver = 0;
  return {
    async read(): Promise<BlobJsonSnapshot<T> | null> {
      if (value === null) return null;
      return { data: structuredClone(value), etag: `"v${ver}"` };
    },
    async write(data: T): Promise<void> {
      value = structuredClone(data);
      ver += 1;
    }
  };
}

describe("Enterprise Multi-Account RBAC & AdminUserRepository", () => {
  it("enforces role permissions accurately across SUPER_ADMIN, TREASURER, SECRETARY, and STAFF", () => {
    expect(canManageUsers("SUPER_ADMIN")).toBe(true);
    expect(canManageUsers("TREASURER")).toBe(false);
    expect(canManageFinance("TREASURER")).toBe(true);
    expect(canManageFinance("SECRETARY")).toBe(false);
    expect(canManageStudents("SECRETARY")).toBe(true);
    expect(canManageStudents("STAFF")).toBe(false);
    expect(canDeleteRecords("TREASURER")).toBe(true);
    expect(canDeleteRecords("SECRETARY")).toBe(false);
    expect(canViewAudit("SECRETARY")).toBe(true);
    expect(canViewAudit("STAFF")).toBe(false);
  });

  it("seeds default 4 pengurus accounts and supports CRUD + password change", async () => {
    const repo = new BlobAdminUserRepository({
      pathname: "test/admin-users.json",
      adapter: createMemoryAdapter<AdminUserRecord[]>()
    });

    const initial = await repo.listAll();
    expect(initial.map((u) => u.username)).toEqual(["waket", "dinta", "karin", "damar"]);

    const dinta = await repo.findByUsername("DINTA");
    expect(dinta?.role).toBe("TREASURER");
    expect(dinta && verifyScryptPasswordHash("DintaNasw#2026", dinta.passwordHash)).toBe(true);

    const damar = await repo.findByUsername("damar");
    expect(damar?.role).toBe("SUPER_ADMIN");

    const created = await repo.create({
      username: "vivi",
      displayName: "Vivi (Pendidikan)",
      role: "SECRETARY",
      passwordHash: hashAdminPassword("ViviNasw#2026")
    });
    expect(created.username).toBe("vivi");

    const updated = await repo.update(created.id, { active: false });
    expect(updated?.active).toBe(false);

    expect(await repo.remove(created.id)).toBe(true);
    expect(await repo.findByUsername("vivi")).toBeNull();
  });

  it("encodes multi-account role and displayName in signed session tokens", () => {
    const secret = "enterprise-test-secret-minimum-32-chars-long";
    const token = createAdminSessionToken("dinta", secret, Date.now(), {
      userId: "adm-dinta-nasw",
      displayName: "Dinta (Bendahara)",
      role: "TREASURER"
    });
    const session = verifyAdminSessionToken(token, secret);
    expect(session).not.toBeNull();
    expect(getSessionRole(session!)).toBe("TREASURER");
    expect(getSessionDisplayName(session!)).toBe("Dinta (Bendahara)");
  });
});

describe("Enterprise Monthly SPP Ledger & Audit Log", () => {
  const sampleStudents: StudentRecord[] = [
    {
      id: "st-1",
      studentCode: "NASW-2026-001",
      fullName: "Siswa Reguler",
      classSlug: "kelas-ngrayung",
      enrollmentDate: "2026-12-01",
      age: 6,
      schoolName: "TK A",
      guardianName: "Ibu A",
      phone: "+6281200001111",
      address: "Wonosobo",
      includeRegistrationFee: true,
      includeMonthlySpp: true,
      uniformType: "child",
      extraFeeIDR: 0,
      baseFeeIDR: 205000,
      hasScholarship: false,
      scholarshipType: null,
      scholarshipPercent: 0,
      scholarshipDiscountIDR: 0,
      totalDueIDR: 205000,
      paymentStatus: "PAID",
      paidAmountIDR: 205000,
      notes: null,
      createdAt: "2026-12-01T00:00:00.000Z",
      updatedAt: "2026-12-01T00:00:00.000Z"
    },
    {
      id: "st-2",
      studentCode: "NASW-2026-002",
      fullName: "Siswa Beasiswa 50%",
      classSlug: "kelas-tawing",
      enrollmentDate: "2026-12-01",
      age: 8,
      schoolName: "SD B",
      guardianName: "Ibu B",
      phone: "+6281200002222",
      address: "Wonosobo",
      includeRegistrationFee: true,
      includeMonthlySpp: false,
      uniformType: "child",
      extraFeeIDR: 0,
      baseFeeIDR: 130000,
      hasScholarship: true,
      scholarshipType: "Beasiswa 50%",
      scholarshipPercent: 50,
      scholarshipDiscountIDR: 65000,
      totalDueIDR: 65000,
      paymentStatus: "PAID",
      paidAmountIDR: 65000,
      notes: null,
      createdAt: "2026-12-01T00:00:00.000Z",
      updatedAt: "2026-12-01T00:00:00.000Z"
    },
    {
      id: "st-3",
      studentCode: "NASW-2026-003",
      fullName: "Siswa Beasiswa Penuh",
      classSlug: "kelas-sindhet",
      enrollmentDate: "2026-12-01",
      age: 10,
      schoolName: "SD C",
      guardianName: "Ibu C",
      phone: "+6281200003333",
      address: "Wonosobo",
      includeRegistrationFee: true,
      includeMonthlySpp: true,
      uniformType: "child",
      extraFeeIDR: 0,
      baseFeeIDR: 205000,
      hasScholarship: true,
      scholarshipType: "Beasiswa 100%",
      scholarshipPercent: 100,
      scholarshipDiscountIDR: 205000,
      totalDueIDR: 0,
      paymentStatus: "PAID",
      paidAmountIDR: 0,
      notes: null,
      createdAt: "2026-12-01T00:00:00.000Z",
      updatedAt: "2026-12-01T00:00:00.000Z"
    }
  ];

  it("computes monthly SPP dues accurately with scholarship discounts and tracks period ledger", async () => {
    expect(isValidSppPeriod("2026-12")).toBe(true);
    expect(isValidSppPeriod("2026-13")).toBe(false);
    expect(computeStudentMonthlySppDue(sampleStudents[0]!)).toBe(75000);
    expect(computeStudentMonthlySppDue(sampleStudents[1]!)).toBe(37500);
    expect(computeStudentMonthlySppDue(sampleStudents[2]!)).toBe(0);

    const sppRepo = new BlobSppRepository({
      pathname: "test/spp.json",
      adapter: createMemoryAdapter<MonthlySppRecord[]>()
    });

    await sppRepo.upsert({
      studentId: "st-1",
      period: "2026-12",
      amountDueIDR: 75000,
      amountPaidIDR: 75000,
      status: "PAID",
      receiptNo: "KWT-SPP-202612-0001",
      paidAt: "2026-12-10T07:00:00.000Z",
      recordedBy: "Dinta (Bendahara)",
      notes: null
    });

    const records = await sppRepo.listByPeriod("2026-12");
    const ledger = buildMonthlySppLedger(
      sampleStudents,
      records,
      "2026-12",
      new Date("2026-12-25T10:00:00+07:00")
    );

    expect(ledger.summary.totalExpectedIDR).toBe(112500);
    expect(ledger.summary.totalCollectedIDR).toBe(75000);
    expect(ledger.summary.totalOutstandingIDR).toBe(37500);
    expect(ledger.summary.paidCount).toBe(1);
    expect(ledger.summary.unpaidCount).toBe(1);
    expect(ledger.summary.overdueCount).toBe(1);
    expect(ledger.summary.waivedCount).toBe(1);

    // Pre-enrollment month (2026-11) MUST NOT generate phantom arrears
    const preEnrollment = buildMonthlySppLedger(
      sampleStudents,
      [],
      "2026-11",
      new Date("2026-12-25T10:00:00+07:00")
    );
    expect(preEnrollment.rows).toHaveLength(0);
    expect(preEnrollment.summary.totalOutstandingIDR).toBe(0);
  });

  it("prevents double-counting month 1 SPP, pauses ON_LEAVE students on future months, and builds 12-month matrix", () => {
    const now = new Date("2026-12-25T10:00:00+07:00");
    const bundledStudent: StudentRecord = {
      ...sampleStudents[0]!,
      id: "st-bundle",
      enrollmentDate: "2026-10-05",
      sppStartPeriod: "2026-10",
      includeMonthlySpp: true,
      paymentStatus: "PAID",
      receiptNo: "KWT-REG-202610-BUND"
    };
    const onLeaveStudent: StudentRecord = {
      ...sampleStudents[1]!,
      id: "st-leave",
      enrollmentDate: "2026-10-05",
      sppStartPeriod: "2026-10",
      membershipStatus: "ON_LEAVE"
    };
    const pastPaidRecord: MonthlySppRecord = {
      id: "rec-oct",
      studentId: "st-leave",
      period: "2026-10",
      amountDueIDR: 37500,
      amountPaidIDR: 37500,
      status: "PAID",
      receiptNo: "KWT-SPP-202610-0002",
      paidAt: "2026-10-08T07:00:00.000Z",
      recordedBy: "Dinta (Bendahara)",
      notes: null,
      createdAt: "2026-10-08T07:00:00.000Z",
      updatedAt: "2026-10-08T07:00:00.000Z"
    };

    // Month 1 (2026-10) for bundledStudent auto-marks PAID with includedInInitialBill=true
    const octLedger = buildMonthlySppLedger(
      [bundledStudent, onLeaveStudent],
      [pastPaidRecord],
      "2026-10",
      now
    );
    expect(octLedger.rows).toHaveLength(2);
    const bundledRow = octLedger.rows.find((r) => r.student.id === "st-bundle");
    expect(bundledRow?.status).toBe("PAID");
    expect(bundledRow?.includedInInitialBill).toBe(true);
    expect(bundledRow?.remainingDueIDR).toBe(0);

    // Current month (2026-12): onLeaveStudent is paused and excluded, while bundledStudent is overdue
    const decLedger = buildMonthlySppLedger(
      [bundledStudent, onLeaveStudent],
      [pastPaidRecord],
      "2026-12",
      now
    );
    expect(decLedger.rows).toHaveLength(1);
    expect(decLedger.rows[0]?.student.id).toBe("st-bundle");
    expect(decLedger.rows[0]?.isOverdue).toBe(true);

    // 12-month matrix for bundledStudent in 2026
    const matrix = buildStudentYearSppMatrix(bundledStudent, [], 2026, now);
    expect(matrix).toHaveLength(12);
    expect(matrix[8]?.status).toBe("NOT_ENROLLED"); // Sep
    expect(matrix[9]?.status).toBe("PAID"); // Oct (covered by initial bill)
    expect(matrix[10]?.status).toBe("OVERDUE"); // Nov
    expect(matrix[11]?.status).toBe("OVERDUE"); // Dec (past 10th)

    // 12-month matrix for onLeaveStudent keeps Oct PAID and marks Dec INACTIVE
    const leaveMatrix = buildStudentYearSppMatrix(onLeaveStudent, [pastPaidRecord], 2026, now);
    expect(leaveMatrix[9]?.status).toBe("PAID");
    expect(leaveMatrix[11]?.status).toBe("INACTIVE");
  });

  it("formats WhatsApp reminder and receipt links cleanly in Indonesian", () => {
    expect(formatPeriodIndonesian("2026-12")).toBe("Desember 2026");

    const sppWa = buildSppReminderWaLink({
      student: sampleStudents[0]!,
      programName: "Kelas Ngrayung",
      period: "2026-12",
      remainingDueIDR: 75000,
      isOverdue: true
    });
    expect(sppWa).toContain("https://wa.me/6281200001111?text=");
    expect(decodeURIComponent(sppWa)).toContain("melewati batas tanggal 10");
    expect(decodeURIComponent(sppWa)).toContain("75.000");

    const initialWa = buildInitialBillReminderWaLink({
      student: { ...sampleStudents[0]!, paymentStatus: "UNPAID", paidAmountIDR: 0 },
      programName: "Kelas Ngrayung"
    });
    expect(initialWa).toContain("https://wa.me/6281200001111?text=");

    const receiptWa = buildPaymentReceiptWaLink({
      phone: "0812-3456-7890",
      guardianName: "Ibu A",
      studentName: "Siswa Reguler",
      studentCode: "NASW-2026-001",
      programName: "Kelas Ngrayung",
      receiptNo: "KWT-SPP-202612-0001",
      itemLabel: "SPP Desember 2026",
      amountPaidIDR: 75000,
      statusLabel: "LUNAS",
      recordedBy: "Dinta (Bendahara)"
    });
    expect(receiptWa).toContain("https://wa.me/6281234567890?text=");
    expect(decodeURIComponent(receiptWa)).toContain("KWT-SPP-202612-0001");
  });

  it("appends and lists newest audit logs first", async () => {
    const auditRepo = new BlobAuditLogRepository({
      pathname: "test/audit.json",
      adapter: createMemoryAdapter<AuditLogRecord[]>()
    });

    await auditRepo.append({
      actorUsername: "dinta",
      actorDisplayName: "Dinta (Bendahara)",
      actorRole: "TREASURER",
      action: "SPP_RECORD",
      entityType: "spp",
      entityId: "st-1:2026-12",
      summary: "SPP 2026-12 Siswa Reguler Lunas Rp 75.000"
    });
    await auditRepo.append({
      actorUsername: "waket",
      actorDisplayName: "Waket Prasudi Puger, S.Pd.",
      actorRole: "SUPER_ADMIN",
      action: "USER_CREATE",
      entityType: "admin_user",
      entityId: "u-2",
      summary: "Menambahkan akun pengurus baru"
    });

    const logs = await auditRepo.listRecent(10);
    expect(logs.length).toBe(2);
    expect(logs[0]?.action).toBe("USER_CREATE");
    expect(logs[1]?.action).toBe("SPP_RECORD");
  });

  it("supports dynamic email recipient CRUD and category filtering in BlobEmailRecipientRepository", async () => {
    const repo = new BlobEmailRecipientRepository({
      pathname: "test/email-recipients.json",
      adapter: createMemoryAdapter<EmailRecipientRecord[]>()
    });

    const added = await repo.create({
      name: "Dinta (Bendahara)",
      roleLabel: "Bendahara & SPP",
      email: "Dinta.NASW@gmail.com",
      categories: ["NEW_REGISTRATION", "BILLING_FINANCE"]
    });
    expect(added.email).toBe("dinta.nasw@gmail.com");
    expect(added.categories).toEqual(["NEW_REGISTRATION", "BILLING_FINANCE"]);

    const updated = await repo.update(added.id, {
      categories: ["ENROLLMENT_ACCEPTED", "BILLING_FINANCE"],
      active: false
    });
    expect(updated?.active).toBe(false);
    expect(updated?.categories).toEqual(["ENROLLMENT_ACCEPTED", "BILLING_FINANCE"]);

    expect(await repo.remove(added.id)).toBe(true);
    expect(await repo.findById(added.id)).toBeNull();
  });
});
