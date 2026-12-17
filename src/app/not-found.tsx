import Link from "next/link";

export default function NotFound() {
  return (
    <section className="w-full min-h-[70vh] flex items-center justify-center bg-slate-50 px-6 pt-28 pb-16">
      <div className="max-w-lg text-center space-y-4">
        <p className="text-xs font-bold tracking-[0.2em] uppercase text-[#8B0000]">404</p>
        <h1 className="text-3xl sm:text-4xl font-extrabold text-[#0E3A5D]">
          Halaman Tidak Ditemukan
        </h1>
        <p className="text-sm text-slate-600 leading-relaxed">
          Maaf, halaman program, agenda, atau informasi yang Anda cari tidak tersedia atau telah
          dipindahkan.
        </p>
        <div className="pt-3 flex flex-wrap justify-center gap-3">
          <Link
            href="/"
            className="rounded-full bg-[#0E3A5D] hover:bg-[#8B0000] text-white px-6 py-2.5 text-sm font-semibold transition-colors"
          >
            Kembali ke Beranda
          </Link>
          <Link
            href="/programs"
            className="rounded-full border border-slate-300 bg-white hover:bg-slate-100 text-slate-800 px-6 py-2.5 text-sm font-semibold transition-colors"
          >
            Lihat Program Kelas
          </Link>
        </div>
      </div>
    </section>
  );
}
