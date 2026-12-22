"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import type { GalleryPhoto, GalleryVideo } from "@/modules/gallery";

interface GalleryExplorerProps {
  readonly videos: readonly GalleryVideo[];
  readonly photos: readonly GalleryPhoto[];
}

export function GalleryExplorer({ videos, photos }: GalleryExplorerProps) {
  const [selectedCategory, setSelectedCategory] = useState<string>("Semua");
  const [playingVideoId, setPlayingVideoId] = useState<string | null>(null);
  const [photoIndex, setPhotoIndex] = useState<number>(0);
  const [isPaused, setIsPaused] = useState<boolean>(false);

  const categories = useMemo(() => {
    const set = new Set<string>(["Semua"]);
    videos.forEach((v) => set.add(v.category));
    return Array.from(set);
  }, [videos]);

  const filteredVideos = useMemo(() => {
    if (selectedCategory === "Semua") return videos;
    return videos.filter((v) => v.category === selectedCategory);
  }, [videos, selectedCategory]);

  const prevPhoto = useCallback(() => {
    if (photos.length === 0) return;
    setPhotoIndex((prev) => (prev - 1 + photos.length) % photos.length);
  }, [photos.length]);

  const nextPhoto = useCallback(() => {
    if (photos.length === 0) return;
    setPhotoIndex((prev) => (prev + 1) % photos.length);
  }, [photos.length]);

  useEffect(() => {
    if (photos.length <= 1 || isPaused) return;
    const timer = window.setInterval(() => {
      setPhotoIndex((prev) => (prev + 1) % photos.length);
    }, 5500);
    return () => window.clearInterval(timer);
  }, [photos.length, isPaused]);

  const activePhoto = photos[photoIndex];

  return (
    <div>
      {/* Video YouTube Resmi */}
      <section id="video" className="w-full py-16 lg:py-20 bg-white">
        <div className="w-full max-w-[1280px] mx-auto px-6 lg:px-8">
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 mb-10">
            <div>
              <p className="text-xs font-bold tracking-[0.18em] uppercase text-[#8B0000]">
                YOUTUBE RESMI @NIRWANASTUDIO-U5Y
              </p>
              <h2 className="mt-1.5 text-2xl sm:text-3xl font-bold text-slate-900">
                Video Pementasan, Jingle, &amp; Testimoni ({videos.length} Video)
              </h2>
            </div>

            <div className="flex flex-wrap gap-2">
              {categories.map((cat) => (
                <button
                  key={cat}
                  type="button"
                  onClick={() => setSelectedCategory(cat)}
                  className={`px-3.5 py-1.5 rounded-full text-xs font-semibold border transition-colors ${
                    selectedCategory === cat
                      ? "bg-[#960E23] border-[#960E23] text-white"
                      : "bg-slate-100 border-slate-200 text-slate-700 hover:bg-[#0B3B66] hover:text-white hover:border-[#0B3B66]"
                  }`}
                >
                  {cat}
                </button>
              ))}
            </div>
          </div>

          <div
            key={selectedCategory}
            className="tab-panel-enter grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-x-7 gap-y-10"
          >
            {filteredVideos.map((video) => {
              const isPlaying = playingVideoId === video.id;
              return (
                <div key={video.id} className="flex flex-col group">
                  <div className="relative aspect-video bg-slate-950 overflow-hidden">
                    {isPlaying ? (
                      <iframe
                        src={`https://www.youtube-nocookie.com/embed/${video.youtubeId}?autoplay=1`}
                        title={video.title}
                        allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                        allowFullScreen
                        className="w-full h-full border-0"
                      />
                    ) : (
                      <button
                        type="button"
                        onClick={() => setPlayingVideoId(video.id)}
                        aria-label={`Putar video: ${video.title}`}
                        className="relative w-full h-full text-left"
                      >
                        <img
                          src={video.thumbnail}
                          alt={video.title}
                          loading="lazy"
                          className="w-full h-full object-cover transition-transform duration-700 ease-out group-hover:scale-105"
                        />
                        <div className="absolute inset-0 bg-slate-950/25 group-hover:bg-slate-950/10 flex items-center justify-center transition-colors">
                          <svg
                            viewBox="0 0 24 24"
                            fill="currentColor"
                            aria-hidden="true"
                            className="w-12 h-12 text-white drop-shadow-[0_4px_14px_rgba(0,0,0,0.65)] transition-transform duration-300 ease-out group-hover:scale-125"
                          >
                            <path d="M8 5.14v13.72a1 1 0 001.52.85l11.02-6.86a1 1 0 000-1.7L9.52 4.29A1 1 0 008 5.14z" />
                          </svg>
                        </div>
                      </button>
                    )}
                  </div>

                  <div className="pt-4 flex flex-col flex-1 justify-between gap-2">
                    <div>
                      <p className="text-[11px] font-bold uppercase tracking-wider text-[#8B0000]">
                        {video.category}
                      </p>
                      <h3 className="mt-1 text-base font-bold text-slate-900 leading-snug group-hover:text-[#0E3A5D] transition-colors">
                        {video.title}
                      </h3>
                      <p className="mt-1.5 text-xs text-slate-600 leading-relaxed">
                        {video.caption}
                      </p>
                    </div>
                    <a
                      href={video.url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="text-xs font-semibold text-[#0E3A5D] hover:text-[#8B0000] hover:underline pt-1"
                    >
                      Buka di YouTube ↗
                    </a>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* Poster & Dokumentasi Foto — Full-Bleed Edge-to-Edge Kotak Slider */}
      {photos.length > 0 && activePhoto && (
        <section id="foto" className="w-full pt-14 bg-slate-50 border-t border-slate-200">
          <div className="w-full max-w-[1280px] mx-auto px-6 lg:px-8 flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-8">
            <div>
              <p className="text-xs font-bold tracking-[0.18em] uppercase text-[#0E3A5D]">
                DOKUMENTASI VISUAL
              </p>
              <h2 className="mt-1.5 text-2xl sm:text-3xl font-bold text-slate-900">
                Poster Resmi &amp; Momen Kegiatan
              </h2>
            </div>

            <div className="flex items-center gap-3">
              <span className="text-xs font-bold tracking-widest text-slate-500 tabular-nums">
                {String(photoIndex + 1).padStart(2, "0")} /{" "}
                {String(photos.length).padStart(2, "0")}
              </span>
              <button
                type="button"
                onClick={prevPhoto}
                aria-label="Slide dokumentasi sebelumnya"
                className="w-11 h-11 rounded-full border border-slate-300 bg-white text-slate-800 hover:bg-[#0E3A5D] hover:text-white hover:border-[#0E3A5D] flex items-center justify-center transition-colors"
              >
                ←
              </button>
              <button
                type="button"
                onClick={nextPhoto}
                aria-label="Slide dokumentasi berikutnya"
                className="w-11 h-11 rounded-full border border-slate-300 bg-white text-slate-800 hover:bg-[#0E3A5D] hover:text-white hover:border-[#0E3A5D] flex items-center justify-center transition-colors"
              >
                →
              </button>
            </div>
          </div>

          {/* Full-Bleed Kotak Kiri ke Kanan Slide Stage */}
          <div
            data-no-scroll-reveal="true"
            onMouseEnter={() => setIsPaused(true)}
            onMouseLeave={() => setIsPaused(false)}
            className="relative w-full h-[460px] sm:h-[540px] lg:h-[620px] overflow-hidden"
            style={{
              background: "linear-gradient(125deg, #0B3B66 0%, #631334 60%, #960E23 100%)"
            }}
          >
            {photos.map((photo, idx) => {
              const isCurrent = idx === photoIndex;
              const isPoster = photo.id === "photo-poster";
              return (
                <div
                  key={photo.id}
                  aria-hidden={!isCurrent}
                  className={`absolute inset-0 transition-all duration-700 ease-out ${
                    isCurrent
                      ? "opacity-100 scale-100 z-10 pointer-events-auto"
                      : "opacity-0 scale-[1.02] z-0 pointer-events-none"
                  }`}
                >
                  {/* Ambient blurred fill behind portrait poster so full-bleed stays seamless and 100% poster is uncropped */}
                  {isPoster ? (
                    <>
                      <img
                        src={photo.src}
                        alt=""
                        aria-hidden="true"
                        className="absolute inset-0 w-full h-full object-cover blur-2xl scale-110 opacity-45"
                      />
                      <img
                        src={photo.src}
                        alt={photo.alt}
                        className="relative z-10 w-full h-full object-contain py-6 sm:py-8 px-4"
                      />
                    </>
                  ) : (
                    <img
                      src={photo.src}
                      alt={photo.alt}
                      className="w-full h-full object-cover object-center"
                    />
                  )}

                  <div
                    className="absolute inset-0 z-20 pointer-events-none"
                    style={{
                      background:
                        "linear-gradient(to top, rgba(11, 59, 102, 0.90) 0%, rgba(150, 14, 35, 0.34) 36%, rgba(11, 59, 102, 0.04) 68%, transparent 100%)"
                    }}
                  />

                  <div className="absolute bottom-0 left-0 right-0 z-30 w-full max-w-[1280px] mx-auto px-6 lg:px-8 pb-8 sm:pb-10 text-white">
                    <h3 className="text-xl sm:text-2xl lg:text-3xl font-bold leading-snug max-w-2xl">
                      {photo.title}
                    </h3>
                  </div>
                </div>
              );
            })}
          </div>

          {/* Edge-to-Edge Clickable Slide Strip Selector */}
          <div className="w-full bg-[#09192A] border-t border-white/10">
            <div className="w-full max-w-[1280px] mx-auto px-6 lg:px-8 py-4 flex items-stretch gap-3 overflow-x-auto">
              {photos.map((photo, idx) => {
                const isCurrent = idx === photoIndex;
                return (
                  <button
                    key={photo.id}
                    type="button"
                    onClick={() => setPhotoIndex(idx)}
                    aria-current={isCurrent ? "true" : undefined}
                    className={`flex-1 min-w-[140px] text-left py-2 border-b-[3px] transition-colors ${
                      isCurrent
                        ? "border-[#D4AF37] text-white"
                        : "border-white/20 text-white/55 hover:text-white/90"
                    }`}
                  >
                    <span className="block text-[10px] font-bold uppercase tracking-wider text-[#F5C542]/80">
                      0{idx + 1} • {photo.category}
                    </span>
                    <span className="block text-xs font-semibold truncate mt-0.5">
                      {photo.title}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>
        </section>
      )}
    </div>
  );
}
