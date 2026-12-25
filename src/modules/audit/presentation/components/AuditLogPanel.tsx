"use client";

import { useMemo, useState } from "react";
import type { AuditLogRecord } from "@/modules/audit/domain/audit-log";
import { AdminSlidePager, useSlidePagination } from "@/shared/components/AdminSlidePager";

interface AuditLogPanelProps {
  readonly logs: readonly AuditLogRecord[];
  readonly refreshing: boolean;
  readonly onRefresh: () => void;
}

type LogCategory = "ALL" | "FINANCE" | "STUDENTS" | "SYSTEM";

const ACTION_META_MAP: Record<
  string,
  { readonly label: string; readonly dotClass: string; readonly textClass: string }
> = {
  SPP_RECORD: { label: "SPP Bulanan", dotClass: "bg-emerald-500", textClass: "text-emerald-700" },
  PAYMENT_UPDATE: { label: "Pembayaran", dotClass: "bg-emerald-500", textClass: "text-emerald-700" },
  STUDENT_CREATE: { label: "Tambah Siswa", dotClass: "bg-sky-500", textClass: "text-sky-700" },
  STUDENT_UPDATE: { label: "Edit Siswa", dotClass: "bg-sky-500", textClass: "text-sky-700" },
  STUDENT_DELETE: { label: "Hapus Siswa", dotClass: "bg-rose-500", textClass: "text-rose-700" },
  REG_ENROLL: { label: "Terima Siswa", dotClass: "bg-purple-500", textClass: "text-purple-700" },
  REG_STATUS: { label: "Status Daftar", dotClass: "bg-amber-500", textClass: "text-amber-700" },
  REG_DELETE: { label: "Hapus Daftar", dotClass: "bg-rose-500", textClass: "text-rose-700" },
  USER_CREATE: { label: "Tambah Akun", dotClass: "bg-indigo-500", textClass: "text-indigo-700" },
  USER_UPDATE: { label: "Edit Akun", dotClass: "bg-indigo-500", textClass: "text-indigo-700" },
  USER_DELETE: { label: "Hapus Akun", dotClass: "bg-rose-500", textClass: "text-rose-700" },
  PASSWORD_CHANGE: { label: "Ganti Password", dotClass: "bg-amber-500", textClass: "text-amber-700" },
  EMAIL_RECIPIENT_CREATE: { label: "Tambah Email", dotClass: "bg-teal-500", textClass: "text-teal-700" },
  EMAIL_RECIPIENT_UPDATE: { label: "Edit Email", dotClass: "bg-teal-500", textClass: "text-teal-700" },
  EMAIL_RECIPIENT_DELETE: { label: "Hapus Email", dotClass: "bg-rose-500", textClass: "text-rose-700" },
  EMAIL_TEST: { label: "Tes Email", dotClass: "bg-emerald-500", textClass: "text-emerald-700" },
  LOGIN: { label: "Login", dotClass: "bg-slate-400", textClass: "text-slate-600" },
  LOGOUT: { label: "Logout", dotClass: "bg-slate-300", textClass: "text-slate-500" }
};

function matchesCategory(log: AuditLogRecord, category: LogCategory): boolean {
  if (category === "ALL") return true;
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
  return (
    log.action === "LOGIN" ||
    log.action === "LOGOUT" ||
    log.action === "USER_CREATE" ||
    log.action === "USER_UPDATE" ||
    log.action === "USER_DELETE" ||
    log.action === "PASSWORD_CHANGE" ||
    log.action === "EMAIL_RECIPIENT_CREATE" ||
    log.action === "EMAIL_RECIPIENT_UPDATE" ||
    log.action === "EMAIL_RECIPIENT_DELETE" ||
    log.action === "EMAIL_TEST"
  );
}

function formatCompactWib(iso: string): string {
  const dt = new Date(iso);
  if (Number.isNaN(dt.getTime())) return iso;
  return new Intl.DateTimeFormat("id-ID", {
    timeZone: "Asia/Jakarta",
    day: "2-digit",
    month: "short",
    hour: "2-digit",
    minute: "2-digit",
    hour12: false
  }).format(dt);
}

function formatFullWib(iso: string): string {
  const dt = new Date(iso);
  if (Number.isNaN(dt.getTime())) return iso;
  return `${new Intl.DateTimeFormat("id-ID", {
    timeZone: "Asia/Jakarta",
    day: "2-digit",
    month: "long",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
    hour12: false
  }).format(dt)} WIB`;
}

export function AuditLogPanel({ logs, refreshing, onRefresh }: AuditLogPanelProps) {
  const [category, setCategory] = useState<LogCategory>("ALL");
  const [query, setQuery] = useState("");

  const categoryCounts = useMemo(() => {
    let finance = 0;
    let students = 0;
    let system = 0;
    for (const log of logs) {
      if (matchesCategory(log, "FINANCE")) finance++;
      else if (matchesCategory(log, "STUDENTS")) students++;
      else system++;
    }
    return { ALL: logs.length, FINANCE: finance, STUDENTS: students, SYSTEM: system };
  }, [logs]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return logs.filter((log) => {
      if (!matchesCategory(log, category)) return false;
      if (!q) return true;
      const label = ACTION_META_MAP[log.action]?.label ?? log.action;
      return (
        log.summary.toLowerCase().includes(q) ||
        log.actorDisplayName.toLowerCase().includes(q) ||
        log.actorUsername.toLowerCase().includes(q) ||
        label.toLowerCase().includes(q)
      );
    });
  }, [logs, category, query]);

  const logsPager = useSlidePagination(filtered, 8);

  return (
    <div className="rounded-2xl bg-white border border-slate-100 shadow-[0_4px_20px_rgba(15,23,42,0.04)] overflow-hidden">
      {/* Compact Header & Filter Strip */}
      <div className="px-4 py-3 border-b border-slate-100 bg-slate-50/70 flex flex-wrap items-center justify-between gap-2.5">
        <div className="flex flex-wrap items-center gap-1.5">
          {(
            [
              ["ALL", "Semua"],
              ["FINANCE", "Keuangan"],
              ["STUDENTS", "Siswa"],
              ["SYSTEM", "Akun & Sistem"]
            ] as const
          ).map(([id, label]) => {
            const active = category === id;
            return (
              <button
                key={id}
                type="button"
                onClick={() => setCategory(id)}
                className={`px-2.5 py-1 rounded-lg text-[11px] font-bold transition-colors ${
                  active
                    ? "bg-[#7F101D] text-white"
                    : "bg-white text-slate-600 border border-slate-200 hover:border-rose-200 hover:text-[#7F101D]"
                }`}
              >
                {label}
                <span className={`ml-1 tabular-nums ${active ? "text-rose-200" : "text-slate-400"}`}>
                  {categoryCounts[id]}
                </span>
              </button>
            );
          })}
        </div>

        <div className="flex items-center gap-2 w-full sm:w-auto">
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Filter aktivitas atau pengurus..."
            aria-label="Filter log aktivitas"
            className="flex-1 sm:w-52 rounded-lg border border-slate-200 bg-white px-2.5 py-1 text-xs text-slate-700 placeholder:text-slate-400 focus:outline-none focus:border-[#7F101D]"
          />
          <button
            type="button"
            disabled={refreshing}
            onClick={onRefresh}
            className="shrink-0 rounded-lg border border-slate-200 bg-white px-2.5 py-1 text-[11px] font-semibold text-slate-700 hover:border-[#7F101D] hover:text-[#7F101D] disabled:opacity-50 transition-colors"
          >
            {refreshing ? "Memuat..." : "Muat Ulang"}
          </button>
        </div>
      </div>

      {/* Scrollable Compact Activity Feed (Fixed Height + Slide Pagination) */}
      <div
        role="log"
        aria-label="Daftar riwayat aktivitas pengurus"
        className="max-h-[420px] overflow-y-auto overscroll-contain divide-y divide-slate-100"
      >
        {logsPager.pageItems.length === 0 ? (
          <div className="py-10 px-6 text-center text-xs text-slate-500">
            Belum ada catatan aktivitas untuk filter ini.
          </div>
        ) : (
          logsPager.pageItems.map((log) => {
            const meta = ACTION_META_MAP[log.action] ?? {
              label: log.action,
              dotClass: "bg-slate-400",
              textClass: "text-slate-600"
            };
            return (
              <div
                key={log.id}
                className="px-4 py-2.5 hover:bg-slate-50/85 transition-colors flex items-start gap-2.5"
              >
                <span
                  aria-hidden="true"
                  className={`mt-1.5 w-2 h-2 rounded-full shrink-0 ${meta.dotClass}`}
                />
                <div className="flex-1 min-w-0">
                  <p className="text-xs text-slate-800 leading-snug break-words">
                    <span className={`font-bold mr-1.5 ${meta.textClass}`}>
                      {meta.label}
                    </span>
                    <span>{log.summary}</span>
                  </p>
                  <p className="mt-0.5 text-[11px] text-slate-500 truncate">
                    <span className="font-semibold text-slate-600">
                      {log.actorDisplayName}
                    </span>
                    <span className="mx-1 text-slate-300">•</span>
                    <span>@{log.actorUsername}</span>
                    <span className="mx-1 text-slate-300">•</span>
                    <span>{log.actorRole}</span>
                  </p>
                </div>
                <time
                  dateTime={log.createdAt}
                  title={formatFullWib(log.createdAt)}
                  className="shrink-0 text-[11px] text-slate-400 tabular-nums whitespace-nowrap pt-0.5"
                >
                  {formatCompactWib(log.createdAt)}
                </time>
              </div>
            );
          })
        )}
      </div>

      {/* Slide Pagination Footer */}
      <AdminSlidePager
        currentPage={logsPager.currentPage}
        totalPages={logsPager.totalPages}
        totalItems={logsPager.totalItems}
        startNumber={logsPager.startNumber}
        endNumber={logsPager.endNumber}
        itemLabel="aktivitas"
        onPageChange={logsPager.setPage}
      />
    </div>
  );
}
