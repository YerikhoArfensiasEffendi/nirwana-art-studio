import { afterEach, describe, expect, it } from "vitest";
import { getStorageMode, resetEnvCache } from "@/config/env";
import type {
  BlobJsonSnapshot,
  BlobJsonStoreAdapter
} from "@/infrastructure/database/vercel-blob-store";
import { BlobRegistrationRepository } from "@/modules/registration/infrastructure/repositories/blob-registration-repository";
import { createRegistrationRepository } from "@/modules/registration/infrastructure/repositories/create-registration-repository";
import { FileRegistrationRepository } from "@/modules/registration/infrastructure/repositories/file-registration-repository";
import type { StudentRecord } from "@/modules/students/domain/entities/student";
import { BlobStudentRepository } from "@/modules/students/infrastructure/repositories/blob-student-repository";
import { createStudentRepository } from "@/modules/students/infrastructure/repositories/create-student-repository";
import { FileStudentRepository } from "@/modules/students/infrastructure/repositories/file-student-repository";

function createMemoryBlobAdapter<T>(options?: {
  failOnceWithPrecondition?: boolean;
}): BlobJsonStoreAdapter<T> {
  let stored: T | null = null;
  let version = 0;
  let failedOnce = false;

  return {
    async read(): Promise<BlobJsonSnapshot<T> | null> {
      if (stored === null) return null;
      return {
        data: structuredClone(stored),
        etag: `"v${version}"`
      };
    },
    async write(data: T, expectedEtag?: string): Promise<void> {
      if (options?.failOnceWithPrecondition && !failedOnce && expectedEtag) {
        failedOnce = true;
        version += 1;
        const err = new Error("ETag mismatch");
        err.name = "BlobPreconditionFailedError";
        throw err;
      }
      if (expectedEtag && stored !== null && expectedEtag !== `"v${version}"`) {
        const err = new Error("ETag mismatch");
        err.name = "BlobPreconditionFailedError";
        throw err;
      }
      stored = structuredClone(data);
      version += 1;
    }
  };
}

describe("BlobStudentRepository & BlobRegistrationRepository", () => {
  it("auto-seeds students on first read and persists full CRUD with ETag concurrency retry", async () => {
    const adapter = createMemoryBlobAdapter<StudentRecord[]>({ failOnceWithPrecondition: true });
    const repo = new BlobStudentRepository({
      pathname: "test/students.json",
      adapter
    });

    const initial = await repo.listAll();
    expect(initial.length).toBeGreaterThanOrEqual(9);

    const created = await repo.create({
      studentCode: "NASW-2026-099",
      fullName: "Nadia Kartika",
      classSlug: "kelas-privat-tari",
      enrollmentDate: "2026-12-20",
      age: 34,
      schoolName: "Komunitas Ibu Wonosobo",
      guardianName: null,
      phone: "+6281299001122",
      address: "Wonosobo",
      includeRegistrationFee: true,
      includeMonthlySpp: true,
      uniformType: "adult",
      extraFeeIDR: 0,
      baseFeeIDR: 225000,
      hasScholarship: false,
      scholarshipType: null,
      scholarshipPercent: 0,
      scholarshipDiscountIDR: 0,
      totalDueIDR: 225000,
      paymentStatus: "UNPAID",
      paidAmountIDR: 0,
      notes: "Kelas Kunthi"
    });

    expect(created.id).toBeTruthy();
    expect((await repo.findById(created.id))?.fullName).toBe("Nadia Kartika");

    const updated = await repo.update(created.id, {
      paymentStatus: "PAID",
      paidAmountIDR: 225000
    });
    expect(updated?.paymentStatus).toBe("PAID");
    expect((await repo.findById(created.id))?.paidAmountIDR).toBe(225000);

    const removed = await repo.remove(created.id);
    expect(removed).toBe(true);
    expect(await repo.findById(created.id)).toBeNull();
  });

  it("persists registrations, detects recent duplicates, updates status, and removes", async () => {
    const adapter = createMemoryBlobAdapter<
      Parameters<BlobRegistrationRepository["create"]> extends never ? never : never[]
    >() as unknown as ConstructorParameters<typeof BlobRegistrationRepository>[0] extends {
      adapter?: infer A;
    }
      ? NonNullable<A>
      : never;
    const repo = new BlobRegistrationRepository({
      pathname: "test/registrations.json",
      adapter
    });

    expect(await repo.listAll()).toEqual([]);

    const consentAt = new Date("2026-12-23T08:00:00.000Z");
    const created = await repo.create({
      registrationNo: "NASW-20261223-TEST",
      fullName: "Sekar Wulandari",
      email: "sekar@example.com",
      phone: "+6281234567890",
      age: 11,
      guardianName: "Ibu Sri",
      guardianConsent: true,
      programSlug: "kelas-sindhet",
      message: "Ingin belajar tari tradisi",
      consentVersion: "v1.0",
      consentAt
    });

    expect(created.status).toBe("PENDING");
    expect(created.createdAt).toBeInstanceOf(Date);
    expect(created.consentAt.toISOString()).toBe(consentAt.toISOString());

    const dup = await repo.findRecentDuplicate({
      email: "sekar@example.com",
      phone: "+6281200000000",
      programSlug: "kelas-sindhet",
      since: new Date(Date.now() - 60_000)
    });
    expect(dup?.id).toBe(created.id);

    const updated = await repo.updateStatus(created.id, "ACCEPTED");
    expect(updated?.status).toBe("ACCEPTED");

    expect(await repo.remove(created.id)).toBe(true);
    expect(await repo.listAll()).toEqual([]);
  });
});

describe("Storage mode & repository factory priority", () => {
  const originalDb = process.env.DATABASE_URL;
  const originalBlob = process.env.BLOB_READ_WRITE_TOKEN;

  afterEach(() => {
    if (originalDb === undefined) delete process.env.DATABASE_URL;
    else process.env.DATABASE_URL = originalDb;
    if (originalBlob === undefined) delete process.env.BLOB_READ_WRITE_TOKEN;
    else process.env.BLOB_READ_WRITE_TOKEN = originalBlob;
    resetEnvCache();
  });

  it("selects Vercel Blob when BLOB_READ_WRITE_TOKEN is configured and DATABASE_URL is absent", () => {
    delete process.env.DATABASE_URL;
    process.env.BLOB_READ_WRITE_TOKEN = "vercel_blob_rw_test_token_123";
    resetEnvCache();

    expect(getStorageMode()).toBe("vercel-blob");
    expect(createStudentRepository()).toBeInstanceOf(BlobStudentRepository);
    expect(createRegistrationRepository()).toBeInstanceOf(BlobRegistrationRepository);
  });

  it("falls back to JSON file repositories when neither DATABASE_URL nor BLOB_READ_WRITE_TOKEN is set", () => {
    delete process.env.DATABASE_URL;
    delete process.env.BLOB_READ_WRITE_TOKEN;
    resetEnvCache();

    expect(getStorageMode()).toBe("json-file");
    expect(createStudentRepository()).toBeInstanceOf(FileStudentRepository);
    expect(createRegistrationRepository()).toBeInstanceOf(FileRegistrationRepository);
  });
});
