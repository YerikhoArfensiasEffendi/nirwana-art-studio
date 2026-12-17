import { getEnv } from "@/config/env";
import type { RegistrationRepository } from "@/modules/registration/domain/contracts/registration-repository";
import { FileRegistrationRepository } from "@/modules/registration/infrastructure/repositories/file-registration-repository";
import { PrismaRegistrationRepository } from "@/modules/registration/infrastructure/repositories/prisma-registration-repository";

export function createRegistrationRepository(): RegistrationRepository {
  const env = getEnv();
  if (env.DATABASE_URL && env.DATABASE_URL.trim().startsWith("postgres")) {
    return new PrismaRegistrationRepository();
  }
  return new FileRegistrationRepository();
}
