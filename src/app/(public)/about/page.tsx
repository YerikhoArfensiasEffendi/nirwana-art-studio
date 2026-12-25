import type { Metadata } from "next";
import Link from "next/link";
import { SITE_CONFIG } from "@/config/site";
import { getStudioProfile } from "@/modules/profile";
import { PageBanner } from "@/shared/components/PageBanner";
import { MorphingBlob } from "@/shared/components/KineticMotion";

export const metadata: Metadata = {
  title: "Tentang Kami",
  description:
    "Profil, filosofi nama Nirwana, legalitas Disparbud Kabupaten Wonosobo 2026, profil pendiri Waket Prasudi Puger S.Pd., serta sekolah dan sanggar mitra."
};

export default function AboutPage() {
  const profile = getStudioProfile();

  return (
    <div className="w-full bg-white">
      <PageBanner
        eyebrow="TENTANG KAMI"
        title="Nirwana Art Studio Wonosobo"
        subtitle={SITE_CONFIG.description}
        breadcrumbLabel="Tentang Kami"
      />

      {/* Filosofi & Logo di Kiri (Seamless Editorial — Tanpa Card) */}
      <section id="profil" className="w-full py-16 lg:py-24 bg-white">
        <div className="w-full max-w-[1280px] mx-auto px-6 lg:px-8 space-y-20">
          {/* Row 1: Logo di Kiri (animasi masuk dari kiri) + Makna Nirwana di Kanan */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-14 items-center">
            <div
              data-reveal="left"
              data-ambient-motion=""
              className="relative lg:col-span-5 flex flex-col items-center lg:items-start text-center lg:text-left"
            >
              <MorphingBlob
                color="rgba(11, 59, 102, 0.12)"
                className="absolute -left-6 -top-4 w-56 h-56"
              />
              <img
                src={SITE_CONFIG.logoPath}
                alt={`Logo Resmi ${SITE_CONFIG.name}`}
                width={260}
                height={260}
                className="relative z-10 nirwana-float w-52 h-52 sm:w-64 sm:h-64 object-contain drop-shadow-[0_14px_28px_rgba(11,59,102,0.18)]"
              />
              <div className="mt-5 max-w-sm">
                <p className="text-xs font-bold tracking-[0.18em] uppercase text-[#0E3A5D]">
                  IDENTITAS VISUAL
                </p>
                <p className="mt-1.5 text-sm text-slate-600 leading-relaxed">
                  Gunungan wayang emas membingkai siluet sepasang penari Jawa berwarna biru
                  dongker dan merah marun sebagai simbol harmoni, keluhuran tradisi, dan
                  semangat prestasi.
                </p>
              </div>
            </div>

            <div className="lg:col-span-7 space-y-6">
              <div>
                <p className="text-xs font-bold tracking-[0.18em] uppercase text-[#8B0000]">
                  FILOSOFI, VISI &amp; MISI
                </p>
                <h2 className="mt-2 text-3xl sm:text-4xl font-bold text-slate-900 leading-tight">
                  Makna &ldquo;Nirwana&rdquo; dan Semangat Berkesenian
                </h2>
                <p className="mt-5 text-base text-slate-700 leading-relaxed">
                  {profile.philosophy.meaning}
                </p>
                <p className="mt-4 text-sm sm:text-base italic text-slate-600 border-l-4 border-[#D4AF37] pl-5 py-1">
                  &ldquo;{SITE_CONFIG.descriptionEn}&rdquo;
                </p>
              </div>

              <div className="pt-6 border-t border-slate-200 space-y-6">
                <div>
                  <h3 className="text-base font-bold text-[#0E3A5D] uppercase tracking-wider mb-2.5">
                    Visi
                  </h3>
                  <p className="text-sm sm:text-base text-slate-800 leading-relaxed font-medium">
                    {profile.philosophy.vision}
                  </p>
                </div>

                <div>
                  <h3 className="text-base font-bold text-[#0E3A5D] uppercase tracking-wider mb-3.5">
                    Misi
                  </h3>
                  <ul className="space-y-3 text-sm sm:text-base text-slate-700">
                    {profile.philosophy.missions.map((mission) => (
                      <li key={mission.title} className="flex items-start gap-3">
                        <span className="mt-2 w-2 h-2 rounded-full bg-[#8B0000] shrink-0" />
                        <span className="leading-relaxed">
                          <strong className="text-slate-900">{mission.title}:</strong>{" "}
                          {mission.detail}
                        </span>
                      </li>
                    ))}
                  </ul>
                </div>
              </div>
            </div>
          </div>

          {/* Row 2: Sejarah, Legalitas & Tonggak Perjalanan (Editorial Rows — Tanpa Card) */}
          <div id="sejarah" className="pt-14 border-t border-slate-200">
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-start">
              <div className="lg:col-span-4 space-y-5">
                <div>
                  <p className="text-xs font-bold tracking-[0.18em] uppercase text-[#8B0000]">
                    LEGALITAS &amp; PERJALANAN
                  </p>
                  <h2 className="mt-2 text-2xl sm:text-3xl font-bold text-slate-900 leading-tight">
                    Sejarah, Legalitas, &amp; Tonggak Perjalanan
                  </h2>
                  <p className="mt-3 text-sm text-slate-600 leading-relaxed">
                    Kisah lahirnya sanggar, pengesahan resmi di Wonosobo, dan langkah awal merawat
                    seni budaya bersama masyarakat.
                  </p>
                </div>
                <figure data-reveal="left" className="overflow-hidden rounded-xl border border-slate-200 bg-slate-50 shadow-sm">
                  <img
                    src="/images/sanggar/surat-pengesahan-disparbud-2026.jpg"
                    alt="Surat Pengesahan Resmi Nirwana Art Studio Wonosobo Nomor 400.6.1/094/2026 dari Disparbud Kabupaten Wonosobo"
                    loading="lazy"
                    decoding="async"
                    className="w-full aspect-[3/4] object-cover"
                  />
                  <figcaption className="px-3.5 py-2.5 text-xs font-medium text-slate-600">
                    Surat Pengesahan Resmi Disparbud Kab. Wonosobo — Nomor 400.6.1/094/2026
                  </figcaption>
                </figure>
              </div>

              <dl className="lg:col-span-8 divide-y divide-slate-200 border-t border-b border-slate-200">
                <div className="py-5 grid grid-cols-1 sm:grid-cols-12 gap-2 sm:gap-6">
                  <dt className="sm:col-span-4 text-xs font-bold uppercase tracking-wider text-[#8B0000] pt-0.5">
                    Tanggal Berdiri
                  </dt>
                  <dd className="sm:col-span-8 text-base font-semibold text-slate-900">
                    {profile.philosophy.foundedDate}
                  </dd>
                </div>
                <div className="py-5 grid grid-cols-1 sm:grid-cols-12 gap-2 sm:gap-6">
                  <dt className="sm:col-span-4 text-xs font-bold uppercase tracking-wider text-[#8B0000] pt-0.5">
                    Legalitas Resmi
                  </dt>
                  <dd className="sm:col-span-8 text-sm sm:text-base text-slate-800 leading-relaxed">
                    {profile.philosophy.legalStatus}
                  </dd>
                </div>
                <div className="py-5 grid grid-cols-1 sm:grid-cols-12 gap-2 sm:gap-6">
                  <dt className="sm:col-span-4 text-xs font-bold uppercase tracking-wider text-[#8B0000] pt-0.5">
                    Grand Launching
                  </dt>
                  <dd className="sm:col-span-8 text-sm sm:text-base text-slate-800 leading-relaxed">
                    {profile.philosophy.grandLaunching}
                  </dd>
                </div>
                <div className="py-5 grid grid-cols-1 sm:grid-cols-12 gap-2 sm:gap-6">
                  <dt className="sm:col-span-4 text-xs font-bold uppercase tracking-wider text-[#0E3A5D] pt-0.5">
                    Angkatan Perdana
                  </dt>
                  <dd className="sm:col-span-8 text-sm sm:text-base text-slate-800 leading-relaxed">
                    {profile.philosophy.firstBatchHighlight}
                  </dd>
                </div>
              </dl>
            </div>
          </div>
        </div>
      </section>

      {/* Profil Pendiri (Editorial Seamless — Tanpa Card) */}
      <section id="pendiri" className="w-full py-16 lg:py-24 bg-slate-50/70 border-y border-slate-200">
        <div className="w-full max-w-[1280px] mx-auto px-6 lg:px-8">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-14 items-start">
            <div data-reveal="left" data-blur-reveal="true" className="lg:col-span-4 space-y-5">
              <div className="overflow-hidden aspect-[4/3] bg-slate-900 rounded-xl">
                <img
                  src={profile.founder.image}
                  alt={profile.founder.name}
                  loading="lazy"
                  decoding="async"
                  data-parallax="10"
                  className="w-full h-full object-cover transition-transform duration-700 ease-out hover:scale-105"
                />
              </div>
              <div className="pt-2">
                <p className="text-xs font-bold uppercase tracking-[0.18em] text-[#8B0000]">
                  PENDIRI &amp; PIMPINAN
                </p>
                <h2 className="mt-1.5 text-2xl font-extrabold text-slate-900">
                  {profile.founder.name}
                </h2>
                <p className="mt-1 text-sm text-slate-600 leading-relaxed">
                  {profile.founder.role}
                </p>
                <a
                  href={profile.founder.instagramUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="mt-4 inline-flex items-center gap-1.5 text-xs font-bold text-[#0E3A5D] hover:text-[#8B0000] hover:underline"
                >
                  <span>Instagram: {profile.founder.instagram}</span>
                  <span aria-hidden="true">↗</span>
                </a>
              </div>
            </div>

            <div className="lg:col-span-8 space-y-10">
              <div>
                <p className="text-xs font-bold tracking-[0.18em] uppercase text-[#0E3A5D]">
                  PENGALAMAN DALAM BIDANG SENI &amp; BUDAYA
                </p>
                <h2 className="mt-1.5 text-2xl sm:text-3xl font-bold text-slate-900">
                  Rekam Jejak Nasional &amp; Internasional (2016–2025)
                </h2>
                <p className="mt-3 text-base text-slate-700 leading-relaxed">
                  {profile.founder.summary}
                </p>
                <ol className="mt-6 divide-y divide-slate-200 border-t border-b border-slate-200">
                  {profile.founder.credentials.map((cred, idx) => (
                    <li
                      key={cred}
                      className="py-3.5 text-sm text-slate-700 flex items-start gap-3"
                    >
                      <span className="mt-0.5 text-xs font-extrabold text-[#960E23] tabular-nums w-6 shrink-0">
                        {String(idx + 1).padStart(2, "0")}.
                      </span>
                      <span className="leading-relaxed">{cred}</span>
                    </li>
                  ))}
                </ol>
              </div>

              <div>
                <h3 className="text-xl font-bold text-slate-900 mb-5">
                  Karya Besar &amp; Penghargaan Pementasan
                </h3>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-x-10 gap-y-6">
                  {profile.founder.majorWorks.map((work) => (
                    <div
                      key={work.title}
                      data-reveal="true"
                      className="border-t border-slate-300 pt-4"
                    >
                      <span className="text-xs font-extrabold tracking-widest uppercase text-[#8B0000]">
                        {work.year}
                      </span>
                      <h4 className="mt-1.5 text-base font-bold text-slate-900">{work.title}</h4>
                      <p className="mt-1 text-sm text-slate-600 leading-relaxed">{work.detail}</p>
                    </div>
                  ))}
                </div>
              </div>

              <p className="text-xs text-slate-500 border-l-2 border-slate-300 pl-4 leading-relaxed">
                <strong className="text-slate-700">Catatan Tim Pengajar:</strong>{" "}
                {profile.founder.activeInstructorsNote}
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* Sekolah Mitra & Dukungan Tokoh (Editorial Open Grid — Tanpa Card) */}
      <section id="mitra" className="w-full py-16 lg:py-24 bg-white">
        <div className="w-full max-w-[1280px] mx-auto px-6 lg:px-8 space-y-16">
          <div>
            <p className="text-xs font-bold tracking-[0.18em] uppercase text-[#8B0000]">
              SINERGI &amp; DUKUNGAN
            </p>
            <h2 className="mt-1.5 text-2xl sm:text-3xl font-bold text-slate-900">
              Sekolah Mitra &amp; Jejaring Budaya
            </h2>
            <div className="mt-8 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-x-8 gap-y-6">
              {profile.partnerSchools.map((school) => (
                <div
                  key={school.name}
                  data-reveal="true"
                  className="border-t border-slate-200 pt-4"
                >
                  <p className="text-base font-bold text-slate-900">{school.name}</p>
                  <p className="mt-1 text-xs text-slate-600 leading-relaxed">{school.category}</p>
                </div>
              ))}
            </div>
          </div>

          <div className="pt-12 border-t border-slate-200 grid grid-cols-1 lg:grid-cols-3 gap-10 lg:gap-12">
            <div data-reveal="true">
              <h3 className="text-base font-bold text-[#0E3A5D] uppercase tracking-wider mb-4">
                Pemerintah Kabupaten Wonosobo
              </h3>
              <ul className="space-y-2.5 text-sm text-slate-700">
                {profile.endorsements.government.map((item) => (
                  <li key={item} className="flex items-start gap-2.5">
                    <span className="text-[#D4AF37] font-bold">•</span>
                    <span>{item}</span>
                  </li>
                ))}
              </ul>
            </div>

            <div data-reveal="true">
              <h3 className="text-base font-bold text-[#0E3A5D] uppercase tracking-wider mb-4">
                Seniman &amp; Wayang Orang Nasional
              </h3>
              <ul className="space-y-2.5 text-sm text-slate-700">
                {profile.endorsements.nationalArtists.map((item) => (
                  <li key={item} className="flex items-start gap-2.5">
                    <span className="text-[#8B0000] font-bold">•</span>
                    <span>{item}</span>
                  </li>
                ))}
              </ul>
              <div className="mt-6 pt-4 border-t border-slate-200">
                <a
                  href={SITE_CONFIG.socials.officialNews}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-xs font-bold text-[#0E3A5D] hover:text-[#8B0000] hover:underline"
                >
                  Baca liputan resmi Pemkab Wonosobo (Pesona FM) ↗
                </a>
              </div>
            </div>

            <div data-reveal="true">
              <h3 className="text-base font-bold text-[#0E3A5D] uppercase tracking-wider mb-4">
                Jaringan Sanggar &amp; Lembaga Mitra
              </h3>
              <ul className="space-y-2.5 text-sm text-slate-700">
                {profile.endorsements.partnerStudios.map((item) => (
                  <li key={item} className="flex items-start gap-2.5">
                    <span className="text-[#0E3A5D] font-bold">•</span>
                    <span>{item}</span>
                  </li>
                ))}
              </ul>
            </div>
          </div>
        </div>
      </section>

      {/* Full-Width Seamless CTA Band (Pure Deep Royal Blue with Crisp Crimson Top Rule) */}
      <section
        className="w-full text-white py-14 border-t-[4px] border-[#960E23]"
        style={{
          background:
            "linear-gradient(135deg, #072645 0%, #0B3B66 60%, #0F477A 100%)"
        }}
      >
        <div className="w-full max-w-[1280px] mx-auto px-6 lg:px-8 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-6">
          <div>
            <h2 className="text-2xl sm:text-3xl font-bold">
              Ingin Mulai Menari Bersama Nirwana?
            </h2>
            <p className="text-sm sm:text-base text-slate-200 mt-1.5">
              Kenali 6 tingkatan kelas sanggar atau langsung daftarkan diri untuk latihan Sabtu nanti.
            </p>
          </div>
          <div className="flex flex-wrap gap-3 shrink-0">
            <Link
              href="/programs"
              className="rounded-full border border-white/50 text-white hover:bg-white hover:text-[#0B3B66] font-semibold px-6 py-3 text-sm transition-colors"
            >
              Lihat Kelas
            </Link>
            <Link
              href="/registration"
              className="rounded-full bg-[#D4AF37] text-slate-950 font-bold px-6 py-3 text-sm hover:bg-[#F5C542] transition-colors"
            >
              Daftar Sekarang →
            </Link>
          </div>
        </div>
      </section>
    </div>
  );
}
