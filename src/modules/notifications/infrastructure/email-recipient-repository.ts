import crypto from "node:crypto";
import fs from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import { getEnv, getStorageMode } from "@/config/env";
import {
  isEnoentError,
  withFileLock,
  writeJsonAtomic
} from "@/infrastructure/database/atomic-json-store";
import { getPrismaClient } from "@/infrastructure/database/prisma-client";
import {
  createVercelBlobJsonAdapter,
  type BlobJsonStoreAdapter
} from "@/infrastructure/database/vercel-blob-store";
import {
  normalizeCategories,
  type CreateEmailRecipientData,
  type EmailRecipientRecord,
  type EmailRecipientRepository,
  type NotificationCategory,
  type UpdateEmailRecipientData
} from "@/modules/notifications/domain/email-recipient";

const DEFAULT_BLOB_PATH = "nasw-data/email-recipients.json";

function buildDefaultSeedRecipient(): EmailRecipientRecord[] {
  const env = getEnv();
  const defaultEmail = (env.EMAIL_TO || env.SMTP_USER || "").trim().toLowerCase();
  if (!defaultEmail || !defaultEmail.includes("@")) return [];
  const now = new Date().toISOString();
  return [
    {
      id: "rcpt-default-nasw",
      name: "Sistem Nirwana (Admin Utama)",
      roleLabel: "Admin Pendaftaran & Sistem",
      email: defaultEmail,
      categories: ["NEW_REGISTRATION", "ENROLLMENT_ACCEPTED", "BILLING_FINANCE"],
      active: true,
      createdAt: now,
      updatedAt: now
    }
  ];
}

function resolveDefaultFilePath(
  envMap: Record<string, string | undefined> = process.env
): string {
  if (envMap.VERCEL === "1" || envMap.AWS_LAMBDA_FUNCTION_NAME) {
    return path.join(os.tmpdir(), "data", "email-recipients.json");
  }
  return path.join(process.cwd(), "data", "email-recipients.json");
}

function normalizeEmail(email: string): string {
  return email.trim().toLowerCase();
}

export class FileEmailRecipientRepository implements EmailRecipientRepository {
  private readonly filePath: string;

  constructor(filePath?: string) {
    this.filePath = filePath ?? resolveDefaultFilePath();
  }

  private async readOrNull(): Promise<EmailRecipientRecord[] | null> {
    try {
      const raw = await fs.readFile(this.filePath, "utf8");
      const parsed = JSON.parse(raw);
      return Array.isArray(parsed) ? (parsed as EmailRecipientRecord[]) : null;
    } catch (error) {
      if (isEnoentError(error)) return null;
      throw error;
    }
  }

  private async loadOrSeed(): Promise<EmailRecipientRecord[]> {
    const existing = await this.readOrNull();
    if (existing !== null) return existing;
    const seeded = buildDefaultSeedRecipient();
    if (seeded.length > 0) {
      await writeJsonAtomic(this.filePath, seeded);
    }
    return seeded;
  }

  async listAll(): Promise<EmailRecipientRecord[]> {
    return this.loadOrSeed();
  }

  async findById(id: string): Promise<EmailRecipientRecord | null> {
    const all = await this.loadOrSeed();
    return all.find((r) => r.id === id) ?? null;
  }

  async findByEmail(email: string): Promise<EmailRecipientRecord | null> {
    const target = normalizeEmail(email);
    const all = await this.loadOrSeed();
    return all.find((r) => normalizeEmail(r.email) === target) ?? null;
  }

  async create(data: CreateEmailRecipientData): Promise<EmailRecipientRecord> {
    return withFileLock(this.filePath, async () => {
      const all = await this.loadOrSeed();
      const now = new Date().toISOString();
      const record: EmailRecipientRecord = {
        id: crypto.randomUUID(),
        name: data.name.trim(),
        roleLabel: data.roleLabel.trim(),
        email: normalizeEmail(data.email),
        categories: normalizeCategories(data.categories),
        active: data.active ?? true,
        createdAt: now,
        updatedAt: now
      };
      await writeJsonAtomic(this.filePath, [...all, record]);
      return record;
    });
  }

  async update(
    id: string,
    data: UpdateEmailRecipientData
  ): Promise<EmailRecipientRecord | null> {
    return withFileLock(this.filePath, async () => {
      const all = await this.loadOrSeed();
      const idx = all.findIndex((r) => r.id === id);
      if (idx === -1) return null;
      const prev = all[idx]!;
      const updated: EmailRecipientRecord = {
        ...prev,
        ...(data.name !== undefined ? { name: data.name.trim() } : {}),
        ...(data.roleLabel !== undefined ? { roleLabel: data.roleLabel.trim() } : {}),
        ...(data.email !== undefined ? { email: normalizeEmail(data.email) } : {}),
        ...(data.categories !== undefined
          ? { categories: normalizeCategories(data.categories) }
          : {}),
        ...(data.active !== undefined ? { active: data.active } : {}),
        updatedAt: new Date().toISOString()
      };
      const next = [...all];
      next[idx] = updated;
      await writeJsonAtomic(this.filePath, next);
      return updated;
    });
  }

  async remove(id: string): Promise<boolean> {
    return withFileLock(this.filePath, async () => {
      const all = await this.loadOrSeed();
      const next = all.filter((r) => r.id !== id);
      if (next.length === all.length) return false;
      await writeJsonAtomic(this.filePath, next);
      return true;
    });
  }
}

export class BlobEmailRecipientRepository implements EmailRecipientRepository {
  private readonly adapter: BlobJsonStoreAdapter<EmailRecipientRecord[]>;

  constructor(options?: {
    readonly pathname?: string;
    readonly adapter?: BlobJsonStoreAdapter<EmailRecipientRecord[]>;
  }) {
    this.adapter =
      options?.adapter ??
      createVercelBlobJsonAdapter<EmailRecipientRecord[]>(
        options?.pathname ?? DEFAULT_BLOB_PATH
      );
  }

  private async loadOrSeed(): Promise<EmailRecipientRecord[]> {
    const snap = await this.adapter.read();
    if (snap && Array.isArray(snap.data)) return snap.data;
    const seeded = buildDefaultSeedRecipient();
    if (seeded.length > 0) {
      await this.adapter.write(seeded);
    }
    return seeded;
  }

  async listAll(): Promise<EmailRecipientRecord[]> {
    return this.loadOrSeed();
  }

  async findById(id: string): Promise<EmailRecipientRecord | null> {
    const all = await this.loadOrSeed();
    return all.find((r) => r.id === id) ?? null;
  }

  async findByEmail(email: string): Promise<EmailRecipientRecord | null> {
    const target = normalizeEmail(email);
    const all = await this.loadOrSeed();
    return all.find((r) => normalizeEmail(r.email) === target) ?? null;
  }

  async create(data: CreateEmailRecipientData): Promise<EmailRecipientRecord> {
    const all = await this.loadOrSeed();
    const now = new Date().toISOString();
    const record: EmailRecipientRecord = {
      id: crypto.randomUUID(),
      name: data.name.trim(),
      roleLabel: data.roleLabel.trim(),
      email: normalizeEmail(data.email),
      categories: normalizeCategories(data.categories),
      active: data.active ?? true,
      createdAt: now,
      updatedAt: now
    };
    await this.adapter.write([...all, record]);
    return record;
  }

  async update(
    id: string,
    data: UpdateEmailRecipientData
  ): Promise<EmailRecipientRecord | null> {
    const all = await this.loadOrSeed();
    const idx = all.findIndex((r) => r.id === id);
    if (idx === -1) return null;
    const prev = all[idx]!;
    const updated: EmailRecipientRecord = {
      ...prev,
      ...(data.name !== undefined ? { name: data.name.trim() } : {}),
      ...(data.roleLabel !== undefined ? { roleLabel: data.roleLabel.trim() } : {}),
      ...(data.email !== undefined ? { email: normalizeEmail(data.email) } : {}),
      ...(data.categories !== undefined
        ? { categories: normalizeCategories(data.categories) }
        : {}),
      ...(data.active !== undefined ? { active: data.active } : {}),
      updatedAt: new Date().toISOString()
    };
    const next = [...all];
    next[idx] = updated;
    await this.adapter.write(next);
    return updated;
  }

  async remove(id: string): Promise<boolean> {
    const all = await this.loadOrSeed();
    const next = all.filter((r) => r.id !== id);
    if (next.length === all.length) return false;
    await this.adapter.write(next);
    return true;
  }
}

export class PrismaEmailRecipientRepository implements EmailRecipientRepository {
  private mapRow(row: {
    id: string;
    name: string;
    roleLabel: string;
    email: string;
    categories: string[];
    active: boolean;
    createdAt: Date;
    updatedAt: Date;
  }): EmailRecipientRecord {
    return {
      id: row.id,
      name: row.name,
      roleLabel: row.roleLabel,
      email: row.email,
      categories: normalizeCategories(row.categories),
      active: row.active,
      createdAt: row.createdAt.toISOString(),
      updatedAt: row.updatedAt.toISOString()
    };
  }

  private async ensureSeeded(): Promise<void> {
    const prisma = getPrismaClient();
    const count = await prisma.notificationRecipient.count();
    if (count > 0) return;
    const seeded = buildDefaultSeedRecipient();
    for (const s of seeded) {
      await prisma.notificationRecipient.upsert({
        where: { email: s.email },
        update: {},
        create: {
          name: s.name,
          roleLabel: s.roleLabel,
          email: s.email,
          categories: [...s.categories],
          active: s.active
        }
      });
    }
  }

  async listAll(): Promise<EmailRecipientRecord[]> {
    await this.ensureSeeded();
    const prisma = getPrismaClient();
    const rows = await prisma.notificationRecipient.findMany({
      orderBy: { createdAt: "asc" }
    });
    return rows.map((r) => this.mapRow(r));
  }

  async findById(id: string): Promise<EmailRecipientRecord | null> {
    const prisma = getPrismaClient();
    const row = await prisma.notificationRecipient.findUnique({ where: { id } });
    return row ? this.mapRow(row) : null;
  }

  async findByEmail(email: string): Promise<EmailRecipientRecord | null> {
    const prisma = getPrismaClient();
    const row = await prisma.notificationRecipient.findUnique({
      where: { email: normalizeEmail(email) }
    });
    return row ? this.mapRow(row) : null;
  }

  async create(data: CreateEmailRecipientData): Promise<EmailRecipientRecord> {
    const prisma = getPrismaClient();
    const created = await prisma.notificationRecipient.create({
      data: {
        name: data.name.trim(),
        roleLabel: data.roleLabel.trim(),
        email: normalizeEmail(data.email),
        categories: normalizeCategories(data.categories),
        active: data.active ?? true
      }
    });
    return this.mapRow(created);
  }

  async update(
    id: string,
    data: UpdateEmailRecipientData
  ): Promise<EmailRecipientRecord | null> {
    const prisma = getPrismaClient();
    const existing = await prisma.notificationRecipient.findUnique({ where: { id } });
    if (!existing) return null;
    const updated = await prisma.notificationRecipient.update({
      where: { id },
      data: {
        ...(data.name !== undefined ? { name: data.name.trim() } : {}),
        ...(data.roleLabel !== undefined ? { roleLabel: data.roleLabel.trim() } : {}),
        ...(data.email !== undefined ? { email: normalizeEmail(data.email) } : {}),
        ...(data.categories !== undefined
          ? { categories: normalizeCategories(data.categories) }
          : {}),
        ...(data.active !== undefined ? { active: data.active } : {})
      }
    });
    return this.mapRow(updated);
  }

  async remove(id: string): Promise<boolean> {
    const prisma = getPrismaClient();
    const existing = await prisma.notificationRecipient.findUnique({ where: { id } });
    if (!existing) return false;
    await prisma.notificationRecipient.delete({ where: { id } });
    return true;
  }
}

export function createEmailRecipientRepository(): EmailRecipientRepository {
  const mode = getStorageMode();
  if (mode === "postgresql") return new PrismaEmailRecipientRepository();
  if (mode === "vercel-blob") return new BlobEmailRecipientRepository();
  return new FileEmailRecipientRepository();
}

export async function resolveRecipientEmailsForCategory(
  category: NotificationCategory
): Promise<string[]> {
  try {
    const repo = createEmailRecipientRepository();
    const all = await repo.listAll();
    const activeMatching = all
      .filter((r) => r.active && r.categories.includes(category))
      .map((r) => r.email.trim().toLowerCase())
      .filter((e) => e.includes("@"));
    if (activeMatching.length > 0) {
      return Array.from(new Set(activeMatching));
    }
  } catch (err) {
    console.warn(
      "[email-recipients] Fallback to env EMAIL_TO:",
      err instanceof Error ? err.message : "unknown"
    );
  }

  const env = getEnv();
  const fallback = (env.EMAIL_TO || env.SMTP_USER || "").trim().toLowerCase();
  return fallback && fallback.includes("@") ? [fallback] : [];
}
