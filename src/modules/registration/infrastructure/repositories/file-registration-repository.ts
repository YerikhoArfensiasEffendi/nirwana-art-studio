import crypto from "node:crypto";
import fs from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import type { RegistrationRepository } from "@/modules/registration/domain/contracts/registration-repository";
import type {
  CreateRegistrationData,
  RegistrationRecord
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
  status: RegistrationRecord["status"];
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

  private async readAll(): Promise<StoredRegistration[]> {
    try {
      const content = await fs.readFile(this.filePath, "utf8");
      const parsed = JSON.parse(content) as unknown;
      return Array.isArray(parsed) ? (parsed as StoredRegistration[]) : [];
    } catch {
      return [];
    }
  }

  private async writeAll(rows: StoredRegistration[]): Promise<void> {
    await fs.mkdir(path.dirname(this.filePath), { recursive: true });
    await fs.writeFile(this.filePath, JSON.stringify(rows, null, 2), "utf8");
  }

  async findRecentDuplicate(params: {
    email: string;
    phone: string;
    programSlug: string;
    since: Date;
  }): Promise<RegistrationRecord | null> {
    const rows = await this.readAll();
    const sinceMs = params.since.getTime();
    const match = rows.find(
      (r) =>
        r.programSlug === params.programSlug &&
        (r.email === params.email || r.phone === params.phone) &&
        new Date(r.createdAt).getTime() >= sinceMs
    );
    return match ? deserialize(match) : null;
  }

  async create(data: CreateRegistrationData): Promise<RegistrationRecord> {
    const rows = await this.readAll();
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
    rows.push(record);
    await this.writeAll(rows);
    return deserialize(record);
  }
}
