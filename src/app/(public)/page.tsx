import Link from "next/link";
import { SITE_CONFIG } from "@/config/site";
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

const SPOTLIGHT_CARDS: readonly SpotlightCard[] = [
  {
    id: "card-pendaftaran",
    title: "Pendaftaran Siswa Baru",
    description:
      "Biaya pendaftaran Rp 50.000 dan SPP Rp 75.000/bulan. Terbuka untuk 5 kelas reguler (KB/TK hingga umum) maupun kelas privat.",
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
      "Dipimpin Waket Prasudi Puger, S.Pd., instruktur nasional BBPPMPV Yogyakarta dengan misi budaya ke Singapura dan Korea Selatan.",
    href: "/about#pendiri",
    ctaLabel: "Profil Pendiri"
  },
  {
    id: "card-kostum",
    title: "Sewa Kostum & MUA",
    description:
      "Layanan penyewaan kostum tari tradisional/daerah (@nirwana_art_costum), wardrobe, dan tata rias panggung profesional.",
    href: "/programs#layanan",
    ctaLabel: "Lihat Layanan"
  },
  {
    id: "card-mitra",
    title: "Sekolah & Sanggar Mitra",
    description:
      "Bekerja sama dengan 6+ sekolah mitra di Kabupaten Wonosobo dan jejaring sanggar tari se-Jawa Tengah.",
    href: "/about#mitra",
    ctaLabel: "Jejaring Mitra"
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

  return (
    <div className="w-full overflow-x-hidden">
      {/* 1. Full-Bleed Hero Slider */}
      <HeroCarousel slides={profile.heroSlides} />

      {/* 2. Key Studio Metrics Strip (seamless typography + scroll count-up) */}
      <MetricsCounterStrip metrics={profile.metrics} />

      {/* 3. Two-Column Full-Bleed Highlight Banners */}
      <section aria-label="Sorotan Cepat" className="w-full grid grid-cols-1 md:grid-cols-2">
        <Link
          href="/about"
          className="group relative min-h-[300px] sm:min-h-[340px] flex items-end p-8 sm:p-12 overflow-hidden bg-[#0E3A5D]"
        >
          <img
            src="/images/gallery/peresmian-allure.jpg"
            alt="Legalitas dan Profil Nirwana Art Studio Wonosobo"
            loading="lazy"
            className="absolute inset-0 w-full h-full object-cover transition-transform duration-500 group-hover:scale-105"
          />
          <div
            className="absolute inset-0"
            style={{
              background:
                "linear-gradient(to top, rgba(14, 58, 93, 0.92) 0%, rgba(14, 58, 93, 0.45) 60%, rgba(14, 58, 93, 0.15) 100%)"
            }}
          />
          <div className="relative z-10 text-white max-w-md">
            <p className="text-xs font-bold tracking-[0.18em] uppercase text-[#F5C542]">
              LEGALITAS &amp; FILOSOFI
            </p>
            <h2 className="mt-2 text-2xl sm:text-3xl font-bold leading-snug">
              Disahkan Disparbud Kabupaten Wonosobo 2026
            </h2>
            <span className="mt-5 inline-flex items-center justify-center w-11 h-11 rounded-full border border-white/60 text-white group-hover:bg-white group-hover:text-[#0E3A5D] transition-colors">
              →
            </span>
          </div>
        </Link>

        <Link
          href="/registration"
          className="group relative min-h-[300px] sm:min-h-[340px] flex items-end p-8 sm:p-12 overflow-hidden bg-[#1A0B0E]"
        >
          <img
            src="/images/sanggar/poster-pendaftaran.jpeg"
            alt="Pendaftaran Siswa Baru Nirwana Art Studio Wonosobo"
            loading="lazy"
            className="absolute inset-0 w-full h-full object-cover object-top transition-transform duration-500 group-hover:scale-105"
          />
          <div
            className="absolute inset-0"
            style={{
              background:
                "linear-gradient(to top, rgba(26, 11, 14, 0.94) 0%, rgba(139, 0, 0, 0.5) 60%, rgba(26, 11, 14, 0.2) 100%)"
            }}
          />
          <div className="relative z-10 text-white max-w-md">
            <p className="text-xs font-bold tracking-[0.18em] uppercase text-[#F5C542]">
              PENDAFTARAN TERBUKA
            </p>
            <h2 className="mt-2 text-2xl sm:text-3xl font-bold leading-snug">
              Bergabung Bersama Siswa Nirwana Art Studio
            </h2>
            <span className="mt-5 inline-flex items-center justify-center w-11 h-11 rounded-full border border-white/60 text-white group-hover:bg-white group-hover:text-[#8B0000] transition-colors">
              →
            </span>
          </div>
        </Link>
      </section>

      {/* 4. Spotlight Card Carousel */}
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

      {/* 5. Cultural Preservation & Synergy Banner */}
      <section className="w-full bg-[#0E3A5D] text-white py-16 lg:py-20">
        <div className="w-full max-w-[1280px] mx-auto px-6 lg:px-8 grid grid-cols-1 lg:grid-cols-12 gap-10 items-center">
          <div className="lg:col-span-6">
            <p className="text-xs font-bold tracking-[0.18em] uppercase text-[#F5C542] mb-2">
              PELESTARIAN &amp; KOLABORASI
            </p>
            <h2 className="text-2xl sm:text-3xl lg:text-4xl font-bold leading-tight">
              Melangkah Bersama, Menjaga Budaya Bangsa
            </h2>
            <p className="mt-4 text-sm sm:text-base text-slate-200 leading-relaxed">
              {profile.philosophy.meaning}
            </p>
            <ul className="mt-6 space-y-2.5 text-sm text-slate-100">
              {profile.philosophy.goals.map((goal) => (
                <li key={goal} className="flex items-start gap-2.5">
                  <span className="mt-1.5 w-2 h-2 rounded-full bg-[#D4AF37] shrink-0" />
                  <span>{goal}</span>
                </li>
              ))}
            </ul>
            <div className="mt-8 flex flex-wrap gap-3">
              <Link
                href="/about"
                className="inline-flex items-center gap-2 rounded-full bg-[#D4AF37] hover:bg-[#F5C542] text-slate-950 font-bold px-6 py-3 text-sm transition-colors"
              >
                <span>Kenali Nirwana Lebih Dekat</span>
                <span aria-hidden="true">→</span>
              </Link>
              <a
                href={SITE_CONFIG.contacts.admin1.waHref}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-2 rounded-full border border-white/40 hover:bg-white/10 text-white font-semibold px-6 py-3 text-sm transition-colors"
              >
                <span>Konsultasi via WhatsApp</span>
              </a>
            </div>
          </div>

          <div className="lg:col-span-6 grid grid-cols-2 gap-4">
            <div className="rounded-xl overflow-hidden aspect-[4/3] shadow-lg">
              <img
                src="/images/gallery/instruktur-1.jpg"
                alt="Instruktur Nirwana Art Studio Wonosobo"
                loading="lazy"
                className="w-full h-full object-cover"
              />
            </div>
            <div className="rounded-xl overflow-hidden aspect-[4/3] shadow-lg">
              <img
                src="/images/gallery/kolaborasi.jpg"
                alt="Kolaborasi seni budaya lintas daerah"
                loading="lazy"
                className="w-full h-full object-cover"
              />
            </div>
            <div className="col-span-2 pt-4 border-t border-white/15 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div>
                <p className="text-xs font-bold uppercase tracking-wider text-[#F5C542]">
                  Training Center Resmi
                </p>
                <p className="text-sm font-semibold text-white mt-1">
                  {SITE_CONFIG.locations.trainingCenter.name}
                </p>
                <p className="text-xs text-slate-300 mt-0.5">
                  Setiap Sabtu, 13.30 WIB • Wonosobo Barat
                </p>
              </div>
              <a
                href={SITE_CONFIG.locations.trainingCenter.mapsUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="shrink-0 inline-flex items-center gap-1.5 rounded-full bg-white text-[#0E3A5D] hover:bg-[#FFF8EC] px-4 py-2 text-xs font-bold transition-colors"
              >
                <span>Buka Google Maps</span>
                <span aria-hidden="true">↗</span>
              </a>
            </div>
          </div>
        </div>
      </section>

      {/* 6. Programs & Studio Services Tabs */}
      <ProgramsAndServicesTabs programs={programs} services={services} />

      {/* 7. News Room & Video Tabs */}
      <NewsRoomTabs
        events={events}
        achievements={achievements}
        videos={gallery.videos}
      />

      {/* 8. Partner Schools Strip */}
      <section className="w-full bg-white border-t border-slate-100 py-14">
        <div className="w-full max-w-[1280px] mx-auto px-6 lg:px-8">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-8">
            <div>
              <p className="text-xs font-bold tracking-[0.18em] uppercase text-[#8B0000]">
                JEJARING PENDIDIKAN &amp; BUDAYA
              </p>
              <h2 className="mt-1 text-xl sm:text-2xl font-bold text-slate-900">
                Sekolah Mitra &amp; Kolaborasi Pembinaan
              </h2>
            </div>
            <Link
              href="/about#mitra"
              className="text-sm font-semibold text-[#0E3A5D] hover:underline"
            >
              Lihat seluruh mitra &amp; dukungan tokoh →
            </Link>
          </div>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-x-8 gap-y-6">
            {profile.partnerSchools.map((school) => (
              <div
                key={school.name}
                data-reveal="true"
                className="border-t border-slate-200 pt-3.5 transition-colors duration-300 hover:border-[#0E3A5D]"
              >
                <p className="text-sm font-bold text-slate-900">{school.name}</p>
                <p className="text-xs text-slate-600 mt-1">{school.category}</p>
              </div>
            ))}
          </div>
        </div>
      </section>
    </div>
  );
}
