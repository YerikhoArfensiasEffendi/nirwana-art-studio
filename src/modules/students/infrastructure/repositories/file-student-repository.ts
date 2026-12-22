import crypto from "node:crypto";
import fs from "node:fs/promises";
import os from "node:os";
import path from "node:path";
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

  private async readAll(): Promise<StudentRecord[]> {
    try {
      const content = await fs.readFile(this.filePath, "utf8");
      const parsed = JSON.parse(content) as unknown;
      if (Array.isArray(parsed)) {
        return parsed as StudentRecord[];
      }
      return buildSeedStudents();
    } catch {
      const seeded = buildSeedStudents();
      try {
        await this.writeAll(seeded);
      } catch {
        // Return in-memory seed if directory is temporarily unwritable
      }
      return seeded;
    }
  }

  private async writeAll(rows: StudentRecord[]): Promise<void> {
    await fs.mkdir(path.dirname(this.filePath), { recursive: true });
    await fs.writeFile(this.filePath, JSON.stringify(rows, null, 2), "utf8");
  }

  async listAll(): Promise<StudentRecord[]> {
    const rows = await this.readAll();
    return [...rows].sort((a, b) => b.enrollmentDate.localeCompare(a.enrollmentDate));
  }

  async findById(id: string): Promise<StudentRecord | null> {
    const rows = await this.readAll();
    return rows.find((r) => r.id === id) ?? null;
  }

  async create(data: CreateStudentData): Promise<StudentRecord> {
    const rows = await this.readAll();
    const nowIso = new Date().toISOString();
    const record: StudentRecord = {
      id: crypto.randomUUID(),
      ...data,
      createdAt: nowIso,
      updatedAt: nowIso
    };
    rows.unshift(record);
    await this.writeAll(rows);
    return record;
  }

  async update(id: string, data: UpdateStudentData): Promise<StudentRecord | null> {
    const rows = await this.readAll();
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
    await this.writeAll(rows);
    return updated;
  }

  async remove(id: string): Promise<boolean> {
    const rows = await this.readAll();
    const next = rows.filter((r) => r.id !== id);
    if (next.length === rows.length) return false;
    await this.writeAll(next);
    return true;
  }
}
