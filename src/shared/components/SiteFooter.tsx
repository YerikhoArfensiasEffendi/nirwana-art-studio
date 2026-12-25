import Link from "next/link";
import { SITE_CONFIG } from "@/config/site";
import { SplitRevealText } from "@/shared/components/KineticMotion";

export function SiteFooter() {
  return (
    <footer className="relative w-full overflow-x-clip bg-transparent text-slate-200">
      {/* Isolated Exact-Pixel 1200px-Period 3-Layer Animated Wave (auto-pauses off-screen) */}
      <div
        aria-hidden="true"
        data-ambient-motion=""
        className="footer-wave-stage relative w-full h-[92px] sm:h-[116px] overflow-clip leading-none select-none bg-transparent -mb-[2px]"
      >
        {/* Back wave — warm translucent gold (Gunungan accent) */}
        <svg
          className="footer-wave-slow absolute bottom-[2px] left-0 h-full block"
          viewBox="0 0 3600 120"
          preserveAspectRatio="none"
        >
          <path
            fill="rgba(212, 175, 55, 0.30)"
            d="M0,56 Q300,18 600,56 T1200,56 T1800,56 T2400,56 T3000,56 T3600,56 L3600,120 L0,120 Z"
          />
        </svg>

        {/* Middle wave — crisp separated Nirwana Logo Crimson Red (zero purple blending) */}
        <svg
          className="footer-wave-mid absolute bottom-[2px] left-0 h-full block"
          viewBox="0 0 3600 120"
          preserveAspectRatio="none"
        >
          <path
            fill="#960E23"
            fillOpacity="0.82"
            d="M0,66 Q300,102 600,66 T1200,66 T1800,66 T2400,66 T3000,66 T3600,66 L3600,120 L0,120 Z"
          />
        </svg>

        {/* Front wave — seamless solid Nirwana Logo Royal Blue (#0B3B66) */}
        <svg
          className="footer-wave-front absolute bottom-[2px] left-0 h-full block"
          viewBox="0 0 3600 120"
          preserveAspectRatio="none"
        >
          <path
            fill="#0B3B66"
            d="M0,76 Q300,40 600,76 T1200,76 T1800,76 T2400,76 T3000,76 T3600,76 L3600,120 L0,120 Z"
          />
        </svg>

        {/* Solid 4px floor seal prevents any 1px sub-pixel gap between SVG and footer body */}
        <div className="absolute bottom-0 inset-x-0 h-[4px] bg-[#0B3B66]" />
      </div>

      {/* Pure Deep Royal Blue Footer Body (Crimson Red sits cleanly on the wave & highlights — zero muddy purple) */}
      <div
        className="relative w-full"
        style={{
          background:
            "linear-gradient(180deg, #0B3B66 0%, #093055 58%, #072442 100%)"
        }}
      >
        <div className="w-full px-4 sm:px-8 lg:px-14 xl:px-16 pt-10 pb-20 sm:pb-16 space-y-10 sm:space-y-12">
          {/* Top Editorial Invitation Strip (Distinct from standard corporate sitemap footer) */}
          <div className="pb-10 border-b border-white/10 flex flex-col lg:flex-row lg:items-end justify-between gap-8">
            <div className="max-w-2xl">
              <p className="text-[11px] font-bold uppercase tracking-[0.22em] text-[#F5C542]">
                {SITE_CONFIG.tagline}
              </p>
              <SplitRevealText
                text="Menari, Berkarya, Melestarikan Budaya Bersama Nirwana."
                className="mt-2 text-2xl sm:text-3xl lg:text-4xl font-extrabold text-white leading-tight"
              />
              <p className="mt-3 text-sm text-slate-300">
                Latihan rutin setiap Sabtu pukul 13.30 WIB di Training Center SLB/B Karya Bakti
                &ldquo;Don Bosco&rdquo; Wonosobo.
              </p>
            </div>

            <div data-reveal="true" className="flex flex-wrap items-center gap-5 sm:gap-6 shrink-0">
              <Link
                href="/registration"
                data-magnetic="6"
                className="inline-flex items-center gap-2 rounded-full bg-[#D4AF37] hover:bg-[#F5C542] text-slate-950 font-bold px-6 py-3 text-sm transition-colors shadow-lg"
              >
                <span>Daftar Siswa Baru</span>
                <span aria-hidden="true">→</span>
              </Link>
              <a
                href={SITE_CONFIG.contacts.admin1.waHref}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-2 text-xs sm:text-sm font-semibold text-white/90 hover:text-[#F5C542] transition-colors"
              >
                <svg className="w-[18px] h-[18px] text-[#25D366] shrink-0" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
                  <path d="M20.52 3.48A11.86 11.86 0 0 0 12.06 0C5.49 0 .14 5.35.14 11.92c0 2.1.55 4.15 1.59 5.96L0 24l6.31-1.65a11.89 11.89 0 0 0 5.74 1.46h.01c6.57 0 11.92-5.35 11.92-11.92 0-3.18-1.24-6.17-3.46-8.41zm-8.46 18.32h-.01a9.89 9.89 0 0 1-5.04-1.38l-.36-.21-3.74.98 1-3.65-.24-.37a9.87 9.87 0 0 1-1.52-5.25c0-5.46 4.44-9.9 9.91-9.9 2.64 0 5.13 1.03 7 2.9a9.85 9.85 0 0 1 2.9 7.01c0 5.46-4.44 9.87-9.9 9.87zm5.43-7.41c-.3-.15-1.76-.87-2.03-.97-.27-.1-.47-.15-.67.15-.2.3-.77.97-.94 1.17-.17.2-.35.22-.64.07-.3-.15-1.25-.46-2.38-1.47-.88-.78-1.47-1.75-1.64-2.05-.17-.3-.02-.46.13-.61.13-.13.3-.35.45-.52.15-.17.2-.3.3-.5.1-.2.05-.37-.02-.52-.07-.15-.67-1.61-.92-2.21-.24-.58-.49-.5-.67-.51h-.57c-.2 0-.52.07-.79.37-.27.3-1.04 1.02-1.04 2.48 0 1.46 1.07 2.88 1.22 3.08.15.2 2.1 3.2 5.08 4.49.71.31 1.26.49 1.69.63.71.22 1.36.19 1.87.12.57-.09 1.76-.72 2.01-1.41.25-.7.25-1.29.17-1.41-.07-.12-.27-.2-.57-.35z" />
                </svg>
                <span>: {SITE_CONFIG.contacts.admin1.phoneDisplay} (Waket)</span>
              </a>
              <a
                href={SITE_CONFIG.contacts.admin2.waHref}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-2 text-xs sm:text-sm font-semibold text-white/90 hover:text-[#F5C542] transition-colors"
              >
                <svg className="w-[18px] h-[18px] text-[#25D366] shrink-0" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
                  <path d="M20.52 3.48A11.86 11.86 0 0 0 12.06 0C5.49 0 .14 5.35.14 11.92c0 2.1.55 4.15 1.59 5.96L0 24l6.31-1.65a11.89 11.89 0 0 0 5.74 1.46h.01c6.57 0 11.92-5.35 11.92-11.92 0-3.18-1.24-6.17-3.46-8.41zm-8.46 18.32h-.01a9.89 9.89 0 0 1-5.04-1.38l-.36-.21-3.74.98 1-3.65-.24-.37a9.87 9.87 0 0 1-1.52-5.25c0-5.46 4.44-9.9 9.91-9.9 2.64 0 5.13 1.03 7 2.9a9.85 9.85 0 0 1 2.9 7.01c0 5.46-4.44 9.87-9.9 9.87zm5.43-7.41c-.3-.15-1.76-.87-2.03-.97-.27-.1-.47-.15-.67.15-.2.3-.77.97-.94 1.17-.17.2-.35.22-.64.07-.3-.15-1.25-.46-2.38-1.47-.88-.78-1.47-1.75-1.64-2.05-.17-.3-.02-.46.13-.61.13-.13.3-.35.45-.52.15-.17.2-.3.3-.5.1-.2.05-.37-.02-.52-.07-.15-.67-1.61-.92-2.21-.24-.58-.49-.5-.67-.51h-.57c-.2 0-.52.07-.79.37-.27.3-1.04 1.02-1.04 2.48 0 1.46 1.07 2.88 1.22 3.08.15.2 2.1 3.2 5.08 4.49.71.31 1.26.49 1.69.63.71.22 1.36.19 1.87.12.57-.09 1.76-.72 2.01-1.41.25-.7.25-1.29.17-1.41-.07-.12-.27-.2-.57-.35z" />
                </svg>
                <span>: {SITE_CONFIG.contacts.admin2.phoneDisplay} (Dinta)</span>
              </a>
            </div>
          </div>

          {/* Middle Balanced 3-Column Organic Directory */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-start">
            {/* Col 1: Brand Identity + Vector Social Icons */}
            <div className="lg:col-span-4 space-y-5">
              <Link href="/" data-reveal="true" data-ambient-motion="" className="inline-flex items-center gap-3.5 group">
                <img
                  src={SITE_CONFIG.logoPath}
                  alt={`Logo ${SITE_CONFIG.name}`}
                  width={56}
                  height={56}
                  loading="lazy"
                  decoding="async"
                  className="nirwana-float h-14 w-14 object-contain drop-shadow-md transition-transform duration-300 group-hover:scale-105"
                />
                <div className="flex flex-col leading-tight">
                  <span className="text-base font-extrabold tracking-wide text-white">
                    NIRWANA ART STUDIO
                  </span>
                  <span className="text-[11px] font-semibold tracking-[0.2em] uppercase text-[#F5C542] mt-0.5">
                    Wonosobo • Est. 2026
                  </span>
                </div>
              </Link>

              <p className="text-xs sm:text-sm text-slate-300 leading-relaxed">
                Resmi disahkan Dinas Pariwisata dan Kebudayaan (Disparbud) Kabupaten Wonosobo
                Tahun 2026.
              </p>

              {/* Pure Minimalist Vector Social Icons (No circle borders / cards) */}
              <div data-reveal="true" className="flex flex-wrap items-center gap-5 pt-2">
                <a
                  href={SITE_CONFIG.socials.instagram}
                  target="_blank"
                  rel="noopener noreferrer"
                  data-magnetic="6"
                  aria-label="Instagram Nirwana Art Studio Wonosobo"
                  title={`Instagram (${SITE_CONFIG.socials.instagramHandle})`}
                  className="inline-flex text-white/85 hover:text-[#F5C542] hover:-translate-y-0.5 transition-[color,transform]"
                >
                  <svg className="w-[22px] h-[22px]" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.9} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                    <rect x="2.5" y="2.5" width="19" height="19" rx="5" />
                    <circle cx="12" cy="12" r="4.2" />
                    <circle cx="17.5" cy="6.5" r="1" fill="currentColor" stroke="none" />
                  </svg>
                </a>

                <a
                  href={SITE_CONFIG.socials.instagramCostume}
                  target="_blank"
                  rel="noopener noreferrer"
                  data-magnetic="6"
                  aria-label="Instagram Sewa Kostum Nirwana Art Costum"
                  title={`Sewa Kostum (${SITE_CONFIG.socials.instagramCostumeHandle})`}
                  className="inline-flex text-white/85 hover:text-[#F5C542] hover:-translate-y-0.5 transition-[color,transform]"
                >
                  <svg className="w-[22px] h-[22px]" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.9} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                    <path d="M12 6a2 2 0 1 0-2-2" />
                    <path d="M12 6v2l8.5 5.4a1.2 1.2 0 0 1-.65 2.2H4.15a1.2 1.2 0 0 1-.65-2.2L12 8z" />
                    <path d="M6 15.6v3.4h12v-3.4" />
                  </svg>
                </a>

                <a
                  href={SITE_CONFIG.socials.tiktok}
                  target="_blank"
                  rel="noopener noreferrer"
                  data-magnetic="6"
                  aria-label="TikTok Nirwana Art Studio Wonosobo"
                  title={`TikTok (${SITE_CONFIG.socials.tiktokHandle})`}
                  className="inline-flex text-white/85 hover:text-[#F5C542] hover:-translate-y-0.5 transition-[color,transform]"
                >
                  <svg className="w-[21px] h-[21px]" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
                    <path d="M19.59 6.69a4.83 4.83 0 0 1-3.77-4.25V2h-3.45v13.67a2.89 2.89 0 0 1-2.88 2.5 2.89 2.89 0 0 1-2.89-2.89 2.89 2.89 0 0 1 2.89-2.89c.28 0 .54.04.79.1V8.96a6.33 6.33 0 0 0-.79-.05A6.34 6.34 0 0 0 3.15 15.25 6.34 6.34 0 0 0 9.49 21.6a6.34 6.34 0 0 0 6.33-6.34V8.81a8.27 8.27 0 0 0 4.77 1.52V6.89a4.85 4.85 0 0 1-1-.2z" />
                  </svg>
                </a>

                <a
                  href={SITE_CONFIG.socials.youtube}
                  target="_blank"
                  rel="noopener noreferrer"
                  data-magnetic="6"
                  aria-label="YouTube Resmi Nirwana Art Studio Wonosobo"
                  title="YouTube Resmi NASW"
                  className="inline-flex text-white/85 hover:text-[#F5C542] hover:-translate-y-0.5 transition-[color,transform]"
                >
                  <svg className="w-[23px] h-[23px]" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
                    <path d="M23.5 6.19a3.02 3.02 0 0 0-2.12-2.14C19.5 3.5 12 3.5 12 3.5s-7.5 0-9.38.55A3.02 3.02 0 0 0 .5 6.19 31.6 31.6 0 0 0 0 12a31.6 31.6 0 0 0 .5 5.81 3.02 3.02 0 0 0 2.12 2.14c1.88.55 9.38.55 9.38.55s7.5 0 9.38-.55a3.02 3.02 0 0 0 2.12-2.14A31.6 31.6 0 0 0 24 12a31.6 31.6 0 0 0-.5-5.81zM9.6 15.57V8.43L15.82 12 9.6 15.57z" />
                  </svg>
                </a>

                <a
                  href={SITE_CONFIG.socials.linktree}
                  target="_blank"
                  rel="noopener noreferrer"
                  data-magnetic="6"
                  aria-label="Linktree Resmi Nirwana Art Studio Wonosobo"
                  title="Linktree Resmi NASW"
                  className="inline-flex text-white/85 hover:text-[#F5C542] hover:-translate-y-0.5 transition-[color,transform]"
                >
                  <svg className="w-[21px] h-[21px]" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2.1} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                    <path d="M12 3v18" />
                    <path d="M5 10h14" />
                    <path d="M7.2 5.2L16.8 14.8" />
                    <path d="M16.8 5.2L7.2 14.8" />
                  </svg>
                </a>
              </div>
            </div>

            {/* Col 2: Locations & Maps */}
            <div className="lg:col-span-4 space-y-5 text-xs sm:text-sm">
              <h3 className="text-xs font-bold uppercase tracking-[0.18em] text-[#F5C542]">
                Lokasi Sanggar
              </h3>
              <div>
                <p className="text-white font-semibold">
                  {SITE_CONFIG.locations.trainingCenter.name}
                </p>
                <p className="mt-1 text-slate-300 leading-relaxed">
                  Jl. Sambek No. 33, Senden Kulon, Wonosobo Barat, Jawa Tengah 56311
                </p>
                <a
                  href={SITE_CONFIG.locations.trainingCenter.mapsUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="mt-1 inline-block text-xs font-semibold text-[#F5C542] hover:underline"
                >
                  Lihat Lokasi Latihan di Maps ↗
                </a>
              </div>
              <div className="pt-4 border-t border-white/10">
                <p className="text-white font-semibold">
                  Sekretariat — {SITE_CONFIG.locations.secretariat.name}
                </p>
                <p className="mt-1 text-slate-300 leading-relaxed">
                  Jl. Lurah Soedarto, Mudal, Kec. Mojotengah, Kab. Wonosobo 56351
                </p>
                <a
                  href={SITE_CONFIG.locations.secretariat.mapsUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="mt-1 inline-block text-xs font-semibold text-[#F5C542] hover:underline"
                >
                  Pin Nirwana di Maps ↗
                </a>
              </div>
            </div>

            {/* Col 3: Compact 2-Column Quick Index */}
            <div className="lg:col-span-4 space-y-5">
              <h3 className="text-xs font-bold uppercase tracking-[0.18em] text-[#F5C542]">
                Jelajahi Halaman
              </h3>
              <ul className="grid grid-cols-2 gap-x-6 gap-y-3 text-sm text-slate-300">
                <li><Link href="/about" className="hover:text-[#F5C542] transition-colors">Tentang Kami</Link></li>
                <li><Link href="/pengurus" className="hover:text-[#F5C542] transition-colors">Struktur &amp; Pengurus</Link></li>
                <li><Link href="/programs" className="hover:text-[#F5C542] transition-colors">Program &amp; Kelas</Link></li>
                <li><Link href="/programs#layanan" className="hover:text-[#F5C542] transition-colors">Kostum &amp; Layanan</Link></li>
                <li><Link href="/schedule" className="hover:text-[#F5C542] transition-colors">Jadwal &amp; Biaya</Link></li>
                <li><Link href="/gallery" className="hover:text-[#F5C542] transition-colors">Galeri Video</Link></li>
                <li><Link href="/events" className="hover:text-[#F5C542] transition-colors">Agenda &amp; Prestasi</Link></li>
                <li><Link href="/kebijakan-aplikasi" className="hover:text-[#F5C542] transition-colors">Kebijakan Aplikasi</Link></li>
              </ul>
            </div>
          </div>

          {/* Bottom Legal & Minimal Signature */}
          <div className="pt-6 border-t border-white/10 space-y-4">
            <div className="flex flex-col md:flex-row items-center justify-between gap-4 text-xs text-slate-400">
              <p>© 2026 {SITE_CONFIG.name}. All Rights Reserved.</p>
              <nav
                aria-label="Tautan Kebijakan & Legal"
                className="flex flex-wrap items-center justify-center gap-x-4 gap-y-2 text-slate-300"
              >
                <Link href="/privacy" className="hover:text-[#F5C542] transition-colors">
                  Kebijakan Privasi
                </Link>
                <span aria-hidden="true" className="text-white/25">•</span>
                <Link href="/terms" className="hover:text-[#F5C542] transition-colors">
                  Syarat &amp; Ketentuan
                </Link>
                <span aria-hidden="true" className="text-white/25">•</span>
                <Link href="/kebijakan-pembayaran" className="hover:text-[#F5C542] transition-colors">
                  Kebijakan Biaya &amp; SPP
                </Link>
                <span aria-hidden="true" className="text-white/25">•</span>
                <Link href="/kebijakan-aplikasi#cookie" className="hover:text-[#F5C542] transition-colors">
                  Cookie &amp; Keamanan
                </Link>
              </nav>
              <a
                data-reveal="true"
                href={SITE_CONFIG.socials.officialNews}
                target="_blank"
                rel="noopener noreferrer"
                className="hover:text-[#F5C542] transition-colors"
              >
                Liputan Pemkab Wonosobo ↗
              </a>
            </div>

            <p className="pt-3.5 border-t border-white/10 text-center text-[11px] leading-relaxed text-slate-300/90">
              <span className="text-slate-400">{SITE_CONFIG.developerCredit.label}:</span>{" "}
              <span className="font-medium text-white/95">
                {SITE_CONFIG.developerCredit.members}
              </span>{" "}
              <span className="text-slate-400">by</span>{" "}
              <span className="font-semibold text-[#F5C542]">
                {SITE_CONFIG.developerCredit.studio}
              </span>
            </p>
          </div>
        </div>
      </div>
    </footer>
  );
}
