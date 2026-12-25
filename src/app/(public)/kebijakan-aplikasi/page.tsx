import type { Metadata } from "next";
import Link from "next/link";
import { SITE_CONFIG } from "@/config/site";
import { PageBanner } from "@/shared/components/PageBanner";
import { PolicyNavTabs } from "@/shared/components/PolicyNavTabs";

export const metadata: Metadata = {
  title: "Pusat Kebijakan Aplikasi, Cookie & Keamanan",
  description:
    "Pusat kebijakan aplikasi Nirwana Art Studio Wonosobo: ringkasan kebijakan privasi, syarat dan ketentuan, kebijakan biaya SPP, transparansi cookie, keamanan portal admin, dan pelaporan insiden."
};

export default function AppPoliciesPage() {
  return (
    <div className="w-full bg-white">
      <PageBanner
        eyebrow="TATA KELOLA & KEPATUHAN APLIKASI"
        title="Pusat Kebijakan Aplikasi & Keamanan Sistem"
        subtitle="Transparansi tata kelola data, cookie, keamanan portal internal pengurus, serta panduan seluruh dokumen kebijakan resmi Nirwana Art Studio Wonosobo."
        breadcrumbLabel="Pusat Kebijakan"
      />

      <PolicyNavTabs />

      <section className="w-full py-12 sm:py-16 bg-white">
        <div className="w-full max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 space-y-12 text-sm sm:text-base text-slate-700 leading-relaxed">
          {/* Quick Directory of All Policy Documents */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <Link
              href="/privacy"
              className="group rounded-2xl border border-slate-200 hover:border-[#960E23] p-5 bg-white shadow-xs hover:shadow-md transition-all flex flex-col justify-between gap-3"
            >
              <div>
                <p className="text-[11px] font-bold uppercase tracking-wider text-[#960E23]">
                  Dokumen 01
                </p>
                <h2 className="mt-1 text-base font-extrabold text-[#0B3B66] group-hover:text-[#960E23] transition-colors">
                  Kebijakan Privasi
                </h2>
                <p className="mt-1.5 text-xs text-slate-600 leading-relaxed">
                  Pengumpulan data pendaftaran, perlindungan data anak di bawah 18 tahun, masa
                  simpan, dan hak penghapusan data sesuai UU PDP.
                </p>
              </div>
              <span className="text-xs font-bold text-[#960E23]">Baca selengkapnya →</span>
            </Link>

            <Link
              href="/terms"
              className="group rounded-2xl border border-slate-200 hover:border-[#960E23] p-5 bg-white shadow-xs hover:shadow-md transition-all flex flex-col justify-between gap-3"
            >
              <div>
                <p className="text-[11px] font-bold uppercase tracking-wider text-[#0B3B66]">
                  Dokumen 02
                </p>
                <h2 className="mt-1 text-base font-extrabold text-[#0B3B66] group-hover:text-[#960E23] transition-colors">
                  Syarat &amp; Ketentuan
                </h2>
                <p className="mt-1.5 text-xs text-slate-600 leading-relaxed">
                  Aturan penggunaan situs, tata tertib latihan, sewa kostum dan layanan komersial
                  sanggar, serta hak cipta dokumentasi.
                </p>
              </div>
              <span className="text-xs font-bold text-[#960E23]">Baca selengkapnya →</span>
            </Link>

            <Link
              href="/kebijakan-pembayaran"
              className="group rounded-2xl border border-slate-200 hover:border-[#960E23] p-5 bg-white shadow-xs hover:shadow-md transition-all flex flex-col justify-between gap-3"
            >
              <div>
                <p className="text-[11px] font-bold uppercase tracking-wider text-[#960E23]">
                  Dokumen 03
                </p>
                <h2 className="mt-1 text-base font-extrabold text-[#0B3B66] group-hover:text-[#960E23] transition-colors">
                  Kebijakan Biaya &amp; SPP
                </h2>
                <p className="mt-1.5 text-xs text-slate-600 leading-relaxed">
                  Pemisahan tagihan awal dan SPP bulanan, jatuh tempo tanggal 10, cuti latihan,
                  beasiswa, seragam, serta kuitansi digital.
                </p>
              </div>
              <span className="text-xs font-bold text-[#960E23]">Baca selengkapnya →</span>
            </Link>
          </div>

          {/* 1. Cookie & Browser Storage Transparency */}
          <article id="cookie" className="space-y-4">
            <h2 className="text-lg sm:text-xl font-bold text-[#0B3B66]">
              1. Kebijakan Cookie &amp; Penyimpanan Peramban
            </h2>
            <p>
              Aplikasi web Nirwana Art Studio Wonosobo dirancang hemat jejak dan bebas pelacak iklan.
              Berikut daftar lengkap penyimpanan peramban yang digunakan:
            </p>
            <div className="overflow-x-auto rounded-xl border border-slate-200">
              <table className="w-full text-left border-collapse text-xs sm:text-sm min-w-[540px]">
                <thead>
                  <tr className="bg-slate-100 text-slate-800 border-b border-slate-200">
                    <th className="py-3 px-4 font-bold">Nama</th>
                    <th className="py-3 px-4 font-bold">Jenis</th>
                    <th className="py-3 px-4 font-bold">Fungsi &amp; Masa Berlaku</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  <tr>
                    <td className="py-3 px-4 font-mono text-xs text-slate-900">
                      nasw_admin_session
                    </td>
                    <td className="py-3 px-4 text-slate-700">Cookie Esensial (HttpOnly)</td>
                    <td className="py-3 px-4 text-slate-600">
                      Hanya dipasang saat pengurus login ke <code>/admin</code> untuk menjaga sesi
                      terautentikasi (bertanda tangan HMAC-SHA256, tidak dapat dibaca JavaScript).
                    </td>
                  </tr>
                  <tr>
                    <td className="py-3 px-4 font-mono text-xs text-slate-900">
                      nasw_ambient_audio_pref
                    </td>
                    <td className="py-3 px-4 text-slate-700">Session Storage</td>
                    <td className="py-3 px-4 text-slate-600">
                      Menyimpan pilihan nyala/bisu musik latar selama tab terbuka; terhapus otomatis
                      saat tab ditutup.
                    </td>
                  </tr>
                  <tr>
                    <td className="py-3 px-4 font-mono text-xs text-slate-900">
                      Cookie Iklan / Pixel
                    </td>
                    <td className="py-3 px-4 text-emerald-700 font-semibold">Tidak Ada</td>
                    <td className="py-3 px-4 text-slate-600">
                      Kami tidak memasang cookie periklanan maupun pelacak perilaku lintas situs.
                    </td>
                  </tr>
                </tbody>
              </table>
            </div>
          </article>

          {/* 2. Security & Internal Admin Portal Policy */}
          <article id="keamanan" className="space-y-3">
            <h2 className="text-lg sm:text-xl font-bold text-[#0B3B66]">
              2. Kebijakan Keamanan Sistem &amp; Portal Admin Internal
            </h2>
            <ul className="list-disc pl-5 space-y-2">
              <li>
                <strong>Kontrol Akses Berbasis Peran (RBAC):</strong> Portal internal{" "}
                <code>/admin</code> hanya diperuntukkan bagi pengurus resmi Nirwana Art Studio
                Wonosobo sesuai pembagian peran (Pimpinan, Bendahara, Sekretaris, dan Staff).
              </li>
              <li>
                <strong>Kerahasiaan Akun Pengurus:</strong> Setiap pengurus wajib menjaga kerahasiaan
                kata sandi masing-masing, mengganti kata sandi secara berkala, dan dilarang
                membagikan akses akun kepada pihak di luar kepengurusan.
              </li>
              <li>
                <strong>Jejak Audit Permanen:</strong> Setiap aktivitas login, perubahan data siswa,
                pencatatan pembayaran SPP, konversi pendaftar, dan pengelolaan akun terekam otomatis
                dalam Log Aktivitas untuk kepentingan akuntabilitas sanggar.
              </li>
              <li>
                <strong>Perlindungan Infrastruktur:</strong> Seluruh lalu lintas dilindungi HTTPS
                (TLS), header keamanan HTTP (CSP, anti-clickjacking, anti-MIME sniffing), proteksi
                CSRF lintas asal, serta pembatasan laju permintaan pada endpoint publik dan login.
              </li>
            </ul>
          </article>

          {/* 3. Accessibility & Service Availability */}
          <article id="aksesibilitas" className="space-y-3">
            <h2 className="text-lg sm:text-xl font-bold text-[#0B3B66]">
              3. Kebijakan Aksesibilitas &amp; Ketersediaan Layanan
            </h2>
            <p>
              Website dirancang ramah diakses di perangkat seluler, tablet, maupun komputer desktop,
              mendukung navigasi papan ketik, kontras teks yang jelas, serta menghormati pengaturan
              gerakan rendah (<code>prefers-reduced-motion</code>). Pemeliharaan sistem berkala dapat
              dilakukan sewaktu-waktu untuk menjaga stabilitas dan keamanan data.
            </p>
          </article>

          {/* 4. Incident Reporting & Official Contact */}
          <article id="pelaporan" className="space-y-3">
            <h2 className="text-lg sm:text-xl font-bold text-[#0B3B66]">
              4. Pelaporan Masalah Teknis, Koreksi Data &amp; Kontak Pengurus
            </h2>
            <p>
              Jika Anda menemukan kendala teknis pada aplikasi, dugaan penyalahgunaan data, atau
              membutuhkan penjelasan mengenai kebijakan sanggar, silakan hubungi pengurus resmi kami:
            </p>
            <div className="rounded-xl border border-slate-200 bg-slate-50 p-5 grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs sm:text-sm">
              <div>
                <p className="font-bold text-[#0B3B66]">Pimpinan &amp; Penanggung Jawab</p>
                <p className="mt-1 text-slate-800">{SITE_CONFIG.contacts.admin1.name}</p>
                <a
                  href={SITE_CONFIG.contacts.admin1.waHref}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="mt-1 inline-block font-semibold text-[#960E23] hover:underline"
                >
                  WhatsApp: {SITE_CONFIG.contacts.admin1.phoneDisplay} ↗
                </a>
              </div>
              <div>
                <p className="font-bold text-[#0B3B66]">Bendahara &amp; Administrasi Siswa</p>
                <p className="mt-1 text-slate-800">{SITE_CONFIG.contacts.admin2.name}</p>
                <a
                  href={SITE_CONFIG.contacts.admin2.waHref}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="mt-1 inline-block font-semibold text-[#960E23] hover:underline"
                >
                  WhatsApp: {SITE_CONFIG.contacts.admin2.phoneDisplay} ↗
                </a>
              </div>
              <div className="sm:col-span-2 pt-3 border-t border-slate-200 flex flex-wrap items-center justify-between gap-1 text-xs text-slate-600">
                <span className="font-semibold text-slate-700">
                  {SITE_CONFIG.developerCredit.label}
                </span>
                <span>
                  {SITE_CONFIG.developerCredit.members} by{" "}
                  <strong className="text-[#960E23]">{SITE_CONFIG.developerCredit.studio}</strong>
                </span>
              </div>
            </div>
          </article>
        </div>
      </section>
    </div>
  );
}
