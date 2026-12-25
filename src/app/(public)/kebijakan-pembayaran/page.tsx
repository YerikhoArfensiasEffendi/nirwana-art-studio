import type { Metadata } from "next";
import Link from "next/link";
import { SITE_CONFIG } from "@/config/site";
import { PageBanner } from "@/shared/components/PageBanner";
import { PolicyNavTabs } from "@/shared/components/PolicyNavTabs";

export const metadata: Metadata = {
  title: "Kebijakan Biaya, SPP, Seragam & Kuitansi",
  description:
    "Aturan resmi rincian biaya pendaftaran, jatuh tempo SPP bulanan tanggal 10, kebijakan cuti siswa, pemesanan seragam, beasiswa, kuitansi digital, dan pembatalan di Nirwana Art Studio Wonosobo."
};

export default function PaymentPolicyPage() {
  return (
    <div className="w-full bg-white">
      <PageBanner
        eyebrow="KEBIJAKAN ADMINISTRASI & BIAYA"
        title="Kebijakan Biaya, SPP Bulanan, Seragam & Kuitansi"
        subtitle="Panduan transparan tata kelola iuran, batas jatuh tempo bulanan, cuti latihan, beasiswa, dan bukti kuitansi resmi Nirwana Art Studio Wonosobo."
        breadcrumbLabel="Kebijakan Biaya & SPP"
      />

      <PolicyNavTabs />

      <section className="w-full py-12 sm:py-16 bg-white">
        <div className="w-full max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 space-y-10 text-sm sm:text-base text-slate-700 leading-relaxed">
          <article className="space-y-4">
            <h2 className="text-lg sm:text-xl font-bold text-[#0B3B66]">
              1. Pemisahan Tagihan Awal dan SPP Bulanan
            </h2>
            <p>
              Untuk menjaga transparansi dan mencegah perhitungan ganda, sistem administrasi Nirwana
              Art Studio Wonosobo memisahkan tagihan menjadi dua pos yang jelas:
            </p>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="rounded-xl border border-slate-200 bg-slate-50 p-4 space-y-2">
                <p className="text-xs font-bold uppercase tracking-wider text-[#960E23]">
                  Pos A — Tagihan Awal (Sekali Saat Masuk)
                </p>
                <ul className="space-y-1 text-xs sm:text-sm text-slate-700">
                  <li>• Biaya Pendaftaran Siswa Baru: <strong>Rp 50.000</strong></li>
                  <li>• Kaos Seragam Latihan Anak: <strong>Rp 80.000</strong></li>
                  <li>• Kaos Seragam Latihan Dewasa: <strong>Rp 100.000</strong></li>
                </ul>
              </div>
              <div className="rounded-xl border border-slate-200 bg-slate-50 p-4 space-y-2">
                <p className="text-xs font-bold uppercase tracking-wider text-[#0B3B66]">
                  Pos B — Iuran Rutin Bulanan (Buku SPP)
                </p>
                <ul className="space-y-1 text-xs sm:text-sm text-slate-700">
                  <li>• SPP Bulanan Reguler: <strong>Rp 75.000 / bulan</strong></li>
                  <li>• Batas Jatuh Tempo: <strong>Tanggal 10 setiap bulan</strong></li>
                  <li>• Dikelola terpisah per periode (Januari – Desember)</li>
                </ul>
              </div>
            </div>
            <p className="text-xs sm:text-sm text-slate-600">
              Apabila orang tua/wali memilih membayar SPP bulan pertama bersamaan dengan tagihan
              awal, sistem secara otomatis menandai bulan masuk siswa sebagai <strong>Lunas</strong>{" "}
              pada Buku SPP Bulanan agar tidak pernah tertagih dua kali.
            </p>
          </article>

          <article className="space-y-3">
            <h2 className="text-lg sm:text-xl font-bold text-[#0B3B66]">
              2. Aturan Periode Mulai SPP &amp; Jatuh Tempo
            </h2>
            <ul className="list-disc pl-5 space-y-2">
              <li>
                Tagihan SPP hanya berlaku mulai dari <strong>bulan masuk siswa</strong> (atau mulai
                bulan berikutnya apabila siswa bergabung di akhir bulan atas persetujuan pengurus).
                Siswa tidak pernah dikenai tagihan untuk bulan-bulan sebelum bergabung.
              </li>
              <li>
                Pembayaran SPP paling lambat dilakukan pada <strong>tanggal 10</strong> setiap bulan
                berjalan. Pembayaran yang melewati tanggal 10 akan ditandai sebagai{" "}
                <strong>Jatuh Tempo</strong> di sistem administrasi dan dapat menerima pengingat
                sopan dari Bendahara melalui WhatsApp resmi.
              </li>
              <li>
                Pengurus menerima pembayaran penuh maupun <strong>cicilan (pembayaran sebagian)</strong>{" "}
                sesuai kesepakatan dengan Bendahara sanggar.
              </li>
            </ul>
          </article>

          <article className="space-y-3">
            <h2 className="text-lg sm:text-xl font-bold text-[#0B3B66]">
              3. Kebijakan Cuti Sementara &amp; Siswa Nonaktif
            </h2>
            <ul className="list-disc pl-5 space-y-2">
              <li>
                Siswa yang mengajukan izin berhenti sementara karena ujian sekolah, sakit, atau
                keperluan keluarga dapat diubah statusnya menjadi <strong>Cuti Sementara</strong>{" "}
                oleh pengurus sebelum awal bulan berikutnya. Selama masa cuti, tagihan SPP bulan
                berikutnya dijeda otomatis.
              </li>
              <li>
                Siswa yang sudah tidak aktif atau lulus akan ditandai <strong>Nonaktif / Alumni</strong>;
                penagihan bulanan berhenti otomatis sementara riwayat pembayaran lama tetap tersimpan
                sebagai arsip.
              </li>
            </ul>
          </article>

          <article className="space-y-3">
            <h2 className="text-lg sm:text-xl font-bold text-[#0B3B66]">
              4. Kebijakan Seragam Latihan &amp; Beasiswa Sanggar
            </h2>
            <ul className="list-disc pl-5 space-y-2">
              <li>
                Pengambilan kaos seragam latihan dicatat berdasarkan ukuran dan status pemenuhan
                (<em>Belum Ambil</em>, <em>Sudah Pesan</em>, hingga <em>Sudah Diambil</em>).
                Penukaran ukuran hanya dapat dilakukan sebelum seragam dipakai/dicuci selama
                persediaan masih tersedia.
              </li>
              <li>
                Program keringanan atau beasiswa (25%, 50%, 75%, hingga 100% beasiswa penuh binaan)
                diberikan berdasarkan penilaian serta persetujuan Pimpinan dan Bendahara sanggar.
                Potongan berlaku proporsional pada tagihan awal maupun SPP bulanan.
              </li>
            </ul>
          </article>

          <article className="space-y-3">
            <h2 className="text-lg sm:text-xl font-bold text-[#0B3B66]">
              5. Kuitansi Digital Resmi &amp; Kebijakan Pengembalian Dana (Refund)
            </h2>
            <ul className="list-disc pl-5 space-y-2">
              <li>
                Pembayaran dapat dilakukan langsung saat jadwal latihan hari Sabtu di Training
                Center Don Bosco Wonosobo atau melalui transfer ke rekening resmi{" "}
                <strong>
                  {SITE_CONFIG.paymentAccount.bankName} {SITE_CONFIG.paymentAccount.accountNumber}
                </strong>{" "}
                a.n. <strong>{SITE_CONFIG.paymentAccount.accountHolder}</strong>. Kirimkan bukti
                pembayaran ke nomor WhatsApp Bendahara ({SITE_CONFIG.contacts.admin2.name}:{" "}
                <a
                  href={SITE_CONFIG.paymentAccount.confirmationWaHref}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-[#0B3B66] font-semibold hover:underline"
                >
                  {SITE_CONFIG.paymentAccount.confirmationPhoneDisplay} ↗
                </a>
                ).
              </li>
              <li>
                Setiap pelunasan atau cicilan yang dicatat oleh Bendahara akan menerbitkan nomor
                kuitansi resmi digital (<code>KWT-REG-...</code> untuk registrasi/seragam dan{" "}
                <code>KWT-SPP-...</code> untuk SPP bulanan) yang dapat dicetak dalam format PDF atau
                dikirimkan langsung melalui WhatsApp resmi sanggar.
              </li>
              <li>
                Biaya pendaftaran, SPP bulan berjalan yang sudah diikuti, serta seragam yang sudah
                dipesan/diterima pada dasarnya tidak dapat dikembalikan (<em>non-refundable</em>),
                kecuali terjadi kesalahan nominal transfer atau pembatalan kegiatan oleh pihak
                sanggar yang akan dikembalikan atau dikreditkan ke bulan berikutnya setelah
                verifikasi Bendahara.
              </li>
            </ul>
          </article>

          <div className="pt-6 border-t border-slate-200 flex flex-wrap items-center gap-3">
            <Link
              href="/schedule#biaya"
              className="min-h-[44px] inline-flex items-center gap-2 rounded-full bg-[#960E23] hover:bg-[#0B3B66] text-white px-5 py-2.5 text-xs sm:text-sm font-semibold transition-colors"
            >
              <span>Lihat Jadwal &amp; Rincian Biaya →</span>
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
