import type { ReactNode } from "react";
import { SiteHeader } from "@/shared/components/SiteHeader";
import { SiteFooter } from "@/shared/components/SiteFooter";
import { ScrollMotionController } from "@/shared/components/ScrollMotionController";
import { SplashScreen } from "@/shared/components/SplashScreen";
import { BackgroundAudioPlayer } from "@/shared/components/BackgroundAudioPlayer";

export default function PublicSiteLayout({ children }: { children: ReactNode }) {
  return (
    <>
      <SplashScreen />
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:fixed focus:top-3 focus:left-3 focus:z-[10000] focus:rounded-full focus:bg-[#0E3A5D] focus:px-4 focus:py-2 focus:text-sm focus:font-semibold focus:text-white"
      >
        Langsung ke konten utama
      </a>
      <SiteHeader />
      <main id="main-content" className="flex-1 w-full">
        {children}
      </main>
      <SiteFooter />
      <BackgroundAudioPlayer />
      <ScrollMotionController />
    </>
  );
}
