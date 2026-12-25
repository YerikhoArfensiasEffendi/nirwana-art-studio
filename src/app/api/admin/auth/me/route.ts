import {
  getAdminSession,
  getSessionDisplayName,
  getSessionRole
} from "@/infrastructure/security/admin-auth";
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
      userId: session.userId ?? "env-super-admin",
      username: session.username,
      displayName: getSessionDisplayName(session),
      role: getSessionRole(session),
      exp: session.exp
    },
    { status: 200 }
  );
}
