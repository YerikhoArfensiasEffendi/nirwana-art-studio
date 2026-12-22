import { z } from "zod";

const envSchema = z.object({
  NODE_ENV: z.enum(["development", "test", "production"]).default("development"),
  APP_URL: z.string().url().default("http://127.0.0.1:3470"),
  DATABASE_URL: z.string().optional().default(""),
  EMAIL_API_KEY: z.string().optional().default(""),
  EMAIL_FROM: z.string().optional().default(""),
  RATE_LIMIT_STORE_URL: z.string().optional().default(""),
  ADMIN_USERNAME: z.string().min(3).default("admin"),
  ADMIN_PASSWORD: z.string().min(6).default("nirwana2026"),
  ADMIN_SESSION_SECRET: z
    .string()
    .min(16)
    .default("nasw-admin-portal-session-signing-key-2026")
});

export type AppEnv = z.infer<typeof envSchema>;

let cachedEnv: AppEnv | null = null;

export function getEnv(): AppEnv {
  if (cachedEnv) return cachedEnv;

  const inferredVercelUrl =
    process.env.VERCEL_PROJECT_PRODUCTION_URL || process.env.VERCEL_URL;
  const resolvedAppUrl =
    process.env.APP_URL ||
    (inferredVercelUrl ? `https://${inferredVercelUrl}` : "http://127.0.0.1:3470");

  const parsed = envSchema.safeParse({
    NODE_ENV: process.env.NODE_ENV ?? "development",
    APP_URL: resolvedAppUrl,
    DATABASE_URL: process.env.DATABASE_URL ?? "",
    EMAIL_API_KEY: process.env.EMAIL_API_KEY ?? "",
    EMAIL_FROM: process.env.EMAIL_FROM ?? "",
    RATE_LIMIT_STORE_URL: process.env.RATE_LIMIT_STORE_URL ?? "",
    ADMIN_USERNAME: process.env.ADMIN_USERNAME || "admin",
    ADMIN_PASSWORD: process.env.ADMIN_PASSWORD || "nirwana2026",
    ADMIN_SESSION_SECRET:
      process.env.ADMIN_SESSION_SECRET || "nasw-admin-portal-session-signing-key-2026"
  });

  if (!parsed.success) {
    throw new Error(`Invalid environment configuration: ${parsed.error.message}`);
  }

  cachedEnv = parsed.data;
  return cachedEnv;
}
