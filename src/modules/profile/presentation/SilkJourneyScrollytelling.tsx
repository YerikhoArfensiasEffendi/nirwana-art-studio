"use client";

import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import Lenis from "lenis";
import {
  buildSilkJourneyChapters,
  getScrollProgressForStop,
  mapScrollToSilkJourney,
  type SilkJourneyChapter
} from "@/modules/profile/silk-journey";
import type { SilkJourney3DController } from "@/modules/profile/presentation/silk-journey-3d-scene";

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
  const storyOverlayRef = useRef<HTMLElement | null>(null);
  const listRef = useRef<HTMLUListElement | null>(null);
  const sceneRef = useRef<SilkJourney3DController | null>(null);
  const lenisRef = useRef<Lenis | null>(null);

  const [activeIndex, setActiveIndex] = useState(0);
  const [hasScrolledIn, setHasScrolledIn] = useState(false);
  const [sceneReady, setSceneReady] = useState(false);
  const [sceneSettled, setSceneSettled] = useState(false);
  const [reducedMotion, setReducedMotion] = useState(false);
  const [webglUnavailable, setWebglUnavailable] = useState(false);

  const is3DActive = !reducedMotion && !webglUnavailable;

  // 1. Mount Lenis smooth scroll synchronized with GSAP ScrollTrigger while in 3D mode
  useEffect(() => {
    if (!is3DActive) return;

    const prefersReducedMotion =
      typeof window !== "undefined" &&
      window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    if (prefersReducedMotion) {
      setReducedMotion(true);
      return;
    }

    const htmlEl = document.documentElement;
    const prevScrollBehavior = htmlEl.style.scrollBehavior;
    htmlEl.style.scrollBehavior = "auto";

    const lenis = new Lenis({
      duration: 1.35,
      easing: (t) => Math.min(1, 1.001 - Math.pow(2, -10 * t)),
      smoothWheel: true,
      wheelMultiplier: 0.72,
      touchMultiplier: 1.15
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

  // 2. Dynamically code-split & mount Three.js 3D Scene only when #rekam-jejak nears viewport
  useEffect(() => {
    if (!is3DActive) return;
    const canvas = canvasRef.current;
    const trackEl = trackRef.current;
    if (!canvas || !trackEl) return;

    let cancelled = false;
    let mounted = false;
    let isNearTrack = false;
    let isUserIdle = false;
    let refreshTimer: number | null = null;
    let settleTimer: number | null = null;
    let idleTimer: number | null = null;
    let lastActivityAt = Date.now();
    let resizeObserver: ResizeObserver | null = null;
    const WEBGL_IDLE_PAUSE_MS = 120_000;

    const handleResize = () => {
      sceneRef.current?.resize();
      if (refreshTimer !== null) window.clearTimeout(refreshTimer);
      refreshTimer = window.setTimeout(() => {
        ScrollTrigger.refresh();
      }, 120);
    };

    const syncRunningState = () => {
      const controller = sceneRef.current;
      if (!controller) return;
      if (isNearTrack && !document.hidden && !isUserIdle) {
        controller.start();
      } else {
        controller.pause();
      }
    };

    const scheduleIdlePause = () => {
      if (idleTimer !== null) window.clearTimeout(idleTimer);
      idleTimer = window.setTimeout(() => {
        if (cancelled) return;
        isUserIdle = true;
        syncRunningState();
      }, WEBGL_IDLE_PAUSE_MS);
    };

    const handleUserActivity = () => {
      const now = Date.now();
      if (!isUserIdle && now - lastActivityAt < 1000) return;
      lastActivityAt = now;
      const wasIdle = isUserIdle;
      isUserIdle = false;
      scheduleIdlePause();
      if (wasIdle) {
        syncRunningState();
      }
    };

    const mountSceneOnce = () => {
      if (mounted || cancelled) return;
      mounted = true;
      void import("@/modules/profile/presentation/silk-journey-3d-scene")
        .then(({ createSilkJourney3DScene }) => {
          if (cancelled) return;
          const controller = createSilkJourney3DScene(canvas, stops.length, climaxIndex);
          if (!controller) {
            setWebglUnavailable(true);
            return;
          }
          sceneRef.current = controller;
          // Sync current scroll position immediately if user scrolled straight to #rekam-jejak
          const rect = trackEl.getBoundingClientRect();
          const span = Math.max(1, trackEl.offsetHeight - window.innerHeight);
          const initialP = Math.min(1, Math.max(0, -rect.top / span));
          controller.setProgress(initialP);
          syncRunningState();
          // Smooth one-time blur-to-sharp entrance when 3D scene mounts (no sudden blink)
          window.requestAnimationFrame(() => {
            if (cancelled) return;
            setSceneReady(true);
            settleTimer = window.setTimeout(() => {
              if (!cancelled) setSceneSettled(true);
            }, 820);
          });
        })
        .catch(() => {
          if (!cancelled) setWebglUnavailable(true);
        });
    };

    window.addEventListener("resize", handleResize, { passive: true });
    window.addEventListener("orientationchange", handleResize, { passive: true });
    window.addEventListener("pointermove", handleUserActivity, { passive: true });
    window.addEventListener("pointerdown", handleUserActivity, { passive: true });
    window.addEventListener("wheel", handleUserActivity, { passive: true });
    window.addEventListener("touchstart", handleUserActivity, { passive: true });
    window.addEventListener("keydown", handleUserActivity, { passive: true });
    window.addEventListener("scroll", handleUserActivity, { passive: true });
    document.addEventListener("visibilitychange", syncRunningState);
    scheduleIdlePause();

    if (typeof ResizeObserver !== "undefined" && stageRef.current) {
      resizeObserver = new ResizeObserver(() => {
        handleResize();
      });
      resizeObserver.observe(stageRef.current);
    }

    const intersectionObserver = new IntersectionObserver(
      (entries) => {
        isNearTrack = entries.some((entry) => entry.isIntersecting);
        if (isNearTrack) {
          mountSceneOnce();
        }
        syncRunningState();
      },
      { rootMargin: "550px 0px" }
    );
    intersectionObserver.observe(trackEl);

    return () => {
      cancelled = true;
      if (refreshTimer !== null) window.clearTimeout(refreshTimer);
      if (settleTimer !== null) window.clearTimeout(settleTimer);
      if (idleTimer !== null) window.clearTimeout(idleTimer);
      resizeObserver?.disconnect();
      intersectionObserver.disconnect();
      window.removeEventListener("resize", handleResize);
      window.removeEventListener("orientationchange", handleResize);
      window.removeEventListener("pointermove", handleUserActivity);
      window.removeEventListener("pointerdown", handleUserActivity);
      window.removeEventListener("wheel", handleUserActivity);
      window.removeEventListener("touchstart", handleUserActivity);
      window.removeEventListener("keydown", handleUserActivity);
      window.removeEventListener("scroll", handleUserActivity);
      document.removeEventListener("visibilitychange", syncRunningState);
      sceneRef.current?.dispose();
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

          if (p > 0.015) {
            setHasScrolledIn(true);
          }

          const { activeStopIndex } = mapScrollToSilkJourney(p, stops.length);
          if (activeStopIndex !== lastStopIdx) {
            lastStopIdx = activeStopIndex;
            setActiveIndex(activeStopIndex);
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
    if (listRef.current) {
      listRef.current.scrollTop = 0;
    }
    const overlayEl = storyOverlayRef.current;
    if (!overlayEl) return;

    const ctx = gsap.context(() => {
      const items = overlayEl.querySelectorAll<HTMLElement>("[data-story-line]");
      gsap.fromTo(
        overlayEl,
        { opacity: 0, y: 16 },
        { opacity: 1, y: 0, duration: 0.44, ease: "power3.out", force3D: true, overwrite: "auto" }
      );
      if (items.length > 0) {
        gsap.fromTo(
          items,
          { opacity: 0, y: 8 },
          {
            opacity: 1,
            y: 0,
            duration: 0.32,
            stagger: 0.035,
            ease: "power2.out",
            delay: 0.04,
            force3D: true,
            overwrite: "auto"
          }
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
      const targetProgress = getScrollProgressForStop(clamped, stops.length);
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
    if (e.pointerType === "touch") return;
    if (!sceneRef.current || !stageRef.current) return;
    const r = stageRef.current.getBoundingClientRect();
    const nx = ((e.clientX - r.left) / r.width) * 2 - 1;
    const ny = -(((e.clientY - r.top) / r.height) * 2 - 1);
    sceneRef.current.setPointer(nx, ny);
  };

  const handlePointerLeave = () => {
    sceneRef.current?.setPointer(0, 0);
  };

  // Allow wheel scrolling inside the bullet list ONLY when a very short viewport forces internal overflow
  const handleListWheel = (e: React.WheelEvent<HTMLUListElement>) => {
    const el = e.currentTarget;
    if (el.scrollHeight <= el.clientHeight + 2) return;
    const goingDown = e.deltaY > 0;
    const atTop = el.scrollTop <= 1;
    const atBottom = el.scrollTop + el.clientHeight >= el.scrollHeight - 1;
    if ((goingDown && !atBottom) || (!goingDown && !atTop)) {
      e.stopPropagation();
    }
  };

  const activeStop = stops[activeIndex] ?? stops[0]!;
  const isLeftDesktop = activeIndex % 2 === 0;
  const isRightDesktop = activeIndex % 2 === 1;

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
        </div>
      </div>

      {/* ===================================================================
          MODE 1: FULL-PAGE EDGE-TO-EDGE 3D WEBGL SCROLLYTELLING STAGE
         =================================================================== */}
      {is3DActive ? (
        <div
          ref={trackRef}
          className="relative w-full h-[480vh] sm:h-[580vh] lg:h-[680vh] overflow-x-clip bg-[#120308]"
        >
          {/* Sticky Full-Viewport 100vw x 100dvh Stage (No Box, No Card Frame) */}
          <div
            ref={stageRef}
            onPointerMove={handlePointerMove}
            onPointerLeave={handlePointerLeave}
            className="sticky top-0 h-[100dvh] w-full overflow-hidden bg-[#120308]"
          >
            {/* Three.js WebGL Full-Bleed Canvas (smooth blur-to-sharp reveal on mount, 0 idle filter cost) */}
            <canvas
              ref={canvasRef}
              aria-hidden="true"
              className={`absolute inset-0 w-full h-full block transition-[opacity,transform,filter] duration-700 ease-out ${
                sceneSettled
                  ? "opacity-100"
                  : sceneReady
                    ? "opacity-100 scale-100 blur-0"
                    : "opacity-0 scale-[1.03] blur-md"
              }`}
            />

            {/* Theatrical Edge Vignette & Directional Readability Scrim */}
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-0"
              style={{
                background:
                  "radial-gradient(ellipse at 50% 44%, rgba(18,3,8,0) 32%, rgba(10,2,5,0.72) 100%)"
              }}
            />
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-x-0 bottom-0 h-[58%] sm:h-[54%] lg:hidden"
              style={{
                background:
                  "linear-gradient(180deg, rgba(14,3,7,0) 0%, rgba(14,3,7,0.78) 28%, rgba(14,3,7,0.95) 68%, rgba(14,3,7,0.98) 100%)"
              }}
            />
            <div
              aria-hidden="true"
              className="pointer-events-none hidden lg:block absolute inset-0 transition-opacity duration-500"
              style={{
                background: isLeftDesktop
                  ? "linear-gradient(90deg, rgba(14,3,7,0.88) 0%, rgba(14,3,7,0.62) 34%, rgba(14,3,7,0) 58%)"
                  : "linear-gradient(270deg, rgba(14,3,7,0.88) 0%, rgba(14,3,7,0.62) 34%, rgba(14,3,7,0) 58%)"
              }}
            />

            {/* OPEN EDITORIAL STORY OVERLAY (Safe-boxed between SiteHeader and Sound pill on ALL viewports) */}
            <div
              className="silk-story-stage absolute inset-x-0 bottom-0 top-[68px] sm:top-[76px] z-20 pointer-events-none flex flex-col px-4 sm:px-8 lg:px-12 xl:px-20 pt-2.5 sm:pt-4"
              style={{
                paddingBottom: "max(4.65rem, calc(env(safe-area-inset-bottom) + 4.25rem))"
              }}
            >
              <div
                className={`w-full h-full min-h-0 flex ${
                  isLeftDesktop
                    ? "items-end lg:items-center justify-center lg:justify-start"
                    : isRightDesktop
                      ? "items-end lg:items-center justify-center lg:justify-end"
                      : "items-end lg:items-center justify-center"
                }`}
              >
                <article
                  ref={storyOverlayRef}
                  className="pointer-events-auto w-full max-h-[50dvh] sm:max-h-[52dvh] lg:max-h-full flex flex-col max-w-lg lg:max-w-[465px] xl:max-w-[500px]"
                >
                  <div className="shrink-0">
                    {(activeStop.isClimax || activeStop.isFinale) && (
                      <div
                        aria-hidden="true"
                        className="mb-2 sm:mb-3 h-[2px] w-24 bg-gradient-to-r from-[#F5C542] to-transparent"
                      />
                    )}

                    <div className="flex flex-wrap items-baseline justify-between gap-x-2.5 gap-y-0.5">
                      <div className="flex items-baseline gap-2">
                        <span className="silk-story-year font-serif text-2xl sm:text-3xl lg:text-4xl font-extrabold text-[#F5C542] tabular-nums leading-none">
                          {activeStop.yearLabel}
                        </span>
                        <span className="text-[10px] sm:text-[11px] font-bold uppercase tracking-[0.18em] text-rose-200/90">
                          • {activeStop.scope}
                        </span>
                      </div>
                      <span className="text-[11px] sm:text-xs font-medium text-rose-200/75">
                        {activeStop.locationTag}
                      </span>
                    </div>

                    <h3 className="silk-story-title mt-1.5 sm:mt-2.5 text-base sm:text-xl lg:text-2xl font-extrabold text-white leading-snug">
                      {activeStop.title}
                    </h3>

                    <p className="silk-story-lead mt-1 sm:mt-2 text-[11.5px] sm:text-[13px] lg:text-sm italic text-[#F5DFB0]/90 leading-relaxed">
                      {activeStop.storyLead}
                    </p>
                  </div>

                  {/* Flexible list: fits naturally on desktop; smoothly scrolls without visible scrollbar if viewport is tiny */}
                  <ul
                    ref={listRef}
                    onWheel={handleListWheel}
                    className="silk-story-list no-scrollbar min-h-0 flex-1 overflow-y-auto mt-2.5 sm:mt-3.5 flex flex-col gap-1.5 sm:gap-2"
                  >
                    {activeStop.items.map((item) => (
                      <li
                        key={item}
                        data-story-line=""
                        className="silk-story-item flex items-start gap-2 sm:gap-2.5 text-[11.5px] sm:text-[12.5px] lg:text-[13px] text-rose-50/92 leading-relaxed"
                      >
                        <span
                          aria-hidden="true"
                          className="mt-1.5 w-1.5 h-1.5 rotate-45 shrink-0 bg-[#F5C542]"
                        />
                        <span>{item}</span>
                      </li>
                    ))}
                  </ul>

                  {/* Thumb-friendly Prev / Next Flight Controls (44px min tap height on mobile) */}
                  <div className="silk-story-nav shrink-0 mt-3 sm:mt-4 pt-2.5 sm:pt-3 border-t border-white/15 flex items-center justify-between gap-2.5 text-xs">
                    <button
                      type="button"
                      disabled={activeIndex <= 0}
                      onClick={() => flyToStop(activeIndex - 1)}
                      className="min-h-[44px] sm:min-h-[36px] px-3 sm:px-3.5 py-1.5 rounded-lg border border-white/20 text-rose-100 hover:border-[#F5C542] hover:text-[#F5C542] active:scale-[0.98] disabled:opacity-35 transition-all font-semibold whitespace-nowrap"
                    >
                      <span className="sm:hidden">← Sebelumnya</span>
                      <span className="hidden sm:inline">← Liku Sebelumnya</span>
                    </button>
                    <span className="text-[11px] text-rose-200/75 tabular-nums font-medium">
                      {activeIndex + 1} / {stops.length}
                    </span>
                    <button
                      type="button"
                      disabled={activeIndex >= stops.length - 1}
                      onClick={() => flyToStop(activeIndex + 1)}
                      className="min-h-[44px] sm:min-h-[36px] px-3 sm:px-3.5 py-1.5 rounded-lg border border-[#D4AF37]/45 bg-[#D4AF37]/15 text-[#F5C542] hover:bg-[#D4AF37] hover:text-[#1A040A] active:scale-[0.98] disabled:opacity-35 transition-all font-bold whitespace-nowrap"
                    >
                      <span className="sm:hidden">Berikutnya →</span>
                      <span className="hidden sm:inline">Liku Berikutnya →</span>
                    </button>
                  </div>
                </article>
              </div>
            </div>

            {/* Subtle Bottom Scroll Cue (Fades smoothly once scrolling begins) */}
            <div
              aria-hidden="true"
              className={`pointer-events-none hidden lg:flex absolute bottom-4 left-1/2 -translate-x-1/2 z-20 items-center gap-2 text-[11px] font-semibold tracking-wider text-rose-100/75 transition-opacity duration-500 ${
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
