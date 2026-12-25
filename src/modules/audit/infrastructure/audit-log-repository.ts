import crypto from "node:crypto";
import fs from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import type { AuditLog as PrismaAuditLog, PrismaClient } from "@prisma/client";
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
  AuditAction,
  AuditLogRecord,
  AuditLogRepository,
  CreateAuditLogData
} from "@/modules/audit/domain/audit-log";

export const AUDIT_LOGS_BLOB_PATHNAME = "nasw-data/audit-logs.json";
const MAX_JSON_AUDIT_ENTRIES = 500;

function toRecord(row: PrismaAuditLog): AuditLogRecord {
  return {
    id: row.id,
    actorUsername: row.actorUsername,
    actorDisplayName: row.actorDisplayName,
    actorRole: row.actorRole,
    action: row.action as AuditAction,
    entityType: row.entityType,
    entityId: row.entityId,
    summary: row.summary,
    createdAt: row.createdAt.toISOString()
  };
}

export class PrismaAuditLogRepository implements AuditLogRepository {
  constructor(private readonly prisma: PrismaClient) {}

  async listRecent(limit = 100): Promise<AuditLogRecord[]> {
    const safeLimit = Math.min(250, Math.max(1, limit));
    const rows = await this.prisma.auditLog.findMany({
      orderBy: { createdAt: "desc" },
      take: safeLimit
    });
    return rows.map(toRecord);
  }

  async append(data: CreateAuditLogData): Promise<AuditLogRecord> {
    const row = await this.prisma.auditLog.create({
      data: {
        actorUsername: data.actorUsername,
        actorDisplayName: data.actorDisplayName,
        actorRole: data.actorRole,
        action: data.action,
        entityType: data.entityType,
        entityId: data.entityId ?? null,
        summary: data.summary
      }
    });
    return toRecord(row);
  }
}

export class BlobAuditLogRepository implements AuditLogRepository {
  private readonly adapter: BlobJsonStoreAdapter<AuditLogRecord[]>;
  private readonly queueKey: string;

  constructor(options?: {
    readonly pathname?: string;
    readonly token?: string;
    readonly adapter?: BlobJsonStoreAdapter<AuditLogRecord[]>;
  }) {
    const pathname = options?.pathname ?? AUDIT_LOGS_BLOB_PATHNAME;
    this.queueKey = `blob:${pathname}`;
    this.adapter =
      options?.adapter ?? createVercelBlobJsonAdapter<AuditLogRecord[]>(pathname, options?.token);
  }

  async listRecent(limit = 100): Promise<AuditLogRecord[]> {
    const safeLimit = Math.min(250, Math.max(1, limit));
    const rows = await readOrSeedBlobJson(this.adapter, {
      queueKey: this.queueKey,
      defaultEmpty: () => []
    });
    return Array.isArray(rows) ? rows.slice(0, safeLimit) : [];
  }

  async append(data: CreateAuditLogData): Promise<AuditLogRecord> {
    return mutateBlobJson(
      this.adapter,
      { queueKey: this.queueKey, initialFactory: () => [] },
      (rows) => {
        const entry: AuditLogRecord = {
          id: crypto.randomUUID(),
          actorUsername: data.actorUsername,
          actorDisplayName: data.actorDisplayName,
          actorRole: data.actorRole,
          action: data.action,
          entityType: data.entityType,
          entityId: data.entityId ?? null,
          summary: data.summary,
          createdAt: new Date().toISOString()
        };
        const next = [entry, ...rows].slice(0, MAX_JSON_AUDIT_ENTRIES);
        return { next, result: entry, changed: true };
      }
    );
  }
}

export class FileAuditLogRepository implements AuditLogRepository {
  private readonly filePath: string;

  constructor(filePath?: string) {
    const baseDir = process.env.VERCEL ? os.tmpdir() : process.cwd();
    this.filePath = filePath ?? path.join(baseDir, "data", "audit-logs.json");
  }

  private async readAllUnsafe(): Promise<AuditLogRecord[]> {
    try {
      const content = await fs.readFile(this.filePath, "utf8");
      const parsed = JSON.parse(content) as unknown;
      return Array.isArray(parsed) ? (parsed as AuditLogRecord[]) : [];
    } catch (error) {
      if (isEnoentError(error)) return [];
      throw error;
    }
  }

  async listRecent(limit = 100): Promise<AuditLogRecord[]> {
    const safeLimit = Math.min(250, Math.max(1, limit));
    return withFileLock(this.filePath, async () => {
      const rows = await this.readAllUnsafe();
      return rows.slice(0, safeLimit);
    });
  }

  async append(data: CreateAuditLogData): Promise<AuditLogRecord> {
    return withFileLock(this.filePath, async () => {
      const rows = await this.readAllUnsafe();
      const entry: AuditLogRecord = {
        id: crypto.randomUUID(),
        actorUsername: data.actorUsername,
        actorDisplayName: data.actorDisplayName,
        actorRole: data.actorRole,
        action: data.action,
        entityType: data.entityType,
        entityId: data.entityId ?? null,
        summary: data.summary,
        createdAt: new Date().toISOString()
      };
      const next = [entry, ...rows].slice(0, MAX_JSON_AUDIT_ENTRIES);
      await writeJsonAtomic(this.filePath, next);
      return entry;
    });
  }
}

export function createAuditLogRepository(): AuditLogRepository {
  const { DATABASE_URL, BLOB_READ_WRITE_TOKEN } = getEnv();
  if (DATABASE_URL && DATABASE_URL.trim().startsWith("postgres")) {
    return new PrismaAuditLogRepository(getPrismaClient());
  }
  if (BLOB_READ_WRITE_TOKEN && BLOB_READ_WRITE_TOKEN.trim().length > 0) {
    return new BlobAuditLogRepository({ token: BLOB_READ_WRITE_TOKEN.trim() });
  }
  return new FileAuditLogRepository();
}

export async function recordAuditEvent(data: CreateAuditLogData): Promise<void> {
  try {
    const repo = createAuditLogRepository();
    await repo.append(data);
  } catch (error) {
    console.error(
      "[AuditLog] Failed to record event:",
      error instanceof Error ? error.message : "unknown"
    );
  }
}
