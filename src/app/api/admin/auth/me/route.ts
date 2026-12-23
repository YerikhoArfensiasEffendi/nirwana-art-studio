import { getAdminSession } from "@/infrastructure/security/admin-auth";
import { noStoreJson } from "@/infrastructure/security/request-guard";

export const dynamic = "force-dynamic";

export async function GET() {
  const session = await getAdminSession();
  if (!session) {
    return noStoreJson({ authenticated: false }, { status: 401 });
  }
  return noStoreJson(
    {
      authenticated: true,
      username: session.username,
      role: session.role,
      exp: session.exp
    },
    { status: 200 }
  );
}
