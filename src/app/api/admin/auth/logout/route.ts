import { cookies } from "next/headers";
import {
  ADMIN_SESSION_COOKIE,
  buildAdminCookieOptions,
  revokeAdminSessionToken
} from "@/infrastructure/security/admin-auth";
import { isOriginAllowed, noStoreJson } from "@/infrastructure/security/request-guard";

export const dynamic = "force-dynamic";

export async function POST(request: Request) {
  if (!isOriginAllowed(request)) {
    return noStoreJson(
      { error: "Origin permintaan tidak diizinkan." },
      { status: 403 }
    );
  }

  const cookieStore = await cookies();
  const currentToken = cookieStore.get(ADMIN_SESSION_COOKIE)?.value;
  if (currentToken) {
    revokeAdminSessionToken(currentToken);
  }

  const response = noStoreJson({ authenticated: false }, { status: 200 });
  response.cookies.set({
    ...buildAdminCookieOptions(0, request),
    value: ""
  });
  return response;
}
