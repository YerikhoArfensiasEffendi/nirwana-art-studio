import Link from "next/link";
import { getStudioProfile } from "@/modules/profile";
import { getActivePrograms, getStudioServices } from "@/modules/programs";
import { getAchievements, getPublishedEvents } from "@/modules/events";
import { getGalleryCollection } from "@/modules/gallery";
import { HeroCarousel } from "@/shared/components/HeroCarousel";
import { MetricsCounterStrip } from "@/shared/components/MetricsCounterStrip";
import {
  SpotlightCardCarousel,
  type SpotlightCard
} from "@/shared/components/SpotlightCardCarousel";
import { ProgramsAndServicesTabs } from "@/shared/components/ProgramsAndServicesTabs";
import { NewsRoomTabs } from "@/shared/components/NewsRoomTabs";
import {
  CulturalMarquee,
  ScrambleText,
  SplitRevealText
} from "@/shared/components/KineticMotion";

const MARQUEE_ITEMS: readonly string[] = [
  "Nirwana Art Studio Wonosobo",
  "Meraih Prestasi, Budaya Lestari",
  "Seni Tari Tradisi & Kreasi",
  "Karawitan & Teater",
  "Disparbud Wonosobo 2026",
  "Training Center Don Bosco"
];

const SPOTLIGHT_CARDS: readonly SpotlightCard[] = [
  {
    id: "card-pendaftaran",
    title: "Pendaftaran Siswa Baru",
    description:
      "Biaya pendaftaran Rp 50.000 dan SPP Rp 75.000/bulan. Terbuka untuk 6 tingkatan kelas mulai jenjang KB/TK hingga umum dan Kelas Kunthi (Ibu-Ibu).",
    href: "/registration",
    ctaLabel: "Daftar Online"
  },
  {
    id: "card-jadwal",
    title: "Jadwal & Lokasi Latihan",
    description:
      "Latihan rutin setiap hari Sabtu pukul 13.30 WIB di Training Center SLB/B Karya Bakti \"Don Bosco\" Wonosobo.",
    href: "/schedule",
    ctaLabel: "Lihat Jadwal"
  },
  {
    id: "card-pendiri",
    title: "Pendiri & Koreografer",
    description:
      "Dipimpin Waket Prasudi Puger, S.Pd., instruktur nasional BBPPMPV Yogyakarta dengan pengalaman pembinaan nasional dan internasional.",
    href: "/about#pendiri",
    ctaLabel: "Profil Pendiri"
  },
  {
    id: "card-kostum",
    title: "Layanan Profesional Nirwana Art Studio",
    description:
      "Layanan penyewaan kostum tari tradisional/daerah (@nirwana_art_costum), wardrobe, tata rias panggung (MUA), pelatih, juri, dan Event Tari.",
    href: "/programs#layanan",
    ctaLabel: "Lihat Layanan"
  },
  {
    id: "card-mitra",
    title: "Program Kemitraan Sekolah dan Sanggar",
    description:
      "Bekerja sama dengan 5+ sekolah mitra di Kabupaten Wonosobo, jaringan sanggar tari lintas daerah, dan dukungan tokoh budaya.",
    href: "/about#mitra",
    ctaLabel: "Program Kemitraan"
  },
  {
    id: "card-galeri",
    title: "Galeri & Jingle Resmi",
    description:
      "Tonton dokumentasi peresmian Allure Square, teaser studio, aktivitas latihan murid, serta kesan pesan orang tua.",
    href: "/gallery",
    ctaLabel: "Buka Galeri"
  }
];

export default function HomePage() {
  const profile = getStudioProfile();
  const programs = getActivePrograms();
  const services = getStudioServices();
  const events = getPublishedEvents();
  const achievements = getAchievements();
  const gallery = getGalleryCollection();

  const featuredSchools = profile.partnerSchools.slice(0, 4);
  const featuredStudios = profile.endorsements.partnerStudios.slice(0, 4);
  const featuredFigures = [
    ...profile.endorsements.government.slice(0, 2),
    ...profile.endorsements.nationalArtists
  ];

  return (
    <div className="w-full overflow-x-hidden">
      {/* 1. Full-Bleed Hero Slider */}
      <HeroCarousel slides={profile.heroSlides} />

      {/* 2. Key Studio Metrics Strip */}
      <MetricsCounterStrip metrics={profile.metrics} />

      {/* 3. News Room & Video Tabs */}
      <NewsRoomTabs
        events={events}
        achievements={achievements}
        videos={gallery.videos}
      />

      {/* Rhythmic Kinetic Marquee Divider */}
      <CulturalMarquee items={MARQUEE_ITEMS} />

      {/* 4. Two-Column Full-Bleed Highlight Banners */}
      <section aria-label="Sorotan Cepat" className="w-full grid grid-cols-1 md:grid-cols-2">
        <Link
          href="/about"
          data-reveal="left"
          data-blur-reveal="true"
          data-tilt="3"
          className="group relative min-h-[300px] sm:min-h-[340px] flex items-end p-8 sm:p-12 overflow-hidden bg-[#0B3B66]"
        >
          <img
            src="/images/gallery/peresmian-allure.jpg"
            alt="Profil Nirwana Art Studio Wonosobo"
            loading="lazy"
            decoding="async"
            data-parallax="10"
            className="absolute inset-0 w-full h-full object-cover transition-transform duration-700 ease-out group-hover:scale-105"
          />
          <div
            className="absolute inset-0"
            style={{
              background:
                "linear-gradient(to top, rgba(7, 38, 69, 0.92) 0%, rgba(11, 59, 102, 0.48) 58%, rgba(11, 59, 102, 0.12) 100%)"
            }}
          />
          <div className="relative z-10 text-white max-w-md">
            <p className="text-xs font-bold tracking-[0.18em] uppercase text-[#F5C542]">
              PROFIL SANGGAR
            </p>
            <h2 className="mt-2 text-2xl sm:text-3xl font-bold leading-snug">
              Profil Nirwana Art Studio Wonosobo
            </h2>
            <span className="mt-5 inline-flex items-center justify-center w-11 h-11 rounded-full border border-white/60 text-white group-hover:bg-white group-hover:text-[#0B3B66] transition-colors">
              →
            </span>
          </div>
        </Link>

        <Link
          href="/registration"
          data-reveal="right"
          data-blur-reveal="true"
          data-tilt="3"
          className="group relative min-h-[300px] sm:min-h-[340px] flex items-end p-8 sm:p-12 overflow-hidden bg-[#8D0E22]"
        >
          <img
            src="/images/sanggar/poster-pendaftaran.jpeg"
            alt="Pendaftaran Siswa Baru 6 Kelas Nirwana Art Studio Wonosobo"
            loading="lazy"
            decoding="async"
            data-parallax="10"
            className="absolute inset-0 w-full h-full object-cover object-top transition-transform duration-700 ease-out group-hover:scale-105"
          />
          <div
            className="absolute inset-0"
            style={{
              background:
                "linear-gradient(to top, rgba(112, 9, 26, 0.93) 0%, rgba(150, 14, 35, 0.50) 58%, rgba(112, 9, 26, 0.14) 100%)"
            }}
          />
          <div className="relative z-10 text-white max-w-md">
            <p className="text-xs font-bold tracking-[0.18em] uppercase text-[#F5C542]">
              PENDAFTARAN TERBUKA • 6 KELAS
            </p>
            <h2 className="mt-2 text-2xl sm:text-3xl font-bold leading-snug">
              Pendaftaran Siswa Baru 6 Kelas Nirwana Art Studio
            </h2>
            <span className="mt-5 inline-flex items-center justify-center w-11 h-11 rounded-full border border-white/60 text-white group-hover:bg-white group-hover:text-[#960E23] transition-colors">
              →
            </span>
          </div>
        </Link>
      </section>

      {/* 5. Spotlight Card Carousel */}
      <SpotlightCardCarousel
        eyebrow="INFORMASI & AKSES CEPAT"
        heading="Ruang Belajar & Ekosistem Sanggar"
        summary="Nirwana Art Studio Wonosobo menghadirkan wadah pembinaan seni tari, karawitan, serta drama dan teater yang terstruktur, terjangkau, dan berorientasi prestasi."
        moreHref="/schedule"
        moreLabel="Jadwal & Biaya"
        backdropImage="/images/gallery/siswa-latihan.jpg"
        backdropAlt="Latihan rutin siswa Nirwana Art Studio Wonosobo"
        cards={SPOTLIGHT_CARDS}
      />

      {/* 6. Programs & Studio Services Tabs */}
      <ProgramsAndServicesTabs programs={programs} services={services} />

      {/* 7. Program Kemitraan Sekolah, Sanggar & Dukungan Tokoh */}
      <section className="w-full bg-white border-t border-slate-100 py-16">
        <div className="w-full max-w-[1280px] mx-auto px-6 lg:px-8 space-y-10">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
            <div>
              <ScrambleText
                text="JEJARING PENDIDIKAN & BUDAYA"
                className="text-xs font-bold tracking-[0.18em] uppercase text-[#960E23]"
              />
              <SplitRevealText
                text="Program Kemitraan Sekolah dan Sanggar"
                className="mt-1 text-xl sm:text-2xl lg:text-3xl font-bold text-[#0B3B66]"
              />
            </div>
            <Link
              href="/about#mitra"
              className="text-sm font-semibold text-[#0B3B66] hover:text-[#960E23] hover:underline"
            >
              Lihat seluruh mitra &amp; dukungan tokoh →
            </Link>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-3 gap-8 lg:gap-10">
            {/* Sekolah Mitra (diringkas) */}
            <div data-reveal="true" className="space-y-4">
              <p className="text-xs font-bold uppercase tracking-[0.16em] text-[#960E23]">
                Sekolah Mitra
              </p>
              <div className="divide-y divide-slate-200 border-t border-slate-200">
                {featuredSchools.map((school) => (
                  <div
                    key={school.name}
                    className="group py-3 transition-colors duration-300"
                  >
                    <p className="var-font-morph text-sm text-slate-900 group-hover:text-[#0B3B66]">
                      {school.name}
                    </p>
                    <p className="text-xs text-slate-600 mt-0.5">{school.category}</p>
                  </div>
                ))}
              </div>
            </div>

            {/* Jaringan Sanggar Mitra */}
            <div data-reveal="true" className="space-y-4">
              <p className="text-xs font-bold uppercase tracking-[0.16em] text-[#0B3B66]">
                Sanggar Mitra
              </p>
              <div className="divide-y divide-slate-200 border-t border-slate-200">
                {featuredStudios.map((studio) => (
                  <div
                    key={studio}
                    className="group py-3 transition-colors duration-300"
                  >
                    <p className="var-font-morph text-sm text-slate-900 group-hover:text-[#0B3B66]">
                      {studio}
                    </p>
                    <p className="text-xs text-slate-600 mt-0.5">
                      Kolaborasi &amp; Jejaring Sanggar Budaya
                    </p>
                  </div>
                ))}
              </div>
            </div>

            {/* Dukungan Tokoh & Seniman */}
            <div data-reveal="true" className="space-y-4">
              <p className="text-xs font-bold uppercase tracking-[0.16em] text-[#960E23]">
                Dukungan Tokoh &amp; Seniman
              </p>
              <div className="divide-y divide-slate-200 border-t border-slate-200">
                {featuredFigures.map((figure) => (
                  <div
                    key={figure}
                    className="group py-3 transition-colors duration-300"
                  >
                    <p className="text-sm font-semibold text-slate-900 leading-snug group-hover:text-[#0B3B66] transition-colors">
                      {figure}
                    </p>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
