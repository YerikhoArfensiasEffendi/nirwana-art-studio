"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

const POLICY_LINKS = [
  { href: "/kebijakan-aplikasi", label: "Pusat Kebijakan" },
  { href: "/privacy", label: "Kebijakan Privasi" },
  { href: "/terms", label: "Syarat & Ketentuan" },
  { href: "/kebijakan-pembayaran", label: "Kebijakan Biaya & SPP" }
] as const;

export function PolicyNavTabs() {
  const pathname = usePathname();

  return (
    <nav
      aria-label="Navigasi Dokumen Kebijakan"
      className="w-full bg-slate-50 border-b border-slate-200"
    >
      <div className="w-full max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-3 flex items-center gap-2 overflow-x-auto">
        {POLICY_LINKS.map((item) => {
          const isActive = pathname === item.href;
          return (
            <Link
              key={item.href}
              href={item.href}
              aria-current={isActive ? "page" : undefined}
              className={`shrink-0 min-h-[44px] inline-flex items-center px-4 py-2 rounded-full text-xs sm:text-sm font-semibold border transition-colors ${
                isActive
                  ? "bg-[#960E23] border-[#960E23] text-white shadow-xs"
                  : "bg-white border-slate-200 text-slate-700 hover:border-[#0B3B66] hover:text-[#0B3B66]"
              }`}
            >
              {item.label}
            </Link>
          );
        })}
      </div>
    </nav>
  );
}
