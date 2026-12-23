import type { Metadata } from "next";
import type { ReactNode } from "react";

export const metadata: Metadata = {
  title: {
    absolute: "Portal Admin | Nirwana Art Studio Wonosobo",
    template: "%s | Portal Admin NASW"
  },
  robots: {
    index: false,
    follow: false
  }
};

export default function AdminPortalLayout({ children }: { children: ReactNode }) {
  return (
    <div className="min-h-screen flex flex-col bg-slate-50 text-slate-900">
      {children}
    </div>
  );
}
