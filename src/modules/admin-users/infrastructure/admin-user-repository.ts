import crypto from "node:crypto";
import fs from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import type { AdminUser as PrismaAdminUser, PrismaClient } from "@prisma/client";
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
import { hashAdminPassword } from "@/infrastructure/security/admin-auth";
import {
  normalizeAdminRole,
  type AdminRole,
  type AdminUserRecord,
  type AdminUserRepository,
  type CreateAdminUserData,
  type UpdateAdminUserData
} from "@/modules/admin-users/domain/admin-user";

export const ADMIN_USERS_BLOB_PATHNAME = "nasw-data/admin-users.json";

export const DEFAULT_STAFF_ACCOUNTS: readonly {
  readonly id: string;
  readonly username: string;
  readonly displayName: string;
  readonly role: AdminRole;
  readonly initialPassword: string;
}[] = [
  {
    id: "adm-waket-nasw",
    username: "waket",
    displayName: "Waket Prasudi Puger, S.Pd.",
    role: "SUPER_ADMIN",
    initialPassword: "WaketNasw#2026"
  },
  {
    id: "adm-dinta-nasw",
    username: "dinta",
    displayName: "Dinta (Bendahara)",
    role: "TREASURER",
    initialPassword: "DintaNasw#2026"
  },
  {
    id: "adm-karin-nasw",
    username: "karin",
    displayName: "Karin (Sekretaris)",
    role: "SECRETARY",
    initialPassword: "KarinNasw#2026"
  },
  {
    id: "adm-damar-nasw",
    username: "damar",
    displayName: "Damar (Media & Operasional)",
    role: "SUPER_ADMIN",
    initialPassword: "DamarNasw#2026"
  }
];

export function buildDefaultAdminUsers(): AdminUserRecord[] {
  const nowIso = new Date().toISOString();
  return DEFAULT_STAFF_ACCOUNTS.map((acc) => ({
    id: acc.id,
    username: acc.username,
    displayName: acc.displayName,
    role: acc.role,
    passwordHash: hashAdminPassword(acc.initialPassword),
    active: true,
    lastLoginAt: null,
    createdAt: nowIso,
    updatedAt: nowIso
  }));
}

function toRecord(row: PrismaAdminUser): AdminUserRecord {
  return {
    id: row.id,
    username: row.username,
    displayName: row.displayName,
    role: normalizeAdminRole(row.role),
    passwordHash: row.passwordHash,
    active: row.active,
    lastLoginAt: row.lastLoginAt ? row.lastLoginAt.toISOString() : null,
    createdAt: row.createdAt.toISOString(),
    updatedAt: row.updatedAt.toISOString()
  };
}

export class PrismaAdminUserRepository implements AdminUserRepository {
  private seeded = false;

  constructor(private readonly prisma: PrismaClient) {}

  private async ensureSeeded(): Promise<void> {
    if (this.seeded) return;
    const count = await this.prisma.adminUser.count();
    if (count === 0) {
      const defaults = buildDefaultAdminUsers();
      for (const acc of defaults) {
        await this.prisma.adminUser.upsert({
          where: { username: acc.username },
          update: {},
          create: {
            id: acc.id,
            username: acc.username,
            displayName: acc.displayName,
            role: acc.role,
            passwordHash: acc.passwordHash,
            active: acc.active
          }
        });
      }
    }
    this.seeded = true;
  }

  async listAll(): Promise<AdminUserRecord[]> {
    await this.ensureSeeded();
    const rows = await this.prisma.adminUser.findMany({
      orderBy: [{ createdAt: "asc" }]
    });
    return rows.map(toRecord);
  }

  async findById(id: string): Promise<AdminUserRecord | null> {
    await this.ensureSeeded();
    const row = await this.prisma.adminUser.findUnique({ where: { id } });
    return row ? toRecord(row) : null;
  }

  async findByUsername(username: string): Promise<AdminUserRecord | null> {
    await this.ensureSeeded();
    const normalized = username.trim().toLowerCase();
    const row = await this.prisma.adminUser.findUnique({ where: { username: normalized } });
    return row ? toRecord(row) : null;
  }

  async create(data: CreateAdminUserData): Promise<AdminUserRecord> {
    await this.ensureSeeded();
    const row = await this.prisma.adminUser.create({
      data: {
        username: data.username.trim().toLowerCase(),
        displayName: data.displayName.trim(),
        role: data.role,
        passwordHash: data.passwordHash,
        active: data.active ?? true
      }
    });
    return toRecord(row);
  }

  async update(id: string, data: UpdateAdminUserData): Promise<AdminUserRecord | null> {
    await this.ensureSeeded();
    const existing = await this.prisma.adminUser.findUnique({ where: { id } });
    if (!existing) return null;
    const row = await this.prisma.adminUser.update({
      where: { id },
      data: {
        ...(data.displayName !== undefined ? { displayName: data.displayName.trim() } : {}),
        ...(data.role !== undefined ? { role: data.role } : {}),
        ...(data.passwordHash !== undefined ? { passwordHash: data.passwordHash } : {}),
        ...(data.active !== undefined ? { active: data.active } : {}),
        ...(data.lastLoginAt !== undefined
          ? { lastLoginAt: data.lastLoginAt ? new Date(data.lastLoginAt) : null }
          : {})
      }
    });
    return toRecord(row);
  }

  async remove(id: string): Promise<boolean> {
    await this.ensureSeeded();
    const existing = await this.prisma.adminUser.findUnique({ where: { id } });
    if (!existing) return false;
    await this.prisma.adminUser.delete({ where: { id } });
    return true;
  }
}

export class BlobAdminUserRepository implements AdminUserRepository {
  private readonly adapter: BlobJsonStoreAdapter<AdminUserRecord[]>;
  private readonly queueKey: string;

  constructor(options?: {
    readonly pathname?: string;
    readonly token?: string;
    readonly adapter?: BlobJsonStoreAdapter<AdminUserRecord[]>;
  }) {
    const pathname = options?.pathname ?? ADMIN_USERS_BLOB_PATHNAME;
    this.queueKey = `blob:${pathname}`;
    this.adapter =
      options?.adapter ?? createVercelBlobJsonAdapter<AdminUserRecord[]>(pathname, options?.token);
  }

  private async readAll(): Promise<AdminUserRecord[]> {
    const rows = await readOrSeedBlobJson(this.adapter, {
      queueKey: this.queueKey,
      seedFactory: buildDefaultAdminUsers,
      defaultEmpty: buildDefaultAdminUsers
    });
    return Array.isArray(rows) ? rows : [];
  }

  async listAll(): Promise<AdminUserRecord[]> {
    return this.readAll();
  }

  async findById(id: string): Promise<AdminUserRecord | null> {
    const rows = await this.readAll();
    return rows.find((u) => u.id === id) ?? null;
  }

  async findByUsername(username: string): Promise<AdminUserRecord | null> {
    const normalized = username.trim().toLowerCase();
    const rows = await this.readAll();
    return rows.find((u) => u.username.toLowerCase() === normalized) ?? null;
  }

  async create(data: CreateAdminUserData): Promise<AdminUserRecord> {
    const normalized = data.username.trim().toLowerCase();
    return mutateBlobJson(
      this.adapter,
      { queueKey: this.queueKey, initialFactory: buildDefaultAdminUsers },
      (rows) => {
        if (rows.some((u) => u.username.toLowerCase() === normalized)) {
          throw new Error("Username admin sudah terdaftar.");
        }
        const nowIso = new Date().toISOString();
        const record: AdminUserRecord = {
          id: crypto.randomUUID(),
          username: normalized,
          displayName: data.displayName.trim(),
          role: data.role,
          passwordHash: data.passwordHash,
          active: data.active ?? true,
          lastLoginAt: null,
          createdAt: nowIso,
          updatedAt: nowIso
        };
        return { next: [...rows, record], result: record, changed: true };
      }
    );
  }

  async update(id: string, data: UpdateAdminUserData): Promise<AdminUserRecord | null> {
    return mutateBlobJson(
      this.adapter,
      { queueKey: this.queueKey, initialFactory: buildDefaultAdminUsers },
      (rows) => {
        const idx = rows.findIndex((u) => u.id === id);
        if (idx === -1) return { next: rows, result: null, changed: false };
        const current = rows[idx];
        if (!current) return { next: rows, result: null, changed: false };
        const updated: AdminUserRecord = {
          ...current,
          ...(data.displayName !== undefined ? { displayName: data.displayName.trim() } : {}),
          ...(data.role !== undefined ? { role: data.role } : {}),
          ...(data.passwordHash !== undefined ? { passwordHash: data.passwordHash } : {}),
          ...(data.active !== undefined ? { active: data.active } : {}),
          ...(data.lastLoginAt !== undefined ? { lastLoginAt: data.lastLoginAt } : {}),
          updatedAt: new Date().toISOString()
        };
        const next = [...rows];
        next[idx] = updated;
        return { next, result: updated, changed: true };
      }
    );
  }

  async remove(id: string): Promise<boolean> {
    return mutateBlobJson(
      this.adapter,
      { queueKey: this.queueKey, initialFactory: buildDefaultAdminUsers },
      (rows) => {
        const next = rows.filter((u) => u.id !== id);
        if (next.length === rows.length) return { next: rows, result: false, changed: false };
        return { next, result: true, changed: true };
      }
    );
  }
}

export class FileAdminUserRepository implements AdminUserRepository {
  private readonly filePath: string;

  constructor(filePath?: string) {
    const baseDir = process.env.VERCEL ? os.tmpdir() : process.cwd();
    this.filePath = filePath ?? path.join(baseDir, "data", "admin-users.json");
  }

  private async readAllUnsafe(): Promise<AdminUserRecord[]> {
    try {
      const content = await fs.readFile(this.filePath, "utf8");
      const parsed = JSON.parse(content) as unknown;
      return Array.isArray(parsed) ? (parsed as AdminUserRecord[]) : [];
    } catch (error) {
      if (isEnoentError(error)) {
        const seeded = buildDefaultAdminUsers();
        await writeJsonAtomic(this.filePath, seeded).catch(() => undefined);
        return seeded;
      }
      throw error;
    }
  }

  async listAll(): Promise<AdminUserRecord[]> {
    return withFileLock(this.filePath, () => this.readAllUnsafe());
  }

  async findById(id: string): Promise<AdminUserRecord | null> {
    return withFileLock(this.filePath, async () => {
      const rows = await this.readAllUnsafe();
      return rows.find((u) => u.id === id) ?? null;
    });
  }

  async findByUsername(username: string): Promise<AdminUserRecord | null> {
    const normalized = username.trim().toLowerCase();
    return withFileLock(this.filePath, async () => {
      const rows = await this.readAllUnsafe();
      return rows.find((u) => u.username.toLowerCase() === normalized) ?? null;
    });
  }

  async create(data: CreateAdminUserData): Promise<AdminUserRecord> {
    const normalized = data.username.trim().toLowerCase();
    return withFileLock(this.filePath, async () => {
      const rows = await this.readAllUnsafe();
      if (rows.some((u) => u.username.toLowerCase() === normalized)) {
        throw new Error("Username admin sudah terdaftar.");
      }
      const nowIso = new Date().toISOString();
      const record: AdminUserRecord = {
        id: crypto.randomUUID(),
        username: normalized,
        displayName: data.displayName.trim(),
        role: data.role,
        passwordHash: data.passwordHash,
        active: data.active ?? true,
        lastLoginAt: null,
        createdAt: nowIso,
        updatedAt: nowIso
      };
      rows.push(record);
      await writeJsonAtomic(this.filePath, rows);
      return record;
    });
  }

  async update(id: string, data: UpdateAdminUserData): Promise<AdminUserRecord | null> {
    return withFileLock(this.filePath, async () => {
      const rows = await this.readAllUnsafe();
      const idx = rows.findIndex((u) => u.id === id);
      if (idx === -1) return null;
      const current = rows[idx];
      if (!current) return null;
      const updated: AdminUserRecord = {
        ...current,
        ...(data.displayName !== undefined ? { displayName: data.displayName.trim() } : {}),
        ...(data.role !== undefined ? { role: data.role } : {}),
        ...(data.passwordHash !== undefined ? { passwordHash: data.passwordHash } : {}),
        ...(data.active !== undefined ? { active: data.active } : {}),
        ...(data.lastLoginAt !== undefined ? { lastLoginAt: data.lastLoginAt } : {}),
        updatedAt: new Date().toISOString()
      };
      rows[idx] = updated;
      await writeJsonAtomic(this.filePath, rows);
      return updated;
    });
  }

  async remove(id: string): Promise<boolean> {
    return withFileLock(this.filePath, async () => {
      const rows = await this.readAllUnsafe();
      const next = rows.filter((u) => u.id !== id);
      if (next.length === rows.length) return false;
      await writeJsonAtomic(this.filePath, next);
      return true;
    });
  }
}

export function createAdminUserRepository(): AdminUserRepository {
  const { DATABASE_URL, BLOB_READ_WRITE_TOKEN } = getEnv();
  if (DATABASE_URL && DATABASE_URL.trim().startsWith("postgres")) {
    return new PrismaAdminUserRepository(getPrismaClient());
  }
  if (BLOB_READ_WRITE_TOKEN && BLOB_READ_WRITE_TOKEN.trim().length > 0) {
    return new BlobAdminUserRepository({ token: BLOB_READ_WRITE_TOKEN.trim() });
  }
  return new FileAdminUserRepository();
}
