import { NextResponse } from "next/server";
import { getStorageMode } from "@/config/env";

export const dynamic = "force-dynamic";

/**
 * Zero-quota healthcheck endpoint for external uptime monitoring (e.g., UptimeRobot).
 * Deliberately performs 0 Blob/DB reads so monitoring never consumes storage quota.
 */
export async function GET() {
  return NextResponse.json(
    {
      status: "ok",
      service: "nirwana-art-studio",
      storage: getStorageMode(),
      region: process.env.VERCEL_REGION ?? "local",
      timestamp: new Date().toISOString()
    },
    {
      status: 200,
      headers: {
        "Cache-Control": "no-store, max-age=0"
      }
    }
  );
}
