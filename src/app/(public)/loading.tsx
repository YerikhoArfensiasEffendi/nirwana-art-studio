import { SITE_CONFIG } from "@/config/site";

export default function Loading() {
  return (
    <div
      role="status"
      aria-live="polite"
      aria-label="Memuat halaman"
      className="fixed inset-0 z-[9999] flex items-center justify-center backdrop-blur-xl"
      style={{
        background:
          "linear-gradient(135deg, rgba(11, 59, 102, 0.40) 0%, rgba(150, 14, 35, 0.38) 100%)"
      }}
    >
      <img
        src={SITE_CONFIG.logoPath}
        alt={SITE_CONFIG.name}
        width={120}
        height={120}
        className="w-24 h-24 sm:w-28 sm:h-28 object-contain drop-shadow-[0_12px_28px_rgba(0,0,0,0.3)] splash-logo-enter"
      />
    </div>
  );
}
