"use client";

import { useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import {
  buildSilkJourneyChapters,
  type SilkJourneyChapter
} from "@/modules/profile/silk-journey";

gsap.registerPlugin(ScrollTrigger);

interface SilkJourneyScrollytellingProps {
  readonly credentials: readonly string[];
  readonly summary: string;
}

interface ComputedSilkGeometry {
  readonly width: number;
  readonly height: number;
  readonly mainPath: string;
  readonly filamentPath: string;
  readonly knots: readonly { readonly x: number; readonly y: number }[];
}

function buildSinuousPaths(
  knots: readonly { readonly x: number; readonly y: number }[],
  width: number,
  height: number,
  isDesktop: boolean
): { readonly mainPath: string; readonly filamentPath: string } {
  if (knots.length === 0) return { mainPath: "", filamentPath: "" };

  const first = knots[0]!;
  const last = knots[knots.length - 1]!;
  const startY = Math.max(12, first.y - 54);
  const endY = Math.min(height - 16, last.y + 64);

  const swingMain = isDesktop ? Math.min(92, Math.max(52, width * 0.082)) : 12;
  const swingAlt = isDesktop ? swingMain * 0.52 : 7;

  // Main golden-maroon silk sash curving gracefully through every milestone knot
  const mainParts: string[] = [];
  const startOffsetX = isDesktop ? first.x + swingMain * 0.45 : first.x;
  mainParts.push(`M ${startOffsetX.toFixed(1)} ${startY.toFixed(1)}`);
  mainParts.push(
    `C ${startOffsetX.toFixed(1)} ${(startY + 26).toFixed(1)}, ${first.x.toFixed(1)} ${(first.y - 26).toFixed(1)}, ${first.x.toFixed(1)} ${first.y.toFixed(1)}`
  );

  for (let i = 0; i < knots.length - 1; i++) {
    const a = knots[i]!;
    const b = knots[i + 1]!;
    const dy = b.y - a.y;
    const dir = i % 2 === 0 ? 1 : -1;
    const cp1x = a.x + dir * swingMain;
    const cp1y = a.y + dy * 0.36;
    const cp2x = b.x - dir * swingMain;
    const cp2y = a.y + dy * 0.66;
    mainParts.push(
      `C ${cp1x.toFixed(1)} ${cp1y.toFixed(1)}, ${cp2x.toFixed(1)} ${cp2y.toFixed(1)}, ${b.x.toFixed(1)} ${b.y.toFixed(1)}`
    );
  }

  const endTargetX = isDesktop ? width * 0.5 : last.x;
  mainParts.push(
    `C ${last.x.toFixed(1)} ${(last.y + 34).toFixed(1)}, ${endTargetX.toFixed(1)} ${(endY - 24).toFixed(1)}, ${endTargetX.toFixed(1)} ${endY.toFixed(1)}`
  );

  // Companion ethereal golden silk filament weaving gently around the main sash
  const filParts: string[] = [];
  const filStartX = isDesktop ? first.x - swingAlt * 0.55 : first.x + 4;
  filParts.push(`M ${filStartX.toFixed(1)} ${(startY + 6).toFixed(1)}`);
  filParts.push(
    `C ${(first.x - swingAlt).toFixed(1)} ${(startY + 32).toFixed(1)}, ${(first.x + swingAlt * 0.4).toFixed(1)} ${(first.y - 24).toFixed(1)}, ${first.x.toFixed(1)} ${first.y.toFixed(1)}`
  );

  for (let i = 0; i < knots.length - 1; i++) {
    const a = knots[i]!;
    const b = knots[i + 1]!;
    const dy = b.y - a.y;
    const dir = i % 2 === 0 ? -1 : 1;
    const cp1x = a.x + dir * swingAlt;
    const cp1y = a.y + dy * 0.32;
    const cp2x = b.x - dir * swingAlt;
    const cp2y = a.y + dy * 0.7;
    filParts.push(
      `C ${cp1x.toFixed(1)} ${cp1y.toFixed(1)}, ${cp2x.toFixed(1)} ${cp2y.toFixed(1)}, ${b.x.toFixed(1)} ${b.y.toFixed(1)}`
    );
  }

  filParts.push(
    `C ${(last.x + swingAlt * 0.4).toFixed(1)} ${(last.y + 32).toFixed(1)}, ${endTargetX.toFixed(1)} ${(endY - 22).toFixed(1)}, ${endTargetX.toFixed(1)} ${endY.toFixed(1)}`
  );

  return {
    mainPath: mainParts.join(" "),
    filamentPath: filParts.join(" ")
  };
}

export function SilkJourneyScrollytelling({
  credentials,
  summary
}: SilkJourneyScrollytellingProps) {
  const chapters = useMemo(
    () => buildSilkJourneyChapters(credentials),
    [credentials]
  );

  const rootRef = useRef<HTMLDivElement | null>(null);
  const stageRef = useRef<HTMLDivElement | null>(null);
  const mainPathRef = useRef<SVGPathElement | null>(null);
  const filamentPathRef = useRef<SVGPathElement | null>(null);
  const orbRef = useRef<SVGGElement | null>(null);

  const knotRefs = useRef<(HTMLDivElement | null)[]>([]);
  const bendRefs = useRef<(HTMLElement | null)[]>([]);
  const storyCardRefs = useRef<(HTMLDivElement | null)[]>([]);
  const watermarkRefs = useRef<(HTMLSpanElement | null)[]>([]);

  const [activeIndex, setActiveIndex] = useState(0);
  const [geometry, setGeometry] = useState<ComputedSilkGeometry>({
    width: 1000,
    height: 1600,
    mainPath: "",
    filamentPath: "",
    knots: []
  });

  // Measure real knot anchor coordinates whenever viewport resizes so the silk thread
  // passes through the exact center of every milestone bend on phone, tablet, and desktop.
  useEffect(() => {
    const stageEl = stageRef.current;
    if (!stageEl) return;

    const measure = () => {
      const stageRect = stageEl.getBoundingClientRect();
      if (stageRect.width < 10 || stageRect.height < 10) return;
      const isDesktop = window.innerWidth >= 1024;
      const knots: { x: number; y: number }[] = [];

      for (let i = 0; i < chapters.length; i++) {
        const knotEl = knotRefs.current[i];
        if (!knotEl) continue;
        const r = knotEl.getBoundingClientRect();
        knots.push({
          x: r.left - stageRect.left + r.width / 2,
          y: r.top - stageRect.top + r.height / 2
        });
      }

      const { mainPath, filamentPath } = buildSinuousPaths(
        knots,
        stageRect.width,
        stageRect.height,
        isDesktop
      );

      setGeometry((prev) => {
        if (
          Math.abs(prev.width - stageRect.width) < 1 &&
          Math.abs(prev.height - stageRect.height) < 1 &&
          prev.mainPath === mainPath
        ) {
          return prev;
        }
        return {
          width: stageRect.width,
          height: stageRect.height,
          mainPath,
          filamentPath,
          knots
        };
      });
    };

    const rafId = window.requestAnimationFrame(measure);
    const observer = new ResizeObserver(() => {
      window.requestAnimationFrame(measure);
    });
    observer.observe(stageEl);
    window.addEventListener("resize", measure, { passive: true });

    return () => {
      window.cancelAnimationFrame(rafId);
      observer.disconnect();
      window.removeEventListener("resize", measure);
    };
  }, [chapters.length]);

  // GSAP ScrollTrigger choreography: draws the twin silk threads & glides the golden
  // shuttle orb smoothly along every curve, blooming each knot & story as the reader scrolls.
  useLayoutEffect(() => {
    const rootEl = rootRef.current;
    const stageEl = stageRef.current;
    const mainPath = mainPathRef.current;
    const filamentPath = filamentPathRef.current;
    const orbEl = orbRef.current;

    if (!rootEl || !stageEl || !mainPath || !geometry.mainPath) return;

    const mm = gsap.matchMedia();

    const ctx = gsap.context(() => {
      const mainLen = mainPath.getTotalLength();
      const filLen = filamentPath ? filamentPath.getTotalLength() : 0;

      // Reduced-motion users see the complete silk path and all milestones calmly without motion
      mm.add("(prefers-reduced-motion: reduce)", () => {
        gsap.set(mainPath, { strokeDasharray: mainLen, strokeDashoffset: 0 });
        if (filamentPath) {
          gsap.set(filamentPath, { strokeDasharray: filLen, strokeDashoffset: 0 });
        }
        if (orbEl && mainLen > 0) {
          const endPt = mainPath.getPointAtLength(mainLen);
          gsap.set(orbEl, { x: endPt.x, y: endPt.y, opacity: 0.9 });
        }
        storyCardRefs.current.forEach((el) => {
          if (el) gsap.set(el, { opacity: 1, x: 0, y: 0, scale: 1 });
        });
        knotRefs.current.forEach((el) => {
          if (el) gsap.set(el, { scale: 1, opacity: 1 });
        });
      });

      // Full GSAP ScrollTrigger silk scrollytelling experience
      mm.add("(prefers-reduced-motion: no-preference)", () => {
        const isDesktop = window.innerWidth >= 1024;

        gsap.set(mainPath, {
          strokeDasharray: mainLen,
          strokeDashoffset: mainLen
        });
        if (filamentPath) {
          gsap.set(filamentPath, {
            strokeDasharray: filLen,
            strokeDashoffset: filLen
          });
        }

        if (orbEl && mainLen > 0) {
          const startPt = mainPath.getPointAtLength(0);
          gsap.set(orbEl, { x: startPt.x, y: startPt.y, opacity: 0 });
        }

        const silkTl = gsap.timeline({
          scrollTrigger: {
            trigger: stageEl,
            start: "top 68%",
            end: "bottom 72%",
            scrub: 0.65,
            onUpdate: (self) => {
              if (!orbEl || mainLen <= 0) return;
              const p = Math.min(1, Math.max(0, self.progress));
              const pt = mainPath.getPointAtLength(p * mainLen);
              const visibleOpacity = p <= 0.008 ? p * 125 : p >= 0.992 ? (1 - p) * 125 : 1;
              gsap.set(orbEl, {
                x: pt.x,
                y: pt.y,
                opacity: Math.max(0.18, Math.min(1, visibleOpacity))
              });
            }
          }
        });

        silkTl.to(mainPath, { strokeDashoffset: 0, ease: "none", duration: 1 }, 0);
        if (filamentPath) {
          silkTl.to(filamentPath, { strokeDashoffset: 0, ease: "none", duration: 1 }, 0);
        }

        // Choreograph every bend ("Liku") independently as the silk reaches it
        chapters.forEach((_, idx) => {
          const bendEl = bendRefs.current[idx];
          const cardEl = storyCardRefs.current[idx];
          const knotEl = knotRefs.current[idx];
          const wmEl = watermarkRefs.current[idx];
          if (!bendEl || !cardEl) return;

          const isLeftSide = idx % 2 === 0;
          const xOffset = isDesktop ? (isLeftSide ? -28 : 28) : 0;
          const listRows = cardEl.querySelectorAll<HTMLElement>("[data-silk-item]");

          gsap.fromTo(
            cardEl,
            { opacity: 0, x: xOffset, y: 24 },
            {
              opacity: 1,
              x: 0,
              y: 0,
              duration: 0.72,
              ease: "power3.out",
              scrollTrigger: {
                trigger: bendEl,
                start: "top 78%",
                toggleActions: "play none none reverse"
              }
            }
          );

          if (listRows.length > 0) {
            gsap.fromTo(
              listRows,
              { opacity: 0, y: 12 },
              {
                opacity: 1,
                y: 0,
                duration: 0.48,
                stagger: 0.06,
                ease: "power2.out",
                scrollTrigger: {
                  trigger: bendEl,
                  start: "top 74%",
                  toggleActions: "play none none reverse"
                }
              }
            );
          }

          if (knotEl) {
            gsap.fromTo(
              knotEl,
              { scale: 0.68, opacity: 0.5 },
              {
                scale: 1,
                opacity: 1,
                duration: 0.56,
                ease: "back.out(2.1)",
                scrollTrigger: {
                  trigger: bendEl,
                  start: "top 76%",
                  toggleActions: "play none none reverse"
                }
              }
            );
          }

          if (wmEl) {
            gsap.fromTo(
              wmEl,
              { y: -16 },
              {
                y: 18,
                ease: "none",
                scrollTrigger: {
                  trigger: bendEl,
                  start: "top bottom",
                  end: "bottom top",
                  scrub: 1.1
                }
              }
            );
          }

          ScrollTrigger.create({
            trigger: bendEl,
            start: "top 58%",
            end: "bottom 42%",
            onEnter: () => setActiveIndex(idx),
            onEnterBack: () => setActiveIndex(idx)
          });
        });
      });

      ScrollTrigger.refresh();
    }, rootRef);

    return () => {
      mm.revert();
      ctx.revert();
    };
  }, [chapters, geometry.mainPath, geometry.filamentPath]);

  const scrollToBend = (idx: number) => {
    const target = bendRefs.current[idx];
    if (!target) return;
    target.scrollIntoView({ behavior: "smooth", block: "center" });
    setActiveIndex(idx);
  };

  const activeChapter: SilkJourneyChapter | undefined = chapters[activeIndex];

  return (
    <div ref={rootRef} className="w-full">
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
        <p className="mt-3 text-xs font-medium text-[#8A6512] tracking-wide">
          Gulir perlahan mengikuti alur benang sutra untuk membuka setiap liku cerita dan pencapaian.
        </p>
      </div>

      {/* Sticky Story Chapter Compass (Allows effortless jumping across the 10-year silk arc) */}
      <div className="sticky top-[74px] sm:top-[82px] z-30 mt-8 sm:mt-10 flex justify-center pointer-events-none">
        <nav
          aria-label="Navigasi babak perjalanan 2016 hingga 2025"
          className="pointer-events-auto inline-flex max-w-full items-center gap-1.5 sm:gap-2 rounded-full bg-white/95 backdrop-blur-md border border-[#E5D7BF] shadow-[0_10px_28px_rgba(92,7,21,0.09)] px-3 py-1.5 overflow-x-auto"
        >
          <span className="hidden md:inline-block text-[10px] font-extrabold uppercase tracking-[0.16em] text-[#960E23] pl-1.5 pr-2 border-r border-[#E5D7BF] whitespace-nowrap">
            Liku {activeChapter?.bendNumber ?? "01"}
          </span>
          <div role="tablist" aria-label="Pilih tahun milestone" className="flex items-center gap-1">
            {chapters.map((chapter, idx) => {
              const isActive = idx === activeIndex;
              const isPast = idx < activeIndex;
              return (
                <button
                  key={chapter.id}
                  type="button"
                  role="tab"
                  aria-selected={isActive}
                  onClick={() => scrollToBend(idx)}
                  title={`Liku ${chapter.bendNumber} (${chapter.yearLabel}): ${chapter.title}`}
                  className={`px-2.5 py-1 rounded-full text-[11px] font-bold tabular-nums whitespace-nowrap transition-colors ${
                    isActive
                      ? "bg-[#7F101D] text-white"
                      : isPast
                        ? "text-[#7F101D] bg-[#FDF2F3] hover:bg-rose-100"
                        : "text-slate-600 hover:text-[#7F101D] hover:bg-slate-100"
                  }`}
                >
                  {chapter.shortYear}
                </button>
              );
            })}
          </div>
        </nav>
      </div>

      {/* WINDING SILK-THREAD SCROLLYTELLING STAGE */}
      <div
        ref={stageRef}
        className="relative mt-8 sm:mt-12 rounded-3xl border border-[#E7DBC8] px-4 sm:px-8 lg:px-12 py-12 sm:py-16 lg:py-20 overflow-hidden"
        style={{
          background:
            "linear-gradient(180deg, #FBF8F3 0%, #FFFFFF 34%, #FCF8F0 68%, #F7EFE2 100%)"
        }}
      >
        {/* Subtle Javanese Kawung / Silk Paper Corner Filigree (4% opacity — zero visual noise) */}
        <svg
          aria-hidden="true"
          className="pointer-events-none select-none absolute top-0 right-0 w-64 h-64 text-[#D4AF37] opacity-[0.07]"
          viewBox="0 0 200 200"
          fill="none"
        >
          <path
            d="M200 0C140 20 110 70 110 130C110 160 120 185 135 200M200 38C155 58 135 95 138 146M200 84C172 102 162 128 168 165"
            stroke="currentColor"
            strokeWidth="1.2"
          />
          <circle cx="156" cy="52" r="22" stroke="currentColor" strokeWidth="1" />
        </svg>
        <svg
          aria-hidden="true"
          className="pointer-events-none select-none absolute bottom-0 left-0 w-64 h-64 text-[#960E23] opacity-[0.05]"
          viewBox="0 0 200 200"
          fill="none"
        >
          <path
            d="M0 200C60 180 90 130 90 70C90 40 80 15 65 0M0 162C45 142 65 105 62 54"
            stroke="currentColor"
            strokeWidth="1.2"
          />
          <circle cx="44" cy="148" r="24" stroke="currentColor" strokeWidth="1" />
        </svg>

        {/* DYNAMIC SVG SILK RIBBON OVERLAY (Scrubbed by GSAP ScrollTrigger) */}
        {geometry.mainPath && (
          <svg
            aria-hidden="true"
            width={geometry.width}
            height={geometry.height}
            viewBox={`0 0 ${geometry.width} ${geometry.height}`}
            className="pointer-events-none absolute inset-0 z-10 w-full h-full overflow-visible"
          >
            <defs>
              <linearGradient id="naswSilkMainGrad" x1="0%" y1="0%" x2="0%" y2="100%">
                <stop offset="0%" stopColor="#D4AF37" />
                <stop offset="28%" stopColor="#960E23" />
                <stop offset="58%" stopColor="#D4AF37" />
                <stop offset="82%" stopColor="#7F101D" />
                <stop offset="100%" stopColor="#5C0715" />
              </linearGradient>
              <linearGradient id="naswSilkGoldFilament" x1="0%" y1="0%" x2="0%" y2="100%">
                <stop offset="0%" stopColor="#F5C542" stopOpacity="0.9" />
                <stop offset="50%" stopColor="#D4AF37" stopOpacity="0.7" />
                <stop offset="100%" stopColor="#960E23" stopOpacity="0.55" />
              </linearGradient>
              <radialGradient id="naswSilkOrbHalo" cx="50%" cy="50%" r="50%">
                <stop offset="0%" stopColor="#FFF7D6" stopOpacity="1" />
                <stop offset="35%" stopColor="#F5C542" stopOpacity="0.85" />
                <stop offset="70%" stopColor="#960E23" stopOpacity="0.28" />
                <stop offset="100%" stopColor="#960E23" stopOpacity="0" />
              </radialGradient>
            </defs>

            {/* Layer 1: Soft dashed guide silk trace showing the winding path ahead */}
            <path
              d={geometry.mainPath}
              fill="none"
              stroke="rgba(127, 16, 29, 0.14)"
              strokeWidth="2"
              strokeDasharray="5 7"
              strokeLinecap="round"
            />

            {/* Layer 2: Companion twin golden silk filament weaving around the main sash */}
            <path
              ref={filamentPathRef}
              d={geometry.filamentPath}
              fill="none"
              stroke="url(#naswSilkGoldFilament)"
              strokeWidth="1.45"
              strokeLinecap="round"
              opacity="0.78"
            />

            {/* Layer 3: Main luminous maroon-and-gold silk sash drawn on scroll */}
            <path
              ref={mainPathRef}
              d={geometry.mainPath}
              fill="none"
              stroke="url(#naswSilkMainGrad)"
              strokeWidth="3.4"
              strokeLinecap="round"
            />

            {/* Leading Golden Light Shuttle gliding along the tip of the silk thread */}
            <g ref={orbRef} style={{ opacity: 0 }}>
              <circle cx="0" cy="0" r="18" fill="url(#naswSilkOrbHalo)" />
              <circle cx="0" cy="0" r="5" fill="#7F101D" stroke="#F5C542" strokeWidth="2" />
              <circle cx="0" cy="0" r="2" fill="#FFFDF5" />
            </g>
          </svg>
        )}

        {/* MILESTONE BENDS ("LIKU-LIKU CERITA") */}
        <ol className="relative z-20 space-y-14 sm:space-y-20 lg:space-y-24">
          {chapters.map((chapter, idx) => {
            const isLeftDesktop = idx % 2 === 0;
            const isActive = idx === activeIndex;
            const isClimax = Boolean(chapter.isClimax);

            return (
              <li
                key={chapter.id}
                ref={(el) => {
                  bendRefs.current[idx] = el;
                }}
                className="relative grid grid-cols-[44px_minmax(0,1fr)] lg:grid-cols-12 items-start lg:items-center gap-4 sm:gap-6 lg:gap-0"
              >
                {/* MOBILE & TABLET LEFT KNOT ANCHOR + DESKTOP SINUOUS CENTER KNOT */}
                <div
                  className={`flex justify-center pt-5 lg:pt-0 lg:col-span-2 lg:row-start-1 ${
                    isLeftDesktop ? "lg:col-start-6 lg:-translate-x-5" : "lg:col-start-6 lg:translate-x-5"
                  }`}
                >
                  <div
                    ref={(el) => {
                      knotRefs.current[idx] = el;
                    }}
                    className={`relative w-10 h-10 sm:w-11 sm:h-11 flex items-center justify-center transition-colors duration-300 ${
                      isClimax ? "w-12 h-12 sm:w-13 sm:h-13" : ""
                    }`}
                    aria-hidden="true"
                  >
                    {/* Javanese Diamond-Lotus Silk Knot ("Simpul Sutra") */}
                    <span
                      className={`absolute inset-1 rotate-45 rounded-[7px] border-2 transition-all duration-500 ${
                        isClimax
                          ? "bg-[#7F101D] border-[#D4AF37] shadow-[0_6px_18px_rgba(127,16,29,0.34)]"
                          : isActive
                            ? "bg-[#7F101D] border-[#D4AF37] shadow-[0_4px_14px_rgba(127,16,29,0.26)]"
                            : "bg-[#FFFDF9] border-[#C9A23F]"
                      }`}
                    />
                    <span
                      className={`relative z-10 text-[10px] font-extrabold tabular-nums transition-colors duration-300 ${
                        isActive || isClimax ? "text-[#F5C542]" : "text-[#7F101D]"
                      }`}
                    >
                      {chapter.bendNumber}
                    </span>
                  </div>
                </div>

                {/* OPPOSITE SIDE DECORATIVE YEAR WATERMARK ON DESKTOP (Creates Editorial Storybook Balance) */}
                <div
                  aria-hidden="true"
                  className={`hidden lg:flex lg:col-span-5 lg:row-start-1 flex-col justify-center px-8 ${
                    isLeftDesktop
                      ? "lg:col-start-8 items-start text-left"
                      : "lg:col-start-1 items-end text-right"
                  }`}
                >
                  <span
                    ref={(el) => {
                      watermarkRefs.current[idx] = el;
                    }}
                    className={`font-serif font-extrabold tracking-tight leading-none select-none ${
                      isClimax
                        ? "text-6xl xl:text-7xl text-[#D4AF37]/45"
                        : "text-5xl xl:text-6xl text-[#960E23]/15"
                    }`}
                  >
                    {chapter.yearLabel}
                  </span>
                  <span className="mt-2 text-xs font-bold uppercase tracking-[0.2em] text-slate-400">
                    {chapter.locationTag}
                  </span>
                </div>

                {/* STORY CONTENT AT THE BEND */}
                <div
                  ref={(el) => {
                    storyCardRefs.current[idx] = el;
                  }}
                  className={`min-w-0 lg:col-span-5 lg:row-start-1 ${
                    isLeftDesktop ? "lg:col-start-1 lg:pr-4" : "lg:col-start-8 lg:pl-4"
                  }`}
                >
                  <article
                    className={`relative rounded-2xl p-5 sm:p-7 transition-shadow duration-300 ${
                      isClimax
                        ? "bg-gradient-to-br from-[#FFFDF7] via-[#FDF7E8] to-[#FAF0D7] border border-[#D4AF37]/70 shadow-[0_14px_38px_rgba(127,16,29,0.1)]"
                        : "bg-white/95 border border-[#E7DDD0] shadow-[0_8px_26px_rgba(15,23,42,0.04)]"
                    }`}
                  >
                    {/* Top hairline golden silk thread accent on climax chapter */}
                    {isClimax && (
                      <div
                        aria-hidden="true"
                        className="absolute inset-x-6 top-0 h-[3px] rounded-b-full bg-gradient-to-r from-[#D4AF37] via-[#960E23] to-[#D4AF37]"
                      />
                    )}

                    {/* Pure Typography Chapter Header (Zero cluttered pill capsules) */}
                    <div className="flex flex-wrap items-baseline justify-between gap-2 pb-3 border-b border-[#EFE6D8]">
                      <div className="flex items-baseline gap-2.5">
                        <span className="font-serif text-xl sm:text-2xl font-extrabold text-[#7F101D] tabular-nums">
                          {chapter.yearLabel}
                        </span>
                        <span className="text-[11px] font-bold uppercase tracking-[0.16em] text-[#8A6512]">
                          • {chapter.scope}
                        </span>
                      </div>
                      <span className="lg:hidden text-[11px] font-medium text-slate-500">
                        {chapter.locationTag}
                      </span>
                    </div>

                    <h3 className="mt-3.5 text-lg sm:text-xl font-extrabold text-slate-900 leading-snug">
                      {chapter.title}
                    </h3>

                    <p className="mt-2 text-xs sm:text-sm italic text-[#6B4E2E] leading-relaxed">
                      {chapter.storyLead}
                    </p>

                    <ul className="mt-4 space-y-2.5">
                      {chapter.items.map((item) => (
                        <li
                          key={item}
                          data-silk-item=""
                          className="flex items-start gap-2.5 text-xs sm:text-[13.5px] text-slate-700 leading-relaxed"
                        >
                          <span
                            aria-hidden="true"
                            className={`mt-2 w-1.5 h-1.5 rotate-45 shrink-0 ${
                              isClimax ? "bg-[#D4AF37]" : "bg-[#960E23]"
                            }`}
                          />
                          <span>{item}</span>
                        </li>
                      ))}
                    </ul>
                  </article>
                </div>
              </li>
            );
          })}
        </ol>

        {/* SILK FINALE EPILOGUE (Connects the 10-year thread into the birth of Nirwana 2026) */}
        <div className="relative z-20 mt-14 sm:mt-16 pt-8 flex flex-col items-center text-center max-w-xl mx-auto">
          <div
            aria-hidden="true"
            className="w-10 h-10 rounded-full bg-[#7F101D] border-2 border-[#D4AF37] flex items-center justify-center shadow-[0_6px_18px_rgba(127,16,29,0.28)]"
          >
            <svg className="w-4 h-4 text-[#F5C542]" viewBox="0 0 24 24" fill="currentColor">
              <path d="M12 2L15.8 9.2L22 12L15.8 14.8L12 22L8.2 14.8L2 12L8.2 9.2L12 2Z" />
            </svg>
          </div>
          <p className="mt-4 text-[11px] font-extrabold uppercase tracking-[0.22em] text-[#8A6512]">
            MUARA BENANG SUTRA • 2026
          </p>
          <p className="mt-1.5 text-sm sm:text-base font-bold text-slate-900 leading-relaxed">
            Dari sepuluh tahun jejak panggung Nusantara hingga Eropa, benang karya ini bermuara pada lahirnya Nirwana Art Studio Wonosobo.
          </p>
        </div>
      </div>
    </div>
  );
}
