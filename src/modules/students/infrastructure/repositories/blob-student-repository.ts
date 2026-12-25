import crypto from "node:crypto";
import {
  createVercelBlobJsonAdapter,
  mutateBlobJson,
  readOrSeedBlobJson,
  type BlobJsonStoreAdapter
} from "@/infrastructure/database/vercel-blob-store";
import type { StudentRepository } from "@/modules/students/domain/contracts/student-repository";
import type {
  CreateStudentData,
  StudentRecord,
  UpdateStudentData
} from "@/modules/students/domain/entities/student";
import { buildSeedStudents } from "@/modules/students/infrastructure/seed-students";

export const STUDENTS_BLOB_PATHNAME = "nasw-data/students.json";

export class BlobStudentRepository implements StudentRepository {
  private readonly adapter: BlobJsonStoreAdapter<StudentRecord[]>;
  private readonly queueKey: string;
  private readonly seedDemo: boolean;

  constructor(options?: {
    readonly pathname?: string;
    readonly token?: string;
    readonly adapter?: BlobJsonStoreAdapter<StudentRecord[]>;
    readonly seedDemo?: boolean;
  }) {
    const pathname = options?.pathname ?? STUDENTS_BLOB_PATHNAME;
    this.queueKey = `blob:${pathname}`;
    this.seedDemo = options?.seedDemo ?? false;
    this.adapter =
      options?.adapter ?? createVercelBlobJsonAdapter<StudentRecord[]>(pathname, options?.token);
  }

  private getInitialRows(): StudentRecord[] {
    return this.seedDemo ? buildSeedStudents() : [];
  }

  private async readAll(): Promise<StudentRecord[]> {
    const rows = await readOrSeedBlobJson(this.adapter, {
      queueKey: this.queueKey,
      seedFactory: this.seedDemo ? buildSeedStudents : undefined,
      defaultEmpty: () => []
    });
    if (!Array.isArray(rows)) {
      throw new Error("Format data siswa di Vercel Blob tidak valid.");
    }
    return rows;
  }

  async listAll(): Promise<StudentRecord[]> {
    const rows = await this.readAll();
    return [...rows].sort((a, b) => {
      const dateCmp = b.enrollmentDate.localeCompare(a.enrollmentDate);
      return dateCmp !== 0 ? dateCmp : b.createdAt.localeCompare(a.createdAt);
    });
  }

  async findById(id: string): Promise<StudentRecord | null> {
    const rows = await this.readAll();
    return rows.find((r) => r.id === id) ?? null;
  }

  async create(data: CreateStudentData): Promise<StudentRecord> {
    return mutateBlobJson(
      this.adapter,
      {
        queueKey: this.queueKey,
        initialFactory: () => this.getInitialRows()
      },
      (rows) => {
        if (!Array.isArray(rows)) {
          throw new Error("Format data siswa di Vercel Blob tidak valid.");
        }
        const nowIso = new Date().toISOString();
        const record: StudentRecord = {
          id: crypto.randomUUID(),
          ...data,
          createdAt: nowIso,
          updatedAt: nowIso
        };
        return {
          next: [record, ...rows],
          result: record,
          changed: true
        };
      }
    );
  }

  async update(id: string, data: UpdateStudentData): Promise<StudentRecord | null> {
    return mutateBlobJson(
      this.adapter,
      {
        queueKey: this.queueKey,
        initialFactory: () => this.getInitialRows()
      },
      (rows) => {
        if (!Array.isArray(rows)) {
          throw new Error("Format data siswa di Vercel Blob tidak valid.");
        }
        const idx = rows.findIndex((r) => r.id === id);
        if (idx === -1) {
          return { next: rows, result: null, changed: false };
        }
        const current = rows[idx];
        if (!current) {
          return { next: rows, result: null, changed: false };
        }
        const updated: StudentRecord = {
          ...current,
          ...data,
          updatedAt: new Date().toISOString()
        };
        const next = [...rows];
        next[idx] = updated;
        return {
          next,
          result: updated,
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
        initialFactory: () => this.getInitialRows()
      },
      (rows) => {
        if (!Array.isArray(rows)) {
          throw new Error("Format data siswa di Vercel Blob tidak valid.");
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
