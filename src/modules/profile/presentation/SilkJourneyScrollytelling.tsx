"use client";

import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import Lenis from "lenis";
import {
  buildSilkJourneyChapters,
  type SilkJourneyChapter
} from "@/modules/profile/silk-journey";
import {
  createSilkJourney3DScene,
  type SilkJourney3DController
} from "@/modules/profile/presentation/silk-journey-3d-scene";

gsap.registerPlugin(ScrollTrigger);

interface SilkJourneyScrollytellingProps {
  readonly credentials: readonly string[];
  readonly summary: string;
}

interface StoryStop {
  readonly id: string;
  readonly bendNumber: string;
  readonly yearLabel: string;
  readonly shortYear: string;
  readonly scope: string;
  readonly title: string;
  readonly storyLead: string;
  readonly locationTag: string;
  readonly isClimax?: boolean;
  readonly isFinale?: boolean;
  readonly items: readonly string[];
}

export function SilkJourneyScrollytelling({
  credentials,
  summary
}: SilkJourneyScrollytellingProps) {
  const chapters: readonly SilkJourneyChapter[] = useMemo(
    () => buildSilkJourneyChapters(credentials),
    [credentials]
  );

  // Combine the 8 historical chapters (2016–2025) + Epilog 2026 finale stop for the 3D flight
  const stops: readonly StoryStop[] = useMemo(
    () => [
      ...chapters,
      {
        id: "epilog-2026",
        bendNumber: "09",
        yearLabel: "2026",
        shortYear: "2026",
        scope: "Muara Benang Sutra",
        title: "Lahirnya Nirwana Art Studio Wonosobo",
        storyLead:
          "Dari sepuluh tahun jejak panggung Nusantara hingga Eropa, seluruh benang karya bermuara menjadi ruang tumbuh seni bagi generasi baru Wonosobo.",
        locationTag: "Wonosobo, Jawa Tengah",
        isFinale: true,
        items: [
          "Berdiri resmi pada 24 Agustus 2026 dan disahkan Disparbud Kabupaten Wonosobo Nomor 400.6.1/094/2026.",
          "Grand Launching 13 November 2026 di Allure Square Wonosobo bersama 6 sekolah mitra dan 45+ peserta didik aktif lintas jenjang."
        ]
      }
    ],
    [chapters]
  );

  const climaxIndex = useMemo(
    () => Math.max(0, stops.findIndex((s) => s.isClimax)),
    [stops]
  );

  const trackRef = useRef<HTMLDivElement | null>(null);
  const stageRef = useRef<HTMLDivElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const progressBarRef = useRef<HTMLDivElement | null>(null);
  const storyCardRef = useRef<HTMLDivElement | null>(null);
  const sceneRef = useRef<SilkJourney3DController | null>(null);
  const lenisRef = useRef<Lenis | null>(null);

  const [activeIndex, setActiveIndex] = useState(0);
  const [hasScrolledIn, setHasScrolledIn] = useState(false);
  const [viewMode, setViewMode] = useState<"3d" | "list">("3d");
  const [webglUnavailable, setWebglUnavailable] = useState(false);

  const is3DActive = viewMode === "3d" && !webglUnavailable;

  // 1. Mount Lenis smooth scroll synchronized with GSAP ScrollTrigger while in 3D mode
  useEffect(() => {
    if (!is3DActive) return;

    const prefersReducedMotion =
      typeof window !== "undefined" &&
      window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    if (prefersReducedMotion) {
      setViewMode("list");
      return;
    }

    const htmlEl = document.documentElement;
    const prevScrollBehavior = htmlEl.style.scrollBehavior;
    htmlEl.style.scrollBehavior = "auto";

    const lenis = new Lenis({
      duration: 1.15,
      easing: (t) => Math.min(1, 1.001 - Math.pow(2, -10 * t)),
      smoothWheel: true,
      touchMultiplier: 1.35
    });
    lenisRef.current = lenis;

    const onLenisScroll = () => {
      ScrollTrigger.update();
    };
    lenis.on("scroll", onLenisScroll);

    const tickerFn = (time: number) => {
      lenis.raf(time * 1000);
    };
    gsap.ticker.add(tickerFn);
    gsap.ticker.lagSmoothing(0);

    return () => {
      gsap.ticker.remove(tickerFn);
      lenis.off("scroll", onLenisScroll);
      lenis.destroy();
      lenisRef.current = null;
      htmlEl.style.scrollBehavior = prevScrollBehavior;
    };
  }, [is3DActive]);

  // 2. Mount Three.js 3D Silk-Thread Scene with IntersectionObserver pause/resume for battery efficiency
  useEffect(() => {
    if (!is3DActive) return;
    const canvas = canvasRef.current;
    const trackEl = trackRef.current;
    if (!canvas || !trackEl) return;

    const controller = createSilkJourney3DScene(canvas, stops.length, climaxIndex);
    if (!controller) {
      setWebglUnavailable(true);
      return;
    }
    sceneRef.current = controller;
    controller.start();

    const handleResize = () => {
      controller.resize();
      ScrollTrigger.refresh();
    };
    window.addEventListener("resize", handleResize, { passive: true });

    const intersectionObserver = new IntersectionObserver(
      (entries) => {
        const visible = entries.some((entry) => entry.isIntersecting);
        if (visible) controller.start();
        else controller.pause();
      },
      { rootMargin: "200px 0px" }
    );
    intersectionObserver.observe(trackEl);

    return () => {
      intersectionObserver.disconnect();
      window.removeEventListener("resize", handleResize);
      controller.dispose();
      sceneRef.current = null;
    };
  }, [is3DActive, stops.length, climaxIndex]);

  // 3. GSAP ScrollTrigger master scrubber driving the 3D camera flight, ribbon draw, and chapter transitions
  useLayoutEffect(() => {
    if (!is3DActive) return;
    const trackEl = trackRef.current;
    if (!trackEl) return;

    let lastStopIdx = 0;

    const ctx = gsap.context(() => {
      ScrollTrigger.create({
        trigger: trackEl,
        start: () => (window.innerWidth >= 640 ? "top 76px" : "top 68px"),
        end: "bottom bottom",
        scrub: 0.45,
        onUpdate: (self) => {
          const p = Math.min(1, Math.max(0, self.progress));
          sceneRef.current?.setProgress(p);

          if (progressBarRef.current) {
            gsap.set(progressBarRef.current, { scaleX: Math.max(0.02, p) });
          }
          if (p > 0.025) {
            setHasScrolledIn(true);
          }

          const nextStop = Math.min(
            stops.length - 1,
            Math.max(0, Math.round(p * (stops.length - 1)))
          );
          if (nextStop !== lastStopIdx) {
            lastStopIdx = nextStop;
            setActiveIndex(nextStop);
          }
        }
      });

      ScrollTrigger.refresh();
    }, trackRef);

    return () => {
      ctx.revert();
    };
  }, [is3DActive, stops.length]);

  // 4. GSAP cinematic transition on the floating editorial story card whenever active stop changes
  useLayoutEffect(() => {
    if (!is3DActive) return;
    const cardEl = storyCardRef.current;
    if (!cardEl) return;

    const ctx = gsap.context(() => {
      const items = cardEl.querySelectorAll<HTMLElement>("[data-story-line]");
      gsap.fromTo(
        cardEl,
        { opacity: 0, y: 20, scale: 0.985 },
        { opacity: 1, y: 0, scale: 1, duration: 0.52, ease: "power3.out" }
      );
      if (items.length > 0) {
        gsap.fromTo(
          items,
          { opacity: 0, y: 10 },
          { opacity: 1, y: 0, duration: 0.4, stagger: 0.045, ease: "power2.out", delay: 0.06 }
        );
      }
    }, cardEl);

    return () => ctx.revert();
  }, [activeIndex, is3DActive]);

  // Fly smoothly to a chosen chapter stop via Lenis (or native smooth scroll fallback)
  const flyToStop = useCallback(
    (targetIdx: number) => {
      const clamped = Math.min(stops.length - 1, Math.max(0, targetIdx));
      const trackEl = trackRef.current;
      if (!trackEl || !is3DActive) {
        setActiveIndex(clamped);
        return;
      }

      const topOffset = window.innerWidth >= 640 ? 76 : 68;
      const trackTop = trackEl.getBoundingClientRect().top + window.scrollY;
      const startY = trackTop - topOffset;
      const endY = trackTop + trackEl.offsetHeight - window.innerHeight;
      const scrollableSpan = Math.max(1, endY - startY);
      const targetProgress = stops.length > 1 ? clamped / (stops.length - 1) : 0;
      const targetY = startY + scrollableSpan * targetProgress;

      if (lenisRef.current) {
        lenisRef.current.scrollTo(targetY, { duration: 1.25 });
      } else {
        window.scrollTo({ top: targetY, behavior: "smooth" });
      }
      setActiveIndex(clamped);
      setHasScrolledIn(true);
    },
    [is3DActive, stops.length]
  );

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!sceneRef.current || !stageRef.current) return;
    const r = stageRef.current.getBoundingClientRect();
    const nx = ((e.clientX - r.left) / r.width) * 2 - 1;
    const ny = -(((e.clientY - r.top) / r.height) * 2 - 1);
    sceneRef.current.setPointer(nx, ny);
  };

  const handlePointerLeave = () => {
    sceneRef.current?.setPointer(0, 0);
  };

  const activeStop = stops[activeIndex] ?? stops[0]!;
  const isLeftDesktop = activeIndex % 2 === 0 && !activeStop.isFinale;
  const isRightDesktop = activeIndex % 2 === 1 && !activeStop.isFinale;

  return (
    <div className="w-full">
      {/* Section Header */}
      <div className="max-w-3xl mx-auto text-center">
        <p className="text-xs font-bold tracking-[0.22em] uppercase text-[#960E23]">
          PENGALAMAN DALAM BIDANG SENI &amp; BUDAYA
        </p>
        <h2 className="mt-2 text-2xl sm:text-3xl lg:text-4xl font-extrabold text-slate-900 tracking-tight leading-tight">
          Rekam Jejak Nasional &amp; Internasional (2016–2025)
        </h2>
        <p className="mt-3.5 text-sm sm:text-base text-slate-600 leading-relaxed">
          {summary}
        </p>

        <div className="mt-5 flex flex-wrap items-center justify-center gap-3">
          {!webglUnavailable && (
            <div
              role="group"
              aria-label="Mode tampilan rekam jejak"
              className="inline-flex items-center rounded-xl border border-[#E5D7BF] bg-white p-1 text-xs font-bold shadow-sm"
            >
              <button
                type="button"
                onClick={() => setViewMode("3d")}
                className={`px-3 py-1.5 rounded-lg transition-colors ${
                  viewMode === "3d"
                    ? "bg-[#7F101D] text-white"
                    : "text-slate-600 hover:text-[#7F101D]"
                }`}
              >
                Jelajah 3D Interaktif
              </button>
              <button
                type="button"
                onClick={() => setViewMode("list")}
                className={`px-3 py-1.5 rounded-lg transition-colors ${
                  viewMode === "list"
                    ? "bg-[#7F101D] text-white"
                    : "text-slate-600 hover:text-[#7F101D]"
                }`}
              >
                Ringkasan Daftar (22)
              </button>
            </div>
          )}
        </div>
      </div>

      {/* ===================================================================
          MODE 1: 3D WEBGL SCROLLYTELLING (Three.js + GSAP ScrollTrigger + Lenis)
         =================================================================== */}
      {is3DActive ? (
        <div
          ref={trackRef}
          className="relative mt-8 sm:mt-10 h-[560vh] lg:h-[620vh] overflow-x-clip"
        >
          {/* Sticky Full-Viewport 3D Sanctuary Stage */}
          <div
            ref={stageRef}
            onPointerMove={handlePointerMove}
            onPointerLeave={handlePointerLeave}
            className="sticky top-[68px] sm:top-[76px] h-[calc(100vh-84px)] min-h-[540px] max-h-[840px] w-full rounded-3xl overflow-hidden border border-[#5E1A26] shadow-[0_24px_64px_rgba(22,4,9,0.34)] bg-[#160409]"
          >
            {/* Three.js WebGL Canvas */}
            <canvas
              ref={canvasRef}
              aria-hidden="true"
              className="absolute inset-0 w-full h-full block"
            />

            {/* Soft Vignette Framing so Story Text Always Maintains Crisp WCAG Contrast */}
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-0"
              style={{
                background:
                  "radial-gradient(ellipse at 50% 48%, rgba(22,4,9,0) 38%, rgba(16,3,7,0.68) 100%)"
              }}
            />

            {/* Top HUD: Interactive Year Compass + Silk Scroll Progress */}
            <div className="absolute inset-x-0 top-0 z-20 px-3 sm:px-6 pt-3 sm:pt-5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="inline-flex items-center gap-2 text-[11px] font-bold uppercase tracking-[0.18em] text-[#F5C542]">
                  <span>Liku {activeStop.bendNumber} / {String(stops.length).padStart(2, "0")}</span>
                  <span className="hidden sm:inline text-rose-200/50">•</span>
                  <span className="hidden sm:inline text-rose-100/80 font-semibold tracking-normal normal-case">
                    {activeStop.locationTag}
                  </span>
                </div>

                {/* Clickable Year Navigation Rail */}
                <div
                  role="tablist"
                  aria-label="Navigasi babak 3D 2016 hingga 2026"
                  className="inline-flex max-w-full items-center gap-1 rounded-xl bg-[#260710]/85 backdrop-blur-md border border-[#D4AF37]/25 p-1 overflow-x-auto"
                >
                  {stops.map((stop, idx) => {
                    const isActive = idx === activeIndex;
                    const isPast = idx < activeIndex;
                    return (
                      <button
                        key={stop.id}
                        type="button"
                        role="tab"
                        aria-selected={isActive}
                        onClick={() => flyToStop(idx)}
                        title={`Terbang ke ${stop.yearLabel}: ${stop.title}`}
                        className={`px-2 sm:px-2.5 py-1 rounded-lg text-[10.5px] sm:text-[11px] font-bold tabular-nums whitespace-nowrap transition-colors ${
                          isActive
                            ? "bg-[#D4AF37] text-[#1D050B]"
                            : isPast
                              ? "text-[#F5C542]/85 hover:bg-white/10"
                              : "text-rose-100/65 hover:text-white hover:bg-white/10"
                        }`}
                      >
                        {stop.shortYear}
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Hairline Golden Silk Progress Rail */}
              <div className="mt-2.5 h-[2px] w-full rounded-full bg-white/10 overflow-hidden">
                <div
                  ref={progressBarRef}
                  className="h-full w-full origin-left bg-gradient-to-r from-[#D4AF37] via-[#F5C542] to-[#960E23]"
                  style={{ transform: "scaleX(0.02)" }}
                />
              </div>
            </div>

            {/* FLOATING EDITORIAL STORY CARD (Alternates Left/Right Opposite the 3D Sculpture) */}
            <div className="absolute inset-x-0 bottom-0 top-[76px] sm:top-[84px] z-20 pointer-events-none flex flex-col justify-end lg:justify-center px-3.5 sm:px-6 lg:px-10 pb-4 sm:pb-6 lg:pb-8">
              <div
                className={`w-full flex ${
                  activeStop.isFinale
                    ? "justify-center"
                    : isLeftDesktop
                      ? "lg:justify-start"
                      : isRightDesktop
                        ? "lg:justify-end"
                        : "justify-center"
                }`}
              >
                <article
                  ref={storyCardRef}
                  className={`pointer-events-auto w-full max-w-lg lg:max-w-[465px] rounded-2xl p-4 sm:p-6 backdrop-blur-md transition-colors ${
                    activeStop.isClimax
                      ? "bg-[#22070F]/88 border border-[#F5C542]/60 shadow-[0_18px_48px_rgba(0,0,0,0.5)]"
                      : activeStop.isFinale
                        ? "bg-[#22070F]/90 border border-[#D4AF37]/55 shadow-[0_18px_48px_rgba(0,0,0,0.5)] text-center"
                        : "bg-[#1C050C]/84 border border-white/15 shadow-[0_18px_48px_rgba(0,0,0,0.45)]"
                  }`}
                >
                  {/* Top Antique Gold Accent Bar on Climax & Finale */}
                  {(activeStop.isClimax || activeStop.isFinale) && (
                    <div
                      aria-hidden="true"
                      className="mb-3 h-[2px] w-full rounded-full bg-gradient-to-r from-transparent via-[#F5C542] to-transparent"
                    />
                  )}

                  <div
                    className={`flex flex-wrap items-baseline gap-x-2.5 gap-y-1 ${
                      activeStop.isFinale ? "justify-center" : "justify-between"
                    }`}
                  >
                    <div className="flex items-baseline gap-2.5">
                      <span className="font-serif text-2xl sm:text-3xl font-extrabold text-[#F5C542] tabular-nums leading-none">
                        {activeStop.yearLabel}
                      </span>
                      <span className="text-[10.5px] font-bold uppercase tracking-[0.18em] text-rose-200/90">
                        • {activeStop.scope}
                      </span>
                    </div>
                    {!activeStop.isFinale && (
                      <span className="text-[11px] font-medium text-rose-200/70">
                        {activeStop.locationTag}
                      </span>
                    )}
                  </div>

                  <h3 className="mt-2.5 text-base sm:text-xl font-extrabold text-white leading-snug">
                    {activeStop.title}
                  </h3>

                  <p className="mt-1.5 text-xs sm:text-[13px] italic text-[#F5DFB0]/90 leading-relaxed">
                    {activeStop.storyLead}
                  </p>

                  {/* Scroll-safe list container for multi-milestone years (like 2019's 6 items) */}
                  <ul
                    className={`mt-3.5 space-y-2 max-h-[168px] sm:max-h-[225px] lg:max-h-[260px] overflow-y-auto overscroll-contain pr-1 ${
                      activeStop.isFinale ? "text-left" : ""
                    }`}
                  >
                    {activeStop.items.map((item) => (
                      <li
                        key={item}
                        data-story-line=""
                        className="flex items-start gap-2 text-[11.5px] sm:text-xs text-rose-50/90 leading-relaxed"
                      >
                        <span
                          aria-hidden="true"
                          className="mt-1.5 w-1.5 h-1.5 rotate-45 shrink-0 bg-[#F5C542]"
                        />
                        <span>{item}</span>
                      </li>
                    ))}
                  </ul>

                  {/* Prev / Next Chapter Flight Controls */}
                  <div className="mt-4 pt-3 border-t border-white/10 flex items-center justify-between gap-2 text-[11px]">
                    <button
                      type="button"
                      disabled={activeIndex <= 0}
                      onClick={() => flyToStop(activeIndex - 1)}
                      className="px-2.5 py-1 rounded-lg border border-white/15 text-rose-100 hover:border-[#F5C542] hover:text-[#F5C542] disabled:opacity-35 transition-colors font-semibold"
                    >
                      ← Liku Sebelumnya
                    </button>
                    <span className="text-[10.5px] text-rose-200/65 tabular-nums">
                      {activeIndex + 1} / {stops.length}
                    </span>
                    <button
                      type="button"
                      disabled={activeIndex >= stops.length - 1}
                      onClick={() => flyToStop(activeIndex + 1)}
                      className="px-2.5 py-1 rounded-lg border border-[#D4AF37]/40 bg-[#D4AF37]/15 text-[#F5C542] hover:bg-[#D4AF37] hover:text-[#1A040A] disabled:opacity-35 transition-colors font-bold"
                    >
                      Liku Berikutnya →
                    </button>
                  </div>
                </article>
              </div>
            </div>

            {/* Subtle Bottom Scroll Cue (Fades once scrolling begins) */}
            <div
              aria-hidden="true"
              className={`pointer-events-none hidden lg:flex absolute bottom-4 left-1/2 -translate-x-1/2 z-20 items-center gap-2 text-[11px] font-semibold tracking-wider text-rose-100/75 transition-opacity duration-500 ${
                hasScrolledIn ? "opacity-0" : "opacity-100"
              }`}
            >
              <span>Gulir pelan untuk menggerakkan kamera 3D mengikuti benang sutra</span>
              <span className="text-[#F5C542]">↓</span>
            </div>
          </div>
        </div>
      ) : (
        /* ===================================================================
           MODE 2: CLEAN STATIC EDITORIAL LIST (Accessible / Reduced-Motion / Fallback)
           =================================================================== */
        <div className="mt-8 sm:mt-10 rounded-3xl border border-[#E7DBC8] bg-[#FBF8F3] p-5 sm:p-8 lg:p-10 space-y-6">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
            {chapters.map((chapter) => (
              <article
                key={chapter.id}
                className={`rounded-2xl p-5 sm:p-6 ${
                  chapter.isClimax
                    ? "bg-gradient-to-br from-[#FFFDF7] to-[#FAF0D7] border border-[#D4AF37]/70"
                    : "bg-white border border-[#E7DDD0]"
                }`}
              >
                <div className="flex items-baseline justify-between gap-2 pb-2.5 border-b border-[#EFE6D8]">
                  <span className="font-serif text-xl font-extrabold text-[#7F101D]">
                    {chapter.yearLabel}
                  </span>
                  <span className="text-[11px] font-bold uppercase tracking-[0.14em] text-[#8A6512]">
                    Liku {chapter.bendNumber} • {chapter.scope}
                  </span>
                </div>
                <h3 className="mt-3 text-base font-extrabold text-slate-900">
                  {chapter.title}
                </h3>
                <p className="mt-1.5 text-xs italic text-[#6B4E2E] leading-relaxed">
                  {chapter.storyLead}
                </p>
                <ul className="mt-3 space-y-2">
                  {chapter.items.map((item) => (
                    <li
                      key={item}
                      className="flex items-start gap-2 text-xs text-slate-700 leading-relaxed"
                    >
                      <span
                        aria-hidden="true"
                        className="mt-1.5 w-1.5 h-1.5 rotate-45 shrink-0 bg-[#960E23]"
                      />
                      <span>{item}</span>
                    </li>
                  ))}
                </ul>
              </article>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
