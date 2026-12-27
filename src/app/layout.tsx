import type { Metadata } from "next";
import type { ReactNode } from "react";
import { SITE_CONFIG } from "@/config/site";
import { getEnv } from "@/config/env";
import { ConsoleNotice } from "@/shared/components/ConsoleNotice";
import { MigrationRefreshGuard } from "@/shared/components/MigrationRefreshGuard";
import "./globals.css";
import "./viewport-clip.css";

const appUrl = getEnv().APP_URL;

export const metadata: Metadata = {
  metadataBase: new URL(appUrl),
  title: {
    default: `${SITE_CONFIG.name} — ${SITE_CONFIG.tagline}`,
    template: `%s | ${SITE_CONFIG.name}`
  },
  description: SITE_CONFIG.description,
  authors: [
    { name: "Damar" },
    { name: "Yerikho" },
    { name: "Valteri" },
    { name: SITE_CONFIG.developerCredit.studio }
  ],
  creator: SITE_CONFIG.developerCredit.studio,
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
        <ConsoleNotice />
        <MigrationRefreshGuard />
        {children}
      </body>
    </html>
  );
}
