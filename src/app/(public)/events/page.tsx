import type { Metadata } from "next";
import Link from "next/link";
import { getAchievements, getPublishedEvents } from "@/modules/events";
import { PageBanner } from "@/shared/components/PageBanner";

export const metadata: Metadata = {
  title: "Agenda, Extravaganza & Prestasi",
  description:
    "Agenda rutin pelatihan, penilaian tengah cawu, penilaian akhir cawu, wisuda, Extravaganza pementasan event, dan prestasi murid Nirwana Art Studio Wonosobo."
};

const ROUTINE_AGENDA = [
  {
    number: "01",
    title: "Pelatihan Rutin",
    detail:
      "Latihan mingguan bersama untuk keenam tingkatan kelas setiap hari Sabtu di Training Center Don Bosco Wonosobo."
  },
  {
    number: "02",
    title: "Kegiatan Penilaian Tengah Cawu",
    detail:
      "Evaluasi tengah caturwulan untuk melihat perkembangan gerak, kepekaan irama, dan penguasaan tari setiap murid."
  },
  {
    number: "03",
    title: "Penilaian Akhir Cawu",
    detail:
      "Uji panggung akhir caturwulan sebagai bentuk apresiasi atas proses belajar dan kesiapan murid menuntaskan repertoar kelas."
  },
  {
    number: "04",
    title: "Wisuda",
    detail:
      "Momen pengukuhan dan perayaan kelulusan jenjang kelas bersama murid, pengajar, dan keluarga besar sanggar."
  }
] as const;

export default function EventsPage() {
  const events = getPublishedEvents();
  const achievements = getAchievements();

  return (
    <div className="w-full">
      <PageBanner
        eyebrow="AGENDA & PRESTASI"
        title="Agenda Rutin, Extravaganza & Prestasi 2026"
        subtitle="Dari latihan rutin tiap Sabtu, penilaian cawu, wisuda, pentas Extravaganza, hingga prestasi anak-anak sanggar di berbagai panggung seni."
        breadcrumbLabel="Agenda & Prestasi"
        image="/images/sanggar/event-kolaborasi-kuda-kepang.jpg"
      />

      {/* 1. Agenda Rutin */}
      <section id="agenda-rutin" className="w-full py-12 sm:py-16 bg-white border-b border-slate-200">
        <div className="w-full max-w-[1280px] mx-auto px-4 sm:px-6 lg:px-8">
          <p className="text-xs font-bold tracking-[0.18em] uppercase text-[#960E23]">
            KALENDER PEMBINAAN
          </p>
          <h2 className="mt-1 text-2xl sm:text-3xl font-bold text-[#0B3B66]">
            Agenda Rutin Nirwana Art Studio
          </h2>

          <div className="mt-10 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-8">
            {ROUTINE_AGENDA.map((item) => (
              <div
                key={item.number}
                data-reveal="true"
                className="border-t-2 border-[#0B3B66] pt-5 flex flex-col gap-2"
              >
                <span className="text-2xl font-extrabold text-[#960E23] tabular-nums">
                  {item.number}
                </span>
                <h3 className="text-lg font-bold text-slate-900 leading-snug">
                  {item.title}
                </h3>
                <p className="text-sm text-slate-600 leading-relaxed">
                  {item.detail}
                </p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* 2. Extravaganza (Event-Event & Pementasan) */}
      <section id="extravaganza" className="w-full py-12 sm:py-16 bg-white">
        <div className="w-full max-w-[1280px] mx-auto px-4 sm:px-6 lg:px-8">
          <p className="text-xs font-bold tracking-[0.18em] uppercase text-[#0E3A5D]">
            EXTRAVAGANZA &amp; EVENT PEMENTASAN
          </p>
          <h2 className="mt-1 text-2xl sm:text-3xl font-bold text-slate-900">
            Extravaganza
          </h2>

          <div className="mt-8 grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {events.map((event) => (
              <article
                key={event.slug}
                className="rounded-2xl overflow-hidden bg-white border border-slate-200 shadow-sm hover:shadow-md transition-shadow flex flex-col"
              >
                <Link
                  href={`/events/${event.slug}`}
                  className="block relative aspect-[16/10] bg-slate-900 overflow-hidden"
                >
                  <img
                    src={event.image}
                    alt={event.title}
                    loading="lazy"
                    decoding="async"
                    className="w-full h-full object-cover hover:scale-105 transition-transform duration-300"
                  />
                </Link>
                <div className="p-6 flex flex-col flex-1 justify-between gap-4">
                  <div>
                    <p className="text-xs font-semibold text-[#0E3A5D]">
                      {event.date} • {event.location}
                    </p>
                    <h3 className="mt-1.5 text-lg font-bold text-slate-900 leading-snug">
                      <Link href={`/events/${event.slug}`} className="hover:text-[#0E3A5D]">
                        {event.title}
                      </Link>
                    </h3>
                    <p className="mt-2 text-sm text-slate-600 leading-relaxed">{event.summary}</p>
                  </div>
                  <Link
                    href={`/events/${event.slug}`}
                    className="text-xs font-bold text-[#8B0000] hover:underline"
                  >
                    Baca detail kegiatan →
                  </Link>
                </div>
              </article>
            ))}
          </div>
        </div>
      </section>

      {/* 3. Prestasi */}
      <section id="prestasi" className="w-full py-12 sm:py-16 bg-slate-50 border-t border-slate-200">
        <div className="w-full max-w-[1280px] mx-auto px-4 sm:px-6 lg:px-8">
          <p className="text-xs font-bold tracking-[0.18em] uppercase text-[#8B0000]">
            PRESTASI 2026
          </p>
          <h2 className="mt-1 text-2xl sm:text-3xl font-bold text-slate-900">
            Prestasi Murid &amp; Sekolah Binaan
          </h2>

          <div className="mt-8 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-5 gap-5">
            {achievements.map((item) => (
              <article
                key={item.id}
                className="rounded-2xl overflow-hidden bg-white border border-slate-200 shadow-sm hover:shadow-md transition-shadow flex flex-col group"
              >
                <div className="relative aspect-[3/4] bg-slate-900 overflow-hidden">
                  <img
                    src={item.image}
                    alt={`${item.award} — ${item.event}`}
                    loading="lazy"
                    decoding="async"
                    className="w-full h-full object-cover object-top transition-transform duration-500 ease-out group-hover:scale-105"
                  />
                </div>
                <div className="p-4 flex flex-col flex-1 gap-1.5">
                  <p className="text-[11px] font-bold uppercase tracking-wider text-[#8B0000]">
                    {item.award}
                  </p>
                  <h3 className="text-sm font-bold text-slate-900 leading-snug">{item.event}</h3>
                  <p className="text-xs text-slate-600 mt-auto pt-2 border-t border-slate-100">
                    {item.recipient}
                  </p>
                </div>
              </article>
            ))}
          </div>
        </div>
      </section>
    </div>
  );
}
