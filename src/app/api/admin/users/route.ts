import { z } from "zod";
import {
  getAdminSession,
  getSessionDisplayName,
  getSessionRole,
  hashAdminPassword
} from "@/infrastructure/security/admin-auth";
import {
  isOriginAllowed,
  noStoreJson,
  readJsonBodyWithLimit
} from "@/infrastructure/security/request-guard";
import {
  canManageUsers,
  toPublicAdminUser,
  VALID_ADMIN_ROLES
} from "@/modules/admin-users/domain/admin-user";
import { createAdminUserRepository } from "@/modules/admin-users/infrastructure/admin-user-repository";
import { recordAuditEvent } from "@/modules/audit/infrastructure/audit-log-repository";

export const dynamic = "force-dynamic";

const createUserSchema = z.object({
  username: z
    .string()
    .trim()
    .min(3, "Username minimal 3 karakter.")
    .max(32, "Username maksimal 32 karakter.")
    .regex(/^[a-z0-9._-]+$/i, "Username hanya boleh huruf, angka, titik, garis bawah, atau strip."),
  displayName: z
    .string()
    .trim()
    .min(2, "Nama tampilan minimal 2 karakter.")
    .max(80, "Nama tampilan maksimal 80 karakter."),
  role: z.enum(VALID_ADMIN_ROLES as unknown as [string, ...string[]]),
  password: z
    .string()
    .min(8, "Password minimal 8 karakter.")
    .max(128, "Password maksimal 128 karakter.")
});

export async function GET() {
  const session = await getAdminSession();
  if (!session) {
    return noStoreJson({ error: "Akses ditolak. Login admin diperlukan." }, { status: 401 });
  }
  if (!canManageUsers(getSessionRole(session))) {
    return noStoreJson(
      { error: "Hanya Super Admin (Pimpinan) yang dapat mengelola akun pengurus." },
      { status: 403 }
    );
  }

  try {
    const repo = createAdminUserRepository();
    const users = await repo.listAll();
    return noStoreJson({ users: users.map(toPublicAdminUser) }, { status: 200 });
  } catch (error) {
    console.error(
      "[GET /api/admin/users] Failed:",
      error instanceof Error ? error.message : "unknown"
    );
    return noStoreJson({ error: "Gagal memuat daftar akun pengurus." }, { status: 500 });
  }
}

export async function POST(request: Request) {
  if (!isOriginAllowed(request)) {
    return noStoreJson({ error: "Origin permintaan tidak diizinkan." }, { status: 403 });
  }

  const session = await getAdminSession();
  if (!session) {
    return noStoreJson({ error: "Akses ditolak. Login admin diperlukan." }, { status: 401 });
  }
  if (!canManageUsers(getSessionRole(session))) {
    return noStoreJson(
      { error: "Hanya Super Admin (Pimpinan) yang dapat menambah akun pengurus." },
      { status: 403 }
    );
  }

  const bodyResult = await readJsonBodyWithLimit(request, 4096);
  if (!bodyResult.ok) {
    return noStoreJson({ error: bodyResult.error }, { status: bodyResult.status });
  }

  const parsed = createUserSchema.safeParse(bodyResult.data);
  if (!parsed.success) {
    const msg = parsed.error.issues[0]?.message ?? "Data akun pengurus tidak valid.";
    return noStoreJson({ error: msg }, { status: 400 });
  }

  try {
    const repo = createAdminUserRepository();
    const existing = await repo.findByUsername(parsed.data.username);
    if (existing) {
      return noStoreJson({ error: "Username tersebut sudah digunakan." }, { status: 409 });
    }

    const created = await repo.create({
      username: parsed.data.username.toLowerCase(),
      displayName: parsed.data.displayName,
      role: parsed.data.role as (typeof VALID_ADMIN_ROLES)[number],
      passwordHash: hashAdminPassword(parsed.data.password),
      active: true
    });

    await recordAuditEvent({
      actorUsername: session.username,
      actorDisplayName: getSessionDisplayName(session),
      actorRole: getSessionRole(session),
      action: "USER_CREATE",
      entityType: "admin_user",
      entityId: created.id,
      summary: `Menambahkan akun pengurus ${created.displayName} (@${created.username}) dengan role ${created.role}.`
    });

    return noStoreJson({ user: toPublicAdminUser(created) }, { status: 201 });
  } catch (error) {
    console.error(
      "[POST /api/admin/users] Failed:",
      error instanceof Error ? error.message : "unknown"
    );
    return noStoreJson({ error: "Gagal membuat akun pengurus baru." }, { status: 500 });
  }
}
