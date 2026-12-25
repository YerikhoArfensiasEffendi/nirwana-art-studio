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
  type SilkJourney3DController,
  type SpatialAnchorProjection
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
  const anchorElsRef = useRef<Array<HTMLElement | null>>([]);
  const sceneRef = useRef<SilkJourney3DController | null>(null);
  const lenisRef = useRef<Lenis | null>(null);

  const [activeIndex, setActiveIndex] = useState(0);
  const [hasScrolledIn, setHasScrolledIn] = useState(false);
  const [reducedMotion, setReducedMotion] = useState(false);
  const [webglUnavailable, setWebglUnavailable] = useState(false);

  const is3DActive = !reducedMotion && !webglUnavailable;

  // Apply live 3D-to-2D spatial transforms directly to each milestone DOM node (zero React re-renders per frame)
  const applyAnchorProjections = useCallback(
    (projections: readonly SpatialAnchorProjection[]) => {
      for (const proj of projections) {
        const el = anchorElsRef.current[proj.index];
        if (!el) continue;

        if (!proj.visible) {
          el.style.visibility = "hidden";
          el.style.opacity = "0";
          el.style.pointerEvents = "none";
          continue;
        }

        el.style.visibility = "visible";
        el.style.opacity = proj.opacity.toFixed(3);
        el.style.zIndex = String(proj.zIndex);
        el.style.pointerEvents = proj.isInteractive ? "auto" : "none";
        el.style.filter = proj.blurPx >= 0.25 ? `blur(${proj.blurPx.toFixed(2)}px)` : "none";
        el.style.transform = `translate3d(${proj.x.toFixed(1)}px, ${proj.y.toFixed(1)}px, 0) translate(-50%, -50%) scale(${proj.scale.toFixed(4)})`;
      }
    },
    []
  );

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

  // 2. Mount Three.js 3D Silk-Thread & Needle Scene with live 3D world-tracked text anchors
  useEffect(() => {
    if (!is3DActive) return;
    const canvas = canvasRef.current;
    const trackEl = trackRef.current;
    if (!canvas || !trackEl) return;

    const controller = createSilkJourney3DScene(
      canvas,
      stops.length,
      climaxIndex,
      applyAnchorProjections
    );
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
  }, [is3DActive, stops.length, climaxIndex, applyAnchorProjections]);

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

  // Smooth Lenis flight so the glowing needle catches up to any chosen chapter stop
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
          All 9 descriptions live in 3D world space beside their monuments,
          waiting ahead along the silk corridor as the glowing needle catches up.
         =================================================================== */}
      {is3DActive ? (
        <div
          ref={trackRef}
          className="relative w-full h-[620vh] lg:h-[680vh] overflow-x-clip bg-[#120308]"
        >
          {/* Sticky Full-Viewport 100vw x 100dvh Stage (Zero box, zero card frame) */}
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

            {/* Soft Atmospheric Edge Vignette */}
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-0"
              style={{
                background:
                  "radial-gradient(ellipse at 50% 48%, rgba(18,3,8,0) 36%, rgba(10,2,5,0.68) 100%)"
              }}
            />

            {/* 3D WORLD-TRACKED MILESTONE DESCRIPTIONS (Waiting in 3D space beside every monument) */}
            <div className="absolute inset-0 z-20 overflow-hidden pointer-events-none">
              {stops.map((stop, idx) => {
                const isActive = idx === activeIndex;
                return (
                  <article
                    key={stop.id}
                    ref={(el) => {
                      anchorElsRef.current[idx] = el;
                    }}
                    data-spatial-stop={stop.id}
                    data-active={isActive ? "true" : "false"}
                    onClick={() => {
                      if (!isActive) flyToStop(idx);
                    }}
                    style={{
                      visibility: "hidden",
                      opacity: 0,
                      willChange: "transform, opacity",
                      background:
                        "radial-gradient(ellipse at 50% 50%, rgba(16, 3, 8, 0.78) 0%, rgba(16, 3, 8, 0.56) 62%, rgba(16, 3, 8, 0) 100%)"
                    }}
                    className={`absolute top-0 left-0 w-[calc(100vw-32px)] max-w-[356px] sm:max-w-[440px] lg:w-[465px] lg:max-w-[465px] px-4 py-4 sm:px-5 sm:py-5 ${
                      !isActive ? "cursor-pointer" : ""
                    }`}
                  >
                    {(stop.isClimax || stop.isFinale) && (
                      <div
                        aria-hidden="true"
                        className="mb-2.5 h-[2px] w-24 bg-gradient-to-r from-[#F5C542] to-transparent"
                      />
                    )}

                    <div className="flex flex-wrap items-baseline justify-between gap-x-3 gap-y-1">
                      <div className="flex items-baseline gap-2.5">
                        <span className="font-serif text-2xl sm:text-3xl lg:text-4xl font-extrabold text-[#F5C542] tabular-nums leading-none">
                          {stop.yearLabel}
                        </span>
                        <span className="text-[10.5px] sm:text-[11px] font-bold uppercase tracking-[0.2em] text-rose-200/90">
                          • {stop.scope}
                        </span>
                      </div>
                      <span className="text-[11px] sm:text-xs font-medium text-rose-200/75">
                        {stop.locationTag}
                      </span>
                    </div>

                    <h3 className="mt-2 text-base sm:text-xl lg:text-2xl font-extrabold text-white leading-snug">
                      {stop.title}
                    </h3>

                    <p className="mt-1.5 text-xs sm:text-[13px] lg:text-sm italic text-[#F5DFB0]/92 leading-relaxed">
                      {stop.storyLead}
                    </p>

                    {/* Open unobstructed list on desktop; hidden-scrollbar safety on tiny screens */}
                    <ul className="no-scrollbar mt-3 space-y-1.5 sm:space-y-2 max-h-[26dvh] sm:max-h-none overflow-y-auto sm:overflow-visible overscroll-contain">
                      {stop.items.map((item) => (
                        <li
                          key={item}
                          className="flex items-start gap-2 text-[11.5px] sm:text-xs lg:text-[13px] text-rose-50/92 leading-relaxed"
                        >
                          <span
                            aria-hidden="true"
                            className="mt-1.5 w-1.5 h-1.5 rotate-45 shrink-0 bg-[#F5C542]"
                          />
                          <span>{item}</span>
                        </li>
                      ))}
                    </ul>

                    {/* Chapter navigation controls attached to each spatial stop */}
                    <div className="mt-4 pt-3 border-t border-white/15 flex items-center justify-between gap-2 text-[11px] sm:text-xs">
                      <button
                        type="button"
                        disabled={idx <= 0}
                        onClick={(e) => {
                          e.stopPropagation();
                          flyToStop(idx - 1);
                        }}
                        className="px-2.5 sm:px-3 py-1.5 rounded-lg border border-white/20 text-rose-100 hover:border-[#F5C542] hover:text-[#F5C542] disabled:opacity-35 transition-colors font-semibold"
                      >
                        ← Liku Sebelumnya
                      </button>
                      <span className="text-[11px] text-rose-200/70 tabular-nums">
                        {idx + 1} / {stops.length}
                      </span>
                      <button
                        type="button"
                        disabled={idx >= stops.length - 1}
                        onClick={(e) => {
                          e.stopPropagation();
                          flyToStop(idx + 1);
                        }}
                        className="px-2.5 sm:px-3 py-1.5 rounded-lg border border-[#D4AF37]/45 bg-[#D4AF37]/15 text-[#F5C542] hover:bg-[#D4AF37] hover:text-[#1A040A] disabled:opacity-35 transition-colors font-bold"
                      >
                        Liku Berikutnya →
                      </button>
                    </div>
                  </article>
                );
              })}
            </div>

            {/* Subtle Bottom Scroll Cue (Fades smoothly once scrolling begins) */}
            <div
              aria-hidden="true"
              className={`pointer-events-none hidden lg:flex absolute bottom-5 left-1/2 -translate-x-1/2 z-30 items-center gap-2 text-[11px] font-semibold tracking-wider text-rose-100/75 transition-opacity duration-500 ${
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
