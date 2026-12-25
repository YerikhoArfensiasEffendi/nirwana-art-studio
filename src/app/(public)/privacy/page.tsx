import type { Metadata } from "next";
import Link from "next/link";
import { SITE_CONFIG } from "@/config/site";
import { PageBanner } from "@/shared/components/PageBanner";
import { PolicyNavTabs } from "@/shared/components/PolicyNavTabs";

export const metadata: Metadata = {
  title: "Kebijakan Privasi & Perlindungan Data Pribadi",
  description:
    "Kebijakan privasi resmi Nirwana Art Studio Wonosobo terkait pengumpulan, pemrosesan, keamanan, persetujuan wali anak di bawah 18 tahun, cookie, serta hak subjek data sesuai UU PDP."
};

export default function PrivacyPage() {
  return (
    <div className="w-full bg-white">
      <PageBanner
        eyebrow="KEBIJAKAN PRIVASI"
        title="Kebijakan Privasi & Perlindungan Data Pribadi"
        subtitle={`Versi ${SITE_CONFIG.consentVersion} • Berlaku bagi pengunjung situs, pendaftar siswa baru, orang tua/wali, serta pengguna layanan Nirwana Art Studio Wonosobo.`}
        breadcrumbLabel="Kebijakan Privasi"
      />

      <PolicyNavTabs />

      <section className="w-full py-12 sm:py-16 bg-white">
        <div className="w-full max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 space-y-10 text-sm sm:text-base text-slate-700 leading-relaxed">
          <div className="rounded-2xl border border-slate-200 bg-slate-50 p-5 sm:p-6 space-y-2 text-xs sm:text-sm">
            <p className="font-bold text-[#0B3B66]">Pengendali Data Pribadi</p>
            <p>
              <strong>{SITE_CONFIG.name}</strong> (disahkan Disparbud Kabupaten Wonosobo Nomor
              400.6.1/094/2026). Sekretariat: {SITE_CONFIG.locations.secretariat.address}.
              Training Center: {SITE_CONFIG.locations.trainingCenter.name},{" "}
              {SITE_CONFIG.locations.trainingCenter.address}.
            </p>
            <p className="text-slate-600">
              Kebijakan ini disusun selaras dengan prinsip perlindungan data pribadi di Indonesia
              (UU No. 27 Tahun 2022 tentang Pelindungan Data Pribadi / UU PDP).
            </p>
          </div>

          <article className="space-y-3">
            <h2 className="text-lg sm:text-xl font-bold text-[#0B3B66]">
              1. Data Pribadi yang Kami Kumpulkan
            </h2>
            <p>
              Kami menerapkan prinsip minimisasi data dan hanya mengumpulkan informasi yang benar-benar
              diperlukan untuk administrasi pendidikan seni dan layanan sanggar:
            </p>
            <ul className="list-disc pl-5 space-y-2">
              <li>
                <strong>Data Pendaftaran Siswa Baru:</strong> nama lengkap peserta, alamat email,
                nomor WhatsApp/telepon, usia, pilihan jenjang kelas, catatan tambahan, serta cap
                waktu dan versi persetujuan privasi.
              </li>
              <li>
                <strong>Data Orang Tua / Wali (khusus peserta di bawah 18 tahun):</strong> nama
                orang tua atau wali dan pernyataan persetujuan pendaftaran.
              </li>
              <li>
                <strong>Data Administrasi Siswa Aktif:</strong> kode siswa, tanggal masuk, asal
                sekolah/instansi, alamat singkat, ukuran dan status seragam, status keaktifan,
                informasi keringanan/beasiswa, serta riwayat pembayaran pendaftaran dan SPP bulanan
                beserta nomor kuitansi.
              </li>
              <li>
                <strong>Data Teknis &amp; Keamanan Minimal:</strong> alamat IP secara sementara di
                memori server untuk pembatasan laju permintaan (rate-limiting anti-spam) serta
                validasi keamanan asal permintaan (CSRF protection).
              </li>
            </ul>
          </article>

          <article className="space-y-3">
            <h2 className="text-lg sm:text-xl font-bold text-[#0B3B66]">
              2. Tujuan Pemrosesan Data
            </h2>
            <p>Data pribadi digunakan secara terbatas untuk keperluan resmi berikut:</p>
            <ul className="list-disc pl-5 space-y-2">
              <li>Menentukan penempatan jenjang kelas tari (Ngrayung hingga Nikelwarti serta Kelas Kunthi).</li>
              <li>Mengonfirmasi pendaftaran, jadwal latihan perdana, serta mengirim email pemberitahuan resmi atau komunikasi WhatsApp dari pengurus sanggar.</li>
              <li>Mencatat kehadiran administrasi, status seragam, tagihan awal, buku SPP bulanan, dan menerbitkan kuitansi pembayaran resmi.</li>
              <li>Menjaga keamanan sistem dari pengiriman spam otomatis atau akses tidak sah.</li>
            </ul>
            <p>
              Nirwana Art Studio Wonosobo <strong>tidak pernah menjual, menyewakan, atau memperdagangkan</strong>{" "}
              data pribadi siswa maupun orang tua/wali kepada pihak ketiga untuk keperluan pemasaran
              atau komersial apa pun.
            </p>
          </article>

          <article className="space-y-3">
            <h2 className="text-lg sm:text-xl font-bold text-[#0B3B66]">
              3. Perlindungan Data Anak di Bawah 18 Tahun
            </h2>
            <p>
              Mengingat sebagian besar peserta didik berasal dari jenjang KB, TK, SD, SMP, dan SMA,
              formulir pendaftaran mewajibkan pencantuman nama orang tua/wali serta persetujuan
              eksplisit bagi peserta berusia di bawah 18 tahun. Orang tua/wali berhak penuh untuk
              meninjau, memperbarui, atau meminta penghapusan data anak kapan saja.
            </p>
          </article>

          <article className="space-y-3">
            <h2 className="text-lg sm:text-xl font-bold text-[#0B3B66]">
              4. Penyimpanan, Keamanan, dan Akses Internal
            </h2>
            <ul className="list-disc pl-5 space-y-2">
              <li>
                Data pendaftaran dan administrasi siswa disimpan pada infrastruktur cloud privat
                dengan akses terbatas pada server aplikasi, tidak disimpan di penyimpanan lokal
                perangkat pengunjung.
              </li>
              <li>
                Portal admin internal dilindungi autentikasi cookie sesi terenkripsi (`HttpOnly`,
                HMAC-SHA256), hashing kata sandi `scrypt`, serta pembagian hak akses berbasis peran
                (Pimpinan, Bendahara, Sekretaris, dan Staff).
              </li>
              <li>
                Seluruh perubahan data siswa dan pembayaran tercatat dalam Log Aktivitas audit
                internal pengurus.
              </li>
            </ul>
          </article>

          <article className="space-y-3">
            <h2 className="text-lg sm:text-xl font-bold text-[#0B3B66]">
              5. Masa Simpan (Retensi) Data
            </h2>
            <ul className="list-disc pl-5 space-y-2">
              <li>
                Data pendaftar daring yang belum berlanjut menjadi siswa aktif (status Menunggu atau
                Ditolak) disimpan maksimal <strong>12 bulan</strong> sejak tanggal pendaftaran lalu
                dapat dihapus secara berkala.
              </li>
              <li>
                Data siswa aktif dan arsip kuitansi pembayaran disimpan selama siswa terdaftar dan
                sesuai kebutuhan pertanggungjawaban administrasi keuangan sanggar.
              </li>
            </ul>
          </article>

          <article className="space-y-3">
            <h2 className="text-lg sm:text-xl font-bold text-[#0B3B66]">
              6. Kebijakan Cookie &amp; Penyimpanan Browser
            </h2>
            <p>
              Website publik Nirwana Art Studio Wonosobo <strong>tidak menggunakan cookie iklan maupun
              pelacak pihak ketiga</strong>. Kami hanya menggunakan penyimpanan teknis esensial:
              preferensi status audio latar pada `sessionStorage` peramban serta cookie sesi login
              `HttpOnly` yang hanya dibuat saat pengurus masuk ke portal `/admin`. Rincian teknis
              tersedia pada halaman{" "}
              <Link href="/kebijakan-aplikasi" className="font-semibold text-[#960E23] hover:underline">
                Pusat Kebijakan Aplikasi
              </Link>
              .
            </p>
          </article>

          <article className="space-y-3">
            <h2 className="text-lg sm:text-xl font-bold text-[#0B3B66]">
              7. Hak Subjek Data &amp; Kontak Resmi
            </h2>
            <p>
              Peserta atau orang tua/wali berhak meminta salinan informasi, perbaikan data yang
              keliru, penarikan persetujuan publikasi dokumentasi, maupun penghapusan data pribadi
              dengan menghubungi pengurus resmi sambil menyebutkan nama lengkap dan nomor
              pendaftaran atau kode siswa:
            </p>
            <div className="rounded-xl border border-slate-200 p-4 space-y-1.5 text-xs sm:text-sm bg-slate-50/70">
              <p>
                <strong>Admin 1 (Pimpinan — Waket Prasudi Puger, S.Pd.):</strong>{" "}
                <a
                  href={SITE_CONFIG.contacts.admin1.waHref}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-[#0B3B66] font-semibold hover:underline"
                >
                  {SITE_CONFIG.contacts.admin1.phoneDisplay} (WhatsApp ↗)
                </a>
              </p>
              <p>
                <strong>Admin 2 (Bendahara — Dinta):</strong>{" "}
                <a
                  href={SITE_CONFIG.contacts.admin2.waHref}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-[#0B3B66] font-semibold hover:underline"
                >
                  {SITE_CONFIG.contacts.admin2.phoneDisplay} (WhatsApp ↗)
                </a>
              </p>
            </div>
          </article>

          <div className="pt-6 border-t border-slate-200 flex flex-wrap items-center gap-3">
            <Link
              href="/terms"
              className="min-h-[44px] inline-flex items-center gap-2 rounded-full bg-[#960E23] hover:bg-[#0B3B66] text-white px-5 py-2.5 text-xs sm:text-sm font-semibold transition-colors"
            >
              <span>Baca Syarat &amp; Ketentuan →</span>
            </Link>
            <Link
              href="/registration"
              className="min-h-[44px] inline-flex items-center gap-2 rounded-full border border-slate-300 text-slate-800 hover:border-[#0B3B66] hover:text-[#0B3B66] px-5 py-2.5 text-xs sm:text-sm font-semibold transition-colors"
            >
              <span>Kembali ke Pendaftaran</span>
            </Link>
          </div>
        </div>
      </section>
    </div>
  );
}
