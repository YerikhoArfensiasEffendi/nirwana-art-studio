"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";
import { SITE_CONFIG } from "@/config/site";

export function AdminLoginForm() {
  const router = useRouter();
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setErrorMessage(null);
    setSubmitting(true);

    try {
      const response = await fetch("/api/admin/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ username: username.trim(), password })
      });

      const data = (await response.json()) as { authenticated?: boolean; error?: string };

      if (!response.ok || !data.authenticated) {
        setErrorMessage(data.error ?? "Login gagal. Periksa kembali username dan password.");
        return;
      }

      // Scrub any legacy browser-cached student data before entering fresh server-synced session
      try {
        window.localStorage.removeItem("nasw_admin_students_v1");
      } catch {
        // Ignore storage errors
      }

      router.replace("/admin");
      router.refresh();
    } catch {
      setErrorMessage("Terjadi gangguan jaringan. Silakan coba beberapa saat lagi.");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <main className="min-h-screen w-full grid grid-cols-1 lg:grid-cols-12 bg-slate-50">
      {/* Left Brand Panel */}
      <div
        className="hidden lg:flex lg:col-span-5 flex-col justify-between p-12 text-white relative overflow-hidden"
        style={{
          background:
            "linear-gradient(145deg, #3B040B 0%, #680A16 52%, #7F101D 84%, #9E1A2A 100%)"
        }}
      >
        <div className="relative z-10 flex items-center gap-3.5">
          <img
            src={SITE_CONFIG.logoPath}
            alt={`Logo ${SITE_CONFIG.name}`}
            width={52}
            height={52}
            className="w-13 h-13 object-contain drop-shadow-md"
          />
          <div>
            <p className="text-sm font-extrabold tracking-wide">NIRWANA ART STUDIO</p>
            <p className="text-[11px] font-semibold uppercase tracking-[0.22em] text-[#F5C542]">
              Wonosobo • Portal Internal
            </p>
          </div>
        </div>

        <div className="relative z-10 max-w-md space-y-5">
          <p className="text-xs font-bold uppercase tracking-[0.22em] text-[#F5C542]">
            SISTEM ADMINISTRASI SANGGAR
          </p>
          <h1 className="text-3xl xl:text-4xl font-extrabold leading-tight">
            Panel Khusus Pengurus &amp; Keuangan Siswa.
          </h1>
          <p className="text-sm text-slate-300 leading-relaxed">
            Area ini terpisah sepenuhnya dari halaman landing publik. Seluruh data pendaftar online,
            identitas siswa, status pembayaran, penerima beasiswa, dan rekapitulasi per kelas hanya
            dapat diakses melalui sesi autentikasi admin resmi.
          </p>
          <div className="pt-4 border-t border-white/15 grid grid-cols-2 gap-4 text-xs text-slate-300">
            <div>
              <p className="font-bold text-white">Sesi Terproteksi</p>
              <p className="mt-0.5 text-slate-400">Cookie HttpOnly, CSRF Guard &amp; Rate Limit</p>
            </div>
            <div>
              <p className="font-bold text-white">Terpisah dari Publik</p>
              <p className="mt-0.5 text-slate-400">No-cache &amp; tidak terindeks mesin pencari</p>
            </div>
          </div>
        </div>

        <div className="relative z-10 space-y-1.5 text-xs text-slate-400">
          <p>© 2026 {SITE_CONFIG.name}. Portal Administrasi Internal.</p>
          <p className="text-[11px] text-slate-300/85">
            {SITE_CONFIG.developerCredit.label}:{" "}
            <span className="font-medium text-white/95">
              {SITE_CONFIG.developerCredit.members}
            </span>{" "}
            <span className="text-slate-400">by</span>{" "}
            <span className="font-semibold text-[#F5C542]">
              {SITE_CONFIG.developerCredit.studio}
            </span>
          </p>
        </div>
      </div>

      {/* Right Login Card */}
      <div className="lg:col-span-7 flex flex-col justify-center items-center px-6 py-12 sm:px-10">
        <div className="w-full max-w-md space-y-8">
          {/* Mobile Brand Header */}
          <div className="flex lg:hidden items-center gap-3">
            <img
              src={SITE_CONFIG.logoPath}
              alt={`Logo ${SITE_CONFIG.name}`}
              width={44}
              height={44}
              className="w-11 h-11 object-contain"
            />
            <div>
              <p className="text-sm font-extrabold text-[#5E0A14]">NIRWANA ART STUDIO</p>
              <p className="text-[10px] font-bold uppercase tracking-[0.2em] text-[#7F101D]">
                Portal Admin Internal
              </p>
            </div>
          </div>

          <div>
            <p className="text-xs font-bold uppercase tracking-[0.2em] text-[#8B0000]">
              AUTENTIKASI PENGURUS
            </p>
            <h2 className="mt-1.5 text-2xl sm:text-3xl font-extrabold text-slate-900">
              Masuk ke Dashboard Admin
            </h2>
            <p className="mt-2 text-sm text-slate-600">
              Masukkan kredensial admin sanggar untuk mengelola pendaftar online, data siswa,
              pembayaran, dan beasiswa.
            </p>
          </div>

          <form
            onSubmit={handleSubmit}
            className="rounded-2xl bg-white border border-slate-200 shadow-sm p-6 sm:p-7 space-y-5"
          >
            {errorMessage && (
              <div
                role="alert"
                className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm font-medium text-red-800"
              >
                {errorMessage}
              </div>
            )}

            <div>
              <label htmlFor="admin-username" className="block text-xs font-bold text-slate-700 mb-1.5">
                Username Admin
              </label>
              <input
                id="admin-username"
                name="username"
                type="text"
                autoComplete="username"
                required
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                placeholder="Contoh: waket, dinta, karin, atau damar"
                className="w-full rounded-xl border border-slate-300 px-4 py-2.5 text-sm text-slate-900 focus:border-[#7F101D] focus:outline-none focus:ring-2 focus:ring-[#7F101D]/20"
              />
            </div>

            <div>
              <label htmlFor="admin-password" className="block text-xs font-bold text-slate-700 mb-1.5">
                Password
              </label>
              <div className="relative">
                <input
                  id="admin-password"
                  name="password"
                  type={showPassword ? "text" : "password"}
                  autoComplete="current-password"
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Masukkan password admin"
                  className="w-full rounded-xl border border-slate-300 px-4 py-2.5 pr-16 text-sm text-slate-900 focus:border-[#7F101D] focus:outline-none focus:ring-2 focus:ring-[#7F101D]/20"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((v) => !v)}
                  className="absolute right-1.5 top-1/2 -translate-y-1/2 min-h-[32px] min-w-[44px] px-2.5 rounded-lg text-xs font-bold text-slate-600 hover:text-[#7F101D] hover:bg-slate-100"
                >
                  {showPassword ? "Tutup" : "Lihat"}
                </button>
              </div>
            </div>

            <button
              type="submit"
              disabled={submitting}
              className="w-full rounded-full bg-[#7F101D] hover:bg-[#5E0A14] disabled:opacity-60 text-white font-bold py-3 text-sm transition-colors shadow-sm"
            >
              {submitting ? "Memverifikasi Sesi..." : "Masuk ke Dashboard Admin →"}
            </button>
          </form>

          <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-slate-600">
            <Link
              href="/"
              className="font-semibold text-[#7F101D] hover:text-[#5E0A14] hover:underline"
            >
              ← Kembali ke Website Publik
            </Link>
            <div className="flex items-center gap-3">
              <Link
                href="/kebijakan-aplikasi#keamanan"
                className="font-medium text-slate-600 hover:text-[#7F101D] hover:underline"
              >
                Kebijakan Keamanan
              </Link>
              <span aria-hidden="true" className="text-slate-300">•</span>
              <Link
                href="/privacy"
                className="font-medium text-slate-600 hover:text-[#7F101D] hover:underline"
              >
                Privasi
              </Link>
            </div>
          </div>

          <p className="lg:hidden pt-3 border-t border-slate-200 text-center text-[11px] text-slate-500">
            {SITE_CONFIG.developerCredit.label}:{" "}
            <span className="font-medium text-slate-700">
              {SITE_CONFIG.developerCredit.members}
            </span>{" "}
            by{" "}
            <span className="font-semibold text-[#7F101D]">
              {SITE_CONFIG.developerCredit.studio}
            </span>
          </p>
        </div>
      </div>
    </main>
  );
}
