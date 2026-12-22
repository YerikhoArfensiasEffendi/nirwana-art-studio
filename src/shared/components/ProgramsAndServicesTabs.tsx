"use client";

import Link from "next/link";
import { useState, type ReactNode } from "react";
import type { DanceProgram, StudioService } from "@/modules/programs";
import { ScrambleText, SplitRevealText } from "@/shared/components/KineticMotion";

interface ProgramsAndServicesTabsProps {
  readonly programs: readonly DanceProgram[];
  readonly services: readonly StudioService[];
}

interface ModeTab {
  readonly id: "classes" | "services";
  readonly label: string;
  readonly count: number;
  readonly icon: ReactNode;
}

export function ProgramsAndServicesTabs({
  programs,
  services
}: ProgramsAndServicesTabsProps) {
  const [activeTab, setActiveTab] = useState<"classes" | "services">("classes");
  const [hasSwitched, setHasSwitched] = useState(false);

  const selectTab = (id: "classes" | "services") => {
    if (id !== activeTab) {
      setHasSwitched(true);
      setActiveTab(id);
    }
  };

  const tabs: readonly ModeTab[] = [
    {
      id: "classes",
      label: "Kelas Tari",
      count: programs.length,
      icon: (
        <svg className="w-5 h-5 shrink-0" fill="none" stroke="currentColor" strokeWidth={1.9} viewBox="0 0 24 24" aria-hidden="true">
          <path strokeLinecap="round" strokeLinejoin="round" d="M12 6.253v13m0-13C10.832 5.477 9.246 5 7.5 5S4.168 5.477 3 6.253v13C4.168 18.477 5.754 18 7.5 18s3.332.477 4.5 1.253m0-13C13.168 5.477 14.754 5 16.5 5c1.747 0 3.332.477 4.5 1.253v13C19.832 18.477 18.247 18 16.5 18c-1.746 0-3.332.477-4.5 1.253" />
        </svg>
      )
    },
    {
      id: "services",
      label: "Layanan Studio",
      count: services.length,
      icon: (
        <svg className="w-5 h-5 shrink-0" fill="none" stroke="currentColor" strokeWidth={1.9} viewBox="0 0 24 24" aria-hidden="true">
          <path strokeLinecap="round" strokeLinejoin="round" d="M5 3v4M3 5h4M6 17v4m-2-2h4m5-16l2.286 6.857L21 12l-5.714 2.143L13 21l-2.286-6.857L5 12l5.714-2.143L13 3z" />
        </svg>
      )
    }
  ];

  return (
    <section className="relative w-full bg-gradient-to-b from-white to-slate-50 pt-16 lg:pt-24 pb-0">
      {/* Header Row with Vertical Hover-Expand Icon Dock Pinned to Far Left beside "Jenjang" */}
      <div className="relative w-full mb-10">
        {/* Vertical Icon Dock pinned flush-left beside the heading on desktop */}
        <div
          role="tablist"
          aria-label="Kategori Program dan Layanan"
          aria-orientation="vertical"
          className="flex flex-row lg:flex-col items-start gap-2.5 px-6 lg:px-0 mb-6 lg:mb-0 lg:absolute lg:left-4 xl:left-5 lg:top-1 z-30"
        >
          {tabs.map((tab) => {
            const isActive = activeTab === tab.id;
            return (
              <div key={tab.id} className="relative h-12 lg:w-12 flex items-center">
                <button
                  type="button"
                  role="tab"
                  aria-selected={isActive}
                  aria-label={`${tab.label} (${tab.count})`}
                  onClick={() => selectTab(tab.id)}
                  className={`group/dock lg:absolute lg:left-0 lg:top-0 h-12 rounded-full border shadow-sm inline-flex items-center overflow-hidden transition-all duration-300 ease-out px-3.5 focus-visible:ring-2 focus-visible:ring-[#D4AF37] ${
                    isActive
                      ? tab.id === "classes"
                        ? "bg-[#0B3B66] text-white border-[#0B3B66] shadow-md"
                        : "bg-[#960E23] text-white border-[#960E23] shadow-md"
                      : "bg-white text-slate-700 border-slate-200 hover:bg-[#960E23] hover:text-white hover:border-[#960E23] hover:shadow-lg"
                  }`}
                >
                  {tab.icon}
                  <span
                    className={`whitespace-nowrap text-xs sm:text-sm font-semibold overflow-hidden transition-all duration-300 ease-out ${
                      isActive
                        ? "max-w-[200px] opacity-100 ml-2.5 lg:max-w-0 lg:opacity-0 lg:ml-0 lg:group-hover/dock:max-w-[200px] lg:group-hover/dock:opacity-100 lg:group-hover/dock:ml-2.5 lg:group-focus-visible/dock:max-w-[200px] lg:group-focus-visible/dock:opacity-100 lg:group-focus-visible/dock:ml-2.5"
                        : "max-w-0 opacity-0 ml-0 group-hover/dock:max-w-[200px] group-hover/dock:opacity-100 group-hover/dock:ml-2.5 group-focus-visible/dock:max-w-[200px] group-focus-visible/dock:opacity-100 group-focus-visible/dock:ml-2.5"
                    }`}
                  >
                    {tab.label} ({tab.count})
                  </span>
                </button>
              </div>
            );
          })}
        </div>

        <div className="w-full max-w-[1280px] mx-auto px-6 lg:pl-20 lg:pr-8 xl:px-8">
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-6">
            <div className="max-w-2xl">
              <ScrambleText
                text="PROGRAM & EKOSISTEM STUDIO"
                className="text-xs font-bold tracking-[0.18em] uppercase text-[#960E23] mb-2"
              />
              <SplitRevealText
                text="Jenjang Kelas & Layanan Kami"
                className="text-2xl sm:text-3xl lg:text-4xl font-bold text-[#0B3B66]"
              />
              <p className="mt-3 text-sm sm:text-base text-slate-600 leading-relaxed">
                Pembinaan seni tari, karawitan, serta drama &amp; teater secara berjenjang untuk
                usia dini hingga umum, dilengkapi layanan profesional kostum, MUA, koreografi,
                dan hiburan tari.
              </p>
            </div>
            <Link
              href="/programs"
              data-magnetic="5"
              className="inline-flex items-center gap-2 hover:gap-3 self-start md:self-auto rounded-full border border-[#0B3B66]/45 px-5 py-2.5 text-sm font-semibold text-[#0B3B66] hover:border-[#960E23] hover:bg-[#960E23] hover:text-white transition-all"
            >
              <span>Selengkapnya</span>
              <span aria-hidden="true">→</span>
            </Link>
          </div>
        </div>
      </div>

      {/* Full-Bleed Edge-to-Edge Square Mosaic Grid (3x2 on desktop, 100% unobstructed) */}
      <div className="w-full">
        {activeTab === "classes" ? (
          <div
            key="tab-classes"
            role="tabpanel"
            className={`${hasSwitched ? "tab-panel-enter " : ""}w-full grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-0.5 bg-white`}
          >
            {programs.map((program) => (
              <Link
                key={program.slug}
                href={`/programs/${program.slug}`}
                data-reveal="asset"
                data-blur-reveal="true"
                data-tilt="3"
                className="group block relative aspect-[4/3] sm:aspect-square lg:aspect-[5/4] overflow-hidden bg-[#0B3B66] focus-visible:ring-2 focus-visible:ring-[#D4AF37]"
              >
                <img
                  src={program.image}
                  alt={program.name}
                  loading="lazy"
                  decoding="async"
                  className="absolute inset-0 w-full h-full object-cover transition-transform duration-700 ease-out group-hover:scale-110"
                />
                <div
                  className="absolute inset-0 transition-opacity duration-500"
                  style={{
                    background:
                      "linear-gradient(to top, rgba(11, 59, 102, 0.93) 0%, rgba(18, 78, 130, 0.44) 55%, rgba(11, 59, 102, 0.08) 100%)"
                  }}
                />
                <div className="relative z-10 h-full p-6 sm:p-8 flex flex-col justify-end text-white transition-transform duration-500 ease-out group-hover:-translate-y-1.5">
                  <span className="h-[3px] w-8 origin-left group-hover:scale-x-[2] bg-[#D4AF37] rounded-full mb-3 transition-transform duration-500 ease-out" />
                  <h3 className="text-xl sm:text-2xl font-bold leading-snug group-hover:text-[#F5C542] transition-colors">
                    {program.name}
                  </h3>
                  <p className="mt-1 text-sm font-semibold text-[#F5C542]">
                    {program.level}
                  </p>
                  <p className="mt-2 text-xs sm:text-sm text-slate-200 leading-relaxed line-clamp-2 max-w-md">
                    {program.summary}
                  </p>
                </div>
              </Link>
            ))}
          </div>
        ) : (
          <div
            key="tab-services"
            role="tabpanel"
            className="tab-panel-enter w-full grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-0.5 bg-white"
          >
            {services.map((service) => (
              <Link
                key={service.id}
                href={service.href}
                data-reveal="asset"
                data-blur-reveal="true"
                data-tilt="3"
                className="group block relative aspect-[4/3] sm:aspect-square lg:aspect-[5/4] overflow-hidden bg-[#8D0E22] focus-visible:ring-2 focus-visible:ring-[#D4AF37]"
              >
                <img
                  src={service.image}
                  alt={service.title}
                  loading="lazy"
                  decoding="async"
                  className="absolute inset-0 w-full h-full object-cover transition-transform duration-700 ease-out group-hover:scale-110"
                />
                <div
                  className="absolute inset-0 transition-opacity duration-500"
                  style={{
                    background:
                      "linear-gradient(to top, rgba(112, 9, 26, 0.92) 0%, rgba(150, 14, 35, 0.42) 55%, rgba(112, 9, 26, 0.08) 100%)"
                  }}
                />
                <div className="relative z-10 h-full p-6 sm:p-8 flex flex-col justify-end text-white transition-transform duration-500 ease-out group-hover:-translate-y-1.5">
                  <span className="h-[3px] w-8 origin-left group-hover:scale-x-[2] bg-[#D4AF37] rounded-full mb-3 transition-transform duration-500 ease-out" />
                  <h3 className="text-xl sm:text-2xl font-bold leading-snug group-hover:text-[#F5C542] transition-colors">
                    {service.title}
                  </h3>
                  <p className="mt-2 text-xs sm:text-sm text-slate-200 leading-relaxed line-clamp-3 max-w-md">
                    {service.subtitle}
                  </p>
                </div>
              </Link>
            ))}
          </div>
        )}
      </div>
    </section>
  );
}
