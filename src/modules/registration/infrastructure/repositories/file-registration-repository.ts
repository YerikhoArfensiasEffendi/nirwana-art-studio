import crypto from "node:crypto";
import fs from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import {
  isEnoentError,
  withFileLock,
  writeJsonAtomic
} from "@/infrastructure/database/atomic-json-store";
import type { RegistrationRepository } from "@/modules/registration/domain/contracts/registration-repository";
import type {
  CreateRegistrationData,
  RegistrationRecord,
  RegistrationStatus
} from "@/modules/registration/domain/entities/registration";

interface StoredRegistration {
  id: string;
  registrationNo: string;
  fullName: string;
  email: string;
  phone: string;
  age: number | null;
  guardianName: string | null;
  guardianConsent: boolean;
  programSlug: string;
  message: string | null;
  status: RegistrationStatus;
  consentVersion: string;
  consentAt: string;
  createdAt: string;
  updatedAt: string;
}

function deserialize(row: StoredRegistration): RegistrationRecord {
  return {
    ...row,
    consentAt: new Date(row.consentAt),
    createdAt: new Date(row.createdAt),
    updatedAt: new Date(row.updatedAt)
  };
}

export function resolveDefaultRegistrationFilePath(
  env: Readonly<Record<string, string | undefined>> = process.env
): string {
  const baseDir = env.VERCEL ? os.tmpdir() : process.cwd();
  return path.join(baseDir, "data", "registrations.json");
}

export class FileRegistrationRepository implements RegistrationRepository {
  private readonly filePath: string;

  constructor(filePath?: string) {
    this.filePath = filePath ?? resolveDefaultRegistrationFilePath();
  }

  private async readAllUnsafe(): Promise<StoredRegistration[]> {
    try {
      const content = await fs.readFile(this.filePath, "utf8");
      const parsed = JSON.parse(content) as unknown;
      if (!Array.isArray(parsed)) {
        throw new Error("Format berkas data pendaftaran tidak valid.");
      }
      return parsed as StoredRegistration[];
    } catch (error) {
      if (isEnoentError(error)) {
        return [];
      }
      throw error;
    }
  }

  async findRecentDuplicate(params: {
    email: string;
    phone: string;
    programSlug: string;
    since: Date;
  }): Promise<RegistrationRecord | null> {
    return withFileLock(this.filePath, async () => {
      const rows = await this.readAllUnsafe();
      const sinceMs = params.since.getTime();
      const match = rows.find(
        (r) =>
          r.programSlug === params.programSlug &&
          (r.email === params.email || r.phone === params.phone) &&
          new Date(r.createdAt).getTime() >= sinceMs
      );
      return match ? deserialize(match) : null;
    });
  }

  async create(data: CreateRegistrationData): Promise<RegistrationRecord> {
    return withFileLock(this.filePath, async () => {
      const rows = await this.readAllUnsafe();
      const nowIso = new Date().toISOString();
      const record: StoredRegistration = {
        id: crypto.randomUUID(),
        registrationNo: data.registrationNo,
        fullName: data.fullName,
        email: data.email,
        phone: data.phone,
        age: data.age,
        guardianName: data.guardianName,
        guardianConsent: data.guardianConsent,
        programSlug: data.programSlug,
        message: data.message,
        status: "PENDING",
        consentVersion: data.consentVersion,
        consentAt: data.consentAt.toISOString(),
        createdAt: nowIso,
        updatedAt: nowIso
      };
      rows.unshift(record);
      await writeJsonAtomic(this.filePath, rows);
      return deserialize(record);
    });
  }

  async listAll(): Promise<RegistrationRecord[]> {
    return withFileLock(this.filePath, async () => {
      const rows = await this.readAllUnsafe();
      return [...rows]
        .sort((a, b) => b.createdAt.localeCompare(a.createdAt))
        .map(deserialize);
    });
  }

  async findById(id: string): Promise<RegistrationRecord | null> {
    return withFileLock(this.filePath, async () => {
      const rows = await this.readAllUnsafe();
      const found = rows.find((r) => r.id === id);
      return found ? deserialize(found) : null;
    });
  }

  async updateStatus(
    id: string,
    status: RegistrationStatus
  ): Promise<RegistrationRecord | null> {
    return withFileLock(this.filePath, async () => {
      const rows = await this.readAllUnsafe();
      const idx = rows.findIndex((r) => r.id === id);
      if (idx === -1) return null;
      const current = rows[idx];
      if (!current) return null;

      const updated: StoredRegistration = {
        ...current,
        status,
        updatedAt: new Date().toISOString()
      };
      rows[idx] = updated;
      await writeJsonAtomic(this.filePath, rows);
      return deserialize(updated);
    });
  }

  async remove(id: string): Promise<boolean> {
    return withFileLock(this.filePath, async () => {
      const rows = await this.readAllUnsafe();
      const next = rows.filter((r) => r.id !== id);
      if (next.length === rows.length) return false;
      await writeJsonAtomic(this.filePath, next);
      return true;
    });
  }
}
