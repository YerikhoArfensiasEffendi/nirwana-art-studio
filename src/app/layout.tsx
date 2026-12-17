import type { Metadata } from "next";
import type { ReactNode } from "react";
import { SITE_CONFIG } from "@/config/site";
import { getEnv } from "@/config/env";
import { SiteHeader } from "@/shared/components/SiteHeader";
import { SiteFooter } from "@/shared/components/SiteFooter";
import { ScrollMotionController } from "@/shared/components/ScrollMotionController";
import { SplashScreen } from "@/shared/components/SplashScreen";
import "./globals.css";

const appUrl = getEnv().APP_URL;

export const metadata: Metadata = {
  metadataBase: new URL(appUrl),
  title: {
    default: `${SITE_CONFIG.name} — ${SITE_CONFIG.tagline}`,
    template: `%s | ${SITE_CONFIG.name}`
  },
  description: SITE_CONFIG.description,
  keywords: [
    "Nirwana Art Studio Wonosobo",
    "Sanggar Tari Wonosobo",
    "Kursus Tari Tradisional Wonosobo",
    "Karawitan Wonosobo",
    "Waket Prasudi Puger",
    "Sewa Kostum Tari Wonosobo"
  ],
  openGraph: {
    title: `${SITE_CONFIG.name} | ${SITE_CONFIG.tagline}`,
    description: SITE_CONFIG.description,
    type: "website",
    locale: "id_ID",
    siteName: SITE_CONFIG.name,
    images: [
      {
        url: "/images/cover.jpg",
        width: 1600,
        height: 900,
        alt: `${SITE_CONFIG.name} (${SITE_CONFIG.tagline})`
      }
    ]
  },
  twitter: {
    card: "summary_large_image",
    title: `${SITE_CONFIG.name} | ${SITE_CONFIG.tagline}`,
    description: SITE_CONFIG.description,
    images: ["/images/cover.jpg"]
  },
  icons: {
    icon: SITE_CONFIG.logoPath
  }
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="id">
      <body className="min-h-screen flex flex-col bg-white text-slate-900 antialiased">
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
        <ScrollMotionController />
      </body>
    </html>
  );
}
