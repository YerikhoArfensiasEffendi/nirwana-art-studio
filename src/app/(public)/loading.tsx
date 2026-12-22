import { SITE_CONFIG } from "@/config/site";

// Lightweight in-flow placeholder. The SplashScreen overlay already covers route
// transitions, so a second full-screen backdrop blur here only doubled GPU work.
export default function Loading() {
  return (
    <div
      role="status"
      aria-live="polite"
      aria-label="Memuat halaman"
      className="w-full min-h-[70vh] flex items-center justify-center bg-white"
    >
      <img
        src={SITE_CONFIG.logoPath}
        alt={SITE_CONFIG.name}
        width={120}
        height={120}
        decoding="async"
        className="w-20 h-20 sm:w-24 sm:h-24 object-contain opacity-90 splash-logo-enter-fast"
      />
    </div>
  );
}
