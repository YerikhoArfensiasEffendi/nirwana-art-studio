export type AdminRole = "SUPER_ADMIN" | "TREASURER" | "SECRETARY" | "STAFF";

export const VALID_ADMIN_ROLES: readonly AdminRole[] = [
  "SUPER_ADMIN",
  "TREASURER",
  "SECRETARY",
  "STAFF"
] as const;

export const ADMIN_ROLE_LABELS: Record<AdminRole, string> = {
  SUPER_ADMIN: "Super Admin (Pimpinan)",
  TREASURER: "Bendahara (Keuangan & SPP)",
  SECRETARY: "Sekretaris (Administrasi)",
  STAFF: "Staf Operasional"
};

export interface AdminUserRecord {
  readonly id: string;
  readonly username: string;
  readonly displayName: string;
  readonly role: AdminRole;
  readonly passwordHash: string;
  readonly active: boolean;
  readonly lastLoginAt: string | null;
  readonly createdAt: string;
  readonly updatedAt: string;
}

export interface PublicAdminUser {
  readonly id: string;
  readonly username: string;
  readonly displayName: string;
  readonly role: AdminRole;
  readonly active: boolean;
  readonly lastLoginAt: string | null;
  readonly createdAt: string;
  readonly updatedAt: string;
}

export interface CreateAdminUserData {
  readonly username: string;
  readonly displayName: string;
  readonly role: AdminRole;
  readonly passwordHash: string;
  readonly active?: boolean;
}

export interface UpdateAdminUserData {
  readonly displayName?: string;
  readonly role?: AdminRole;
  readonly passwordHash?: string;
  readonly active?: boolean;
  readonly lastLoginAt?: string | null;
}

export interface AdminUserRepository {
  listAll(): Promise<AdminUserRecord[]>;
  findById(id: string): Promise<AdminUserRecord | null>;
  findByUsername(username: string): Promise<AdminUserRecord | null>;
  create(data: CreateAdminUserData): Promise<AdminUserRecord>;
  update(id: string, data: UpdateAdminUserData): Promise<AdminUserRecord | null>;
  remove(id: string): Promise<boolean>;
}

export function toPublicAdminUser(user: AdminUserRecord): PublicAdminUser {
  return {
    id: user.id,
    username: user.username,
    displayName: user.displayName,
    role: user.role,
    active: user.active,
    lastLoginAt: user.lastLoginAt,
    createdAt: user.createdAt,
    updatedAt: user.updatedAt
  };
}

export function normalizeAdminRole(raw: unknown): AdminRole {
  if (
    raw === "SUPER_ADMIN" ||
    raw === "TREASURER" ||
    raw === "SECRETARY" ||
    raw === "STAFF"
  ) {
    return raw;
  }
  // Legacy single-admin token role "admin" maps to SUPER_ADMIN
  if (raw === "admin") return "SUPER_ADMIN";
  return "STAFF";
}

export function canManageUsers(role: AdminRole): boolean {
  return role === "SUPER_ADMIN";
}

export function canManageFinance(role: AdminRole): boolean {
  return role === "SUPER_ADMIN" || role === "TREASURER";
}

export function canManageStudents(role: AdminRole): boolean {
  return role === "SUPER_ADMIN" || role === "TREASURER" || role === "SECRETARY";
}

export function canDeleteRecords(role: AdminRole): boolean {
  return role === "SUPER_ADMIN" || role === "TREASURER";
}

export function canViewAudit(role: AdminRole): boolean {
  return role === "SUPER_ADMIN" || role === "TREASURER" || role === "SECRETARY";
}

export function canManageEmailRecipients(role: AdminRole): boolean {
  return role === "SUPER_ADMIN" || role === "TREASURER" || role === "SECRETARY";
}
