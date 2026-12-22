"use client";

import Link from "next/link";
import { useState, type ReactNode } from "react";
import type { StudioAchievement, StudioEvent } from "@/modules/events";
import type { GalleryVideo } from "@/modules/gallery";
import { ScrambleText, SplitRevealText } from "@/shared/components/KineticMotion";

interface NewsRoomTabsProps {
  readonly events: readonly StudioEvent[];
  readonly achievements: readonly StudioAchievement[];
  readonly videos: readonly GalleryVideo[];
}

type NewsTabId = "agenda" | "prestasi" | "videos";

interface DockTab {
  readonly id: NewsTabId;
  readonly label: string;
  readonly count: number;
  readonly activeAccent: string;
  readonly icon: ReactNode;
}

export function NewsRoomTabs({
  events,
  achievements,
  videos
}: NewsRoomTabsProps) {
  const [activeTab, setActiveTab] = useState<NewsTabId>("agenda");
  const [hasSwitched, setHasSwitched] = useState(false);

  const selectTab = (id: NewsTabId) => {
    if (id !== activeTab) {
      setHasSwitched(true);
      setActiveTab(id);
    }
  };

  const leadEvent = events[0];
  const secondaryEvents = events.slice(1, 5);

  const dockTabs: readonly DockTab[] = [
    {
      id: "agenda",
      label: "Agenda & Kegiatan",
      count: events.length,
      activeAccent: "bg-[#0B3B66] text-white border-[#0B3B66]",
      icon: (
        <svg className="w-5 h-5 shrink-0" fill="none" stroke="currentColor" strokeWidth={1.9} viewBox="0 0 24 24" aria-hidden="true">
          <path strokeLinecap="round" strokeLinejoin="round" d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z" />
        </svg>
      )
    },
    {
      id: "prestasi",
      label: "Prestasi Murid & Binaan",
      count: achievements.length,
      activeAccent: "bg-[#960E23] text-white border-[#960E23]",
      icon: (
        <svg className="w-5 h-5 shrink-0" fill="none" stroke="currentColor" strokeWidth={1.9} viewBox="0 0 24 24" aria-hidden="true">
          <path strokeLinecap="round" strokeLinejoin="round" d="M8 21h8m-4-4v4m-5-9a5 5 0 0010 0V5H7v7zm10-5h2a2 2 0 010 4h-2M7 7H5a2 2 0 000 4h2" />
        </svg>
      )
    },
    {
      id: "videos",
      label: "Video YouTube Resmi",
      count: videos.length,
      activeAccent: "bg-[#0B3B66] text-white border-[#0B3B66]",
      icon: (
        <svg className="w-5 h-5 shrink-0" fill="none" stroke="currentColor" strokeWidth={1.9} viewBox="0 0 24 24" aria-hidden="true">
          <path strokeLinecap="round" strokeLinejoin="round" d="M14.752 11.168l-4.586-2.65A1 1 0 008.667 9.38v5.24a1 1 0 001.499.862l4.586-2.65a1 1 0 000-1.664z" />
          <path strokeLinecap="round" strokeLinejoin="round" d="M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
        </svg>
      )
    }
  ];

  const activeDock = dockTabs.find((t) => t.id === activeTab) ?? dockTabs[0];

  return (
    <section className="w-full bg-gradient-to-b from-white to-slate-50 py-16 lg:py-24">
      <div className="w-full max-w-[1280px] mx-auto px-6 lg:px-8">
        {/* Top Header Row */}
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-6 mb-10">
          <div className="max-w-2xl">
            <ScrambleText
              text="MEDIA & DOKUMENTASI"
              className="text-xs font-bold tracking-[0.18em] uppercase text-[#960E23] mb-2"
            />
            <SplitRevealText
              text="Ruang Kabar & Prestasi Nirwana"
              className="text-2xl sm:text-3xl lg:text-4xl font-bold text-[#0B3B66]"
            />
            <p className="mt-3 text-sm sm:text-base text-slate-600 leading-relaxed">
              Ikuti perkembangan agenda latihan, pementasan Road to Exhibition, workshop tata
              rias, kolaborasi lintas daerah, prestasi murid, serta dokumentasi video resmi
              Nirwana Art Studio Wonosobo.
            </p>
          </div>
          <Link
            href={activeTab === "videos" ? "/gallery" : "/events"}
            data-magnetic="5"
            className="inline-flex items-center gap-2 hover:gap-3 self-start md:self-auto rounded-full border border-[#0B3B66]/45 px-5 py-2.5 text-sm font-semibold text-[#0B3B66] hover:border-[#960E23] hover:bg-[#960E23] hover:text-white transition-all"
          >
            <span>Selengkapnya</span>
            <span aria-hidden="true">→</span>
          </Link>
        </div>

        {/* Left Vertical Hover-Expand Icon Dock + Right Content Grid (Original Nirwana UI) */}
        <div className="flex flex-col lg:flex-row items-stretch lg:items-start gap-6 lg:gap-8">
          {/* Vertical Icon Rail on Left (hovers smoothly into full label without layout shift) */}
          <div
            role="tablist"
            aria-label="Navigasi Ruang Kabar Nirwana"
            aria-orientation="vertical"
            className="relative z-30 flex flex-row lg:flex-col items-start gap-3 lg:w-14 shrink-0 lg:sticky lg:top-28"
          >
            {dockTabs.map((tab) => {
              const isActive = tab.id === activeTab;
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
                        ? `${tab.activeAccent} shadow-md`
                        : "bg-white text-slate-700 border-slate-200 hover:bg-[#960E23] hover:text-white hover:border-[#960E23] hover:shadow-lg"
                    }`}
                  >
                    {tab.icon}
                    <span
                      className={`whitespace-nowrap text-xs sm:text-sm font-semibold overflow-hidden transition-all duration-300 ease-out ${
                        isActive
                          ? "max-w-[220px] opacity-100 ml-2.5 lg:max-w-0 lg:opacity-0 lg:ml-0 lg:group-hover/dock:max-w-[240px] lg:group-hover/dock:opacity-100 lg:group-hover/dock:ml-2.5 lg:group-focus-visible/dock:max-w-[240px] lg:group-focus-visible/dock:opacity-100 lg:group-focus-visible/dock:ml-2.5"
                          : "max-w-0 opacity-0 ml-0 group-hover/dock:max-w-[240px] group-hover/dock:opacity-100 group-hover/dock:ml-2.5 group-focus-visible/dock:max-w-[240px] group-focus-visible/dock:opacity-100 group-focus-visible/dock:ml-2.5"
                      }`}
                    >
                      {tab.label}
                      <span className="ml-1.5 text-[11px] opacity-75">({tab.count})</span>
                    </span>
                  </button>
                </div>
              );
            })}
          </div>

          {/* Right Content Stage */}
          <div className="flex-1 min-w-0">
            {activeDock && (
              <div className="flex items-center gap-2.5 mb-5 text-xs font-bold uppercase tracking-[0.16em] text-slate-500">
                <span className="w-6 h-[2px] bg-[#D4AF37]" />
                <span>
                  {activeDock.label} ({activeDock.count})
                </span>
              </div>
            )}

            {activeTab === "agenda" && leadEvent && (
              <div
                key="panel-agenda"
                className={`${hasSwitched ? "tab-panel-enter " : ""}grid grid-cols-1 lg:grid-cols-2 gap-5`}
              >
                {/* Lead Feature Card */}
                <article
                  data-tilt="4"
                  data-blur-reveal="true"
                  className="relative rounded-xl overflow-hidden min-h-[380px] lg:min-h-[460px] group bg-[#0B3B66] shadow-md"
                >
                  <img
                    src={leadEvent.image}
                    alt={leadEvent.title}
                    loading="lazy"
                    decoding="async"
                    className="absolute inset-0 w-full h-full object-cover transition-transform duration-700 ease-out group-hover:scale-105"
                  />
                  <div
                    className="absolute inset-0"
                    style={{
                      background:
                        "linear-gradient(to top, rgba(7, 26, 46, 0.92) 0%, rgba(11, 59, 102, 0.36) 54%, rgba(7, 26, 46, 0.08) 100%)"
                    }}
                  />
                  <div className="relative z-10 h-full p-6 sm:p-8 flex flex-col justify-end text-white">
                    <div>
                      <p className="text-xs text-[#F5C542] font-semibold mb-2">
                        {leadEvent.date} • {leadEvent.location}
                      </p>
                      <h3 className="text-xl sm:text-2xl font-bold leading-snug group-hover:text-[#F5C542] transition-colors">
                        {leadEvent.title}
                      </h3>
                      <p className="mt-2.5 text-sm text-slate-200 line-clamp-2">
                        {leadEvent.summary}
                      </p>
                    </div>
                  </div>
                  <Link
                    href={`/events/${leadEvent.slug}`}
                    aria-label={leadEvent.title}
                    className="absolute inset-0 z-20"
                  />
                </article>

                {/* 4 Stacked Articles */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
                  {secondaryEvents.map((event) => (
                    <article
                      key={event.slug}
                      className="flex flex-col group"
                    >
                      <Link
                        href={`/events/${event.slug}`}
                        className="block relative aspect-[16/10] overflow-hidden bg-slate-100"
                      >
                        <img
                          src={event.image}
                          alt={event.title}
                          loading="lazy"
                          decoding="async"
                          className="w-full h-full object-cover transition-transform duration-500 ease-out group-hover:scale-105"
                        />
                      </Link>
                      <div className="pt-3.5 flex flex-col flex-1 justify-between gap-2">
                        <div>
                          <p className="text-[11px] font-medium text-slate-500 mb-1">
                            {event.date}
                          </p>
                          <h3 className="text-sm font-bold text-slate-900 leading-snug line-clamp-2">
                            <Link
                              href={`/events/${event.slug}`}
                              className="hover:text-[#0B3B66]"
                            >
                              {event.title}
                            </Link>
                          </h3>
                        </div>
                        <Link
                          href={`/events/${event.slug}`}
                          className="text-xs font-semibold text-[#960E23] hover:underline pt-1"
                        >
                          Baca selengkapnya →
                        </Link>
                      </div>
                    </article>
                  ))}
                </div>
              </div>
            )}

            {activeTab === "prestasi" && (
              <div key="panel-prestasi" className="tab-panel-enter grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
                {achievements.map((item) => (
                  <article key={item.id} className="flex flex-col group">
                    <div className="relative aspect-[16/10] bg-slate-900 overflow-hidden">
                      <img
                        src={item.image}
                        alt={item.event}
                        loading="lazy"
                        decoding="async"
                        className="w-full h-full object-cover transition-transform duration-500 ease-out group-hover:scale-105"
                      />
                    </div>
                    <div className="pt-4 flex flex-col gap-1.5 flex-1 border-b border-slate-200 pb-4">
                      <p className="text-xs font-bold uppercase tracking-wider text-[#960E23]">
                        {item.award} • {item.year}
                      </p>
                      <h3 className="text-sm font-bold text-slate-900 leading-snug">
                        {item.event}
                      </h3>
                      <p className="text-xs text-slate-600 mt-auto pt-2">
                        {item.recipient}
                      </p>
                    </div>
                  </article>
                ))}
              </div>
            )}

            {activeTab === "videos" && (
              <div key="panel-videos" className="tab-panel-enter grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
                {videos.slice(0, 4).map((video) => (
                  <article key={video.id} className="flex flex-col group">
                    <a
                      href={video.url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="block relative aspect-video bg-slate-900 overflow-hidden"
                    >
                      <img
                        src={video.thumbnail}
                        alt={video.title}
                        loading="lazy"
                        decoding="async"
                        className="w-full h-full object-cover transition-transform duration-500 ease-out group-hover:scale-105"
                      />
                      <div className="absolute inset-0 bg-slate-950/25 flex items-center justify-center group-hover:bg-slate-950/10 transition-colors">
                        <svg
                          viewBox="0 0 24 24"
                          fill="currentColor"
                          aria-hidden="true"
                          className="w-11 h-11 text-white drop-shadow-[0_4px_14px_rgba(0,0,0,0.65)] transition-transform duration-300 ease-out group-hover:scale-125"
                        >
                          <path d="M8 5.14v13.72a1 1 0 001.52.85l11.02-6.86a1 1 0 000-1.7L9.52 4.29A1 1 0 008 5.14z" />
                        </svg>
                      </div>
                    </a>
                    <div className="pt-3.5 flex flex-col gap-1.5 flex-1">
                      <h3 className="text-sm font-bold text-slate-900 leading-snug line-clamp-2">
                        <a
                          href={video.url}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="hover:text-[#0B3B66]"
                        >
                          {video.title}
                        </a>
                      </h3>
                      <p className="text-xs text-slate-600 line-clamp-2">{video.caption}</p>
                    </div>
                  </article>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>
    </section>
  );
}
