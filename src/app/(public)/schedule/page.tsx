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
        eyebrow="JADWAL & BIAYA SANGGAR"
        title="Jadwal Latihan, Biaya & Lokasi Sanggar"
        subtitle="Waktu latihan mingguan tiap Sabtu, pembagian keenam kelas tari, rincian biaya resmi, serta peta menuju lokasi latihan dan sekretariat sanggar."
        breadcrumbLabel="Jadwal & Biaya"
      />

      {/* Jadwal Rutin & Tabel Sesi */}
      <section id="jadwal" className="w-full py-12 sm:py-16 bg-white">
        <div className="w-full max-w-[1280px] mx-auto px-4 sm:px-6 lg:px-8 space-y-6 sm:space-y-8">
          <div className="pb-6 sm:pb-8 border-b border-slate-200 flex flex-col lg:flex-row lg:items-center justify-between gap-5 sm:gap-6">
            <div>
              <p className="text-xs font-bold uppercase tracking-[0.18em] text-[#960E23]">
                JADWAL LATIHAN REGULER
              </p>
              <h2 className="mt-1.5 text-xl sm:text-3xl font-extrabold text-[#0B3B66]">
                {schedule.regularSchedule.day} • {schedule.regularSchedule.time}
              </h2>
              <p className="mt-2 text-sm sm:text-base text-slate-600">
                {schedule.regularSchedule.mode} — {schedule.regularSchedule.venueName}
              </p>
            </div>
            <Link
              href="/registration"
              className="shrink-0 w-full sm:w-auto min-h-[44px] inline-flex items-center justify-center rounded-full bg-[#960E23] hover:bg-[#0B3B66] text-white font-bold px-6 py-3 text-sm transition-colors"
            >
              Daftar Siswa Baru →
            </Link>
          </div>

          {/* Mobile Card List (< md) — Zero Horizontal Table Scroll */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5 md:hidden">
            {schedule.classSessions.map((session) => {
              const isClosed = /tutup|penuh|tidak tersedia/i.test(session.availability);
              return (
                <article
                  key={session.programSlug}
                  className="rounded-xl border border-slate-200 bg-white p-4 shadow-xs flex flex-col justify-between gap-3"
                >
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <Link
                        href={`/programs/${session.programSlug}`}
                        className="text-base font-extrabold text-[#0E3A5D] hover:underline"
                      >
                        {session.className}
                      </Link>
                      <p className="text-xs font-semibold text-[#960E23] mt-0.5">
                        {session.level}
                      </p>
                    </div>
                    <span
                      className={`shrink-0 inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[11px] font-bold border ${
                        isClosed
                          ? "bg-red-50 text-red-700 border-red-200"
                          : "bg-emerald-50 text-emerald-700 border-emerald-200"
                      }`}
                    >
                      {isClosed ? "Penuh" : "Terbuka"}
                    </span>
                  </div>
                  <div className="text-xs text-slate-600 space-y-1 pt-2 border-t border-slate-100">
                    <p>
                      <strong className="text-slate-800">Waktu:</strong> {session.day},{" "}
                      {session.time}
                    </p>
                    <p>
                      <strong className="text-slate-800">Lokasi:</strong> {session.location}
                    </p>
                  </div>
                </article>
              );
            })}
          </div>

          {/* Desktop & Tablet Table (md+) */}
          <div className="hidden md:block overflow-x-auto rounded-2xl border border-slate-200 shadow-sm">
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
      <section id="biaya" className="w-full py-12 sm:py-16 bg-slate-50 border-y border-slate-200">
        <div className="w-full max-w-[1280px] mx-auto px-4 sm:px-6 lg:px-8">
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
                  <p className="text-xs font-bold uppercase tracking-wider text-[#960E23]">
                    {price.item}
                  </p>
                  <p className="mt-2.5 text-2xl sm:text-3xl font-extrabold tracking-tight text-[#0B3B66]">
                    <CountUpNumber
                      target={price.amountIDR}
                      prefix="Rp "
                      suffix={price.formatted.includes("/ bulan") ? " / bulan" : ""}
                      formatThousands
                      durationMs={1550}
                      delayMs={idx * 100}
                    />
                  </p>
                </div>
                <p className="mt-3 text-xs sm:text-sm text-slate-600 leading-relaxed">
                  {price.note}
                </p>
              </div>
            ))}
          </div>

          <div className="mt-10 pt-8 border-t border-slate-200 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="space-y-1">
              <p className="text-xs font-bold uppercase tracking-[0.16em] text-[#0B3B66]">
                REKENING RESMI PEMBAYARAN
              </p>
              <p className="text-base sm:text-lg font-extrabold text-slate-900">
                {SITE_CONFIG.paymentAccount.bankName}{" "}
                <span className="tracking-wider text-[#0B3B66] tabular-nums">
                  {SITE_CONFIG.paymentAccount.accountNumber}
                </span>{" "}
                <span className="font-semibold text-slate-700">
                  a.n. {SITE_CONFIG.paymentAccount.accountHolder}
                </span>
              </p>
              <p className="text-xs sm:text-sm text-slate-600">
                Kirimkan bukti pembayaran ke nomor WhatsApp Bendahara ({SITE_CONFIG.contacts.admin2.name}):{" "}
                <a
                  href={SITE_CONFIG.paymentAccount.confirmationWaHref}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="font-bold text-[#960E23] hover:underline tabular-nums"
                >
                  {SITE_CONFIG.paymentAccount.confirmationPhoneDisplay} ↗
                </a>
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* Lokasi Training Center & Sekretariat (Seamless Editorial — Tanpa Card) */}
      <section id="lokasi" className="w-full py-12 sm:py-16 bg-white">
        <div className="w-full max-w-[1280px] mx-auto px-4 sm:px-6 lg:px-8 grid grid-cols-1 lg:grid-cols-2 gap-10 lg:gap-14 lg:divide-x lg:divide-slate-200">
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
              className="self-start inline-flex items-center gap-2 rounded-full bg-[#0B3B66] hover:bg-[#960E23] text-white px-5 py-2.5 text-xs font-semibold transition-colors"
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
