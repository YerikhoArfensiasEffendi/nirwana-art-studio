"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useMemo, useRef, useState } from "react";
import { SITE_CONFIG } from "@/config/site";

interface SearchIndexItem {
  readonly title: string;
  readonly href: string;
  readonly keywords: string;
  readonly group: string;
}

const SEARCH_INDEX: readonly SearchIndexItem[] = [
  { title: "Beranda Nirwana Art Studio", href: "/", keywords: "home beranda sanggar tari wonosobo", group: "Halaman" },
  { title: "Tentang Kami & Filosofi Nirwana", href: "/about", keywords: "profil sejarah disparbud pendiri waket", group: "Halaman" },
  { title: "Profil Pendiri: Waket Prasudi Puger, S.Pd.", href: "/about#pendiri", keywords: "founder koreografer sutradara instruktur", group: "Profil" },
  { title: "Struktur Organisasi & Pengurus", href: "/pengurus", keywords: "pengurus struktur ketua sekretaris bendahara dinta damar instruktur", group: "Profil" },
  { title: "Sekolah Mitra & Dukungan Tokoh", href: "/about#mitra", keywords: "don bosco smpn sdn mi bupati disparbud", group: "Profil" },
  { title: "Program Kelas & Bidang Seni", href: "/programs", keywords: "tari karawitan drama teater layanan", group: "Program" },
  { title: "Kelas Ngrayung (KB, TK A, TK B)", href: "/programs/kelas-ngrayung", keywords: "anak paud tk usia dini", group: "Kelas" },
  { title: "Kelas Tawing (SD Kelas 1 & 2)", href: "/programs/kelas-tawing", keywords: "sd kelas 1 2 anak", group: "Kelas" },
  { title: "Kelas Sindhet (SD Kelas 3 & 4)", href: "/programs/kelas-sindhet", keywords: "sd kelas 3 4 kreasi", group: "Kelas" },
  { title: "Kelas Lumaksono (SD Kelas 5 & 6)", href: "/programs/kelas-lumaksono", keywords: "sd kelas 5 6 pra remaja", group: "Kelas" },
  { title: "Kelas Nikelwarti (SMP, SMA, Mahasiswa, Umum)", href: "/programs/kelas-nikelwarti", keywords: "remaja dewasa mahasiswa umum", group: "Kelas" },
  { title: "Kelas Privat Tari", href: "/programs/kelas-privat-tari", keywords: "privat lomba fls2n khusus", group: "Kelas" },
  { title: "Sewa Kostum, MUA, Pelatih & Entertainment", href: "/programs#layanan", keywords: "kostum mua rias juri pelatih hiburan", group: "Layanan" },
  { title: "Jadwal Latihan & Rincian Biaya Resmi", href: "/schedule", keywords: "sabtu 13.30 don bosco spp 75000 pendaftaran 50000 kaos", group: "Jadwal" },
  { title: "Galeri Video YouTube & Dokumentasi", href: "/gallery", keywords: "video youtube jingle teaser foto poster", group: "Galeri" },
  { title: "Agenda, Pementasan & Prestasi 2026", href: "/events", keywords: "road to exhibition grand launching juara lomba", group: "Agenda" },
  { title: "Road to Exhibition 2026 & Lomba Reels", href: "/events/road-to-exhibition-2026", keywords: "exhibition reels damar jingle", group: "Agenda" },
  { title: "Grand Launching Allure Square Wonosobo", href: "/events/grand-launching-2026", keywords: "peresmian allure square november 2026", group: "Agenda" },
  { title: "Formulir Pendaftaran Siswa Baru", href: "/registration", keywords: "daftar registrasi siswa baru online form", group: "Pendaftaran" },
  { title: "Kebijakan Privasi & Data Pendaftaran", href: "/privacy", keywords: "privasi data retensi persetujuan wali", group: "Kebijakan" }
];

export function SiteHeader() {
  const pathname = usePathname();
  const [scrolled, setScrolled] = useState(false);
  const [lang, setLang] = useState<"ID" | "EN">("ID");
  const [langOpen, setLangOpen] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");
  const [openMobileGroups, setOpenMobileGroups] = useState<Record<string, boolean>>({});
  const dialogRef = useRef<HTMLDialogElement | null>(null);
  const searchInputRef = useRef<HTMLInputElement | null>(null);
  const langMenuRef = useRef<HTMLDivElement | null>(null);

  const isTransparentTop = pathname === "/" && !scrolled;

  useEffect(() => {
    const onScroll = () => {
      setScrolled(window.scrollY > 60);
    };
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  useEffect(() => {
    if (searchOpen) {
      const id = window.setTimeout(() => searchInputRef.current?.focus(), 100);
      return () => window.clearTimeout(id);
    }
  }, [searchOpen]);

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        setSearchOpen(false);
        setLangOpen(false);
      }
    };
    const onPointerDown = (event: PointerEvent) => {
      if (
        langMenuRef.current &&
        !langMenuRef.current.contains(event.target as Node)
      ) {
        setLangOpen(false);
      }
    };
    document.addEventListener("keydown", onKeyDown);
    document.addEventListener("pointerdown", onPointerDown);
    return () => {
      document.removeEventListener("keydown", onKeyDown);
      document.removeEventListener("pointerdown", onPointerDown);
    };
  }, []);

  const searchResults = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return SEARCH_INDEX.slice(0, 6);
    return SEARCH_INDEX.filter(
      (item) =>
        item.title.toLowerCase().includes(q) ||
        item.keywords.toLowerCase().includes(q) ||
        item.group.toLowerCase().includes(q)
    ).slice(0, 8);
  }, [searchQuery]);

  const openMobileDrawer = () => {
    const dialog = dialogRef.current;
    if (!dialog) return;
    if (typeof dialog.showModal === "function" && !dialog.open) {
      dialog.showModal();
    }
  };

  const closeMobileDrawer = () => {
    const dialog = dialogRef.current;
    if (!dialog) return;
    if (typeof dialog.close === "function" && dialog.open) {
      dialog.close();
    }
  };

  const toggleMobileGroup = (label: string) => {
    setOpenMobileGroups((prev) => ({ ...prev, [label]: !prev[label] }));
  };

  return (
    <>
      <header
        className={`fixed top-0 left-0 right-0 z-50 transition-[background-color,color,box-shadow] duration-300 ${
          isTransparentTop ? "text-white" : "bg-white text-slate-900"
        }`}
        style={
          isTransparentTop
            ? {
                background:
                  "linear-gradient(180deg, rgba(7, 22, 38, 0.72) 0%, rgba(7, 22, 38, 0.28) 58%, rgba(7, 22, 38, 0) 100%)"
              }
            : undefined
        }
      >
        <div className="relative z-10 w-full mx-auto max-w-[1280px] px-4 sm:px-6 lg:px-6 xl:px-8 flex items-center justify-between gap-3 xl:gap-4 py-3.5 lg:py-4">
          {/* Left: Brand Logo */}
          <Link
            href="/"
            className="flex items-center gap-3 shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#D4AF37] rounded-lg"
            aria-label={SITE_CONFIG.name}
          >
            <img
              src={SITE_CONFIG.logoPath}
              alt={`Logo ${SITE_CONFIG.name}`}
              width={48}
              height={48}
              className="h-10 w-10 sm:h-11 sm:w-11 object-contain drop-shadow-sm"
            />
            <div className="flex flex-col leading-tight">
              <span
                className={`text-sm sm:text-[15px] font-extrabold tracking-wide ${
                  isTransparentTop ? "text-white" : "text-[#0B3B66]"
                }`}
              >
                NIRWANA ART STUDIO
              </span>
              <span
                className={`text-[10px] font-semibold tracking-[0.2em] uppercase ${
                  isTransparentTop ? "text-[#F5C542]" : "text-[#960E23]"
                }`}
              >
                Wonosobo
              </span>
            </div>
          </Link>

          {/* Center: Clean Single-Row Navigation */}
          <nav aria-label="Navigasi Utama" className="hidden lg:flex items-center min-w-0">
            <ul className="flex items-center gap-3.5 xl:gap-6 text-[12.5px] xl:text-[13.5px] font-semibold">
              {SITE_CONFIG.navigation.map((item) => {
                const isActive =
                  item.href === "/"
                    ? pathname === "/"
                    : item.href === "/about"
                      ? pathname === "/about" || pathname === "/pengurus"
                      : pathname === item.href || pathname.startsWith(`${item.href}/`);
                return (
                  <li key={item.href} className="relative group py-2">
                    <Link
                      href={item.href}
                      aria-current={isActive ? "page" : undefined}
                      className={`nav-link-underline inline-flex items-center gap-1 transition-colors whitespace-nowrap ${
                        isTransparentTop
                          ? isActive
                            ? "text-[#F5C542]"
                            : "text-white/95 hover:text-[#F5C542]"
                          : isActive
                            ? "text-[#960E23]"
                            : "text-slate-800 hover:text-[#0B3B66]"
                      }`}
                    >
                      <span>{lang === "EN" ? item.labelEn : item.label}</span>
                      {item.children && item.children.length > 0 && (
                        <svg
                          className="w-3.5 h-3.5 opacity-70 transition-transform duration-200 group-hover:rotate-180"
                          viewBox="0 0 20 20"
                          fill="currentColor"
                          aria-hidden="true"
                        >
                          <path
                            fillRule="evenodd"
                            d="M5.23 7.21a.75.75 0 011.06.02L10 11.168l3.71-3.938a.75.75 0 111.08 1.04l-4.25 4.5a.75.75 0 01-1.08 0l-4.25-4.5a.75.75 0 01.02-1.06z"
                            clipRule="evenodd"
                          />
                        </svg>
                      )}
                    </Link>

                    {item.children && item.children.length > 0 && (
                      <ul className="opacity-0 pointer-events-none group-hover:opacity-100 group-hover:pointer-events-auto group-focus-within:opacity-100 group-focus-within:pointer-events-auto transition-all duration-200 absolute left-0 top-full w-64 rounded-xl bg-white py-2.5 shadow-xl border border-slate-100 text-slate-800 z-50">
                        {item.children.map((sub) => (
                          <li key={sub.href}>
                            <Link
                              href={sub.href}
                              className="block px-5 py-2 text-sm font-normal text-slate-700 border-l-4 border-transparent hover:border-[#960E23] hover:bg-[#FDF2F4] hover:text-[#0B3B66] transition-all"
                            >
                              {sub.label}
                            </Link>
                          </li>
                        ))}
                      </ul>
                    )}
                  </li>
                );
              })}
            </ul>
          </nav>

          {/* Right: Compact Action Controls (Search + Language + Daftar CTA) */}
          <div className="hidden lg:flex items-center gap-2.5 shrink-0">
            <button
              type="button"
              onClick={() => setSearchOpen(true)}
              aria-label="Buka pencarian"
              className={`w-9 h-9 rounded-full flex items-center justify-center transition-colors ${
                isTransparentTop
                  ? "text-white hover:bg-white/15"
                  : "text-slate-700 hover:bg-slate-100 hover:text-[#0E3A5D]"
              }`}
            >
              <svg className="w-[18px] h-[18px]" fill="none" stroke="currentColor" strokeWidth={2} viewBox="0 0 24 24" aria-hidden="true">
                <path strokeLinecap="round" strokeLinejoin="round" d="M21 21l-4.35-4.35m0 0A7.5 7.5 0 105.25 5.25a7.5 7.5 0 0011.4 11.4z" />
              </svg>
            </button>

            <div ref={langMenuRef} className="relative">
              <button
                type="button"
                onClick={() => setLangOpen((o) => !o)}
                aria-expanded={langOpen}
                aria-label="Pilih Bahasa"
                className={`flex items-center gap-1 px-2.5 py-1.5 rounded-full border text-[11px] font-bold transition-colors ${
                  isTransparentTop
                    ? "border-white/30 text-white hover:bg-white/10"
                    : "border-slate-300 text-slate-700 hover:bg-slate-100"
                }`}
              >
                <span>{lang}</span>
                <svg className="w-3 h-3" viewBox="0 0 20 20" fill="currentColor" aria-hidden="true">
                  <path
                    fillRule="evenodd"
                    d="M5.23 7.21a.75.75 0 011.06.02L10 11.168l3.71-3.938a.75.75 0 111.08 1.04l-4.25 4.5a.75.75 0 01-1.08 0l-4.25-4.5a.75.75 0 01.02-1.06z"
                    clipRule="evenodd"
                  />
                </svg>
              </button>
              {langOpen && (
                <div className="absolute right-0 mt-2 w-32 rounded-lg bg-white p-1 shadow-xl border border-slate-100 text-slate-800 z-50">
                  {(["ID", "EN"] as const).map((code) => (
                    <button
                      key={code}
                      type="button"
                      onClick={() => {
                        setLang(code);
                        setLangOpen(false);
                      }}
                      className={`w-full text-left px-3 py-1.5 text-xs rounded-md flex items-center justify-between ${
                        lang === code
                          ? "bg-[#EBF3FA] text-[#0E3A5D] font-bold"
                          : "hover:bg-slate-50 text-slate-700"
                      }`}
                    >
                      <span>{code === "ID" ? "Bahasa (ID)" : "English (EN)"}</span>
                      {lang === code && <span>✓</span>}
                    </button>
                  ))}
                </div>
              )}
            </div>

            <Link
              href="/registration"
              className={`inline-flex items-center gap-1.5 rounded-full px-3.5 xl:px-4 py-2 text-xs font-bold border transition-all whitespace-nowrap ${
                isTransparentTop
                  ? "border-[#F5C542]/80 bg-[#960E23]/80 backdrop-blur-sm text-white hover:bg-[#0B3B66] hover:text-white hover:border-[#F5C542]"
                  : "border-[#960E23] bg-[#960E23] text-white hover:bg-[#0B3B66] hover:border-[#0B3B66]"
              }`}
            >
              <span>{lang === "EN" ? "Register Now" : "Daftar Siswa"}</span>
              <span aria-hidden="true">→</span>
            </Link>
          </div>

          {/* Mobile Compact Action Bar (< 1024px) */}
          <div className="flex lg:hidden items-center gap-2">
            <button
              type="button"
              onClick={() => setSearchOpen(true)}
              aria-label="Buka pencarian"
              className={`w-11 h-11 rounded-full border flex items-center justify-center transition-colors ${
                isTransparentTop
                  ? "border-white/35 bg-slate-950/30 text-white"
                  : "border-slate-300 bg-slate-50 text-slate-900"
              }`}
            >
              <svg className="w-5 h-5" fill="none" stroke="currentColor" strokeWidth={2} viewBox="0 0 24 24" aria-hidden="true">
                <path strokeLinecap="round" strokeLinejoin="round" d="M21 21l-4.35-4.35m0 0A7.5 7.5 0 105.25 5.25a7.5 7.5 0 0011.4 11.4z" />
              </svg>
            </button>
            <button
              type="button"
              onClick={openMobileDrawer}
              aria-label="Buka menu navigasi"
              aria-controls="mobile-nav-dialog"
              className={`w-11 h-11 rounded-full border flex items-center justify-center transition-colors ${
                isTransparentTop
                  ? "border-white/35 bg-slate-950/30 text-white"
                  : "border-slate-300 bg-slate-50 text-slate-900"
              }`}
            >
              <svg className="w-5 h-5" fill="none" stroke="currentColor" strokeWidth={2} viewBox="0 0 24 24" aria-hidden="true">
                <path strokeLinecap="round" strokeLinejoin="round" d="M4 6h16M4 12h16M4 18h16" />
              </svg>
            </button>
          </div>
        </div>

        {/* Signature Wavy Bottom Edge — Exact 3600px 3-Cycle Periodic Loop (Zero Jump/Seam) */}
        <div
          aria-hidden="true"
          className={`footer-wave-stage pointer-events-none absolute left-0 right-0 top-[calc(100%-1px)] h-4 sm:h-5 overflow-hidden leading-none select-none transition-opacity duration-500 ${
            isTransparentTop ? "opacity-0" : "opacity-100"
          }`}
          style={{ filter: "drop-shadow(0 4px 8px rgba(11, 59, 102, 0.08))" }}
        >
          {/* Subtle Nirwana Crimson accent wave trailing underneath */}
          <svg
            className="footer-wave-mid absolute top-0 left-0 h-full block"
            viewBox="0 0 3600 40"
            preserveAspectRatio="none"
            shapeRendering="geometricPrecision"
          >
            <path
              fill="rgba(150, 14, 35, 0.26)"
              d="M0,0 L3600,0 L3600,22 Q3300,38 3000,22 T2400,22 T1800,22 T1200,22 T600,22 T0,22 Z"
            />
          </svg>
          {/* Seamless solid white wave extending from header */}
          <svg
            className="footer-wave-slow absolute top-0 left-0 h-full block"
            viewBox="0 0 3600 40"
            preserveAspectRatio="none"
            shapeRendering="geometricPrecision"
          >
            <path
              fill="#ffffff"
              d="M0,0 L3600,0 L3600,16 Q3300,34 3000,16 T2400,16 T1800,16 T1200,16 T600,16 T0,16 Z"
            />
          </svg>
        </div>
      </header>

      {/* Search Overlay Modal */}
      {searchOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Pencarian cepat Nirwana Art Studio"
          className="fixed inset-0 z-[9998] flex flex-col items-center px-4 pt-24 sm:pt-32"
        >
          <div
            className="fixed inset-0 bg-slate-950/80 backdrop-blur-sm"
            onClick={() => setSearchOpen(false)}
          />
          <div className="relative z-10 w-full max-w-3xl">
            <form
              onSubmit={(e) => e.preventDefault()}
              className="flex items-center gap-2 bg-white rounded-full px-5 py-2.5 shadow-2xl border border-slate-200"
            >
              <svg className="w-5 h-5 text-slate-400 shrink-0" fill="none" stroke="currentColor" strokeWidth={2} viewBox="0 0 24 24" aria-hidden="true">
                <path strokeLinecap="round" strokeLinejoin="round" d="M21 21l-4.35-4.35m0 0A7.5 7.5 0 105.25 5.25a7.5 7.5 0 0011.4 11.4z" />
              </svg>
              <input
                ref={searchInputRef}
                type="search"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Cari kelas (Ngrayung, Nikelwarti), pengurus, jadwal, biaya, atau agenda..."
                className="w-full text-sm sm:text-base text-slate-900 placeholder:text-slate-400 bg-transparent outline-none"
              />
              <button
                type="button"
                onClick={() => setSearchOpen(false)}
                aria-label="Tutup pencarian"
                className="w-10 h-10 rounded-full bg-slate-100 hover:bg-slate-200 text-slate-700 flex items-center justify-center shrink-0"
              >
                <svg className="w-5 h-5" fill="none" stroke="currentColor" strokeWidth={2} viewBox="0 0 24 24" aria-hidden="true">
                  <path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" />
                </svg>
              </button>
            </form>

            <div className="mt-3 rounded-2xl bg-white shadow-2xl border border-slate-100 overflow-hidden max-h-[55vh] overflow-y-auto divide-y divide-slate-100">
              {searchResults.length === 0 ? (
                <p className="p-5 text-sm text-slate-500">
                  Tidak ditemukan informasi untuk &ldquo;{searchQuery}&rdquo;.
                </p>
              ) : (
                searchResults.map((result) => (
                  <Link
                    key={result.href}
                    href={result.href}
                    onClick={() => setSearchOpen(false)}
                    className="flex items-center justify-between px-5 py-3.5 hover:bg-[#EBF3FA]/60 transition-colors"
                  >
                    <div>
                      <span className="text-[11px] font-semibold uppercase tracking-wider text-[#8B0000]">
                        {result.group}
                      </span>
                      <p className="text-sm font-semibold text-slate-900">{result.title}</p>
                    </div>
                    <span className="text-slate-400 text-sm">→</span>
                  </Link>
                ))
              )}
            </div>
          </div>
        </div>
      )}

      {/* Accessible Mobile Navigation <dialog> Drawer */}
      <dialog
        ref={dialogRef}
        id="mobile-nav-dialog"
        aria-label="Menu Navigasi Mobile"
        className="mobile-nav-dialog"
        onClick={(e) => {
          if (e.target === dialogRef.current) closeMobileDrawer();
        }}
      >
        <div className="absolute top-0 right-0 h-full w-[min(86vw,360px)] bg-white text-slate-900 shadow-2xl flex flex-col overflow-y-auto">
          <div className="sticky top-0 z-10 flex items-center justify-between px-5 py-4 bg-white border-b border-slate-200">
            <Link href="/" onClick={closeMobileDrawer} className="flex items-center gap-2.5">
              <img
                src={SITE_CONFIG.logoPath}
                alt={SITE_CONFIG.name}
                width={38}
                height={38}
                className="h-9 w-9 object-contain"
              />
              <span className="text-sm font-extrabold text-[#0B3B66]">NIRWANA ART STUDIO</span>
            </Link>
            <button
              type="button"
              onClick={closeMobileDrawer}
              aria-label="Tutup menu"
              className="w-10 h-10 rounded-full border border-slate-200 bg-slate-50 flex items-center justify-center text-slate-700"
            >
              <svg className="w-5 h-5" fill="none" stroke="currentColor" strokeWidth={2} viewBox="0 0 24 24" aria-hidden="true">
                <path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" />
              </svg>
            </button>
          </div>

          <nav aria-label="Navigasi Mobile" className="p-5 flex-1 flex flex-col gap-1">
            {SITE_CONFIG.navigation.map((item) => {
              const isExpanded = Boolean(openMobileGroups[item.label]);
              return (
                <div key={item.href} className="border-b border-slate-100 py-1">
                  <div className="flex items-center justify-between min-h-[44px]">
                    <Link
                      href={item.href}
                      onClick={closeMobileDrawer}
                      className="flex-1 text-base font-semibold text-slate-900 hover:text-[#0E3A5D]"
                    >
                      {lang === "EN" ? item.labelEn : item.label}
                    </Link>
                    {item.children && item.children.length > 0 && (
                      <button
                        type="button"
                        onClick={() => toggleMobileGroup(item.label)}
                        aria-expanded={isExpanded}
                        aria-label={`Buka submenu ${item.label}`}
                        className="w-10 h-10 flex items-center justify-center text-slate-500"
                      >
                        <svg
                          className={`w-4 h-4 transition-transform ${isExpanded ? "rotate-180" : ""}`}
                          viewBox="0 0 20 20"
                          fill="currentColor"
                          aria-hidden="true"
                        >
                          <path
                            fillRule="evenodd"
                            d="M5.23 7.21a.75.75 0 011.06.02L10 11.168l3.71-3.938a.75.75 0 111.08 1.04l-4.25 4.5a.75.75 0 01-1.08 0l-4.25-4.5a.75.75 0 01.02-1.06z"
                            clipRule="evenodd"
                          />
                        </svg>
                      </button>
                    )}
                  </div>
                  {item.children && isExpanded && (
                    <div className="pl-3 pb-2 flex flex-col gap-1">
                      {item.children.map((sub) => (
                        <Link
                          key={sub.href}
                          href={sub.href}
                          onClick={closeMobileDrawer}
                          className="py-1.5 pl-3 text-sm text-slate-600 border-l-2 border-slate-200 hover:border-[#8B0000] hover:text-[#0E3A5D]"
                        >
                          {sub.label}
                        </Link>
                      ))}
                    </div>
                  )}
                </div>
              );
            })}

            <div className="mt-5 pt-4 border-t border-slate-200 flex flex-col gap-3">
              <Link
                href="/registration"
                onClick={closeMobileDrawer}
                className="w-full text-center rounded-full bg-[#960E23] hover:bg-[#0B3B66] text-white font-semibold py-3 text-sm transition-colors"
              >
                {lang === "EN" ? "Register New Student" : "Pendaftaran Siswa Baru"}
              </Link>
              <div className="flex flex-wrap gap-3 text-xs font-medium text-slate-600">
                <a
                  href={SITE_CONFIG.contacts.admin1.waHref}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="hover:text-[#0E3A5D]"
                >
                  WA Waket: {SITE_CONFIG.contacts.admin1.phoneDisplay}
                </a>
                <a
                  href={SITE_CONFIG.contacts.admin2.waHref}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="hover:text-[#0E3A5D]"
                >
                  WA Dinta: {SITE_CONFIG.contacts.admin2.phoneDisplay}
                </a>
              </div>
            </div>
          </nav>
        </div>
      </dialog>
    </>
  );
}
