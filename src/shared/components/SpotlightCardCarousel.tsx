"use client";

import Link from "next/link";
import { useRef, useState } from "react";
import { ScrambleText, SplitRevealText } from "@/shared/components/KineticMotion";

export interface SpotlightCard {
  readonly id: string;
  readonly title: string;
  readonly description: string;
  readonly href: string;
  readonly ctaLabel: string;
}

interface SpotlightCardCarouselProps {
  readonly eyebrow: string;
  readonly heading: string;
  readonly summary: string;
  readonly moreHref: string;
  readonly moreLabel: string;
  readonly backdropImage: string;
  readonly backdropAlt: string;
  readonly cards: readonly SpotlightCard[];
}

export function SpotlightCardCarousel({
  eyebrow,
  heading,
  summary,
  moreHref,
  moreLabel,
  backdropImage,
  backdropAlt,
  cards
}: SpotlightCardCarouselProps) {
  const [activeIndex, setActiveIndex] = useState(0);
  const mobileTrackRef = useRef<HTMLDivElement | null>(null);
  const touchStartXRef = useRef<number | null>(null);
  const maxIndex = Math.max(0, cards.length - 1);
  const effectiveShiftIndex = Math.min(activeIndex, Math.max(0, cards.length - 2));

  const scrollMobileTo = (nextIdx: number) => {
    const track = mobileTrackRef.current;
    if (!track) return;
    const child = track.children.item(nextIdx) as HTMLElement | null;
    if (child) {
      child.scrollIntoView({ behavior: "smooth", inline: "start", block: "nearest" });
    }
  };

  const handlePrev = () => {
    const next = Math.max(0, activeIndex - 1);
    setActiveIndex(next);
    scrollMobileTo(next);
  };
  const handleNext = () => {
    const next = Math.min(maxIndex, activeIndex + 1);
    setActiveIndex(next);
    scrollMobileTo(next);
  };

  return (
    <section className="w-full overflow-x-clip bg-white py-12 sm:py-16 lg:py-24">
      <div className="w-full max-w-[1280px] mx-auto px-4 sm:px-6 lg:px-8">
        {/* Top split heading */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 sm:gap-6 items-start mb-8 sm:mb-12">
          <div className="lg:col-span-5">
            <ScrambleText
              text={eyebrow}
              className="text-xs font-bold tracking-[0.18em] uppercase text-[#960E23] mb-2"
            />
            <SplitRevealText
              text={heading}
              className="text-2xl sm:text-3xl lg:text-4xl font-bold text-[#0B3B66] leading-tight"
            />
          </div>
          <div className="lg:col-span-5">
            <p className="text-sm sm:text-base text-slate-600 leading-relaxed">
              {summary}
            </p>
          </div>
          <div className="lg:col-span-2 flex lg:justify-end">
            <Link
              href={moreHref}
              data-magnetic="5"
              className="inline-flex items-center gap-2 hover:gap-3 rounded-full border border-[#0B3B66]/45 px-5 py-2.5 text-sm font-semibold text-[#0B3B66] hover:border-[#960E23] hover:bg-[#960E23] hover:text-white transition-all"
            >
              <span>{moreLabel}</span>
              <span aria-hidden="true">→</span>
            </Link>
          </div>
        </div>

        {/* Left Backdrop Image + Responsive Sliding Card Carousel */}
        <div className="relative grid grid-cols-1 md:grid-cols-12 items-center gap-5 md:gap-6">
          <div
            data-reveal="left"
            data-blur-reveal="true"
            className="md:col-span-6 lg:col-span-5 h-[240px] sm:h-[340px] md:h-[420px] lg:h-[480px] rounded-xl overflow-hidden shadow-lg bg-slate-900"
          >
            <img
              src={backdropImage}
              alt={backdropAlt}
              loading="lazy"
              decoding="async"
              data-parallax="10"
              className="w-full h-full object-cover object-center"
            />
          </div>

          {/* Mobile (< md): Native smooth horizontal snap-scroll carousel */}
          <div className="md:hidden">
            <div
              ref={mobileTrackRef}
              data-no-scroll-reveal="true"
              className="flex items-stretch gap-4 overflow-x-auto snap-x snap-mandatory pb-3 -mx-4 px-4 sm:-mx-6 sm:px-6"
            >
              {cards.map((card, index) => {
                const isActive = index === activeIndex;
                return (
                  <article
                    key={card.id}
                    onClick={() => setActiveIndex(index)}
                    className={`relative shrink-0 snap-start w-[82vw] max-w-[310px] min-h-[290px] rounded-xl p-6 shadow-md border transition-colors duration-300 flex flex-col justify-between ${
                      isActive
                        ? "bg-[#0B3B66] text-white border-[#0B3B66] border-t-[4px] border-t-[#960E23]"
                        : "bg-white text-slate-900 border-slate-200"
                    }`}
                  >
                    <div>
                      <h3 className="text-lg font-bold leading-snug">{card.title}</h3>
                      <div
                        className={`w-10 h-1 rounded mt-3.5 ${
                          isActive ? "bg-[#F5C542]" : "bg-[#960E23]"
                        }`}
                      />
                      <p
                        className={`mt-4 text-sm leading-relaxed ${
                          isActive ? "text-slate-100" : "text-slate-600"
                        }`}
                      >
                        {card.description}
                      </p>
                    </div>
                    <div className="pt-4">
                      <Link
                        href={card.href}
                        className={`inline-flex items-center gap-2 min-h-[44px] text-xs font-bold uppercase tracking-wider ${
                          isActive ? "text-[#F5C542]" : "text-[#0B3B66]"
                        }`}
                      >
                        <span>{card.ctaLabel}</span>
                        <span aria-hidden="true">↗</span>
                      </Link>
                    </div>
                  </article>
                );
              })}
            </div>
          </div>

          {/* Tablet & Desktop (md+): Overlapping sliding carousel */}
          <div
            data-reveal="right"
            className="hidden md:block md:col-span-6 lg:col-span-7 md:-ml-16 lg:-ml-24 z-10 overflow-hidden"
            onTouchStart={(e) => {
              touchStartXRef.current = e.touches[0]?.clientX ?? null;
            }}
            onTouchEnd={(e) => {
              const startX = touchStartXRef.current;
              touchStartXRef.current = null;
              const endX = e.changedTouches[0]?.clientX;
              if (startX === null || endX === undefined) return;
              const delta = startX - endX;
              if (delta > 40) handleNext();
              else if (delta < -40) handlePrev();
            }}
          >
            <div
              data-no-scroll-reveal="true"
              className="flex items-stretch gap-5 transition-transform duration-500 ease-out py-4 px-1"
              style={{
                transform: `translate3d(-${effectiveShiftIndex * 308}px, 0, 0)`
              }}
            >
              {cards.map((card, index) => {
                const isActive = index === activeIndex;
                return (
                  <article
                    key={card.id}
                    data-tilt="5"
                    onClick={() => setActiveIndex(index)}
                    className={`relative shrink-0 w-[288px] h-[348px] rounded-lg p-8 shadow-lg border transition-colors duration-300 flex flex-col justify-between group cursor-pointer ${
                      isActive
                        ? "bg-[#0B3B66] text-white border-[#0B3B66] border-t-[4px] border-t-[#960E23]"
                        : "bg-white text-slate-900 border-slate-100 hover:bg-[#0B3B66] hover:text-white hover:border-[#0B3B66]"
                    }`}
                  >
                    <div>
                      <h3 className="var-font-morph text-xl leading-snug">{card.title}</h3>
                      <div
                        className={`w-10 h-1 rounded mt-4 transition-colors ${
                          isActive
                            ? "bg-[#F5C542]"
                            : "bg-[#960E23] group-hover:bg-[#F5C542]"
                        }`}
                      />
                      <p
                        className={`mt-5 text-sm leading-relaxed transition-colors ${
                          isActive
                            ? "text-slate-100"
                            : "text-slate-600 group-hover:text-slate-100"
                        }`}
                      >
                        {card.description}
                      </p>
                    </div>

                    <div className="flex items-center justify-between pt-4">
                      <span
                        className={`text-xs font-semibold uppercase tracking-wider ${
                          isActive
                            ? "text-[#F5C542]"
                            : "text-[#0B3B66] group-hover:text-[#F5C542]"
                        }`}
                      >
                        {card.ctaLabel}
                      </span>
                      <span className="text-xl font-semibold" aria-hidden="true">
                        ↗
                      </span>
                    </div>

                    <Link
                      href={card.href}
                      aria-label={`${card.ctaLabel}: ${card.title}`}
                      className="absolute inset-0 rounded-lg"
                    />
                  </article>
                );
              })}
            </div>

            {/* Prev / Next square arrow controls */}
            <div className="flex items-center justify-end gap-2.5 mt-4 pr-2">
              <button
                type="button"
                data-magnetic="5"
                onClick={handlePrev}
                disabled={activeIndex === 0}
                aria-label="Kartu sebelumnya"
                className="w-11 h-11 rounded-lg bg-white border border-slate-300 shadow-sm flex items-center justify-center text-[#0B3B66] hover:bg-[#960E23] hover:text-white hover:border-[#960E23] disabled:opacity-40 disabled:pointer-events-none transition-colors"
              >
                ←
              </button>
              <button
                type="button"
                data-magnetic="5"
                onClick={handleNext}
                disabled={activeIndex >= maxIndex}
                aria-label="Kartu berikutnya"
                className="w-11 h-11 rounded-lg bg-white border border-slate-300 shadow-sm flex items-center justify-center text-[#0B3B66] hover:bg-[#960E23] hover:text-white hover:border-[#960E23] disabled:opacity-40 disabled:pointer-events-none transition-colors"
              >
                →
              </button>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
