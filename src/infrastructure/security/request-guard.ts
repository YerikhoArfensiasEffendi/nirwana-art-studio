import { NextResponse } from "next/server";
import { getEnv } from "@/config/env";
import { SECURITY_CONFIG } from "@/config/security";

export const NO_STORE_HEADERS = {
  "Cache-Control": "no-store, no-cache, must-revalidate, private",
  Pragma: "no-cache",
  "X-Robots-Tag": "noindex, nofollow"
} as const;

export function noStoreJson<T>(
  body: T,
  init?: ResponseInit
): NextResponse<T> {
  const headers = new Headers(init?.headers);
  for (const [k, v] of Object.entries(NO_STORE_HEADERS)) {
    headers.set(k, v);
  }
  return NextResponse.json(body, {
    ...init,
    headers
  });
}

export function getClientIp(request: Request): string {
  // Prefer platform-set non-spoofable edge IP headers first
  const vercelIp = request.headers.get("x-vercel-forwarded-for");
  if (vercelIp) {
    const first = vercelIp.split(",")[0]?.trim();
    if (first) return first;
  }

  const cfIp = request.headers.get("cf-connecting-ip")?.trim();
  if (cfIp) return cfIp;

  const realIp = request.headers.get("x-real-ip")?.trim();
  if (realIp) return realIp;

  // Use the right-most proxy hop to mitigate leftmost X-Forwarded-For spoofing
  const forwarded = request.headers.get("x-forwarded-for");
  if (forwarded) {
    const parts = forwarded
      .split(",")
      .map((s) => s.trim())
      .filter(Boolean);
    const rightmost = parts[parts.length - 1];
    if (rightmost) return rightmost;
  }

  return "local-client";
}

function isSafeHostHeader(host: string): boolean {
  return /^[a-zA-Z0-9.-]+(:\d{1,5})?$/.test(host);
}

function buildAllowedOrigins(request: Request): Set<string> {
  const appOrigin = getEnv().APP_URL.replace(/\/$/, "");
  const allowed = new Set<string>([
    ...SECURITY_CONFIG.allowedOrigins,
    appOrigin
  ]);

  // Allow validated same-host Origin matching across local dev, Vercel previews,
  // Vercel production aliases, and custom domains (cross-site requests are already
  // blocked via Sec-Fetch-Site and browsers cannot forge Host cross-origin).
  const isLocal = appOrigin.includes("127.0.0.1") || appOrigin.includes("localhost");
  const forwardedHost = request.headers.get("x-forwarded-host")?.split(",")[0]?.trim();
  const rawHost = request.headers.get("host")?.split(",")[0]?.trim();
  const candidateHosts = [forwardedHost, rawHost].filter(
    (h): h is string => Boolean(h && isSafeHostHeader(h))
  );

  for (const host of candidateHosts) {
    allowed.add(`https://${host}`);
    if (isLocal || host.startsWith("localhost") || host.startsWith("127.0.0.1")) {
      allowed.add(`http://${host}`);
    }
  }

  return allowed;
}

/**
 * Validates Origin (and falls back to Referer) on browser requests to block CSRF.
 * Non-browser callers (e.g. curl/tests without Origin or Referer) remain permitted
 * unless cross-site Fetch Metadata (`Sec-Fetch-Site: cross-site`) is detected.
 */
export function isOriginAllowed(request: Request): boolean {
  const fetchSite = request.headers.get("sec-fetch-site");
  if (fetchSite && fetchSite !== "same-origin" && fetchSite !== "same-site" && fetchSite !== "none") {
    return false;
  }

  const allowed = buildAllowedOrigins(request);
  const origin = request.headers.get("origin");
  if (origin) {
    return allowed.has(origin.replace(/\/$/, ""));
  }

  const referer = request.headers.get("referer");
  if (referer) {
    try {
      const refOrigin = new URL(referer).origin;
      return allowed.has(refOrigin.replace(/\/$/, ""));
    } catch {
      return false;
    }
  }

  return true;
}

export type ReadJsonResult =
  | { readonly ok: true; readonly data: unknown }
  | { readonly ok: false; readonly status: 400 | 413; readonly error: string };

export async function readJsonBodyWithLimit(
  request: Request,
  maxBytes: number
): Promise<ReadJsonResult> {
  const contentLength = request.headers.get("content-length");
  if (contentLength && Number(contentLength) > maxBytes) {
    return {
      ok: false,
      status: 413,
      error: "Ukuran data permintaan terlalu besar."
    };
  }

  let rawBody: string;
  try {
    rawBody = await request.text();
  } catch {
    return {
      ok: false,
      status: 400,
      error: "Body permintaan tidak dapat dibaca."
    };
  }

  if (Buffer.byteLength(rawBody, "utf8") > maxBytes) {
    return {
      ok: false,
      status: 413,
      error: "Ukuran data permintaan melebihi batas."
    };
  }

  try {
    return {
      ok: true,
      data: JSON.parse(rawBody) as unknown
    };
  } catch {
    return {
      ok: false,
      status: 400,
      error: "Format JSON tidak valid."
    };
  }
}

export function isValidRecordId(id: string): boolean {
  return /^[a-zA-Z0-9_-]{3,100}$/.test(id);
}

/**
 * Neutralizes CSV formula injection (Excel/Sheets =, +, -, @, tab, CR)
 * and properly escapes RFC 4180 CSV cells.
 */
export function escapeCsvCell(value: string | number | boolean | null | undefined): string {
  if (value === null || value === undefined) return "";
  let str = String(value);
  if (/^[=+\-@\t\r]/.test(str)) {
    str = `'${str}`;
  }
  if (/[",\r\n]/.test(str)) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
}
