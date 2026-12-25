import type { MetadataRoute } from "next";
import { getEnv } from "@/config/env";
import { getAllPrograms } from "@/modules/programs";
import { getPublishedEvents } from "@/modules/events";

export default function sitemap(): MetadataRoute.Sitemap {
  const baseUrl = getEnv().APP_URL.replace(/\/$/, "");
  const now = new Date();

  const staticRoutes = [
    "",
    "/about",
    "/pengurus",
    "/programs",
    "/schedule",
    "/gallery",
    "/events",
    "/registration",
    "/kebijakan-aplikasi",
    "/privacy",
    "/terms",
    "/kebijakan-pembayaran"
  ].map((route) => ({
    url: `${baseUrl}${route}`,
    lastModified: now
  }));

  const programRoutes = getAllPrograms().map((program) => ({
    url: `${baseUrl}/programs/${program.slug}`,
    lastModified: now
  }));

  const eventRoutes = getPublishedEvents().map((event) => ({
    url: `${baseUrl}/events/${event.slug}`,
    lastModified: new Date(event.isoDate)
  }));

  return [...staticRoutes, ...programRoutes, ...eventRoutes];
}
