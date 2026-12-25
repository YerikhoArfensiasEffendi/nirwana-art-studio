"use client";

import { useState, type FormEvent } from "react";
import {
  NOTIFICATION_CATEGORY_DESCRIPTIONS,
  NOTIFICATION_CATEGORY_LABELS,
  VALID_NOTIFICATION_CATEGORIES,
  type EmailRecipientRecord,
  type NotificationCategory
} from "@/modules/notifications/domain/email-recipient";

interface EmailRecipientsPanelProps {
  readonly initialRecipients: readonly EmailRecipientRecord[];
  readonly providerStatus: {
    readonly configured: boolean;
    readonly provider: "smtp" | "resend" | "none";
    readonly senderEmail: string | null;
  };
  readonly canManage: boolean;
  readonly onUnauthorized: () => void;
  readonly onToast: (message: string, variant?: "info" | "error") => void;
  readonly onAuditMutated?: () => void;
}

const QUICK_ROLE_PRESETS = [
  "Pimpinan / Penanggung Jawab",
  "Sekretaris / Pendaftaran",
  "Bendahara / Keuangan & SPP",
  "Admin Operasional"
] as const;

export function EmailRecipientsPanel({
  initialRecipients,
  providerStatus,
  canManage,
  onUnauthorized,
  onToast,
  onAuditMutated
}: EmailRecipientsPanelProps) {
  const [recipients, setRecipients] = useState<EmailRecipientRecord[]>([
    ...initialRecipients
  ]);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [name, setName] = useState("");
  const [roleLabel, setRoleLabel] = useState("Sekretaris / Pendaftaran");
  const [email, setEmail] = useState("");
  const [categories, setCategories] = useState<NotificationCategory[]>([
    "NEW_REGISTRATION",
    "ENROLLMENT_ACCEPTED"
  ]);
  const [submitting, setSubmitting] = useState(false);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [testingEmail, setTestingEmail] = useState<string | null>(null);

  const resetForm = () => {
    setEditingId(null);
    setName("");
    setRoleLabel("Sekretaris / Pendaftaran");
    setEmail("");
    setCategories(["NEW_REGISTRATION", "ENROLLMENT_ACCEPTED"]);
  };

  const startEdit = (item: EmailRecipientRecord) => {
    setEditingId(item.id);
    setName(item.name);
    setRoleLabel(item.roleLabel);
    setEmail(item.email);
    setCategories([...item.categories]);
  };

  const toggleCategory = (cat: NotificationCategory) => {
    setCategories((prev) =>
      prev.includes(cat) ? prev.filter((c) => c !== cat) : [...prev, cat]
    );
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (!canManage) return;
    if (categories.length === 0) {
      onToast("Pilih minimal 1 tugas notifikasi email.", "error");
      return;
    }

    setSubmitting(true);
    try {
      const endpoint = editingId
        ? `/api/admin/email-recipients/${editingId}`
        : "/api/admin/email-recipients";
      const method = editingId ? "PATCH" : "POST";

      const res = await fetch(endpoint, {
        method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: name.trim(),
          roleLabel: roleLabel.trim(),
          email: email.trim(),
          categories
        })
      });
      if (res.status === 401) {
        onUnauthorized();
        return;
      }
      const data = (await res.json()) as {
        recipient?: EmailRecipientRecord;
        error?: string;
      };
      if (!res.ok || !data.recipient) {
        onToast(data.error ?? "Gagal menyimpan email penerima.", "error");
        return;
      }

      const saved = data.recipient;
      if (editingId) {
        setRecipients((prev) => prev.map((r) => (r.id === saved.id ? saved : r)));
        onToast(`Penerima ${saved.name} (${saved.email}) berhasil diperbarui.`);
      } else {
        setRecipients((prev) => [...prev, saved]);
        onToast(`Penerima ${saved.name} (${saved.email}) berhasil ditambahkan.`);
      }
      resetForm();
      onAuditMutated?.();
    } catch {
      onToast("Gangguan jaringan saat menyimpan penerima email.", "error");
    } finally {
      setSubmitting(false);
    }
  };

  const handleToggleActive = async (item: EmailRecipientRecord) => {
    setBusyId(item.id);
    try {
      const res = await fetch(`/api/admin/email-recipients/${item.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ active: !item.active })
      });
      if (res.status === 401) {
        onUnauthorized();
        return;
      }
      const data = (await res.json()) as {
        recipient?: EmailRecipientRecord;
        error?: string;
      };
      if (!res.ok || !data.recipient) {
        onToast(data.error ?? "Gagal mengubah status penerima.", "error");
        return;
      }
      setRecipients((prev) =>
        prev.map((r) => (r.id === item.id ? data.recipient! : r))
      );
      onToast(
        `${item.name} sekarang ${data.recipient.active ? "Aktif" : "Nonaktif"}.`
      );
      onAuditMutated?.();
    } catch {
      onToast("Gangguan jaringan saat mengubah status penerima.", "error");
    } finally {
      setBusyId(null);
    }
  };

  const handleDelete = async (item: EmailRecipientRecord) => {
    const confirmed = window.confirm(
      `Hapus "${item.name}" (${item.email}) dari daftar penerima email notifikasi?`
    );
    if (!confirmed) return;

    setBusyId(item.id);
    try {
      const res = await fetch(`/api/admin/email-recipients/${item.id}`, {
        method: "DELETE"
      });
      if (res.status === 401) {
        onUnauthorized();
        return;
      }
      const data = (await res.json()) as { deleted?: boolean; error?: string };
      if (!res.ok || !data.deleted) {
        onToast(data.error ?? "Gagal menghapus penerima email.", "error");
        return;
      }
      setRecipients((prev) => prev.filter((r) => r.id !== item.id));
      if (editingId === item.id) resetForm();
      onToast(`Penerima ${item.name} telah dihapus.`);
      onAuditMutated?.();
    } catch {
      onToast("Gangguan jaringan saat menghapus penerima.", "error");
    } finally {
      setBusyId(null);
    }
  };

  const handleSendTest = async (singleEmail?: string) => {
    const tag = singleEmail ?? "__ALL__";
    setTestingEmail(tag);
    try {
      const res = await fetch("/api/admin/email-recipients/test", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(singleEmail ? { email: singleEmail } : {})
      });
      if (res.status === 401) {
        onUnauthorized();
        return;
      }
      const data = (await res.json()) as {
        sent?: boolean;
        count?: number;
        error?: string;
      };
      if (!res.ok || !data.sent) {
        onToast(data.error ?? "Gagal mengirim email uji coba.", "error");
        return;
      }
      onToast(
        singleEmail
          ? `Email uji coba berhasil dikirim ke ${singleEmail}.`
          : `Email uji coba berhasil dikirim ke ${data.count ?? 0} penerima aktif.`
      );
      onAuditMutated?.();
    } catch {
      onToast("Gangguan jaringan saat mengirim email uji coba.", "error");
    } finally {
      setTestingEmail(null);
    }
  };

  const activeCount = recipients.filter((r) => r.active).length;

  return (
    <div className="space-y-6">
      {/* Provider Status Header */}
      <div className="rounded-2xl bg-white border border-slate-100 shadow-[0_4px_20px_rgba(15,23,42,0.04)] p-5 flex flex-wrap items-center justify-between gap-4">
        <div className="space-y-1">
          <div className="flex flex-wrap items-center gap-2">
            <span
              className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-[11px] font-bold border ${
                providerStatus.configured
                  ? "bg-emerald-50 text-emerald-700 border-emerald-200"
                  : "bg-amber-50 text-amber-800 border-amber-200"
              }`}
            >
              <span
                aria-hidden="true"
                className={`w-1.5 h-1.5 rounded-full ${
                  providerStatus.configured ? "bg-emerald-500" : "bg-amber-500"
                }`}
              />
              {providerStatus.configured
                ? providerStatus.provider === "smtp"
                  ? "Gmail SMTP Aktif"
                  : "Resend API Aktif"
                : "Email Server Belum Dikonfigurasi"}
            </span>
            {providerStatus.senderEmail && (
              <span className="text-xs font-mono text-slate-600">
                Pengirim: {providerStatus.senderEmail}
              </span>
            )}
          </div>
          <h2 className="text-base sm:text-lg font-extrabold text-[#2D1216]">
            Daftar Email Admin Penerima Notifikasi ({activeCount} Aktif)
          </h2>
          <p className="text-xs text-slate-600">
            Atur, ubah, atau tambah alamat email pengurus yang menerima notifikasi otomatis sesuai
            tugasnya. Balasan otomatis (auto-reply) ke pendaftar tetap terkirim otomatis.
          </p>
        </div>

        {canManage && providerStatus.configured && activeCount > 0 && (
          <button
            type="button"
            disabled={testingEmail !== null}
            onClick={() => void handleSendTest()}
            className="rounded-xl bg-[#7F101D] hover:bg-[#5E0A14] disabled:opacity-50 text-white text-xs font-bold px-4 py-2.5 transition-colors shadow-sm"
          >
            {testingEmail === "__ALL__"
              ? "Mengirim Tes..."
              : `Kirim Email Tes (${activeCount} Aktif)`}
          </button>
        )}
      </div>

      {/* Add / Edit Recipient Form */}
      {canManage ? (
        <form
          onSubmit={handleSubmit}
          className="rounded-2xl bg-white border border-slate-100 shadow-[0_4px_20px_rgba(15,23,42,0.04)] p-5 space-y-4"
        >
          <div className="flex items-center justify-between gap-2">
            <div>
              <h3 className="text-sm font-extrabold text-[#2D1216]">
                {editingId
                  ? "Edit Penerima Email Notifikasi"
                  : "+ Tambah Email Penerima Baru"}
              </h3>
              <p className="text-xs text-slate-500 mt-0.5">
                Tentukan nama pengurus, tugasnya, dan jenis notifikasi yang ingin diterima.
              </p>
            </div>
            {editingId && (
              <button
                type="button"
                onClick={resetForm}
                className="text-xs font-semibold text-slate-600 hover:text-[#7F101D] underline"
              >
                Batal Edit
              </button>
            )}
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5">
            <div>
              <label
                htmlFor="rcpt-name"
                className="block text-xs font-bold text-slate-700 mb-1"
              >
                Nama Pengurus / Penerima <span className="text-[#7F101D]">*</span>
              </label>
              <input
                id="rcpt-name"
                type="text"
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Contoh: Dinta (Bendahara)"
                className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm text-slate-900 focus:border-[#7F101D] focus:outline-none"
              />
            </div>

            <div>
              <label
                htmlFor="rcpt-role"
                className="block text-xs font-bold text-slate-700 mb-1"
              >
                Tugas / Jabatan <span className="text-[#7F101D]">*</span>
              </label>
              <input
                id="rcpt-role"
                type="text"
                required
                list="nasw-role-presets"
                value={roleLabel}
                onChange={(e) => setRoleLabel(e.target.value)}
                placeholder="Contoh: Bendahara / Sekretaris"
                className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm text-slate-900 focus:border-[#7F101D] focus:outline-none"
              />
              <datalist id="nasw-role-presets">
                {QUICK_ROLE_PRESETS.map((preset) => (
                  <option key={preset} value={preset} />
                ))}
              </datalist>
            </div>

            <div>
              <label
                htmlFor="rcpt-email"
                className="block text-xs font-bold text-slate-700 mb-1"
              >
                Alamat Email Penerima <span className="text-[#7F101D]">*</span>
              </label>
              <input
                id="rcpt-email"
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="nama@gmail.com"
                className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm text-slate-900 focus:border-[#7F101D] focus:outline-none"
              />
            </div>
          </div>

          <div className="space-y-2">
            <p className="text-xs font-bold text-slate-700">
              Tugas Notifikasi yang Diterima <span className="text-[#7F101D]">*</span>
            </p>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-2.5">
              {VALID_NOTIFICATION_CATEGORIES.map((cat) => {
                const checked = categories.includes(cat);
                return (
                  <label
                    key={cat}
                    className={`flex items-start gap-2.5 rounded-xl border p-3 cursor-pointer transition-colors ${
                      checked
                        ? "border-[#7F101D] bg-[#FDF2F3]/70"
                        : "border-slate-200 hover:bg-slate-50"
                    }`}
                  >
                    <input
                      type="checkbox"
                      checked={checked}
                      onChange={() => toggleCategory(cat)}
                      className="mt-0.5 h-4 w-4 accent-[#7F101D] shrink-0"
                    />
                    <span className="text-xs leading-snug">
                      <span className="font-bold text-slate-900 block">
                        {NOTIFICATION_CATEGORY_LABELS[cat]}
                      </span>
                      <span className="text-[11px] text-slate-600 block mt-0.5">
                        {NOTIFICATION_CATEGORY_DESCRIPTIONS[cat]}
                      </span>
                    </span>
                  </label>
                );
              })}
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-end gap-2 pt-1">
            {editingId && (
              <button
                type="button"
                onClick={resetForm}
                className="rounded-xl border border-slate-200 px-4 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50"
              >
                Batal
              </button>
            )}
            <button
              type="submit"
              disabled={submitting}
              className="rounded-xl bg-[#7F101D] hover:bg-[#5E0A14] disabled:opacity-50 text-white text-xs font-bold px-5 py-2.5 transition-colors shadow-sm"
            >
              {submitting
                ? "Menyimpan..."
                : editingId
                  ? "Simpan Perubahan Penerima"
                  : "+ Simpan Email Penerima"}
            </button>
          </div>
        </form>
      ) : (
        <div className="rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-xs text-amber-900">
          Mode Baca: hanya Pimpinan, Sekretaris, dan Bendahara yang dapat menambah atau mengubah
          daftar email penerima.
        </div>
      )}

      {/* Recipients List */}
      <div className="rounded-2xl bg-white border border-slate-100 shadow-[0_4px_20px_rgba(15,23,42,0.04)] overflow-x-auto">
        <table className="w-full text-left border-collapse text-xs sm:text-sm min-w-[760px]">
          <thead>
            <tr className="text-slate-600 border-b border-slate-100 text-xs">
              <th className="py-3.5 pl-5 pr-3 font-semibold">Penerima &amp; Tugas</th>
              <th className="py-3.5 px-3 font-semibold">Email</th>
              <th className="py-3.5 px-3 font-semibold">Notifikasi Diterima</th>
              <th className="py-3.5 px-3 font-semibold">Status</th>
              <th className="py-3.5 pl-3 pr-5 font-semibold text-right">Aksi</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {recipients.length === 0 ? (
              <tr>
                <td colSpan={5} className="py-10 px-6 text-center text-xs text-slate-500">
                  Belum ada email penerima terdaftar. Tambahkan email admin di formulir di atas.
                </td>
              </tr>
            ) : (
              recipients.map((item) => {
                const isBusy = busyId === item.id;
                const isTesting = testingEmail === item.email;
                return (
                  <tr key={item.id} className="hover:bg-slate-50/70 transition-colors">
                    <td className="py-3.5 pl-5 pr-3 align-top">
                      <p className="font-bold text-[#2D1216]">{item.name}</p>
                      <p className="text-[11px] text-slate-600 mt-0.5">{item.roleLabel}</p>
                    </td>
                    <td className="py-3.5 px-3 align-top font-mono text-xs text-slate-800">
                      {item.email}
                    </td>
                    <td className="py-3.5 px-3 align-top">
                      <div className="flex flex-wrap gap-1.5">
                        {item.categories.map((cat) => (
                          <span
                            key={cat}
                            className="inline-flex px-2 py-0.5 rounded-full text-[10px] font-bold bg-[#FDF2F3] text-[#7F101D] border border-rose-200"
                          >
                            {NOTIFICATION_CATEGORY_LABELS[cat]}
                          </span>
                        ))}
                      </div>
                    </td>
                    <td className="py-3.5 px-3 align-top whitespace-nowrap">
                      <span
                        className={`inline-flex px-2.5 py-0.5 rounded-full text-[11px] font-bold border ${
                          item.active
                            ? "bg-emerald-50 text-emerald-700 border-emerald-200"
                            : "bg-slate-100 text-slate-500 border-slate-200"
                        }`}
                      >
                        {item.active ? "Aktif" : "Nonaktif"}
                      </span>
                    </td>
                    <td className="py-3.5 pl-3 pr-5 align-top text-right whitespace-nowrap">
                      <div className="inline-flex items-center gap-1.5">
                        {canManage && providerStatus.configured && (
                          <button
                            type="button"
                            disabled={testingEmail !== null}
                            onClick={() => void handleSendTest(item.email)}
                            className="px-2.5 py-1 rounded-lg bg-emerald-600 hover:bg-emerald-700 disabled:opacity-40 text-white text-[11px] font-bold transition-colors"
                          >
                            {isTesting ? "Mengirim..." : "Tes"}
                          </button>
                        )}
                        {canManage && (
                          <>
                            <button
                              type="button"
                              disabled={isBusy}
                              onClick={() => startEdit(item)}
                              className="px-2.5 py-1 rounded-lg border border-slate-200 text-slate-700 hover:border-[#7F101D] hover:text-[#7F101D] text-[11px] font-semibold"
                            >
                              Edit
                            </button>
                            <button
                              type="button"
                              disabled={isBusy}
                              onClick={() => void handleToggleActive(item)}
                              className="px-2.5 py-1 rounded-lg border border-slate-200 text-slate-600 hover:bg-slate-100 text-[11px] font-semibold"
                            >
                              {item.active ? "Nonaktifkan" : "Aktifkan"}
                            </button>
                            <button
                              type="button"
                              disabled={isBusy}
                              onClick={() => void handleDelete(item)}
                              className="px-2 py-1 rounded-lg border border-red-100 text-red-600 hover:bg-red-50 text-[11px] font-semibold"
                            >
                              Hapus
                            </button>
                          </>
                        )}
                      </div>
                    </td>
                  </tr>
                );
              })
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
