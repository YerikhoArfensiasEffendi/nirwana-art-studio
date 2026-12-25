import type { Metadata } from "next";
import Link from "next/link";
import { SITE_CONFIG } from "@/config/site";
import { PageBanner } from "@/shared/components/PageBanner";
import { PolicyNavTabs } from "@/shared/components/PolicyNavTabs";

export const metadata: Metadata = {
  title: "Syarat & Ketentuan Penggunaan",
  description:
    "Syarat dan ketentuan penggunaan situs web, pendaftaran kelas tari, tata tertib latihan, sewa kostum dan layanan sanggar, serta hak kekayaan intelektual Nirwana Art Studio Wonosobo."
};

export default function TermsPage() {
  return (
    <div className="w-full bg-white">
      <PageBanner
        eyebrow="SYARAT & KETENTUAN"
        title="Syarat & Ketentuan Penggunaan Aplikasi & Layanan"
        subtitle="Aturan penggunaan situs resmi, pendaftaran kelas, tata tertib kegiatan sanggar, serta layanan pementasan dan sewa kostum Nirwana Art Studio Wonosobo."
        breadcrumbLabel="Syarat & Ketentuan"
      />

      <PolicyNavTabs />

      <section className="w-full py-12 sm:py-16 bg-white">
        <div className="w-full max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 space-y-10 text-sm sm:text-base text-slate-700 leading-relaxed">
          <article className="space-y-3">
            <h2 className="text-lg sm:text-xl font-bold text-[#0B3B66]">
              1. Ruang Lingkup &amp; Penerimaan Ketentuan
            </h2>
            <p>
              Dengan mengakses situs web <strong>{SITE_CONFIG.name}</strong>, mengisi formulir
              pendaftaran daring, atau menggunakan layanan sanggar kami, Anda menyatakan telah
              membaca, memahami, dan menyetujui seluruh ketentuan yang tercantum pada halaman ini
              beserta{" "}
              <Link href="/privacy" className="font-semibold text-[#960E23] hover:underline">
                Kebijakan Privasi
              </Link>{" "}
              dan{" "}
              <Link
                href="/kebijakan-pembayaran"
                className="font-semibold text-[#960E23] hover:underline"
              >
                Kebijakan Biaya &amp; SPP
              </Link>
              .
            </p>
          </article>

          <article className="space-y-3">
            <h2 className="text-lg sm:text-xl font-bold text-[#0B3B66]">
              2. Pendaftaran Siswa Baru &amp; Keakuratan Data
            </h2>
            <ul className="list-disc pl-5 space-y-2">
              <li>
                Pendaftar wajib mengisi data yang benar, aktif, dan dapat dihubungi melalui nomor
                WhatsApp maupun alamat email yang dicantumkan.
              </li>
              <li>
                Penempatan final ke salah satu dari 6 tingkatan kelas (Ngrayung, Tawing, Sindhet,
                Lumaksono, Nikelwarti, atau Kelas Kunthi) dilakukan berdasarkan jenjang usia dan
                evaluasi pengajar sanggar.
              </li>
              <li>
                Pengiriman formulir daring menghasilkan nomor registrasi dengan status awal{" "}
                <strong>Menunggu (PENDING)</strong>. Status siswa aktif resmi berlaku setelah
                dikonfirmasi dan diterima oleh pengurus sanggar.
              </li>
              <li>
                Pengunjung dilarang melakukan pengiriman formulir palsu, spam otomatis, percobaan
                peretasan, atau penyalahgunaan endpoint aplikasi.
              </li>
            </ul>
          </article>

          <article className="space-y-3">
            <h2 className="text-lg sm:text-xl font-bold text-[#0B3B66]">
              3. Tata Tertib Latihan &amp; Keaktifan Siswa
            </h2>
            <ul className="list-disc pl-5 space-y-2">
              <li>
                Latihan reguler dilaksanakan setiap hari <strong>Sabtu pukul 13.30 WIB</strong> di{" "}
                {SITE_CONFIG.locations.trainingCenter.name}, kecuali ada pemberitahuan perubahan
                jadwal resmi dari pengurus.
              </li>
              <li>
                Siswa diharapkan hadir tepat waktu, mengenakan pakaian latihan yang nyaman atau kaos
                seragam sanggar, serta menjaga sopan santun dan fasilitas lokasi latihan.
              </li>
              <li>
                Apabila siswa berhalangan dalam jangka waktu lama (cuti sementara) atau berhenti
                mengikuti kelas, orang tua/wali wajib menginformasikan kepada pengurus agar status
                keaktifan diperbarui di sistem administrasi.
              </li>
            </ul>
          </article>

          <article className="space-y-3">
            <h2 className="text-lg sm:text-xl font-bold text-[#0B3B66]">
              4. Layanan Komersial Sanggar (Kostum, MUA, Pelatih, Juri &amp; Event Tari)
            </h2>
            <ul className="list-disc pl-5 space-y-2">
              <li>
                Pemesanan layanan sewa kostum (<code>@nirwana_art_costum</code>), tata rias panggung
                (MUA), pelatih tari/koreografer, juri/narasumber, maupun sajian Event Tari dilakukan
                melalui kontak resmi pengurus dan disepakati secara tertulis (jadwal, rincian paket,
                dan biaya).
              </li>
              <li>
                Penyewa kostum bertanggung jawab menjaga keutuhan busana serta aksesoris dan
                mengembalikannya tepat waktu sesuai kesepakatan. Kerusakan berat atau kehilangan
                komponen kostum dapat dikenakan biaya penggantian sesuai nilai perbaikan/penggantian.
              </li>
              <li>
                Perubahan jadwal acara atau pembatalan layanan komersial wajib dikonfirmasikan
                secepatnya kepada pengurus untuk penyesuaian teknis sesuai kesepakatan pemesanan.
              </li>
            </ul>
          </article>

          <article className="space-y-3">
            <h2 className="text-lg sm:text-xl font-bold text-[#0B3B66]">
              5. Hak Kekayaan Intelektual &amp; Dokumentasi Kegiatan
            </h2>
            <ul className="list-disc pl-5 space-y-2">
              <li>
                Seluruh logo resmi Nirwana Art Studio Wonosobo, jingle resmi, koreografi karya
                sanggar, teks, desain, dan materi dokumentasi pada situs ini dilindungi hak cipta
                dan tidak boleh digunakan kembali untuk kepentingan komersial tanpa izin tertulis
                dari pimpinan sanggar.
              </li>
              <li>
                Dokumentasi foto dan video selama latihan, penilaian cawu, wisuda, maupun pementasan
                dapat digunakan untuk publikasi resmi sanggar (situs web, YouTube, Instagram,
                TikTok). Orang tua/wali yang keberatan foto anaknya dipublikasikan dapat
                menyampaikan permintaan tertulis kepada pengurus untuk segera ditindaklanjuti.
              </li>
            </ul>
          </article>

          <article className="space-y-3">
            <h2 className="text-lg sm:text-xl font-bold text-[#0B3B66]">
              6. Tautan Eksternal, Perubahan Ketentuan &amp; Hukum Berlaku
            </h2>
            <p>
              Situs ini memuat tautan menuju layanan pihak ketiga (WhatsApp, Google Maps, YouTube,
              Instagram, TikTok, dan Linktree) yang tunduk pada kebijakan masing-masing penyedia.
              Nirwana Art Studio Wonosobo dapat memperbarui syarat dan ketentuan ini sewaktu-waktu
              mengikuti perkembangan layanan sanggar. Segala perbedaan pemahaman diselesaikan secara
              musyawarah kekeluargaan sesuai ketentuan hukum yang berlaku di Republik Indonesia.
            </p>
          </article>

          <div className="pt-6 border-t border-slate-200 flex flex-wrap items-center gap-3">
            <Link
              href="/kebijakan-pembayaran"
              className="min-h-[44px] inline-flex items-center gap-2 rounded-full bg-[#960E23] hover:bg-[#0B3B66] text-white px-5 py-2.5 text-xs sm:text-sm font-semibold transition-colors"
            >
              <span>Baca Kebijakan Biaya &amp; SPP →</span>
            </Link>
            <Link
              href="/kebijakan-aplikasi"
              className="min-h-[44px] inline-flex items-center gap-2 rounded-full border border-slate-300 text-slate-800 hover:border-[#0B3B66] hover:text-[#0B3B66] px-5 py-2.5 text-xs sm:text-sm font-semibold transition-colors"
            >
              <span>Pusat Kebijakan Aplikasi</span>
            </Link>
          </div>
        </div>
      </section>
    </div>
  );
}
