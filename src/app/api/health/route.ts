import { NextResponse } from "next/server";
import { getStorageMode } from "@/config/env";
import { APP_RELEASE_ID } from "@/config/release";

export const dynamic = "force-dynamic";

/**
 * Zero-quota healthcheck & release version endpoint for uptime monitoring and forced client refresh.
 * Deliberately performs 0 Blob/DB reads so monitoring never consumes storage quota.
 */
export async function GET() {
  return NextResponse.json(
    {
      status: "ok",
      service: "nirwana-art-studio",
      releaseId: APP_RELEASE_ID,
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
