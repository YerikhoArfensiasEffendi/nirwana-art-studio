import crypto from "node:crypto";
import fs from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import type { MonthlySppRecord as PrismaMonthlySpp, PrismaClient } from "@prisma/client";
import { getEnv } from "@/config/env";
import {
  isEnoentError,
  withFileLock,
  writeJsonAtomic
} from "@/infrastructure/database/atomic-json-store";
import { getPrismaClient } from "@/infrastructure/database/prisma-client";
import {
  createVercelBlobJsonAdapter,
  mutateBlobJson,
  readOrSeedBlobJson,
  type BlobJsonStoreAdapter
} from "@/infrastructure/database/vercel-blob-store";
import type {
  MonthlySppRecord,
  SppRepository,
  SppStatus,
  UpsertSppData
} from "@/modules/spp/domain/spp-record";

export const SPP_LEDGER_BLOB_PATHNAME = "nasw-data/spp-ledger.json";

function toRecord(row: PrismaMonthlySpp): MonthlySppRecord {
  return {
    id: row.id,
    studentId: row.studentId,
    period: row.period,
    amountDueIDR: row.amountDueIDR,
    amountPaidIDR: row.amountPaidIDR,
    status: row.status as SppStatus,
    receiptNo: row.receiptNo,
    paidAt: row.paidAt ? row.paidAt.toISOString() : null,
    recordedBy: row.recordedBy,
    notes: row.notes,
    createdAt: row.createdAt.toISOString(),
    updatedAt: row.updatedAt.toISOString()
  };
}

export class PrismaSppRepository implements SppRepository {
  constructor(private readonly prisma: PrismaClient) {}

  async listByPeriod(period: string): Promise<MonthlySppRecord[]> {
    const rows = await this.prisma.monthlySppRecord.findMany({
      where: { period },
      orderBy: { updatedAt: "desc" }
    });
    return rows.map(toRecord);
  }

  async listByStudent(studentId: string): Promise<MonthlySppRecord[]> {
    const rows = await this.prisma.monthlySppRecord.findMany({
      where: { studentId },
      orderBy: { period: "desc" }
    });
    return rows.map(toRecord);
  }

  async upsert(data: UpsertSppData): Promise<MonthlySppRecord> {
    const row = await this.prisma.monthlySppRecord.upsert({
      where: {
        studentId_period: {
          studentId: data.studentId,
          period: data.period
        }
      },
      update: {
        amountDueIDR: data.amountDueIDR,
        amountPaidIDR: data.amountPaidIDR,
        status: data.status,
        receiptNo: data.receiptNo,
        paidAt: data.paidAt ? new Date(data.paidAt) : null,
        recordedBy: data.recordedBy,
        notes: data.notes
      },
      create: {
        studentId: data.studentId,
        period: data.period,
        amountDueIDR: data.amountDueIDR,
        amountPaidIDR: data.amountPaidIDR,
        status: data.status,
        receiptNo: data.receiptNo,
        paidAt: data.paidAt ? new Date(data.paidAt) : null,
        recordedBy: data.recordedBy,
        notes: data.notes
      }
    });
    return toRecord(row);
  }

  async removeByStudent(studentId: string): Promise<void> {
    await this.prisma.monthlySppRecord.deleteMany({ where: { studentId } });
  }
}

export class BlobSppRepository implements SppRepository {
  private readonly adapter: BlobJsonStoreAdapter<MonthlySppRecord[]>;
  private readonly queueKey: string;

  constructor(options?: {
    readonly pathname?: string;
    readonly token?: string;
    readonly adapter?: BlobJsonStoreAdapter<MonthlySppRecord[]>;
  }) {
    const pathname = options?.pathname ?? SPP_LEDGER_BLOB_PATHNAME;
    this.queueKey = `blob:${pathname}`;
    this.adapter =
      options?.adapter ?? createVercelBlobJsonAdapter<MonthlySppRecord[]>(pathname, options?.token);
  }

  private async readAll(): Promise<MonthlySppRecord[]> {
    const rows = await readOrSeedBlobJson(this.adapter, {
      queueKey: this.queueKey,
      defaultEmpty: () => []
    });
    return Array.isArray(rows) ? rows : [];
  }

  async listByPeriod(period: string): Promise<MonthlySppRecord[]> {
    const rows = await this.readAll();
    return rows.filter((r) => r.period === period);
  }

  async listByStudent(studentId: string): Promise<MonthlySppRecord[]> {
    const rows = await this.readAll();
    return rows
      .filter((r) => r.studentId === studentId)
      .sort((a, b) => b.period.localeCompare(a.period));
  }

  async upsert(data: UpsertSppData): Promise<MonthlySppRecord> {
    return mutateBlobJson(
      this.adapter,
      { queueKey: this.queueKey, initialFactory: () => [] },
      (rows) => {
        const nowIso = new Date().toISOString();
        const idx = rows.findIndex(
          (r) => r.studentId === data.studentId && r.period === data.period
        );
        if (idx !== -1 && rows[idx]) {
          const updated: MonthlySppRecord = {
            ...rows[idx],
            amountDueIDR: data.amountDueIDR,
            amountPaidIDR: data.amountPaidIDR,
            status: data.status,
            receiptNo: data.receiptNo,
            paidAt: data.paidAt,
            recordedBy: data.recordedBy,
            notes: data.notes,
            updatedAt: nowIso
          };
          const next = [...rows];
          next[idx] = updated;
          return { next, result: updated, changed: true };
        }
        const created: MonthlySppRecord = {
          id: crypto.randomUUID(),
          studentId: data.studentId,
          period: data.period,
          amountDueIDR: data.amountDueIDR,
          amountPaidIDR: data.amountPaidIDR,
          status: data.status,
          receiptNo: data.receiptNo,
          paidAt: data.paidAt,
          recordedBy: data.recordedBy,
          notes: data.notes,
          createdAt: nowIso,
          updatedAt: nowIso
        };
        return { next: [created, ...rows], result: created, changed: true };
      }
    );
  }

  async removeByStudent(studentId: string): Promise<void> {
    await mutateBlobJson(
      this.adapter,
      { queueKey: this.queueKey, initialFactory: () => [] },
      (rows) => {
        const next = rows.filter((r) => r.studentId !== studentId);
        if (next.length === rows.length) {
          return { next: rows, result: undefined, changed: false };
        }
        return { next, result: undefined, changed: true };
      }
    );
  }
}

export class FileSppRepository implements SppRepository {
  private readonly filePath: string;

  constructor(filePath?: string) {
    const baseDir = process.env.VERCEL ? os.tmpdir() : process.cwd();
    this.filePath = filePath ?? path.join(baseDir, "data", "spp-ledger.json");
  }

  private async readAllUnsafe(): Promise<MonthlySppRecord[]> {
    try {
      const content = await fs.readFile(this.filePath, "utf8");
      const parsed = JSON.parse(content) as unknown;
      return Array.isArray(parsed) ? (parsed as MonthlySppRecord[]) : [];
    } catch (error) {
      if (isEnoentError(error)) return [];
      throw error;
    }
  }

  async listByPeriod(period: string): Promise<MonthlySppRecord[]> {
    return withFileLock(this.filePath, async () => {
      const rows = await this.readAllUnsafe();
      return rows.filter((r) => r.period === period);
    });
  }

  async listByStudent(studentId: string): Promise<MonthlySppRecord[]> {
    return withFileLock(this.filePath, async () => {
      const rows = await this.readAllUnsafe();
      return rows
        .filter((r) => r.studentId === studentId)
        .sort((a, b) => b.period.localeCompare(a.period));
    });
  }

  async upsert(data: UpsertSppData): Promise<MonthlySppRecord> {
    return withFileLock(this.filePath, async () => {
      const rows = await this.readAllUnsafe();
      const nowIso = new Date().toISOString();
      const idx = rows.findIndex(
        (r) => r.studentId === data.studentId && r.period === data.period
      );
      if (idx !== -1 && rows[idx]) {
        const updated: MonthlySppRecord = {
          ...rows[idx],
          amountDueIDR: data.amountDueIDR,
          amountPaidIDR: data.amountPaidIDR,
          status: data.status,
          receiptNo: data.receiptNo,
          paidAt: data.paidAt,
          recordedBy: data.recordedBy,
          notes: data.notes,
          updatedAt: nowIso
        };
        rows[idx] = updated;
        await writeJsonAtomic(this.filePath, rows);
        return updated;
      }
      const created: MonthlySppRecord = {
        id: crypto.randomUUID(),
        studentId: data.studentId,
        period: data.period,
        amountDueIDR: data.amountDueIDR,
        amountPaidIDR: data.amountPaidIDR,
        status: data.status,
        paidAt: data.paidAt,
        recordedBy: data.recordedBy,
        notes: data.notes,
        createdAt: nowIso,
        updatedAt: nowIso
      };
      rows.unshift(created);
      await writeJsonAtomic(this.filePath, rows);
      return created;
    });
  }

  async removeByStudent(studentId: string): Promise<void> {
    await withFileLock(this.filePath, async () => {
      const rows = await this.readAllUnsafe();
      const next = rows.filter((r) => r.studentId !== studentId);
      if (next.length !== rows.length) {
        await writeJsonAtomic(this.filePath, next);
      }
    });
  }
}

export function createSppRepository(): SppRepository {
  const { DATABASE_URL, BLOB_READ_WRITE_TOKEN } = getEnv();
  if (DATABASE_URL && DATABASE_URL.trim().startsWith("postgres")) {
    return new PrismaSppRepository(getPrismaClient());
  }
  if (BLOB_READ_WRITE_TOKEN && BLOB_READ_WRITE_TOKEN.trim().length > 0) {
    return new BlobSppRepository({ token: BLOB_READ_WRITE_TOKEN.trim() });
  }
  return new FileSppRepository();
}
