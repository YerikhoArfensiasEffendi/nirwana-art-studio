import { PrismaClient } from "@prisma/client";
import { getEnv } from "@/config/env";

const globalForPrisma = globalThis as unknown as {
  prisma?: PrismaClient;
};

export function getPrismaClient(): PrismaClient {
  if (!globalForPrisma.prisma) {
    const { DATABASE_URL } = getEnv();
    globalForPrisma.prisma = new PrismaClient({
      ...(DATABASE_URL ? { datasources: { db: { url: DATABASE_URL } } } : {}),
      log: process.env.NODE_ENV === "development" ? ["error", "warn"] : ["error"]
    });
  }
  return globalForPrisma.prisma;
}
