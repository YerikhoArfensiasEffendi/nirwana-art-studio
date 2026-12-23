import { getEnv } from "@/config/env";
import type { RegistrationRepository } from "@/modules/registration/domain/contracts/registration-repository";
import { BlobRegistrationRepository } from "@/modules/registration/infrastructure/repositories/blob-registration-repository";
import { FileRegistrationRepository } from "@/modules/registration/infrastructure/repositories/file-registration-repository";
import { PrismaRegistrationRepository } from "@/modules/registration/infrastructure/repositories/prisma-registration-repository";

export function createRegistrationRepository(): RegistrationRepository {
  const env = getEnv();
  if (env.DATABASE_URL && env.DATABASE_URL.trim().startsWith("postgres")) {
    return new PrismaRegistrationRepository();
  }
  if (env.BLOB_READ_WRITE_TOKEN && env.BLOB_READ_WRITE_TOKEN.trim().length > 0) {
    return new BlobRegistrationRepository({ token: env.BLOB_READ_WRITE_TOKEN.trim() });
  }
  return new FileRegistrationRepository();
}
