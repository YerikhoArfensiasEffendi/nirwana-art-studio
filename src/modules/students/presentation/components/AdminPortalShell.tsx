"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, type ReactNode } from "react";
import { SITE_CONFIG } from "@/config/site";

interface AdminPortalShellProps {
  readonly username: string;
  readonly children: ReactNode;
}

export function AdminPortalShell({ username, children }: AdminPortalShellProps) {
  const router = useRouter();
  const [loggingOut, setLoggingOut] = useState(false);

  const handleLogout = async () => {
    setLoggingOut(true);
    try {
      await fetch("/api/admin/auth/logout", { method: "POST" });
    } finally {
      router.replace("/admin/login");
      router.refresh();
    }
  };

  return (
    <div className="min-h-screen flex flex-col bg-slate-50">
      {/* Standalone Admin Portal Header (Completely Separate from Public Landing Header) */}
      <header className="sticky top-0 z-40 h-16 w-full bg-[#0B2D4A] text-white border-b border-white/10 shadow-sm">
        <div className="w-full max-w-[1280px] h-full mx-auto px-4 sm:px-6 lg:px-8 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3 min-w-0">
            <img
              src={SITE_CONFIG.logoPath}
              alt={`Logo ${SITE_CONFIG.name}`}
              width={36}
              height={36}
              className="h-9 w-9 object-contain shrink-0"
            />
            <div className="leading-tight min-w-0">
              <p className="text-sm font-extrabold tracking-wide truncate">
                PORTAL ADMIN • NIRWANA
              </p>
              <p className="text-[10px] font-semibold uppercase tracking-[0.18em] text-[#F5C542] truncate">
                Manajemen Siswa, Payment &amp; Kelas
              </p>
            </div>
          </div>

          <div className="flex items-center gap-3 shrink-0">
            <span className="hidden sm:inline-flex items-center gap-2 rounded-full bg-white/10 border border-white/15 px-3 py-1 text-xs font-semibold text-slate-100">
              <span className="w-2 h-2 rounded-full bg-emerald-400" aria-hidden="true" />
              <span>Admin: {username}</span>
            </span>

            <Link
              href="/"
              target="_blank"
              rel="noopener noreferrer"
              className="hidden md:inline-flex items-center gap-1.5 rounded-full border border-white/25 hover:bg-white/10 px-3.5 py-1.5 text-xs font-semibold text-white transition-colors"
            >
              <span>Website Publik</span>
              <span aria-hidden="true">↗</span>
            </Link>

            <button
              type="button"
              onClick={() => void handleLogout()}
              disabled={loggingOut}
              className="inline-flex items-center gap-1.5 rounded-full bg-[#8B0000] hover:bg-[#A81822] disabled:opacity-60 px-4 py-1.5 text-xs font-bold text-white transition-colors"
            >
              <span>{loggingOut ? "Keluar..." : "Keluar"}</span>
            </button>
          </div>
        </div>
      </header>

      <main className="flex-1 w-full">{children}</main>

      <footer className="w-full bg-white border-t border-slate-200 py-4">
        <div className="w-full max-w-[1280px] mx-auto px-4 sm:px-6 lg:px-8 flex flex-col sm:flex-row items-center justify-between gap-2 text-xs text-slate-500">
          <p>Portal Internal {SITE_CONFIG.name} • Data terlindungi sesi admin.</p>
          <Link href="/" className="font-semibold text-[#0E3A5D] hover:underline">
            Buka Halaman Publik ↗
          </Link>
        </div>
      </footer>
    </div>
  );
}
