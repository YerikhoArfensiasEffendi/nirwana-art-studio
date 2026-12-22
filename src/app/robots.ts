import type { MetadataRoute } from "next";
import { getEnv } from "@/config/env";

export default function robots(): MetadataRoute.Robots {
  const baseUrl = getEnv().APP_URL.replace(/\/$/, "");
  return {
    rules: {
      userAgent: "*",
      allow: "/",
      disallow: ["/api/", "/admin", "/admin/"]
    },
    sitemap: `${baseUrl}/sitemap.xml`
  };
}
