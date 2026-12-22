import { NextResponse } from "next/server";
import { z } from "zod";
import {
  buildAdminCookieOptions,
  createAdminSessionToken,
  verifyAdminCredentials
} from "@/infrastructure/security/admin-auth";
import { MemoryRateLimiter } from "@/infrastructure/security/rate-limiter";

export const dynamic = "force-dynamic";

const loginLimiter = new MemoryRateLimiter(15 * 60 * 1000, 10);

const loginSchema = z.object({
  username: z.string().trim().min(1, "Username wajib diisi."),
  password: z.string().min(1, "Password wajib diisi.")
});

function getClientIp(request: Request): string {
  const forwarded = request.headers.get("x-forwarded-for");
  if (forwarded) {
    return forwarded.split(",")[0]?.trim() || "unknown";
  }
  return request.headers.get("x-real-ip") || "local";
}

export async function POST(request: Request) {
  try {
    const ip = getClientIp(request);
    const limitResult = loginLimiter.check(`admin-login:${ip}`);
    if (!limitResult.allowed) {
      return NextResponse.json(
        { error: "Terlalu banyak percobaan login. Silakan coba lagi dalam 15 menit." },
        { status: 429 }
      );
    }

    const body = (await request.json()) as unknown;
    const parsed = loginSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: "Username dan password wajib diisi." },
        { status: 400 }
      );
    }

    const { username, password } = parsed.data;
    const valid = verifyAdminCredentials(username, password);
    if (!valid) {
      return NextResponse.json(
        { error: "Username atau password admin tidak sesuai." },
        { status: 401 }
      );
    }

    const token = createAdminSessionToken(username);
    const response = NextResponse.json(
      { authenticated: true, username },
      { status: 200 }
    );
    response.cookies.set({
      ...buildAdminCookieOptions(),
      value: token
    });
    return response;
  } catch {
    return NextResponse.json(
      { error: "Permintaan login tidak valid." },
      { status: 400 }
    );
  }
}
