"use client";

import Link from "next/link";

interface ErrorPageProps {
  readonly error: Error & { digest?: string };
  readonly reset: () => void;
}

export default function ErrorPage({ reset }: ErrorPageProps) {
  return (
    <section className="w-full min-h-[70vh] flex items-center justify-center bg-slate-50 px-6 pt-28 pb-16">
      <div className="max-w-lg text-center space-y-4">
        <p className="text-xs font-bold tracking-[0.2em] uppercase text-[#960E23]">
          Terjadi Gangguan
        </p>
        <h1 className="text-2xl sm:text-3xl font-extrabold text-[#0B3B66]">
          Halaman Gagal Dimuat Sementara
        </h1>
        <p className="text-sm text-slate-600 leading-relaxed">
          Sistem mengalami kendala tak terduga saat memuat halaman ini. Silakan coba muat ulang
          atau kembali ke beranda.
        </p>
        <div className="pt-3 flex flex-wrap justify-center gap-3">
          <button
            type="button"
            onClick={reset}
            className="rounded-full bg-[#960E23] hover:bg-[#0B3B66] text-white px-6 py-2.5 text-sm font-semibold transition-colors"
          >
            Coba Lagi
          </button>
          <Link
            href="/"
            className="rounded-full border border-slate-300 bg-white hover:bg-slate-100 text-slate-800 px-6 py-2.5 text-sm font-semibold transition-colors"
          >
            Ke Beranda
          </Link>
        </div>
      </div>
    </section>
  );
}
