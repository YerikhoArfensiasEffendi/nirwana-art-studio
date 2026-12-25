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
  const storyOverlayRef = useRef<HTMLElement | null>(null);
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

  // 2. Mount Three.js 3D Silk-Thread & Needle Scene with IntersectionObserver pause/resume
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
      { rootMargin: "240px 0px" }
    );
    intersectionObserver.observe(trackEl);

    return () => {
      intersectionObserver.disconnect();
      window.removeEventListener("resize", handleResize);
      controller.dispose();
      sceneRef.current = null;
    };
  }, [is3DActive, stops.length, climaxIndex]);

  // 3. GSAP ScrollTrigger master scrubber locked full-screen (top top -> bottom bottom)
  useLayoutEffect(() => {
    if (!is3DActive) return;
    const trackEl = trackRef.current;
    if (!trackEl) return;

    let lastStopIdx = 0;

    const ctx = gsap.context(() => {
      ScrollTrigger.create({
        trigger: trackEl,
        start: "top top",
        end: "bottom bottom",
        scrub: 0.45,
        onUpdate: (self) => {
          const p = Math.min(1, Math.max(0, self.progress));
          sceneRef.current?.setProgress(p);

          if (progressBarRef.current) {
            gsap.set(progressBarRef.current, { scaleX: Math.max(0.02, p) });
          }
          if (p > 0.02) {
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

  // 4. GSAP editorial reveal transition whenever active milestone chapter changes
  useLayoutEffect(() => {
    if (!is3DActive) return;
    const overlayEl = storyOverlayRef.current;
    if (!overlayEl) return;

    const ctx = gsap.context(() => {
      const items = overlayEl.querySelectorAll<HTMLElement>("[data-story-line]");
      gsap.fromTo(
        overlayEl,
        { opacity: 0, y: 18 },
        { opacity: 1, y: 0, duration: 0.48, ease: "power3.out" }
      );
      if (items.length > 0) {
        gsap.fromTo(
          items,
          { opacity: 0, y: 10 },
          { opacity: 1, y: 0, duration: 0.36, stagger: 0.04, ease: "power2.out", delay: 0.05 }
        );
      }
    }, overlayEl);

    return () => ctx.revert();
  }, [activeIndex, is3DActive]);

  // Smooth Lenis flight to any chapter stop along the full-screen scroll track
  const flyToStop = useCallback(
    (targetIdx: number) => {
      const clamped = Math.min(stops.length - 1, Math.max(0, targetIdx));
      const trackEl = trackRef.current;
      if (!trackEl || !is3DActive) {
        setActiveIndex(clamped);
        return;
      }

      const trackTop = trackEl.getBoundingClientRect().top + window.scrollY;
      const scrollableSpan = Math.max(1, trackEl.offsetHeight - window.innerHeight);
      const targetProgress = stops.length > 1 ? clamped / (stops.length - 1) : 0;
      const targetY = trackTop + scrollableSpan * targetProgress;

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
      {/* Seamless Full-Bleed Dark Velvet Section Intro Header */}
      <div className="w-full px-4 sm:px-8 lg:px-14 pt-14 sm:pt-18 pb-8 sm:pb-10 text-center bg-gradient-to-b from-[#1A040C] to-[#120308]">
        <div className="max-w-3xl mx-auto">
          <p className="text-[11px] font-bold tracking-[0.24em] uppercase text-[#F5C542]">
            PENGALAMAN DALAM BIDANG SENI &amp; BUDAYA
          </p>
          <h2 className="mt-2.5 text-2xl sm:text-3xl lg:text-4xl font-extrabold text-white tracking-tight leading-tight">
            Rekam Jejak Nasional &amp; Internasional (2016–2025)
          </h2>
          <p className="mt-3 text-sm sm:text-base text-rose-100/75 leading-relaxed">
            {summary}
          </p>

          {!webglUnavailable && (
            <div className="mt-6 flex items-center justify-center">
              <div
                role="group"
                aria-label="Mode tampilan rekam jejak"
                className="inline-flex items-center rounded-xl border border-[#D4AF37]/30 bg-[#22060F]/85 p-1 text-xs font-bold"
              >
                <button
                  type="button"
                  onClick={() => setViewMode("3d")}
                  className={`px-3.5 py-1.5 rounded-lg transition-colors ${
                    viewMode === "3d"
                      ? "bg-[#D4AF37] text-[#1A040A]"
                      : "text-rose-100/75 hover:text-white"
                  }`}
                >
                  Jelajah 3D Interaktif
                </button>
                <button
                  type="button"
                  onClick={() => setViewMode("list")}
                  className={`px-3.5 py-1.5 rounded-lg transition-colors ${
                    viewMode === "list"
                      ? "bg-[#D4AF37] text-[#1A040A]"
                      : "text-rose-100/75 hover:text-white"
                  }`}
                >
                  Ringkasan Daftar (22)
                </button>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* ===================================================================
          MODE 1: FULL-PAGE EDGE-TO-EDGE 3D WEBGL SCROLLYTELLING STAGE
         =================================================================== */}
      {is3DActive ? (
        <div
          ref={trackRef}
          className="relative w-full h-[580vh] lg:h-[640vh] overflow-x-clip bg-[#120308]"
        >
          {/* Sticky Full-Viewport 100vw x 100dvh Stage (No Box, No Card Frame) */}
          <div
            ref={stageRef}
            onPointerMove={handlePointerMove}
            onPointerLeave={handlePointerLeave}
            className="sticky top-0 h-[100dvh] w-full overflow-hidden bg-[#120308]"
          >
            {/* Three.js WebGL Full-Bleed Canvas */}
            <canvas
              ref={canvasRef}
              aria-hidden="true"
              className="absolute inset-0 w-full h-full block"
            />

            {/* Theatrical Edge Vignette & Directional Readability Scrim */}
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-0"
              style={{
                background:
                  "radial-gradient(ellipse at 50% 48%, rgba(18,3,8,0) 34%, rgba(10,2,5,0.72) 100%)"
              }}
            />
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-x-0 bottom-0 h-[46%] lg:hidden"
              style={{
                background:
                  "linear-gradient(180deg, rgba(14,3,7,0) 0%, rgba(14,3,7,0.82) 38%, rgba(14,3,7,0.96) 100%)"
              }}
            />
            {!activeStop.isFinale && (
              <div
                aria-hidden="true"
                className="pointer-events-none hidden lg:block absolute inset-0 transition-opacity duration-500"
                style={{
                  background: isLeftDesktop
                    ? "linear-gradient(90deg, rgba(14,3,7,0.88) 0%, rgba(14,3,7,0.62) 34%, rgba(14,3,7,0) 58%)"
                    : "linear-gradient(270deg, rgba(14,3,7,0.88) 0%, rgba(14,3,7,0.62) 34%, rgba(14,3,7,0) 58%)"
                }}
              />
            )}

            {/* Top HUD (Clears fixed SiteHeader cleanly without boxing the canvas) */}
            <div className="absolute inset-x-0 top-0 z-20 pt-[76px] sm:pt-[86px] px-4 sm:px-8 lg:px-14">
              <div className="flex flex-wrap items-center justify-between gap-2.5">
                <div className="inline-flex items-center gap-2 text-[11px] font-bold uppercase tracking-[0.2em] text-[#F5C542]">
                  <span>
                    Liku {activeStop.bendNumber} / {String(stops.length).padStart(2, "0")}
                  </span>
                  <span className="hidden sm:inline text-rose-200/45">•</span>
                  <span className="hidden sm:inline text-rose-100/80 font-medium tracking-normal normal-case">
                    {activeStop.locationTag}
                  </span>
                </div>

                {/* Clickable Year Navigation Rail (Zero visible scrollbar) */}
                <div
                  role="tablist"
                  aria-label="Navigasi babak 3D 2016 hingga 2026"
                  className="no-scrollbar inline-flex max-w-full items-center gap-1 rounded-xl bg-[#1D050C]/75 backdrop-blur-md border border-[#D4AF37]/25 p-1 overflow-x-auto"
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
                            ? "bg-[#D4AF37] text-[#1A040A]"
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
              <div className="mt-2.5 h-[2px] w-full bg-white/10 overflow-hidden">
                <div
                  ref={progressBarRef}
                  className="h-full w-full origin-left bg-gradient-to-r from-[#D4AF37] via-[#F5C542] to-[#C81E3A]"
                  style={{ transform: "scaleX(0.02)" }}
                />
              </div>
            </div>

            {/* OPEN EDITORIAL STORY OVERLAY (Integrated directly into full-screen canvas, ZERO scrollbar) */}
            <div className="absolute inset-x-0 bottom-0 top-[134px] sm:top-[148px] z-20 pointer-events-none flex flex-col justify-end lg:justify-center px-5 sm:px-8 lg:px-14 xl:px-20 pb-20 sm:pb-10 lg:pb-10">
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
                  ref={storyOverlayRef}
                  className={`pointer-events-auto w-full ${
                    activeStop.isFinale
                      ? "max-w-xl text-center rounded-2xl bg-[#16040A]/78 backdrop-blur-md px-6 py-6 sm:px-8 sm:py-7 border border-[#D4AF37]/35"
                      : "max-w-lg lg:max-w-[500px]"
                  }`}
                >
                  {(activeStop.isClimax || activeStop.isFinale) && (
                    <div
                      aria-hidden="true"
                      className={`mb-3 h-[2px] w-24 bg-gradient-to-r from-[#F5C542] to-transparent ${
                        activeStop.isFinale ? "mx-auto w-40 via-[#F5C542] from-transparent" : ""
                      }`}
                    />
                  )}

                  <div
                    className={`flex flex-wrap items-baseline gap-x-3 gap-y-1 ${
                      activeStop.isFinale ? "justify-center" : "justify-between"
                    }`}
                  >
                    <div className="flex items-baseline gap-2.5">
                      <span className="font-serif text-3xl sm:text-4xl font-extrabold text-[#F5C542] tabular-nums leading-none">
                        {activeStop.yearLabel}
                      </span>
                      <span className="text-[11px] font-bold uppercase tracking-[0.2em] text-rose-200/90">
                        • {activeStop.scope}
                      </span>
                    </div>
                    {!activeStop.isFinale && (
                      <span className="text-xs font-medium text-rose-200/75">
                        {activeStop.locationTag}
                      </span>
                    )}
                  </div>

                  <h3 className="mt-2.5 text-lg sm:text-2xl font-extrabold text-white leading-snug">
                    {activeStop.title}
                  </h3>

                  <p className="mt-2 text-xs sm:text-sm italic text-[#F5DFB0]/90 leading-relaxed">
                    {activeStop.storyLead}
                  </p>

                  {/* Full unobstructed milestone list on desktop; hidden-scrollbar safety on tiny screens */}
                  <ul
                    className={`no-scrollbar mt-4 space-y-2 max-h-[34dvh] sm:max-h-none overflow-y-auto sm:overflow-visible overscroll-contain ${
                      activeStop.isFinale ? "text-left" : ""
                    }`}
                  >
                    {activeStop.items.map((item) => (
                      <li
                        key={item}
                        data-story-line=""
                        className="flex items-start gap-2.5 text-xs sm:text-[13px] text-rose-50/92 leading-relaxed"
                      >
                        <span
                          aria-hidden="true"
                          className="mt-1.5 w-1.5 h-1.5 rotate-45 shrink-0 bg-[#F5C542]"
                        />
                        <span>{item}</span>
                      </li>
                    ))}
                  </ul>

                  {/* Subtle Prev / Next Flight Controls */}
                  <div className="mt-5 pt-3.5 border-t border-white/15 flex items-center justify-between gap-3 text-xs">
                    <button
                      type="button"
                      disabled={activeIndex <= 0}
                      onClick={() => flyToStop(activeIndex - 1)}
                      className="px-3 py-1.5 rounded-lg border border-white/20 text-rose-100 hover:border-[#F5C542] hover:text-[#F5C542] disabled:opacity-35 transition-colors font-semibold"
                    >
                      ← Liku Sebelumnya
                    </button>
                    <span className="text-[11px] text-rose-200/70 tabular-nums">
                      {activeIndex + 1} / {stops.length}
                    </span>
                    <button
                      type="button"
                      disabled={activeIndex >= stops.length - 1}
                      onClick={() => flyToStop(activeIndex + 1)}
                      className="px-3 py-1.5 rounded-lg border border-[#D4AF37]/45 bg-[#D4AF37]/15 text-[#F5C542] hover:bg-[#D4AF37] hover:text-[#1A040A] disabled:opacity-35 transition-colors font-bold"
                    >
                      Liku Berikutnya →
                    </button>
                  </div>
                </article>
              </div>
            </div>

            {/* Subtle Bottom Scroll Cue (Fades smoothly once scrolling begins) */}
            <div
              aria-hidden="true"
              className={`pointer-events-none hidden lg:flex absolute bottom-5 left-1/2 -translate-x-1/2 z-20 items-center gap-2 text-[11px] font-semibold tracking-wider text-rose-100/75 transition-opacity duration-500 ${
                hasScrolledIn ? "opacity-0" : "opacity-100"
              }`}
            >
              <span>Gulir pelan untuk mengikuti jarum &amp; benang sutra 3D</span>
              <span className="text-[#F5C542]">↓</span>
            </div>
          </div>
        </div>
      ) : (
        /* ===================================================================
           MODE 2: CLEAN STATIC EDITORIAL LIST (Accessible / Reduced-Motion / Fallback)
           =================================================================== */
        <div className="w-full max-w-[1280px] mx-auto px-4 sm:px-6 lg:px-8 pb-16 sm:pb-20">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {chapters.map((chapter) => (
              <article
                key={chapter.id}
                className={`rounded-2xl p-5 sm:p-6 border ${
                  chapter.isClimax
                    ? "bg-[#240812] border-[#D4AF37]/60"
                    : "bg-[#1A050D] border-white/12"
                }`}
              >
                <div className="flex items-baseline justify-between gap-2 pb-2.5 border-b border-white/10">
                  <span className="font-serif text-xl font-extrabold text-[#F5C542]">
                    {chapter.yearLabel}
                  </span>
                  <span className="text-[11px] font-bold uppercase tracking-[0.14em] text-rose-200/80">
                    Liku {chapter.bendNumber} • {chapter.scope}
                  </span>
                </div>
                <h3 className="mt-3 text-base font-extrabold text-white">
                  {chapter.title}
                </h3>
                <p className="mt-1.5 text-xs italic text-[#F5DFB0]/85 leading-relaxed">
                  {chapter.storyLead}
                </p>
                <ul className="mt-3 space-y-2">
                  {chapter.items.map((item) => (
                    <li
                      key={item}
                      className="flex items-start gap-2 text-xs text-rose-50/90 leading-relaxed"
                    >
                      <span
                        aria-hidden="true"
                        className="mt-1.5 w-1.5 h-1.5 rotate-45 shrink-0 bg-[#F5C542]"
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
