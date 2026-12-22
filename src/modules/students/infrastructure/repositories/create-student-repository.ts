import { getEnv } from "@/config/env";
import { getPrismaClient } from "@/infrastructure/database/prisma-client";
import type { StudentRepository } from "@/modules/students/domain/contracts/student-repository";
import { FileStudentRepository } from "@/modules/students/infrastructure/repositories/file-student-repository";
import { PrismaStudentRepository } from "@/modules/students/infrastructure/repositories/prisma-student-repository";

export function createStudentRepository(): StudentRepository {
  const { DATABASE_URL } = getEnv();
  if (DATABASE_URL && DATABASE_URL.startsWith("postgres")) {
    return new PrismaStudentRepository(getPrismaClient());
  }
  return new FileStudentRepository();
}
