import crypto from "node:crypto";
import {
  createVercelBlobJsonAdapter,
  mutateBlobJson,
  readOrSeedBlobJson,
  type BlobJsonStoreAdapter
} from "@/infrastructure/database/vercel-blob-store";
import type { RegistrationRepository } from "@/modules/registration/domain/contracts/registration-repository";
import type {
  CreateRegistrationData,
  RegistrationRecord,
  RegistrationStatus
} from "@/modules/registration/domain/entities/registration";

export const REGISTRATIONS_BLOB_PATHNAME = "nasw-data/registrations.json";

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

export class BlobRegistrationRepository implements RegistrationRepository {
  private readonly adapter: BlobJsonStoreAdapter<StoredRegistration[]>;
  private readonly queueKey: string;

  constructor(options?: {
    readonly pathname?: string;
    readonly token?: string;
    readonly adapter?: BlobJsonStoreAdapter<StoredRegistration[]>;
  }) {
    const pathname = options?.pathname ?? REGISTRATIONS_BLOB_PATHNAME;
    this.queueKey = `blob:${pathname}`;
    this.adapter =
      options?.adapter ??
      createVercelBlobJsonAdapter<StoredRegistration[]>(pathname, options?.token);
  }

  private async readAll(): Promise<StoredRegistration[]> {
    const rows = await readOrSeedBlobJson(this.adapter, {
      queueKey: this.queueKey,
      defaultEmpty: () => []
    });
    if (!Array.isArray(rows)) {
      throw new Error("Format data pendaftaran di Vercel Blob tidak valid.");
    }
    return rows;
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
    return mutateBlobJson(
      this.adapter,
      {
        queueKey: this.queueKey,
        initialFactory: () => []
      },
      (rows) => {
        if (!Array.isArray(rows)) {
          throw new Error("Format data pendaftaran di Vercel Blob tidak valid.");
        }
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
        return {
          next: [record, ...rows],
          result: deserialize(record),
          changed: true
        };
      }
    );
  }

  async listAll(): Promise<RegistrationRecord[]> {
    const rows = await this.readAll();
    return [...rows]
      .sort((a, b) => b.createdAt.localeCompare(a.createdAt))
      .map(deserialize);
  }

  async findById(id: string): Promise<RegistrationRecord | null> {
    const rows = await this.readAll();
    const found = rows.find((r) => r.id === id);
    return found ? deserialize(found) : null;
  }

  async updateStatus(
    id: string,
    status: RegistrationStatus
  ): Promise<RegistrationRecord | null> {
    return mutateBlobJson(
      this.adapter,
      {
        queueKey: this.queueKey,
        initialFactory: () => []
      },
      (rows) => {
        if (!Array.isArray(rows)) {
          throw new Error("Format data pendaftaran di Vercel Blob tidak valid.");
        }
        const idx = rows.findIndex((r) => r.id === id);
        if (idx === -1) {
          return { next: rows, result: null, changed: false };
        }
        const current = rows[idx];
        if (!current) {
          return { next: rows, result: null, changed: false };
        }
        const updated: StoredRegistration = {
          ...current,
          status,
          updatedAt: new Date().toISOString()
        };
        const next = [...rows];
        next[idx] = updated;
        return {
          next,
          result: deserialize(updated),
          changed: true
        };
      }
    );
  }

  async remove(id: string): Promise<boolean> {
    return mutateBlobJson(
      this.adapter,
      {
        queueKey: this.queueKey,
        initialFactory: () => []
      },
      (rows) => {
        if (!Array.isArray(rows)) {
          throw new Error("Format data pendaftaran di Vercel Blob tidak valid.");
        }
        const next = rows.filter((r) => r.id !== id);
        if (next.length === rows.length) {
          return { next: rows, result: false, changed: false };
        }
        return {
          next,
          result: true,
          changed: true
        };
      }
    );
  }
}
