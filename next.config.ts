import path from "node:path";
import { fileURLToPath } from "node:url";
import type { NextConfig } from "next";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const isDev = process.env.NODE_ENV !== "production";

const scriptSrc = isDev
  ? "script-src 'self' 'unsafe-inline' 'unsafe-eval'"
  : "script-src 'self' 'unsafe-inline'";

const connectSrc = isDev ? "connect-src 'self' blob: ws: wss:" : "connect-src 'self' blob:";

const securityHeaders = [
  { key: "X-Content-Type-Options", value: "nosniff" },
  { key: "X-Frame-Options", value: "SAMEORIGIN" },
  { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
  {
    key: "Permissions-Policy",
    value: "camera=(), microphone=(), geolocation=()"
  },
  {
    key: "Strict-Transport-Security",
    value: "max-age=31536000; includeSubDomains"
  },
  {
    key: "Content-Security-Policy",
    value: [
      "default-src 'self'",
      scriptSrc,
      "style-src 'self' 'unsafe-inline'",
      "img-src 'self' data: blob: https://i.ytimg.com",
      "media-src 'self'",
      "font-src 'self' data:",
      "object-src 'none'",
      "frame-src https://www.youtube.com https://www.youtube-nocookie.com https://www.google.com",
      connectSrc,
      "frame-ancestors 'self'",
      "base-uri 'self'",
      "form-action 'self'"
    ].join("; ")
  }
];

const adminNoCacheHeaders = [
  { key: "Cache-Control", value: "no-store, no-cache, must-revalidate, private" },
  { key: "Pragma", value: "no-cache" },
  { key: "X-Robots-Tag", value: "noindex, nofollow" },
  { key: "X-Frame-Options", value: "DENY" }
];

const staticAssetCacheHeaders = [
  { key: "Cache-Control", value: "public, max-age=31536000, stale-while-revalidate=31536000" }
];

const nextConfig: NextConfig = {
  reactStrictMode: true,
  poweredByHeader: false,
  outputFileTracingRoot: path.resolve(__dirname),
  serverExternalPackages: ["exceljs"],
  outputFileTracingIncludes: {
    "/api/admin/export/excel": ["./public/images/sanggar/logo-nirwana.png"]
  },
  images: {
    unoptimized: true
  },
  async headers() {
    return [
      {
        source: "/(.*)",
        headers: securityHeaders
      },
      {
        source: "/images/:path*",
        headers: staticAssetCacheHeaders
      },
      {
        source: "/fonts/:path*",
        headers: [
          { key: "Cache-Control", value: "public, max-age=31536000, immutable" }
        ]
      },
      {
        source: "/audio/:path*",
        headers: staticAssetCacheHeaders
      },
      {
        source: "/models/:path*",
        headers: staticAssetCacheHeaders
      },
      {
        source: "/admin/:path*",
        headers: adminNoCacheHeaders
      },
      {
        source: "/api/admin/:path*",
        headers: adminNoCacheHeaders
      },
      {
        source: "/api/students/:path*",
        headers: adminNoCacheHeaders
      },
      {
        source: "/api/registrations/:path*",
        headers: adminNoCacheHeaders
      }
    ];
  }
};

export default nextConfig;
