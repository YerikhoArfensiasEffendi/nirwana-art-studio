"use client";

import Link from "next/link";
import { useState } from "react";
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
  const maxIndex = Math.max(0, cards.length - 1);

  const handlePrev = () => setActiveIndex((prev) => Math.max(0, prev - 1));
  const handleNext = () => setActiveIndex((prev) => Math.min(maxIndex, prev + 1));

  return (
    <section className="w-full bg-white py-16 lg:py-24">
      <div className="w-full max-w-[1280px] mx-auto px-6 lg:px-8">
        {/* Top split heading */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start mb-12">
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

        {/* Left Backdrop Image + Overlapping Sliding Card Carousel */}
        <div className="relative grid grid-cols-1 md:grid-cols-12 items-center gap-6">
          <div
            data-reveal="left"
            data-blur-reveal="true"
            className="md:col-span-6 lg:col-span-5 h-[360px] sm:h-[440px] lg:h-[480px] rounded-xl overflow-hidden shadow-lg bg-slate-900"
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

          <div
            data-reveal="right"
            className="md:col-span-6 lg:col-span-7 md:-ml-20 lg:-ml-24 z-10 overflow-hidden"
          >
            <div
              data-no-scroll-reveal="true"
              className="flex items-stretch gap-5 transition-transform duration-500 ease-out py-4 px-1"
              style={{
                transform: `translate3d(-${activeIndex * 308}px, 0, 0)`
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
