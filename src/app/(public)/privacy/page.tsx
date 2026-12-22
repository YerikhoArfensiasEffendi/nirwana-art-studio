import type { Metadata } from "next";
import Link from "next/link";
import { SITE_CONFIG } from "@/config/site";
import { PageBanner } from "@/shared/components/PageBanner";

export const metadata: Metadata = {
  title: "Kebijakan Privasi & Data Pendaftaran",
  description:
    "Pemberitahuan privasi, prinsip minimisasi data, persetujuan orang tua/wali, serta kebijakan retensi dan penghapusan data pendaftaran Nirwana Art Studio Wonosobo."
};

export default function PrivacyPage() {
  return (
    <div className="w-full">
      <PageBanner
        eyebrow="KEBIJAKAN PRIVASI"
        title="Privasi & Pengelolaan Data Pendaftaran"
        subtitle={`Versi kebijakan: ${SITE_CONFIG.consentVersion} — Berlaku untuk formulir pendaftaran siswa baru Nirwana Art Studio Wonosobo.`}
        breadcrumbLabel="Kebijakan Privasi"
      />

      <section className="w-full py-16 bg-white">
        <div className="w-full max-w-4xl mx-auto px-6 lg:px-8 space-y-8 text-sm sm:text-base text-slate-700 leading-relaxed">
          <div>
            <h2 className="text-xl font-bold text-[#0E3A5D]">1. Data yang Dikumpulkan</h2>
            <p className="mt-2">
              Kami hanya mengumpulkan data minimal yang diperlukan untuk proses administrasi kelas:
              nama lengkap peserta, alamat email, nomor WhatsApp/telepon, usia (opsional), nama
              orang tua/wali khusus peserta di bawah 18 tahun, kelas yang dipilih, catatan
              tambahan, serta versi dan waktu persetujuan privasi.
            </p>
          </div>

          <div>
            <h2 className="text-xl font-bold text-[#0E3A5D]">2. Tujuan Penggunaan</h2>
            <p className="mt-2">
              Data digunakan secara eksklusif untuk penempatan tingkatan kelas, konfirmasi jadwal
              latihan perdana di Training Center Don Bosco Wonosobo, dan komunikasi resmi oleh
              pengurus Nirwana Art Studio Wonosobo. Kami tidak pernah menjual atau membagikan data
              peserta kepada pihak ketiga untuk keperluan komersial.
            </p>
          </div>

          <div>
            <h2 className="text-xl font-bold text-[#0E3A5D]">
              3. Persetujuan Orang Tua / Wali (Peserta di Bawah 18 Tahun)
            </h2>
            <p className="mt-2">
              Untuk peserta berusia di bawah 18 tahun (termasuk jenjang KB, TK, SD, dan SMP/SMA),
              pendaftaran wajib mencantumkan nama orang tua/wali dan tanda centang persetujuan
              resmi sebelum data diproses.
            </p>
          </div>

          <div>
            <h2 className="text-xl font-bold text-[#0E3A5D]">
              4. Retensi &amp; Permintaan Penghapusan Data
            </h2>
            <p className="mt-2">
              Data pendaftaran yang belum aktif (status PENDING/REJECTED) disimpan maksimal 12
              bulan sejak tanggal pengajuan. Peserta atau orang tua/wali dapat mengajukan perbaikan
              atau penghapusan data kapan saja dengan menghubungi Admin 1 (Waket:{" "}
              {SITE_CONFIG.contacts.admin1.phoneDisplay}) atau Admin 2 (Dinta:{" "}
              {SITE_CONFIG.contacts.admin2.phoneDisplay}) sambil menyebutkan nomor pendaftaran.
            </p>
          </div>

          <div className="pt-4 border-t border-slate-200">
            <Link
              href="/registration"
              className="inline-flex items-center gap-2 rounded-full bg-[#960E23] hover:bg-[#0B3B66] text-white px-5 py-2.5 text-sm font-semibold transition-colors"
            >
              ← Kembali ke Formulir Pendaftaran
            </Link>
          </div>
        </div>
      </section>
    </div>
  );
}
