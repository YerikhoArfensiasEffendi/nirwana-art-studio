"use client";

import { useCallback, useEffect, useState } from "react";
import type { HeroSlide } from "@/modules/profile";

interface HeroCarouselProps {
  readonly slides: readonly HeroSlide[];
}

export function HeroCarousel({ slides }: HeroCarouselProps) {
  const [activeIndex, setActiveIndex] = useState(0);
  const [cycleKey, setCycleKey] = useState(0);

  const goToSlide = useCallback(
    (index: number) => {
      if (slides.length === 0) return;
      setActiveIndex(((index % slides.length) + slides.length) % slides.length);
      setCycleKey((k) => k + 1);
    },
    [slides.length]
  );

  useEffect(() => {
    if (slides.length <= 1) return;
    const timer = window.setInterval(() => {
      setActiveIndex((prev) => (prev + 1) % slides.length);
      setCycleKey((k) => k + 1);
    }, 7000);
    return () => window.clearInterval(timer);
  }, [slides.length, activeIndex]);

  if (slides.length === 0) return null;

  return (
    <section
      aria-label="Sorotan Utama Nirwana Art Studio Wonosobo"
      className="relative w-full h-[100vh] min-h-[620px] max-h-[960px] overflow-hidden bg-[#120C10]"
    >
      <h1 className="sr-only">
        Nirwana Art Studio Wonosobo — Meraih Prestasi, Budaya Lestari
      </h1>

      {/* Clean full-bleed visual slides */}
      {slides.map((slide, index) => {
        const isActive = index === activeIndex;
        return (
          <div
            key={slide.id}
            aria-hidden={!isActive}
            className={`absolute inset-0 transition-opacity duration-700 ease-in-out ${
              isActive ? "opacity-100 z-10 pointer-events-auto" : "opacity-0 z-0 pointer-events-none"
            }`}
          >
            <img
              key={isActive ? `${slide.id}-${cycleKey}` : slide.id}
              src={slide.image}
              alt={slide.imageAlt}
              fetchPriority={index === 0 ? "high" : "auto"}
              className={`absolute inset-0 w-full h-full object-cover object-center ${
                isActive ? "hero-ken-burns" : ""
              }`}
            />
            {/* Subtle top/bottom vignette only so header & pagination stay legible while visual stays clean */}
            <div
              className="absolute inset-0 pointer-events-none"
              style={{
                background:
                  "linear-gradient(to bottom, rgba(10, 18, 28, 0.45) 0%, rgba(10, 18, 28, 0.05) 28%, rgba(10, 18, 28, 0.05) 72%, rgba(10, 18, 28, 0.65) 100%)"
              }}
            />
          </div>
        );
      })}

      {/* Bottom 5-tab Progress Pagination Bar */}
      <div className="absolute bottom-0 left-0 right-0 z-20 bg-gradient-to-t from-slate-950/90 via-slate-950/50 to-transparent pt-8 pb-5">
        <div className="w-full max-w-[1280px] mx-auto px-6 lg:px-8">
          <div
            role="tablist"
            aria-label="Slide hero"
            className="flex items-stretch gap-3 sm:gap-5 overflow-x-auto"
          >
            {slides.map((slide, idx) => {
              const isActive = idx === activeIndex;
              return (
                <button
                  key={slide.id}
                  type="button"
                  role="tab"
                  aria-selected={isActive}
                  onClick={() => goToSlide(idx)}
                  className={`relative flex-1 min-w-[130px] text-left py-2.5 border-b-[3px] border-white/25 transition-colors group ${
                    isActive ? "text-white" : "text-white/55 hover:text-white/85"
                  }`}
                >
                  <span className="flex items-center gap-2 text-xs sm:text-sm font-semibold">
                    <span
                      className={`w-2 h-2 rounded-full shrink-0 transition-all ${
                        isActive
                          ? "bg-[#A81822] ring-2 ring-[#F5C542]/60 opacity-100"
                          : "bg-white/40 opacity-50 group-hover:opacity-100"
                      }`}
                    />
                    <span className="truncate">{slide.tabLabel}</span>
                  </span>
                  {isActive && (
                    <span
                      key={`${slide.id}-${cycleKey}`}
                      className="hero-progress-active absolute left-0 bottom-[-3px] h-[3px] bg-[#A81822]"
                    />
                  )}
                </button>
              );
            })}
          </div>
        </div>
      </div>
    </section>
  );
}
