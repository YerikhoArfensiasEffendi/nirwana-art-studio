import type { Metadata } from "next";
import Link from "next/link";
import {
  getActivePrograms,
  getDisciplines,
  getStudioServices
} from "@/modules/programs";
import { PageBanner } from "@/shared/components/PageBanner";

export const metadata: Metadata = {
  title: "Program & Kelas",
  description:
    "3 bidang seni (Tari, Karawitan, Drama & Teater), 6 tingkatan kelas (Ngrayung, Tawing, Sindhet, Lumaksono, Nikelwarti, Kunthi Ibu-Ibu), serta layanan sanggar dan kostum tari."
};

export default function ProgramsPage() {
  const disciplines = getDisciplines();
  const programs = getActivePrograms();
  const services = getStudioServices();

  return (
    <div className="w-full bg-white">
      <PageBanner
        eyebrow="PROGRAM & SANGGAR"
        title="Bidang Seni, Jenjang Kelas & Layanan Sanggar"
        subtitle="Belajar tari, karawitan, serta drama dan teater bersama di sanggar. Dari langkah pertama anak usia dini hingga olah rasa dan pementasan dewasa."
        breadcrumbLabel="Program & Kelas"
        image="/images/gallery/siswa-latihan.jpg"
      />

      {/* 3 Bidang Seni (Editorial Open Columns — Tanpa Card) */}
      <section className="w-full py-12 sm:py-16 lg:py-20 bg-white border-b border-slate-200">
        <div className="w-full max-w-[1280px] mx-auto px-4 sm:px-6 lg:px-8">
          <p className="text-xs font-bold tracking-[0.18em] uppercase text-[#8B0000]">
            BIDANG SENI YANG DIKEMBANGKAN
          </p>
          <h2 className="mt-1.5 text-2xl sm:text-3xl font-bold text-slate-900">
            Tiga Pilar Seni Budaya
          </h2>

          <div className="mt-10 grid grid-cols-1 md:grid-cols-3 gap-10 lg:gap-12 lg:divide-x lg:divide-slate-200">
            {disciplines.map((disc, idx) => (
              <div
                key={disc.id}
                data-reveal="true"
                className="flex flex-col justify-between lg:pl-10 first:lg:pl-0"
              >
                <div>
                  <span className="text-3xl font-extrabold text-[#0E3A5D]/25 tabular-nums">
                    0{idx + 1}
                  </span>
                  <h3 className="mt-2 text-xl font-bold text-slate-900">{disc.name}</h3>
                  <p className="mt-2.5 text-sm text-slate-600 leading-relaxed">{disc.summary}</p>
                </div>
                <ul className="mt-5 pt-4 border-t border-slate-200 space-y-2 text-xs sm:text-sm text-slate-700">
                  {disc.repertoire.map((rep) => (
                    <li key={rep} className="flex items-center gap-2.5">
                      <span className="w-1.5 h-1.5 rounded-full bg-[#8B0000] shrink-0" />
                      <span>{rep}</span>
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Daftar Kelas Reguler & Privat (Editorial Clean Rows — Tanpa Card Box) */}
      <section className="w-full py-12 sm:py-16 lg:py-20 bg-slate-50/70">
        <div className="w-full max-w-[1280px] mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-10">
            <div>
              <p className="text-xs font-bold tracking-[0.18em] uppercase text-[#0E3A5D]">
                PEMBAGIAN JENJANG KELAS
              </p>
              <h2 className="mt-1.5 text-2xl sm:text-3xl font-bold text-slate-900">
                6 Tingkatan Kelas Tari Nirwana Art Studio
              </h2>
            </div>
            <Link
              href="/schedule"
              className="text-sm font-semibold text-[#8B0000] hover:underline"
            >
              Lihat jadwal &amp; rincian biaya resmi →
            </Link>
          </div>

          <div className="divide-y divide-slate-200 border-t border-b border-slate-200">
            {programs.map((program) => (
              <div
                key={program.slug}
                data-reveal="true"
                className="py-8 grid grid-cols-1 md:grid-cols-12 gap-6 items-center group"
              >
                <div className="md:col-span-3 overflow-hidden aspect-[16/10] bg-slate-900">
                  <img
                    src={program.image}
                    alt={program.name}
                    loading="lazy"
                    decoding="async"
                    className="w-full h-full object-cover transition-transform duration-700 ease-out group-hover:scale-105"
                  />
                </div>
                <div className="md:col-span-6 space-y-1.5">
                  <p className="text-xs font-bold uppercase tracking-wider text-[#8B0000]">
                    {program.level}
                  </p>
                  <h3 className="text-xl sm:text-2xl font-bold text-slate-900 group-hover:text-[#0E3A5D] transition-colors">
                    <Link href={`/programs/${program.slug}`}>{program.name}</Link>
                  </h3>
                  <p className="text-sm text-slate-600 leading-relaxed">{program.summary}</p>
                </div>
                <div className="md:col-span-3 flex flex-wrap md:justify-end items-center gap-3">
                  <Link
                    href={`/programs/${program.slug}`}
                    className="text-sm font-semibold text-[#0E3A5D] hover:underline"
                  >
                    Detail Kelas →
                  </Link>
                  <Link
                    href={`/registration?program=${program.slug}`}
                    className="rounded-full bg-[#960E23] hover:bg-[#0B3B66] text-white px-5 py-2 text-xs font-semibold transition-colors"
                  >
                    Daftar
                  </Link>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* 6 Layanan Profesional Studio (Full-Bleed Edge-to-Edge Kotak Besar — Tanpa Card Mengambang) */}
      <section id="layanan" className="w-full pt-12 sm:pt-16 lg:pt-20 bg-white">
        <div className="w-full max-w-[1280px] mx-auto px-4 sm:px-6 lg:px-8 mb-8 sm:mb-10">
          <p className="text-xs font-bold tracking-[0.18em] uppercase text-[#8B0000]">
            KARYA &amp; PELAYANAN SANGGAR
          </p>
          <h2 className="mt-1.5 text-2xl sm:text-3xl font-bold text-slate-900">
            Layanan Sanggar Nirwana Art Studio
          </h2>
        </div>

        <div className="w-full grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-0.5 bg-white">
          {services.map((service) => (
            <div
              key={service.id}
              className="group relative aspect-[5/4] overflow-hidden bg-[#960E23]"
            >
              <img
                src={service.image}
                alt={service.title}
                loading="lazy"
                decoding="async"
                className="absolute inset-0 w-full h-full object-cover transition-transform duration-700 ease-out group-hover:scale-110"
              />
              <div
                className="absolute inset-0"
                style={{
                  background:
                    "linear-gradient(to top, rgba(112, 9, 26, 0.93) 0%, rgba(150, 14, 35, 0.44) 55%, rgba(112, 9, 26, 0.10) 100%)"
                }}
              />
              <div className="relative z-10 h-full p-6 sm:p-8 flex flex-col justify-end text-white transition-transform duration-500 ease-out group-hover:-translate-y-1.5">
                <span className="h-[3px] w-8 origin-left group-hover:scale-x-[2] bg-[#D4AF37] rounded-full mb-3 transition-transform duration-500 ease-out" />
                <h3 className="text-xl font-bold leading-snug">{service.title}</h3>
                <p className="mt-2 text-xs sm:text-sm text-slate-200 leading-relaxed max-w-md">
                  {service.subtitle}
                </p>
              </div>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}
