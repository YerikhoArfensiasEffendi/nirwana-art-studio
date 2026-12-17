import type { Metadata } from "next";
import Link from "next/link";
import { SITE_CONFIG } from "@/config/site";
import { getScheduleData } from "@/modules/schedule";
import { PageBanner } from "@/shared/components/PageBanner";
import { CountUpNumber } from "@/shared/components/CountUpNumber";

export const metadata: Metadata = {
  title: "Jadwal & Biaya Resmi",
  description:
    "Jadwal latihan rutin setiap Sabtu pukul 13.30 WIB di Training Center SLB/B Karya Bakti Don Bosco Wonosobo beserta rincian biaya pendaftaran, SPP, dan seragam."
};

export default function SchedulePage() {
  const schedule = getScheduleData();

  return (
    <div className="w-full">
      <PageBanner
        eyebrow="JADWAL & BIAYA RESMI"
        title="Jadwal Latihan, Biaya & Lokasi Training Center"
        subtitle="Informasi lengkap waktu latihan mingguan, pembagian sesi kelas, rincian biaya resmi, serta peta lokasi Training Center dan Sekretariat Nirwana Art Studio Wonosobo."
        breadcrumbLabel="Jadwal & Biaya"
      />

      {/* Jadwal Rutin & Tabel Sesi */}
      <section id="jadwal" className="w-full py-16 bg-white">
        <div className="w-full max-w-[1280px] mx-auto px-6 lg:px-8 space-y-8">
          <div className="pb-8 border-b border-slate-200 flex flex-col lg:flex-row lg:items-center justify-between gap-6">
            <div>
              <p className="text-xs font-bold uppercase tracking-[0.18em] text-[#8B0000]">
                JADWAL LATIHAN REGULER
              </p>
              <h2 className="mt-1.5 text-2xl sm:text-3xl font-extrabold text-[#0E3A5D]">
                {schedule.regularSchedule.day} • {schedule.regularSchedule.time}
              </h2>
              <p className="mt-2 text-sm sm:text-base text-slate-600">
                {schedule.regularSchedule.mode} — {schedule.regularSchedule.venueName}
              </p>
            </div>
            <Link
              href="/registration"
              className="shrink-0 inline-flex items-center justify-center rounded-full bg-[#0E3A5D] hover:bg-[#8B0000] text-white font-bold px-6 py-3 text-sm transition-colors"
            >
              Daftar Siswa Baru →
            </Link>
          </div>

          <div className="overflow-x-auto rounded-2xl border border-slate-200 shadow-sm">
            <table className="w-full text-left border-collapse text-sm">
              <thead>
                <tr className="bg-slate-100 text-slate-800 border-b border-slate-200">
                  <th className="py-3.5 px-5 font-bold">Kelas</th>
                  <th className="py-3.5 px-5 font-bold">Jenjang Peserta</th>
                  <th className="py-3.5 px-5 font-bold">Hari &amp; Jam</th>
                  <th className="py-3.5 px-5 font-bold">Lokasi</th>
                  <th className="py-3.5 px-5 font-bold text-center">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 bg-white">
                {schedule.classSessions.map((session) => {
                  const isClosed = /tutup|penuh|tidak tersedia/i.test(session.availability);
                  return (
                    <tr key={session.programSlug} className="hover:bg-slate-50/70">
                      <td className="py-3.5 px-5 font-bold text-[#0E3A5D]">
                        <Link
                          href={`/programs/${session.programSlug}`}
                          className="hover:underline"
                        >
                          {session.className}
                        </Link>
                      </td>
                      <td className="py-3.5 px-5 text-slate-700">{session.level}</td>
                      <td className="py-3.5 px-5 text-slate-700">
                        {session.day}, {session.time}
                      </td>
                      <td className="py-3.5 px-5 text-slate-600">{session.location}</td>
                      <td className="py-3.5 px-5 text-center">
                        <span
                          title={session.availability}
                          className="inline-flex items-center justify-center"
                        >
                          {isClosed ? (
                            <svg
                              className="w-5 h-5 text-red-600"
                              fill="none"
                              stroke="currentColor"
                              strokeWidth={2.5}
                              viewBox="0 0 24 24"
                              aria-hidden="true"
                            >
                              <path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" />
                            </svg>
                          ) : (
                            <svg
                              className="w-5 h-5 text-emerald-600"
                              fill="none"
                              stroke="currentColor"
                              strokeWidth={2.5}
                              viewBox="0 0 24 24"
                              aria-hidden="true"
                            >
                              <path strokeLinecap="round" strokeLinejoin="round" d="M5 13l4 4L19 7" />
                            </svg>
                          )}
                          <span className="sr-only">{session.availability}</span>
                        </span>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
          <p className="text-xs text-slate-500">{schedule.availabilityNote}</p>
        </div>
      </section>

      {/* Rincian Biaya Resmi */}
      <section id="biaya" className="w-full py-16 bg-slate-50 border-y border-slate-200">
        <div className="w-full max-w-[1280px] mx-auto px-6 lg:px-8">
          <p className="text-xs font-bold tracking-[0.18em] uppercase text-[#8B0000]">
            TRANSPARANSI BIAYA
          </p>
          <h2 className="mt-1 text-2xl sm:text-3xl font-bold text-slate-900">
            Rincian Biaya Resmi Nirwana Art Studio
          </h2>

          <div className="mt-10 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-y-8 lg:gap-y-0 lg:divide-x lg:divide-slate-200">
            {schedule.pricing.map((price, idx) => (
              <div
                key={price.item}
                data-reveal="true"
                className="group flex flex-col justify-between pr-4 lg:px-8 first:lg:pl-0 last:lg:pr-0 transition-transform duration-300 ease-out hover:-translate-y-1"
              >
                <div>
                  <p className="text-xs font-bold uppercase tracking-wider text-[#8B0000]">
                    {price.item}
                  </p>
                  <p className="mt-2.5 text-2xl sm:text-3xl font-extrabold tracking-tight text-[#0E3A5D]">
                    <CountUpNumber
                      target={price.amountIDR}
                      prefix="Rp "
                      suffix={price.formatted.includes("/ bulan") ? " / bulan" : ""}
                      formatThousands
                      durationMs={2300}
                      delayMs={idx * 130}
                    />
                  </p>
                </div>
                <p className="mt-3 text-xs sm:text-sm text-slate-600 leading-relaxed">
                  {price.note}
                </p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Lokasi Training Center & Sekretariat (Seamless Editorial — Tanpa Card) */}
      <section id="lokasi" className="w-full py-16 bg-white">
        <div className="w-full max-w-[1280px] mx-auto px-6 lg:px-8 grid grid-cols-1 lg:grid-cols-2 gap-10 lg:gap-14 lg:divide-x lg:divide-slate-200">
          <div data-reveal="left" className="flex flex-col justify-between gap-5">
            <div>
              <p className="text-xs font-bold uppercase tracking-[0.18em] text-[#0E3A5D]">
                {SITE_CONFIG.locations.trainingCenter.label}
              </p>
              <h3 className="mt-2 text-xl sm:text-2xl font-bold text-slate-900">
                {SITE_CONFIG.locations.trainingCenter.name}
              </h3>
              <p className="mt-2 text-sm sm:text-base text-slate-600 leading-relaxed">
                {SITE_CONFIG.locations.trainingCenter.address}
              </p>
              <p className="mt-2 text-xs text-slate-500">
                Koordinat: {SITE_CONFIG.locations.trainingCenter.lat},{" "}
                {SITE_CONFIG.locations.trainingCenter.lng}
              </p>
            </div>
            <a
              href={SITE_CONFIG.locations.trainingCenter.mapsUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="self-start inline-flex items-center gap-2 rounded-full bg-[#0E3A5D] hover:bg-[#8B0000] text-white px-5 py-2.5 text-xs font-semibold transition-colors"
            >
              <span>Buka Lokasi Latihan di Google Maps</span>
              <span aria-hidden="true">↗</span>
            </a>
          </div>

          <div data-reveal="right" className="lg:pl-14 flex flex-col justify-between gap-5">
            <div>
              <p className="text-xs font-bold uppercase tracking-[0.18em] text-[#8B0000]">
                {SITE_CONFIG.locations.secretariat.label}
              </p>
              <h3 className="mt-2 text-xl sm:text-2xl font-bold text-slate-900">
                {SITE_CONFIG.locations.secretariat.name}
              </h3>
              <p className="mt-2 text-sm sm:text-base text-slate-600 leading-relaxed">
                {SITE_CONFIG.locations.secretariat.address}
              </p>
              <p className="mt-2 text-xs text-slate-500">
                Pin Google Maps: MW58+FH2, RW 4, Jlamprang, Wonosobo
              </p>
            </div>
            <a
              href={SITE_CONFIG.locations.secretariat.mapsUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="self-start inline-flex items-center gap-2 rounded-full border border-slate-400 hover:border-[#0E3A5D] hover:bg-[#0E3A5D] hover:text-white text-slate-800 px-5 py-2.5 text-xs font-semibold transition-colors"
            >
              <span>Buka Pin Nirwana Art Studio di Maps</span>
              <span aria-hidden="true">↗</span>
            </a>
          </div>
        </div>
      </section>
    </div>
  );
}
