import { NextResponse } from "next/server";
import { buildAdminCookieOptions } from "@/infrastructure/security/admin-auth";

export const dynamic = "force-dynamic";

export async function POST() {
  const response = NextResponse.json({ authenticated: false }, { status: 200 });
  response.cookies.set({
    ...buildAdminCookieOptions(0),
    value: ""
  });
  return response;
}
