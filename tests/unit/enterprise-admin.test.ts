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
import {
  buildMonthlySppLedger,
  computeStudentMonthlySppDue,
  isValidSppPeriod,
  type MonthlySppRecord
} from "@/modules/spp/domain/spp-record";
import { BlobSppRepository } from "@/modules/spp/infrastructure/spp-repository";
import type { StudentRecord } from "@/modules/students/domain/entities/student";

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
      includeMonthlySpp: true,
      uniformType: "child",
      extraFeeIDR: 0,
      baseFeeIDR: 205000,
      hasScholarship: true,
      scholarshipType: "Beasiswa 50%",
      scholarshipPercent: 50,
      scholarshipDiscountIDR: 102500,
      totalDueIDR: 102500,
      paymentStatus: "PAID",
      paidAmountIDR: 102500,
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
      paidAt: "2026-12-10T07:00:00.000Z",
      recordedBy: "Dinta (Bendahara)",
      notes: null
    });

    const records = await sppRepo.listByPeriod("2026-12");
    const ledger = buildMonthlySppLedger(sampleStudents, records, "2026-12");

    expect(ledger.summary.totalExpectedIDR).toBe(112500);
    expect(ledger.summary.totalCollectedIDR).toBe(75000);
    expect(ledger.summary.totalOutstandingIDR).toBe(37500);
    expect(ledger.summary.paidCount).toBe(1);
    expect(ledger.summary.unpaidCount).toBe(1);
    expect(ledger.summary.waivedCount).toBe(1);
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
});
