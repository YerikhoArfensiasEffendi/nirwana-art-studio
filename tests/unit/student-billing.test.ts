import fs from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import { describe, expect, it } from "vitest";
import {
  calculateStudentBilling,
  summarizeStudents
} from "@/modules/students/domain/entities/student";
import {
  createStudentUseCase,
  deleteStudentUseCase,
  listStudentsUseCase,
  updateStudentUseCase
} from "@/modules/students/application/use-cases/manage-students";
import {
  FileStudentRepository,
  resolveDefaultStudentsFilePath
} from "@/modules/students/infrastructure/repositories/file-student-repository";

describe("calculateStudentBilling", () => {
  it("computes standard registration + monthly SPP + child uniform with no scholarship", () => {
    const result = calculateStudentBilling({
      includeRegistrationFee: true,
      includeMonthlySpp: true,
      uniformType: "child",
      extraFeeIDR: 0,
      hasScholarship: false,
      scholarshipPercent: 0,
      paymentStatus: "UNPAID"
    });

    expect(result.baseFeeIDR).toBe(205000);
    expect(result.scholarshipDiscountIDR).toBe(0);
    expect(result.totalDueIDR).toBe(205000);
    expect(result.paidAmountIDR).toBe(0);
    expect(result.remainingDueIDR).toBe(205000);
    expect(result.paymentStatus).toBe("UNPAID");
  });

  it("applies 50% scholarship discount and marks paid amount when PAID", () => {
    const result = calculateStudentBilling({
      includeRegistrationFee: true,
      includeMonthlySpp: true,
      uniformType: "adult",
      extraFeeIDR: 0,
      hasScholarship: true,
      scholarshipPercent: 50,
      paymentStatus: "PAID"
    });

    // 50,000 + 75,000 + 100,000 = 225,000 -> 50% off = 112,500
    expect(result.baseFeeIDR).toBe(225000);
    expect(result.scholarshipDiscountIDR).toBe(112500);
    expect(result.totalDueIDR).toBe(112500);
    expect(result.paidAmountIDR).toBe(112500);
    expect(result.remainingDueIDR).toBe(0);
    expect(result.paymentStatus).toBe("PAID");
  });

  it("marks full 100% scholarship as PAID with zero balance due", () => {
    const result = calculateStudentBilling({
      includeRegistrationFee: true,
      includeMonthlySpp: true,
      uniformType: "child",
      extraFeeIDR: 0,
      hasScholarship: true,
      scholarshipPercent: 100,
      paymentStatus: "UNPAID"
    });

    expect(result.totalDueIDR).toBe(0);
    expect(result.remainingDueIDR).toBe(0);
    expect(result.paymentStatus).toBe("PAID");
  });

  it("computes remaining balance accurately for partial payments", () => {
    const result = calculateStudentBilling({
      includeRegistrationFee: true,
      includeMonthlySpp: true,
      uniformType: "none",
      extraFeeIDR: 0,
      hasScholarship: false,
      scholarshipPercent: 0,
      paymentStatus: "PARTIAL",
      paidAmountIDR: 50000
    });

    expect(result.totalDueIDR).toBe(125000);
    expect(result.paidAmountIDR).toBe(50000);
    expect(result.remainingDueIDR).toBe(75000);
    expect(result.paymentStatus).toBe("PARTIAL");
  });
});

describe("FileStudentRepository & student use cases", () => {
  it("resolves writable tmpdir path on Vercel runtime", () => {
    expect(resolveDefaultStudentsFilePath({ VERCEL: "1" })).toBe(
      path.join(os.tmpdir(), "data", "students.json")
    );
  });

  it("supports create, list, update, summary, and delete lifecycle", async () => {
    const tmpFile = path.join(
      os.tmpdir(),
      `nasw-students-test-${Date.now()}-${Math.random().toString(16).slice(2)}.json`
    );
    const repo = new FileStudentRepository(tmpFile);

    try {
      const initial = await listStudentsUseCase(repo);
      expect(initial.students.length).toBe(0);

      const created = await createStudentUseCase(repo, {
        fullName: "Nadia Permata",
        classSlug: "kelas-sindhet",
        enrollmentDate: "2026-12-20",
        membershipStatus: "ACTIVE",
        sppStartPeriod: "2026-12",
        age: 9,
        schoolName: "SD Negeri 1 Wonosobo",
        guardianName: "Ibu Sari",
        phone: "081234567890",
        address: "Wonosobo",
        includeRegistrationFee: true,
        includeMonthlySpp: true,
        uniformType: "child",
        uniformSize: "Anak M",
        uniformStatus: "ORDERED",
        extraFeeIDR: 0,
        hasScholarship: true,
        scholarshipType: "Beasiswa Prestasi 50%",
        scholarshipPercent: 50,
        customDiscountIDR: 0,
        paymentStatus: "UNPAID",
        paidAmountIDR: 0,
        notes: "Uji coba admin"
      });

      expect(created.phone).toBe("+6281234567890");
      expect(created.totalDueIDR).toBe(102500);
      expect(created.paymentStatus).toBe("UNPAID");
      expect(created.uniformSize).toBe("Anak M");
      expect(created.receiptNo).toBeNull();

      const updated = await updateStudentUseCase(repo, created.id, {
        fullName: "Nadia Permata",
        classSlug: "kelas-sindhet",
        enrollmentDate: "2026-12-20",
        membershipStatus: "ACTIVE",
        sppStartPeriod: "2026-12",
        age: 9,
        schoolName: "SD Negeri 1 Wonosobo",
        guardianName: "Ibu Sari",
        phone: "081234567890",
        address: "Wonosobo",
        includeRegistrationFee: true,
        includeMonthlySpp: true,
        uniformType: "child",
        uniformSize: "Anak M",
        uniformStatus: "DELIVERED",
        extraFeeIDR: 0,
        hasScholarship: true,
        scholarshipType: "Beasiswa Prestasi 50%",
        scholarshipPercent: 50,
        customDiscountIDR: 0,
        paymentStatus: "PAID",
        paidAmountIDR: 0,
        notes: "Sudah lunas"
      });

      expect(updated?.paymentStatus).toBe("PAID");
      expect(updated?.paidAmountIDR).toBe(102500);
      expect(updated?.uniformStatus).toBe("DELIVERED");
      expect(updated?.receiptNo).toMatch(/^KWT-REG-202612-/);

      const afterUpdate = await listStudentsUseCase(repo);
      const summary = summarizeStudents(afterUpdate.students);
      expect(summary.totalStudents).toBe(initial.students.length + 1);

      const removed = await deleteStudentUseCase(repo, created.id);
      expect(removed).toBe(true);
    } finally {
      await fs.rm(tmpFile, { force: true });
    }
  });

  it("retries studentCode generation cleanly on unique P2002 collision", async () => {
    let attempts = 0;
    const collidingRepo = {
      async listAll() {
        return [];
      },
      async findById() {
        return null;
      },
      async create(data: Parameters<FileStudentRepository["create"]>[0]) {
        attempts += 1;
        if (attempts === 1) {
          const err = new Error("Unique constraint failed on the fields: (`studentCode`)") as Error & {
            code: string;
          };
          err.code = "P2002";
          throw err;
        }
        return {
          id: "id-retry-ok",
          ...data,
          createdAt: "2026-12-23T00:00:00.000Z",
          updatedAt: "2026-12-23T00:00:00.000Z"
        };
      },
      async update() {
        return null;
      },
      async remove() {
        return false;
      }
    };

    const created = await createStudentUseCase(collidingRepo, {
      fullName: "Siswa Uji Retry",
      classSlug: "kelas-ngrayung",
      enrollmentDate: "2026-12-23",
      membershipStatus: "ACTIVE",
      sppStartPeriod: "2026-12",
      age: 6,
      schoolName: "",
      guardianName: "Ibu Uji",
      phone: "081234567891",
      address: "",
      includeRegistrationFee: true,
      includeMonthlySpp: false,
      uniformType: "child",
      uniformSize: "",
      uniformStatus: "ORDERED",
      extraFeeIDR: 0,
      hasScholarship: false,
      scholarshipType: "",
      scholarshipPercent: 0,
      customDiscountIDR: 0,
      paymentStatus: "UNPAID",
      paidAmountIDR: 0,
      notes: ""
    });

    expect(attempts).toBe(2);
    expect(created.studentCode.endsWith("-002")).toBe(true);
  });
});
