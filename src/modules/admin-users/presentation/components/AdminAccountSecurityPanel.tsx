"use client";

import { useState, type FormEvent } from "react";
import {
  ADMIN_ROLE_LABELS,
  VALID_ADMIN_ROLES,
  type AdminRole,
  type PublicAdminUser
} from "@/modules/admin-users/domain/admin-user";
import { AdminSlidePager, useSlidePagination } from "@/shared/components/AdminSlidePager";

interface AdminAccountSecurityPanelProps {
  readonly currentUser: {
    readonly userId: string;
    readonly username: string;
    readonly displayName: string;
    readonly role: AdminRole;
  };
  readonly canManageUsers: boolean;
  readonly initialUsers: readonly PublicAdminUser[];
  readonly onUnauthorized: () => void;
  readonly onToast: (message: string, variant?: "info" | "error") => void;
  readonly onAuditMutated?: () => void;
}

export function AdminAccountSecurityPanel({
  currentUser,
  canManageUsers,
  initialUsers,
  onUnauthorized,
  onToast,
  onAuditMutated
}: AdminAccountSecurityPanelProps) {
  const [users, setUsers] = useState<PublicAdminUser[]>([...initialUsers]);
  const usersPager = useSlidePagination(users, 5);
  const [busyUserId, setBusyUserId] = useState<string | null>(null);

  // Own password form
  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [changingPassword, setChangingPassword] = useState(false);

  // Add new staff user form (SUPER_ADMIN)
  const [newUsername, setNewUsername] = useState("");
  const [newDisplayName, setNewDisplayName] = useState("");
  const [newRole, setNewRole] = useState<AdminRole>("STAFF");
  const [newUserPassword, setNewUserPassword] = useState("");
  const [creatingUser, setCreatingUser] = useState(false);

  const handleChangeOwnPassword = async (e: FormEvent) => {
    e.preventDefault();
    if (newPassword.length < 8) {
      onToast("Password baru minimal 8 karakter.", "error");
      return;
    }
    if (newPassword !== confirmPassword) {
      onToast("Konfirmasi password baru tidak cocok.", "error");
      return;
    }
    setChangingPassword(true);
    try {
      const res = await fetch("/api/admin/auth/change-password", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ currentPassword, newPassword })
      });
      if (res.status === 401) {
        onUnauthorized();
        return;
      }
      const data = (await res.json()) as { ok?: boolean; message?: string; error?: string };
      if (!res.ok || !data.ok) {
        onToast(data.error ?? "Gagal mengganti password.", "error");
        return;
      }
      setCurrentPassword("");
      setNewPassword("");
      setConfirmPassword("");
      onToast(data.message ?? "Password berhasil diperbarui.");
      onAuditMutated?.();
    } catch {
      onToast("Gangguan jaringan saat mengganti password.", "error");
    } finally {
      setChangingPassword(false);
    }
  };

  const handleCreateUser = async (e: FormEvent) => {
    e.preventDefault();
    if (newUsername.trim().length < 3 || newDisplayName.trim().length < 2 || newUserPassword.length < 8) {
      onToast("Lengkapi username (min 3), nama tampilan, dan password (min 8 karakter).", "error");
      return;
    }
    setCreatingUser(true);
    try {
      const res = await fetch("/api/admin/users", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          username: newUsername.trim().toLowerCase(),
          displayName: newDisplayName.trim(),
          role: newRole,
          password: newUserPassword
        })
      });
      if (res.status === 401) {
        onUnauthorized();
        return;
      }
      const data = (await res.json()) as { user?: PublicAdminUser; error?: string };
      if (!res.ok || !data.user) {
        onToast(data.error ?? "Gagal menambah akun pengurus.", "error");
        return;
      }
      setUsers((prev) => [...prev, data.user!]);
      setNewUsername("");
      setNewDisplayName("");
      setNewRole("STAFF");
      setNewUserPassword("");
      onToast(`Akun @${data.user.username} berhasil dibuat.`);
      onAuditMutated?.();
    } catch {
      onToast("Gangguan jaringan saat menambah akun pengurus.", "error");
    } finally {
      setCreatingUser(false);
    }
  };

  const handlePatchUser = async (
    user: PublicAdminUser,
    patch: { role?: AdminRole; active?: boolean; newPassword?: string },
    successMsg: string
  ) => {
    setBusyUserId(user.id);
    try {
      const res = await fetch(`/api/admin/users/${user.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(patch)
      });
      if (res.status === 401) {
        onUnauthorized();
        return;
      }
      const data = (await res.json()) as { user?: PublicAdminUser; error?: string };
      if (!res.ok || !data.user) {
        onToast(data.error ?? "Gagal memperbarui akun pengurus.", "error");
        return;
      }
      setUsers((prev) => prev.map((u) => (u.id === data.user!.id ? data.user! : u)));
      onToast(successMsg);
      onAuditMutated?.();
    } catch {
      onToast("Gangguan jaringan saat memperbarui akun.", "error");
    } finally {
      setBusyUserId(null);
    }
  };

  const handleResetPassword = (user: PublicAdminUser) => {
    const nextPass = window.prompt(
      `Masukkan password baru (minimal 8 karakter) untuk ${user.displayName} (@${user.username}):`
    );
    if (!nextPass) return;
    if (nextPass.length < 8) {
      onToast("Password baru minimal 8 karakter.", "error");
      return;
    }
    void handlePatchUser(
      user,
      { newPassword: nextPass },
      `Password akun @${user.username} berhasil direset.`
    );
  };

  const handleDeleteUser = async (user: PublicAdminUser) => {
    const ok = window.confirm(`Hapus permanen akun pengurus "${user.displayName}" (@${user.username})?`);
    if (!ok) return;
    setBusyUserId(user.id);
    try {
      const res = await fetch(`/api/admin/users/${user.id}`, { method: "DELETE" });
      if (res.status === 401) {
        onUnauthorized();
        return;
      }
      const data = (await res.json()) as { deleted?: boolean; error?: string };
      if (!res.ok || !data.deleted) {
        onToast(data.error ?? "Gagal menghapus akun pengurus.", "error");
        return;
      }
      setUsers((prev) => prev.filter((u) => u.id !== user.id));
      onToast(`Akun @${user.username} berhasil dihapus.`);
      onAuditMutated?.();
    } catch {
      onToast("Gangguan jaringan saat menghapus akun.", "error");
    } finally {
      setBusyUserId(null);
    }
  };

  return (
    <div className="space-y-6">
      {/* 1. Own Profile & Change Password */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-5 rounded-2xl bg-white border border-slate-100 shadow-[0_4px_20px_rgba(15,23,42,0.04)] p-6 space-y-4">
          <p className="text-[11px] font-bold uppercase tracking-[0.16em] text-[#7F101D]">
            SESI AKTIF ANDA
          </p>
          <div>
            <h2 className="text-lg font-extrabold text-[#2D1216]">{currentUser.displayName}</h2>
            <p className="text-xs text-slate-600 mt-0.5">Username: @{currentUser.username}</p>
          </div>
          <span className="inline-flex px-3 py-1 rounded-full text-xs font-bold bg-[#FDF2F3] text-[#7F101D] border border-rose-200">
            {ADMIN_ROLE_LABELS[currentUser.role]}
          </span>
          <ul className="pt-3 border-t border-slate-100 space-y-1.5 text-xs text-slate-600">
            <li>• Super Admin: Akses penuh + kelola akun pengurus</li>
            <li>• Bendahara: Kelola siswa, pembayaran &amp; Buku SPP Bulanan</li>
            <li>• Sekretaris: Kelola pendaftar online, data siswa &amp; lihat log</li>
            <li>• Staf Operasional: Lihat dashboard, daftar siswa &amp; kartu kelas</li>
          </ul>
        </div>

        <form
          onSubmit={handleChangeOwnPassword}
          className="lg:col-span-7 rounded-2xl bg-white border border-slate-100 shadow-[0_4px_20px_rgba(15,23,42,0.04)] p-6 space-y-4"
        >
          <div>
            <h3 className="text-sm font-bold text-[#2D1216]">Ganti Password Akun Saya</h3>
            <p className="text-xs text-slate-600 mt-0.5">
              Password baru langsung tersimpan terenkripsi (scrypt) di cloud.
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
            <div className="sm:col-span-2">
              <label className="block text-xs font-bold text-slate-700 mb-1">
                Password Saat Ini
              </label>
              <input
                type="password"
                required
                autoComplete="current-password"
                value={currentPassword}
                onChange={(e) => setCurrentPassword(e.target.value)}
                className="w-full rounded-xl border border-slate-200 px-3.5 py-2 text-sm focus:border-[#7F101D] focus:outline-none"
              />
            </div>
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">
                Password Baru (min. 8 karakter)
              </label>
              <input
                type="password"
                required
                minLength={8}
                autoComplete="new-password"
                value={newPassword}
                onChange={(e) => setNewPassword(e.target.value)}
                className="w-full rounded-xl border border-slate-200 px-3.5 py-2 text-sm focus:border-[#7F101D] focus:outline-none"
              />
            </div>
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">
                Ulangi Password Baru
              </label>
              <input
                type="password"
                required
                minLength={8}
                autoComplete="new-password"
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                className="w-full rounded-xl border border-slate-200 px-3.5 py-2 text-sm focus:border-[#7F101D] focus:outline-none"
              />
            </div>
          </div>

          <div className="pt-1">
            <button
              type="submit"
              disabled={changingPassword}
              className="rounded-xl bg-[#7F101D] hover:bg-[#5E0A14] disabled:opacity-50 text-white text-xs font-bold px-5 py-2.5 transition-colors"
            >
              {changingPassword ? "Menyimpan..." : "Simpan Password Baru"}
            </button>
          </div>
        </form>
      </div>

      {/* 2. Multi-Account Staff Management (SUPER_ADMIN only) */}
      {canManageUsers && (
        <div className="space-y-4">
          <div className="rounded-2xl bg-white border border-slate-100 shadow-[0_4px_20px_rgba(15,23,42,0.04)] overflow-hidden">
            <div className="px-5 py-4 border-b border-slate-100 flex items-center justify-between gap-3">
              <div>
                <h3 className="text-sm font-bold text-[#2D1216]">
                  Daftar Akun Pengurus ({users.length})
                </h3>
                <p className="text-xs text-slate-600">
                  Setiap pengurus login dengan akun sendiri agar perubahan terekam di Log Aktivitas.
                </p>
              </div>
            </div>

            <div className="max-h-[360px] overflow-y-auto overflow-x-auto overscroll-contain">
              <table className="w-full text-left border-collapse text-xs sm:text-sm min-w-[760px]">
                <thead className="sticky top-0 z-10 bg-white shadow-[0_1px_0_0_rgba(241,245,249,1)]">
                  <tr className="text-slate-600 text-xs">
                    <th className="py-3 pl-5 pr-3 font-semibold">Nama &amp; Username</th>
                    <th className="py-3 px-3 font-semibold">Hak Akses (Role)</th>
                    <th className="py-3 px-3 font-semibold">Status &amp; Login Terakhir</th>
                    <th className="py-3 pl-3 pr-5 font-semibold text-right">Aksi</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {usersPager.pageItems.map((user) => {
                  const isBusy = busyUserId === user.id;
                  const isSelf =
                    user.username.toLowerCase() === currentUser.username.toLowerCase();
                  return (
                    <tr key={user.id} className="hover:bg-slate-50/70 transition-colors">
                      <td className="py-3.5 pl-5 pr-3 align-middle">
                        <p className="font-bold text-[#2D1216]">
                          {user.displayName}{" "}
                          {isSelf && (
                            <span className="text-[10px] font-semibold text-[#7F101D]">(Anda)</span>
                          )}
                        </p>
                        <p className="text-[11px] text-slate-500">@{user.username}</p>
                      </td>
                      <td className="py-3.5 px-3 align-middle">
                        <select
                          aria-label={`Ubah role ${user.username}`}
                          disabled={isBusy}
                          value={user.role}
                          onChange={(e) =>
                            void handlePatchUser(
                              user,
                              { role: e.target.value as AdminRole },
                              `Role @${user.username} diperbarui.`
                            )
                          }
                          className="rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-semibold text-slate-700 focus:border-[#7F101D] focus:outline-none"
                        >
                          {VALID_ADMIN_ROLES.map((r) => (
                            <option key={r} value={r}>
                              {ADMIN_ROLE_LABELS[r]}
                            </option>
                          ))}
                        </select>
                      </td>
                      <td className="py-3.5 px-3 align-middle text-xs">
                        <span
                          className={`inline-flex px-2 py-0.5 rounded-full text-[10px] font-bold border ${
                            user.active
                              ? "bg-emerald-50 text-emerald-700 border-emerald-200"
                              : "bg-slate-100 text-slate-500 border-slate-200"
                          }`}
                        >
                          {user.active ? "Aktif" : "Nonaktif"}
                        </span>
                        <p className="text-[11px] text-slate-500 mt-1">
                          {user.lastLoginAt
                            ? `Terakhir login: ${new Intl.DateTimeFormat("id-ID", {
                                day: "2-digit",
                                month: "short",
                                hour: "2-digit",
                                minute: "2-digit"
                              }).format(new Date(user.lastLoginAt))}`
                            : "Belum pernah login"}
                        </p>
                      </td>
                      <td className="py-3.5 pl-3 pr-5 align-middle text-right whitespace-nowrap">
                        <div className="inline-flex items-center gap-1.5">
                          <button
                            type="button"
                            disabled={isBusy}
                            onClick={() => handleResetPassword(user)}
                            className="px-2.5 py-1 rounded-lg border border-slate-200 text-slate-700 hover:border-[#7F101D] hover:text-[#7F101D] text-[11px] font-semibold"
                          >
                            Reset Pass
                          </button>
                          <button
                            type="button"
                            disabled={isBusy}
                            onClick={() =>
                              void handlePatchUser(
                                user,
                                { active: !user.active },
                                `Akun @${user.username} ${user.active ? "dinonaktifkan" : "diaktifkan"}.`
                              )
                            }
                            className="px-2.5 py-1 rounded-lg border border-slate-200 text-slate-600 hover:bg-slate-100 text-[11px] font-semibold"
                          >
                            {user.active ? "Nonaktifkan" : "Aktifkan"}
                          </button>
                          {!isSelf && (
                            <button
                              type="button"
                              disabled={isBusy}
                              onClick={() => void handleDeleteUser(user)}
                              className="px-2.5 py-1 rounded-lg border border-red-100 text-red-600 hover:bg-red-50 text-[11px] font-semibold"
                            >
                              Hapus
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>
                  );
                })}
                </tbody>
              </table>
            </div>
            <AdminSlidePager
              currentPage={usersPager.currentPage}
              totalPages={usersPager.totalPages}
              totalItems={usersPager.totalItems}
              startNumber={usersPager.startNumber}
              endNumber={usersPager.endNumber}
              itemLabel="akun pengurus"
              onPageChange={usersPager.setPage}
            />
          </div>

          {/* Add New Pengurus Account Form */}
          <form
            onSubmit={handleCreateUser}
            className="rounded-2xl bg-white border border-slate-100 shadow-[0_4px_20px_rgba(15,23,42,0.04)] p-6 space-y-4"
          >
            <h3 className="text-sm font-bold text-[#2D1216]">+ Tambah Akun Pengurus Baru</h3>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
              <input
                type="text"
                required
                placeholder="Username (mis. vivi)"
                value={newUsername}
                onChange={(e) => setNewUsername(e.target.value)}
                className="rounded-xl border border-slate-200 px-3.5 py-2 text-xs sm:text-sm focus:border-[#7F101D] focus:outline-none"
              />
              <input
                type="text"
                required
                placeholder="Nama tampilan (mis. Vivi - Instruktur)"
                value={newDisplayName}
                onChange={(e) => setNewDisplayName(e.target.value)}
                className="rounded-xl border border-slate-200 px-3.5 py-2 text-xs sm:text-sm focus:border-[#7F101D] focus:outline-none"
              />
              <select
                value={newRole}
                onChange={(e) => setNewRole(e.target.value as AdminRole)}
                className="rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs sm:text-sm focus:border-[#7F101D] focus:outline-none"
              >
                {VALID_ADMIN_ROLES.map((r) => (
                  <option key={r} value={r}>
                    {ADMIN_ROLE_LABELS[r]}
                  </option>
                ))}
              </select>
              <input
                type="password"
                required
                minLength={8}
                placeholder="Password awal (min 8)"
                value={newUserPassword}
                onChange={(e) => setNewUserPassword(e.target.value)}
                className="rounded-xl border border-slate-200 px-3.5 py-2 text-xs sm:text-sm focus:border-[#7F101D] focus:outline-none"
              />
            </div>
            <button
              type="submit"
              disabled={creatingUser}
              className="rounded-xl bg-[#7F101D] hover:bg-[#5E0A14] disabled:opacity-50 text-white text-xs font-bold px-5 py-2.5 transition-colors"
            >
              {creatingUser ? "Menambahkan..." : "Buat Akun Pengurus"}
            </button>
          </form>
        </div>
      )}
    </div>
  );
}
