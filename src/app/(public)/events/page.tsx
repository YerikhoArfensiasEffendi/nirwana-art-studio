import type { Metadata } from "next";
import Link from "next/link";
import { getAchievements, getPublishedEvents } from "@/modules/events";
import { PageBanner } from "@/shared/components/PageBanner";

export const metadata: Metadata = {
  title: "Agenda, Pementasan & Prestasi",
  description:
    "Agenda pementasan Road to Exhibition 2026, Grand Launching Allure Square, Workshop Make Up, kolaborasi lintas daerah, dan prestasi murid Nirwana Art Studio Wonosobo."
};

export default function EventsPage() {
  const events = getPublishedEvents();
  const achievements = getAchievements();

  return (
    <div className="w-full">
      <PageBanner
        eyebrow="AGENDA & PRESTASI"
        title="Pementasan, Kegiatan Murid & Prestasi 2026"
        subtitle="Rangkaian program panggung terbuka, kolaborasi sanggar lintas daerah, workshop tata rias, dan pencapaian prestasi siswa binaan Nirwana Art Studio Wonosobo."
        breadcrumbLabel="Agenda & Prestasi"
        image="/images/gallery/kolaborasi.jpg"
      />

      <section className="w-full py-16 bg-white">
        <div className="w-full max-w-[1280px] mx-auto px-6 lg:px-8">
          <p className="text-xs font-bold tracking-[0.18em] uppercase text-[#0E3A5D]">
            AGENDA &amp; KEGIATAN TERPUBLIKASI
          </p>
          <h2 className="mt-1 text-2xl sm:text-3xl font-bold text-slate-900">
            Dokumentasi &amp; Program Unggulan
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

      <section id="prestasi" className="w-full py-16 bg-slate-50 border-t border-slate-200">
        <div className="w-full max-w-[1280px] mx-auto px-6 lg:px-8">
          <p className="text-xs font-bold tracking-[0.18em] uppercase text-[#8B0000]">
            PRESTASI 2026
          </p>
          <h2 className="mt-1 text-2xl sm:text-3xl font-bold text-slate-900">
            Prestasi Murid &amp; Sekolah Binaan
          </h2>

          <div className="mt-8 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
            {achievements.map((item) => (
              <article
                key={item.id}
                className="rounded-2xl overflow-hidden bg-white border border-slate-200 shadow-sm flex flex-col"
              >
                <div className="relative aspect-[16/10] bg-slate-900 overflow-hidden">
                  <img
                    src={item.image}
                    alt={item.event}
                    loading="lazy"
                    className="w-full h-full object-cover"
                  />
                </div>
                <div className="p-5 flex flex-col flex-1 gap-1.5">
                  <p className="text-xs font-bold uppercase tracking-wider text-[#8B0000]">
                    {item.award}
                  </p>
                  <h3 className="text-base font-bold text-slate-900 leading-snug">{item.event}</h3>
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
