"use client";

interface GlobalErrorProps {
  readonly error: Error & { digest?: string };
  readonly reset: () => void;
}

export default function GlobalError({ reset }: GlobalErrorProps) {
  return (
    <html lang="id">
      <body className="min-h-screen flex items-center justify-center bg-slate-50 p-6 text-slate-900 font-sans">
        <div className="max-w-md text-center space-y-4">
          <h1 className="text-2xl font-extrabold text-[#0E3A5D]">
            Terjadi Kesalahan Aplikasi
          </h1>
          <p className="text-sm text-slate-600">
            Silakan muat ulang halaman. Jika kendala berlanjut, hubungi Admin Nirwana Art Studio
            Wonosobo.
          </p>
          <button
            type="button"
            onClick={reset}
            className="rounded-full bg-[#0E3A5D] text-white px-6 py-2.5 text-sm font-semibold"
          >
            Muat Ulang
          </button>
        </div>
      </body>
    </html>
  );
}
