"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import type { HeroSlide } from "@/modules/profile";

interface HeroCarouselProps {
  readonly slides: readonly HeroSlide[];
}

export function HeroCarousel({ slides }: HeroCarouselProps) {
  const sectionRef = useRef<HTMLElement | null>(null);
  const [activeIndex, setActiveIndex] = useState(0);
  const [cycleKey, setCycleKey] = useState(0);
  const [inView, setInView] = useState(true);

  const goToSlide = useCallback(
    (index: number) => {
      if (slides.length === 0) return;
      setActiveIndex(((index % slides.length) + slides.length) % slides.length);
      setCycleKey((k) => k + 1);
    },
    [slides.length]
  );

  // Pause carousel timer & Ken Burns when hero is scrolled out of view
  useEffect(() => {
    const el = sectionRef.current;
    if (!el) return;

    const observer = new IntersectionObserver(
      (entries) => {
        setInView(entries.some((entry) => entry.isIntersecting));
      },
      { threshold: 0.05 }
    );
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  useEffect(() => {
    if (slides.length <= 1 || !inView) return;
    const timer = window.setInterval(() => {
      setActiveIndex((prev) => (prev + 1) % slides.length);
      setCycleKey((k) => k + 1);
    }, 7000);
    return () => window.clearInterval(timer);
  }, [slides.length, activeIndex, inView]);

  if (slides.length === 0) return null;

  return (
    <section
      ref={sectionRef}
      data-ambient-motion="self"
      data-in-view={inView ? "true" : "false"}
      aria-label="Sorotan Utama Nirwana Art Studio Wonosobo"
      style={{ contain: "layout paint" }}
      className="relative w-full h-[76svh] min-h-[460px] sm:h-[85svh] sm:min-h-[560px] lg:h-[100svh] lg:min-h-[640px] max-h-[940px] overflow-hidden bg-[#0B3B66]"
    >
      <h1 className="sr-only">
        Nirwana Art Studio Wonosobo — Meraih Prestasi, Budaya Lestari
      </h1>

      {/* Clean full-bleed visual slides (stable keys prevent DOM teardown & re-decode) */}
      {slides.map((slide, index) => {
        const isActive = index === activeIndex;
        return (
          <div
            key={slide.id}
            aria-hidden={!isActive}
            className={`absolute inset-0 transition-opacity duration-[1100ms] ease-out ${
              isActive ? "opacity-100 z-10 pointer-events-auto" : "opacity-0 z-0 pointer-events-none"
            }`}
          >
            <img
              src={slide.image}
              alt={slide.imageAlt}
              loading={index === 0 ? "eager" : "lazy"}
              fetchPriority={index === 0 ? "high" : "auto"}
              decoding="async"
              className={`absolute inset-0 w-full h-full object-cover object-center ${
                isActive ? (index % 2 === 0 ? "hero-ken-burns" : "hero-ken-burns-alt") : ""
              }`}
            />
            <div
              className="absolute inset-0 pointer-events-none"
              style={{
                background:
                  "linear-gradient(to bottom, rgba(7, 18, 32, 0.42) 0%, rgba(7, 18, 32, 0.04) 26%, rgba(7, 18, 32, 0.04) 72%, rgba(7, 18, 32, 0.68) 100%)"
              }}
            />
          </div>
        );
      })}

      {/* Bottom 5-tab Progress Pagination Bar (with right clearance for floating Sound control) */}
      <div
        className="absolute bottom-0 left-0 right-0 z-20 pt-8 pb-4 sm:pb-5"
        style={{
          background:
            "linear-gradient(to top, rgba(7, 18, 32, 0.88) 0%, rgba(7, 18, 32, 0.42) 56%, rgba(7, 18, 32, 0) 100%)"
        }}
      >
        <div className="w-full max-w-[1280px] mx-auto pl-4 pr-16 sm:pl-6 sm:pr-36 lg:pl-8 lg:pr-40 2xl:px-8">
          <div
            role="tablist"
            aria-label="Slide hero"
            onKeyDown={(e) => {
              if (e.key === "ArrowRight") {
                e.preventDefault();
                goToSlide(activeIndex + 1);
              } else if (e.key === "ArrowLeft") {
                e.preventDefault();
                goToSlide(activeIndex - 1);
              }
            }}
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
                  className={`relative flex-1 min-w-[118px] sm:min-w-[130px] min-h-[44px] text-left py-2.5 border-b-[3px] border-white/25 transition-colors group ${
                    isActive ? "text-white" : "text-white/55 hover:text-white/85"
                  }`}
                >
                  <span className="flex items-center gap-2 text-xs sm:text-sm font-semibold">
                    <span
                      className={`w-2 h-2 rounded-full shrink-0 transition-[opacity,background-color] ${
                        isActive
                          ? "bg-[#C81D37] ring-2 ring-[#F5C542]/75 opacity-100"
                          : "bg-white/45 opacity-60 group-hover:opacity-100"
                      }`}
                    />
                    <span className="truncate">{slide.tabLabel}</span>
                  </span>
                  {isActive && (
                    <span
                      key={`${slide.id}-${cycleKey}`}
                      className="hero-progress-active absolute left-0 right-0 bottom-[-3px] h-[3px]"
                      style={{
                        background: "linear-gradient(90deg, #C81D37 0%, #F5C542 100%)"
                      }}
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
