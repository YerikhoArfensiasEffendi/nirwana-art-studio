import crypto from "node:crypto";
import fs from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import {
  isEnoentError,
  withFileLock,
  writeJsonAtomic
} from "@/infrastructure/database/atomic-json-store";
import type { StudentRepository } from "@/modules/students/domain/contracts/student-repository";
import type {
  CreateStudentData,
  StudentRecord,
  UpdateStudentData
} from "@/modules/students/domain/entities/student";
import { buildSeedStudents } from "@/modules/students/infrastructure/seed-students";

export function resolveDefaultStudentsFilePath(
  env: Readonly<Record<string, string | undefined>> = process.env
): string {
  const baseDir = env.VERCEL ? os.tmpdir() : process.cwd();
  return path.join(baseDir, "data", "students.json");
}

export class FileStudentRepository implements StudentRepository {
  private readonly filePath: string;

  constructor(filePath?: string) {
    this.filePath = filePath ?? resolveDefaultStudentsFilePath();
  }

  private async readAllUnsafe(): Promise<StudentRecord[]> {
    try {
      const content = await fs.readFile(this.filePath, "utf8");
      const parsed = JSON.parse(content) as unknown;
      if (!Array.isArray(parsed)) {
        throw new Error("Format berkas data siswa tidak valid.");
      }
      return parsed as StudentRecord[];
    } catch (error) {
      if (isEnoentError(error)) {
        const allowDemoSeed =
          process.env.SEED_DEMO_STUDENTS === "true" && !process.env.VERCEL;
        if (!allowDemoSeed) {
          return [];
        }
        const seeded = buildSeedStudents();
        try {
          await writeJsonAtomic(this.filePath, seeded);
        } catch {
          // Return in-memory seed if directory is temporarily unwritable
        }
        return seeded;
      }
      throw error;
    }
  }

  async listAll(): Promise<StudentRecord[]> {
    return withFileLock(this.filePath, async () => {
      const rows = await this.readAllUnsafe();
      return [...rows].sort((a, b) => {
        const dateCmp = b.enrollmentDate.localeCompare(a.enrollmentDate);
        return dateCmp !== 0 ? dateCmp : b.createdAt.localeCompare(a.createdAt);
      });
    });
  }

  async findById(id: string): Promise<StudentRecord | null> {
    return withFileLock(this.filePath, async () => {
      const rows = await this.readAllUnsafe();
      return rows.find((r) => r.id === id) ?? null;
    });
  }

  async create(data: CreateStudentData): Promise<StudentRecord> {
    return withFileLock(this.filePath, async () => {
      const rows = await this.readAllUnsafe();
      const nowIso = new Date().toISOString();
      const record: StudentRecord = {
        id: crypto.randomUUID(),
        ...data,
        createdAt: nowIso,
        updatedAt: nowIso
      };
      rows.unshift(record);
      await writeJsonAtomic(this.filePath, rows);
      return record;
    });
  }

  async update(id: string, data: UpdateStudentData): Promise<StudentRecord | null> {
    return withFileLock(this.filePath, async () => {
      const rows = await this.readAllUnsafe();
      const idx = rows.findIndex((r) => r.id === id);
      if (idx === -1) return null;

      const current = rows[idx];
      if (!current) return null;

      const updated: StudentRecord = {
        ...current,
        ...data,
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
      const next = rows.filter((r) => r.id !== id);
      if (next.length === rows.length) return false;
      await writeJsonAtomic(this.filePath, next);
      return true;
    });
  }
}
