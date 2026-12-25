"use client";

import { useCallback, useEffect, useState } from "react";
import { SITE_CONFIG } from "@/config/site";
import type { StudioService } from "@/modules/programs";

interface ServicesGalleryGridProps {
  readonly services: readonly StudioService[];
}

export function ServicesGalleryGrid({ services }: ServicesGalleryGridProps) {
  const [activeService, setActiveService] = useState<StudioService | null>(null);
  const [photoIndex, setPhotoIndex] = useState(0);

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const layananParam = params.get("layanan");
    if (!layananParam) return;
    const match = services.find((s) => s.id === layananParam);
    if (match) {
      setActiveService(match);
      setPhotoIndex(0);
    }
  }, [services]);

  const activePhotos = activeService
    ? activeService.gallery && activeService.gallery.length > 0
      ? activeService.gallery
      : [activeService.image]
    : [];

  const handlePrev = useCallback(() => {
    if (activePhotos.length <= 1) return;
    setPhotoIndex((prev) => (prev - 1 + activePhotos.length) % activePhotos.length);
  }, [activePhotos.length]);

  const handleNext = useCallback(() => {
    if (activePhotos.length <= 1) return;
    setPhotoIndex((prev) => (prev + 1) % activePhotos.length);
  }, [activePhotos.length]);

  useEffect(() => {
    if (!activeService) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") setActiveService(null);
      else if (e.key === "ArrowLeft") handlePrev();
      else if (e.key === "ArrowRight") handleNext();
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [activeService, handlePrev, handleNext]);

  const openService = (service: StudioService) => {
    setActiveService(service);
    setPhotoIndex(0);
  };

  return (
    <>
      <div className="w-full grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-0.5 bg-white">
        {services.map((service) => {
          const count = service.gallery?.length ?? 1;
          return (
            <button
              key={service.id}
              type="button"
              onClick={() => openService(service)}
              aria-label={`Lihat galeri foto ${service.title} (${count} foto)`}
              className="group relative aspect-[5/4] overflow-hidden bg-[#960E23] text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-[#D4AF37]"
            >
              <img
                src={service.image}
                alt={service.title}
                loading="lazy"
                decoding="async"
                style={
                  service.imagePosition
                    ? { objectPosition: service.imagePosition }
                    : undefined
                }
                className="absolute inset-0 w-full h-full object-cover transition-transform duration-700 ease-out group-hover:scale-110"
              />
              <div
                className="absolute inset-0"
                style={{
                  background:
                    "linear-gradient(to top, rgba(112, 9, 26, 0.93) 0%, rgba(150, 14, 35, 0.42) 55%, rgba(112, 9, 26, 0.10) 100%)"
                }}
              />
              {count > 1 && (
                <span className="absolute top-4 right-4 z-10 rounded-full bg-slate-950/60 backdrop-blur-sm border border-white/25 px-3 py-1 text-[11px] font-bold text-white">
                  {count} Foto
                </span>
              )}
              <div className="relative z-10 h-full p-6 sm:p-8 flex flex-col justify-end text-white transition-transform duration-500 ease-out group-hover:-translate-y-1.5">
                <span className="h-[3px] w-8 origin-left group-hover:scale-x-[2] bg-[#D4AF37] rounded-full mb-3 transition-transform duration-500 ease-out" />
                <h3 className="text-xl font-bold leading-snug">{service.title}</h3>
                <p className="mt-2 text-xs sm:text-sm text-slate-200 leading-relaxed max-w-md">
                  {service.subtitle}
                </p>
                <span className="mt-3 inline-flex items-center gap-1.5 text-xs font-bold text-[#F5C542]">
                  <span>Lihat Dokumentasi</span>
                  <span aria-hidden="true">→</span>
                </span>
              </div>
            </button>
          );
        })}
      </div>

      {/* Interactive Service Photo Album Lightbox */}
      {activeService && activePhotos[photoIndex] && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="service-gallery-title"
          className="fixed inset-0 z-[1000] flex items-center justify-center bg-slate-950/85 backdrop-blur-sm p-3 sm:p-6 overflow-y-auto"
          onClick={(e) => {
            if (e.target === e.currentTarget) setActiveService(null);
          }}
        >
          <div className="relative w-full max-w-4xl rounded-2xl bg-white shadow-2xl overflow-hidden flex flex-col max-h-[92vh]">
            {/* Modal Header */}
            <div className="px-4 sm:px-6 py-4 bg-[#70091A] text-white flex items-start justify-between gap-4">
              <div className="min-w-0">
                <p className="text-[11px] font-bold uppercase tracking-[0.18em] text-[#F5C542]">
                  LAYANAN SANGGAR • FOTO {photoIndex + 1} / {activePhotos.length}
                </p>
                <h3
                  id="service-gallery-title"
                  className="text-base sm:text-xl font-extrabold leading-snug mt-0.5"
                >
                  {activeService.title}
                </h3>
                <p className="text-xs sm:text-sm text-rose-100/90 mt-1">
                  {activeService.subtitle}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setActiveService(null)}
                aria-label="Tutup galeri layanan"
                className="shrink-0 w-11 h-11 rounded-full bg-white/15 hover:bg-white/25 text-white flex items-center justify-center text-base transition-colors"
              >
                ✕
              </button>
            </div>

            {/* Main Photo Stage */}
            <div className="relative bg-slate-950 flex items-center justify-center h-[52vh] min-h-[280px] max-h-[540px] select-none">
              <img
                src={activePhotos[photoIndex]}
                alt={`${activeService.title} — Dokumentasi ${photoIndex + 1}`}
                className="w-full h-full object-contain"
              />

              {activePhotos.length > 1 && (
                <>
                  <div className="absolute left-3 sm:left-4 top-1/2 -translate-y-1/2 z-10">
                    <button
                      type="button"
                      onClick={handlePrev}
                      aria-label="Foto sebelumnya"
                      className="w-11 h-11 rounded-full bg-slate-950/75 hover:bg-[#960E23] text-white border border-white/30 shadow-lg flex items-center justify-center text-lg transition-colors"
                    >
                      ←
                    </button>
                  </div>
                  <div className="absolute right-3 sm:right-4 top-1/2 -translate-y-1/2 z-10">
                    <button
                      type="button"
                      onClick={handleNext}
                      aria-label="Foto berikutnya"
                      className="w-11 h-11 rounded-full bg-slate-950/75 hover:bg-[#960E23] text-white border border-white/30 shadow-lg flex items-center justify-center text-lg transition-colors"
                    >
                      →
                    </button>
                  </div>
                </>
              )}
            </div>

            {/* Thumbnail Strip + Consultation CTA */}
            <div className="p-4 sm:px-6 bg-slate-50 border-t border-slate-200 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              {activePhotos.length > 1 ? (
                <div className="flex items-center gap-2 overflow-x-auto pb-1 sm:pb-0">
                  {activePhotos.map((src, idx) => (
                    <button
                      key={src}
                      type="button"
                      onClick={() => setPhotoIndex(idx)}
                      aria-label={`Pilih foto ${idx + 1}`}
                      className={`relative shrink-0 w-14 h-12 rounded-lg overflow-hidden border-2 transition-all ${
                        idx === photoIndex
                          ? "border-[#960E23] ring-2 ring-[#960E23]/30"
                          : "border-transparent opacity-65 hover:opacity-100"
                      }`}
                    >
                      <img
                        src={src}
                        alt=""
                        aria-hidden="true"
                        className="w-full h-full object-cover"
                      />
                    </button>
                  ))}
                </div>
              ) : (
                <span />
              )}

              <a
                href={`${SITE_CONFIG.contacts.admin1.waHref}?text=${encodeURIComponent(
                  `Halo Admin Nirwana Art Studio Wonosobo, saya ingin berkonsultasi mengenai layanan ${activeService.title}.`
                )}`}
                target="_blank"
                rel="noopener noreferrer"
                className="shrink-0 min-h-[44px] inline-flex items-center justify-center gap-2 rounded-full bg-[#960E23] hover:bg-[#0B3B66] text-white font-bold px-5 py-2.5 text-xs sm:text-sm transition-colors"
              >
                <span>Konsultasi via WhatsApp ↗</span>
              </a>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
