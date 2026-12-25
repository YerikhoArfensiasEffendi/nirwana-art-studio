import { cookies } from "next/headers";
import {
  ADMIN_SESSION_COOKIE,
  buildAdminCookieOptions,
  getAdminSession,
  getSessionDisplayName,
  getSessionRole,
  revokeAdminSessionToken
} from "@/infrastructure/security/admin-auth";
import { isOriginAllowed, noStoreJson } from "@/infrastructure/security/request-guard";
import { recordAuditEvent } from "@/modules/audit/infrastructure/audit-log-repository";

export const dynamic = "force-dynamic";

export async function POST(request: Request) {
  if (!isOriginAllowed(request)) {
    return noStoreJson(
      { error: "Origin permintaan tidak diizinkan." },
      { status: 403 }
    );
  }

  const session = await getAdminSession();
  const cookieStore = await cookies();
  const currentToken = cookieStore.get(ADMIN_SESSION_COOKIE)?.value;
  if (currentToken) {
    revokeAdminSessionToken(currentToken);
  }

  if (session) {
    await recordAuditEvent({
      actorUsername: session.username,
      actorDisplayName: getSessionDisplayName(session),
      actorRole: getSessionRole(session),
      action: "LOGOUT",
      entityType: "session",
      entityId: session.userId ?? null,
      summary: `${getSessionDisplayName(session)} keluar dari Portal Admin.`
    });
  }

  const response = noStoreJson({ authenticated: false }, { status: 200 });
  response.cookies.set({
    ...buildAdminCookieOptions(0, request),
    value: ""
  });
  return response;
}
