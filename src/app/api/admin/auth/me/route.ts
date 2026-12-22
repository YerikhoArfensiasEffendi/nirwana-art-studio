import { NextResponse } from "next/server";
import { getAdminSession } from "@/infrastructure/security/admin-auth";

export const dynamic = "force-dynamic";

export async function GET() {
  const session = await getAdminSession();
  if (!session) {
    return NextResponse.json({ authenticated: false }, { status: 401 });
  }
  return NextResponse.json(
    {
      authenticated: true,
      username: session.username,
      role: session.role
    },
    { status: 200 }
  );
}
