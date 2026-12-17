import { z } from "zod";

const envSchema = z.object({
  NODE_ENV: z.enum(["development", "test", "production"]).default("development"),
  APP_URL: z.string().url().default("http://127.0.0.1:3470"),
  DATABASE_URL: z.string().optional().default(""),
  EMAIL_API_KEY: z.string().optional().default(""),
  EMAIL_FROM: z.string().optional().default(""),
  RATE_LIMIT_STORE_URL: z.string().optional().default("")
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
    RATE_LIMIT_STORE_URL: process.env.RATE_LIMIT_STORE_URL ?? ""
  });

  if (!parsed.success) {
    throw new Error(`Invalid environment configuration: ${parsed.error.message}`);
  }

  cachedEnv = parsed.data;
  return cachedEnv;
}
