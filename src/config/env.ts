import { z } from "zod";

export const DEFAULT_ADMIN_USERNAME = "admin";
export const DEFAULT_ADMIN_PASSWORD = "nirwana2026";
export const DEFAULT_ADMIN_SESSION_SECRET =
  "nasw-admin-portal-session-signing-key-2026";

const envSchema = z.object({
  NODE_ENV: z.enum(["development", "test", "production"]).default("development"),
  APP_URL: z.string().url().default("http://127.0.0.1:3470"),
  DATABASE_URL: z.string().optional().default(""),
  BLOB_READ_WRITE_TOKEN: z.string().optional().default(""),
  EMAIL_API_KEY: z.string().optional().default(""),
  EMAIL_FROM: z.string().optional().default(""),
  EMAIL_TO: z.string().optional().default(""),
  SMTP_HOST: z.string().optional().default(""),
  SMTP_PORT: z.string().optional().default("465"),
  SMTP_USER: z.string().optional().default(""),
  SMTP_PASS: z.string().optional().default(""),
  RATE_LIMIT_STORE_URL: z.string().optional().default(""),
  ADMIN_USERNAME: z.string().min(3).default(DEFAULT_ADMIN_USERNAME),
  ADMIN_PASSWORD: z.string().min(6).default(DEFAULT_ADMIN_PASSWORD),
  ADMIN_PASSWORD_HASH: z.string().optional().default(""),
  ADMIN_SESSION_SECRET: z.string().min(16).default(DEFAULT_ADMIN_SESSION_SECRET)
});

export type AppEnv = z.infer<typeof envSchema>;

let cachedEnv: AppEnv | null = null;

export function resetEnvCache(): void {
  cachedEnv = null;
}

export function getEnv(): AppEnv {
  if (cachedEnv) return cachedEnv;

  const inferredVercelUrl =
    process.env.VERCEL_PROJECT_PRODUCTION_URL || process.env.VERCEL_URL;
  const resolvedAppUrl =
    process.env.APP_URL ||
    (inferredVercelUrl ? `https://${inferredVercelUrl}` : "http://127.0.0.1:3470");

  // Prefer pooled serverless Postgres connection strings automatically (Neon, Prisma Postgres, Supabase)
  const resolvedDatabaseUrl =
    process.env.DATABASE_URL_POOLED?.trim() ||
    process.env.POSTGRES_PRISMA_URL?.trim() ||
    process.env.DATABASE_URL?.trim() ||
    process.env.POSTGRES_URL?.trim() ||
    "";

  const parsed = envSchema.safeParse({
    NODE_ENV: process.env.NODE_ENV ?? "development",
    APP_URL: resolvedAppUrl,
    DATABASE_URL: resolvedDatabaseUrl,
    BLOB_READ_WRITE_TOKEN: process.env.BLOB_READ_WRITE_TOKEN ?? "",
    EMAIL_API_KEY: process.env.EMAIL_API_KEY ?? "",
    EMAIL_FROM: process.env.EMAIL_FROM ?? "",
    EMAIL_TO: process.env.EMAIL_TO ?? "",
    SMTP_HOST: process.env.SMTP_HOST ?? "",
    SMTP_PORT: process.env.SMTP_PORT ?? "465",
    SMTP_USER: process.env.SMTP_USER ?? "",
    SMTP_PASS: process.env.SMTP_PASS ?? "",
    RATE_LIMIT_STORE_URL: process.env.RATE_LIMIT_STORE_URL ?? "",
    ADMIN_USERNAME: process.env.ADMIN_USERNAME || DEFAULT_ADMIN_USERNAME,
    ADMIN_PASSWORD: process.env.ADMIN_PASSWORD || DEFAULT_ADMIN_PASSWORD,
    ADMIN_PASSWORD_HASH: process.env.ADMIN_PASSWORD_HASH ?? "",
    ADMIN_SESSION_SECRET:
      process.env.ADMIN_SESSION_SECRET || DEFAULT_ADMIN_SESSION_SECRET
  });

  if (!parsed.success) {
    throw new Error(`Invalid environment configuration: ${parsed.error.message}`);
  }

  cachedEnv = parsed.data;
  return cachedEnv;
}

export function isUsingDefaultAdminSecurity(): boolean {
  const env = getEnv();
  const hasPasswordHash = env.ADMIN_PASSWORD_HASH.trim().length > 0;
  const defaultPassword = !hasPasswordHash && env.ADMIN_PASSWORD === DEFAULT_ADMIN_PASSWORD;
  const defaultSecret = env.ADMIN_SESSION_SECRET === DEFAULT_ADMIN_SESSION_SECRET;
  return defaultPassword || defaultSecret;
}

function isLocalAppUrl(urlString: string): boolean {
  try {
    const host = new URL(urlString).hostname.toLowerCase();
    return host === "localhost" || host === "127.0.0.1" || host === "::1";
  } catch {
    return false;
  }
}

export function isStrictProductionDeployment(): boolean {
  if (process.env.VERCEL_ENV === "production") return true;
  if (process.env.NODE_ENV === "production" && !isLocalAppUrl(getEnv().APP_URL)) {
    return true;
  }
  return false;
}

export type StorageMode = "postgresql" | "vercel-blob" | "json-file";

export function getStorageMode(): StorageMode {
  const env = getEnv();
  if (env.DATABASE_URL && env.DATABASE_URL.trim().startsWith("postgres")) {
    return "postgresql";
  }
  if (env.BLOB_READ_WRITE_TOKEN && env.BLOB_READ_WRITE_TOKEN.trim().length > 0) {
    return "vercel-blob";
  }
  return "json-file";
}
