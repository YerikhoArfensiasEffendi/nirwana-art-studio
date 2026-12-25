"use client";

import { useMemo, useState } from "react";
import type { AuditLogRecord } from "@/modules/audit/domain/audit-log";

interface AuditLogPanelProps {
  readonly logs: readonly AuditLogRecord[];
  readonly refreshing: boolean;
  readonly onRefresh: () => void;
}

const ACTION_BADGE_MAP: Record<string, { label: string; className: string }> = {
  SPP_RECORD: { label: "SPP Bulanan", className: "bg-emerald-50 text-emerald-700 border-emerald-200" },
  PAYMENT_UPDATE: { label: "Pembayaran", className: "bg-emerald-50 text-emerald-700 border-emerald-200" },
  STUDENT_CREATE: { label: "Tambah Siswa", className: "bg-sky-50 text-sky-700 border-sky-200" },
  STUDENT_UPDATE: { label: "Edit Siswa", className: "bg-sky-50 text-sky-700 border-sky-200" },
  STUDENT_DELETE: { label: "Hapus Siswa", className: "bg-red-50 text-red-700 border-red-200" },
  REG_ENROLL: { label: "Terima Siswa", className: "bg-purple-50 text-purple-700 border-purple-200" },
  REG_STATUS: { label: "Status Daftar", className: "bg-amber-50 text-amber-800 border-amber-200" },
  REG_DELETE: { label: "Hapus Daftar", className: "bg-red-50 text-red-700 border-red-200" },
  USER_CREATE: { label: "Tambah Akun", className: "bg-indigo-50 text-indigo-700 border-indigo-200" },
  USER_UPDATE: { label: "Edit Akun", className: "bg-indigo-50 text-indigo-700 border-indigo-200" },
  USER_DELETE: { label: "Hapus Akun", className: "bg-red-50 text-red-700 border-red-200" },
  PASSWORD_CHANGE: { label: "Ganti Password", className: "bg-amber-50 text-amber-800 border-amber-200" },
  EMAIL_RECIPIENT_CREATE: { label: "Tambah Email", className: "bg-teal-50 text-teal-700 border-teal-200" },
  EMAIL_RECIPIENT_UPDATE: { label: "Edit Email", className: "bg-teal-50 text-teal-700 border-teal-200" },
  EMAIL_RECIPIENT_DELETE: { label: "Hapus Email", className: "bg-red-50 text-red-700 border-red-200" },
  EMAIL_TEST: { label: "Tes Email", className: "bg-emerald-50 text-emerald-700 border-emerald-200" },
  LOGIN: { label: "Login", className: "bg-slate-100 text-slate-700 border-slate-200" },
  LOGOUT: { label: "Logout", className: "bg-slate-100 text-slate-600 border-slate-200" }
};

function formatTimestampWib(iso: string): string {
  const dt = new Date(iso);
  if (Number.isNaN(dt.getTime())) return iso;
  return new Intl.DateTimeFormat("id-ID", {
    day: "2-digit",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit"
  }).format(dt);
}

export function AuditLogPanel({ logs, refreshing, onRefresh }: AuditLogPanelProps) {
  const [category, setCategory] = useState<"ALL" | "FINANCE" | "STUDENTS" | "USERS">("ALL");

  const filtered = useMemo(() => {
    return logs.filter((log) => {
      if (category === "FINANCE") {
        return log.action === "SPP_RECORD" || log.action === "PAYMENT_UPDATE";
      }
      if (category === "STUDENTS") {
        return (
          log.action === "STUDENT_CREATE" ||
          log.action === "STUDENT_UPDATE" ||
          log.action === "STUDENT_DELETE" ||
          log.action === "REG_ENROLL" ||
          log.action === "REG_STATUS" ||
          log.action === "REG_DELETE"
        );
      }
      if (category === "USERS") {
        return (
          log.action === "LOGIN" ||
          log.action === "LOGOUT" ||
          log.action === "USER_CREATE" ||
          log.action === "USER_UPDATE" ||
          log.action === "USER_DELETE" ||
          log.action === "PASSWORD_CHANGE"
        );
      }
      return true;
    });
  }, [logs, category]);

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2">
          {(
            [
              ["ALL", "Semua Aktivitas"],
              ["FINANCE", "Pembayaran & SPP"],
              ["STUDENTS", "Siswa & Pendaftar"],
              ["USERS", "Akun & Login"]
            ] as const
          ).map(([id, label]) => (
            <button
              key={id}
              type="button"
              onClick={() => setCategory(id)}
              className={`px-3 py-1.5 rounded-lg text-xs font-bold border transition-colors ${
                category === id
                  ? "bg-[#7F101D] text-white border-[#7F101D]"
                  : "bg-white text-slate-600 border-slate-200 hover:border-rose-200"
              }`}
            >
              {label}
            </button>
          ))}
        </div>

        <button
          type="button"
          disabled={refreshing}
          onClick={onRefresh}
          className="rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 hover:border-[#7F101D] hover:text-[#7F101D] disabled:opacity-50"
        >
          {refreshing ? "Memuat..." : "Muat Ulang Log"}
        </button>
      </div>

      <div className="rounded-2xl bg-white border border-slate-100 shadow-[0_4px_20px_rgba(15,23,42,0.04)] overflow-x-auto">
        <table className="w-full text-left border-collapse text-xs sm:text-sm min-w-[740px]">
          <thead>
            <tr className="text-slate-600 border-b border-slate-100 text-xs">
              <th className="py-3.5 pl-5 pr-3 font-semibold">Waktu</th>
              <th className="py-3.5 px-3 font-semibold">Pengurus</th>
              <th className="py-3.5 px-3 font-semibold">Aksi</th>
              <th className="py-3.5 pl-3 pr-5 font-semibold">Ringkasan Perubahan</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {filtered.length === 0 ? (
              <tr>
                <td colSpan={4} className="py-12 px-6 text-center text-sm text-slate-600">
                  Belum ada catatan aktivitas untuk kategori ini.
                </td>
              </tr>
            ) : (
              filtered.map((log) => {
                const badge = ACTION_BADGE_MAP[log.action] ?? {
                  label: log.action,
                  className: "bg-slate-100 text-slate-700 border-slate-200"
                };
                return (
                  <tr key={log.id} className="hover:bg-slate-50/70 transition-colors">
                    <td className="py-3.5 pl-5 pr-3 align-top whitespace-nowrap text-xs text-slate-600 tabular-nums">
                      {formatTimestampWib(log.createdAt)}
                    </td>
                    <td className="py-3.5 px-3 align-top whitespace-nowrap">
                      <p className="font-bold text-[#2D1216] text-xs">{log.actorDisplayName}</p>
                      <p className="text-[11px] text-slate-500">
                        @{log.actorUsername} • {log.actorRole}
                      </p>
                    </td>
                    <td className="py-3.5 px-3 align-top whitespace-nowrap">
                      <span
                        className={`inline-flex px-2.5 py-0.5 rounded-full text-[10px] font-bold border ${badge.className}`}
                      >
                        {badge.label}
                      </span>
                    </td>
                    <td className="py-3.5 pl-3 pr-5 align-top text-xs text-slate-700 leading-relaxed">
                      {log.summary}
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
