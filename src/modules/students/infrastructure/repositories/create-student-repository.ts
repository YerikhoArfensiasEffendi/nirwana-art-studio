import { getEnv } from "@/config/env";
import { getPrismaClient } from "@/infrastructure/database/prisma-client";
import type { StudentRepository } from "@/modules/students/domain/contracts/student-repository";
import { BlobStudentRepository } from "@/modules/students/infrastructure/repositories/blob-student-repository";
import { FileStudentRepository } from "@/modules/students/infrastructure/repositories/file-student-repository";
import { PrismaStudentRepository } from "@/modules/students/infrastructure/repositories/prisma-student-repository";

export function createStudentRepository(): StudentRepository {
  const { DATABASE_URL, BLOB_READ_WRITE_TOKEN } = getEnv();
  if (DATABASE_URL && DATABASE_URL.trim().startsWith("postgres")) {
    return new PrismaStudentRepository(getPrismaClient());
  }
  if (BLOB_READ_WRITE_TOKEN && BLOB_READ_WRITE_TOKEN.trim().length > 0) {
    return new BlobStudentRepository({ token: BLOB_READ_WRITE_TOKEN.trim() });
  }
  return new FileStudentRepository();
}
