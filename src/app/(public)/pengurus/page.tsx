import type { Metadata } from "next";
import Link from "next/link";
import { getOrganizationData } from "@/modules/profile";
import { PageBanner } from "@/shared/components/PageBanner";

export const metadata: Metadata = {
  title: "Struktur & Pengurus",
  description:
    "Bagan struktur organisasi, jajaran pengurus harian, dan profil foto tim instruktur Nirwana Art Studio Wonosobo."
};

export default function PengurusPage() {
  const org = getOrganizationData();
  const topLevel = org.structureLevels[0];
  const midLevel = org.structureLevels[1];
  const divLevel = org.structureLevels[2];

  return (
    <div className="w-full bg-white">
      <PageBanner
        eyebrow="ORGANISASI SANGGAR"
        title="Struktur Organisasi & Pengurus"
        subtitle="Susunan kepengurusan, pimpinan artistik, admin pendaftaran, koordinator kegiatan, serta tim instruktur muda Nirwana Art Studio Wonosobo."
        breadcrumbLabel="Pengurus"
        image="/images/gallery/instruktur-1.jpg"
      />

      {/* 1. BAGAN STRUKTUR ORGANISASI (Di Atas Sendiri — Clean Hierarchical Lines, Tanpa Card Berat) */}
      <section id="struktur" className="w-full py-16 lg:py-24 bg-white border-b border-slate-200">
        <div className="w-full max-w-[1280px] mx-auto px-6 lg:px-8">
          <div className="max-w-2xl mb-14">
            <p className="text-xs font-bold tracking-[0.18em] uppercase text-[#8B0000]">
              BAGAN ORGANISASI
            </p>
            <h2 className="mt-1.5 text-2xl sm:text-3xl lg:text-4xl font-bold text-slate-900">
              Struktur Kepengurusan Nirwana Art Studio
            </h2>
            <p className="mt-3 text-sm sm:text-base text-slate-600 leading-relaxed">
              Alur tanggung jawab mulai dari pimpinan sanggar, pengurus harian &amp; administrasi,
              hingga divisi pelatihan, event, dan kostum.
            </p>
          </div>

          <div className="flex flex-col items-center">
            {/* Level 1: Pimpinan & Pendiri */}
            {topLevel && (
              <div data-reveal="true" className="w-full max-w-md text-center">
                <p className="text-[11px] font-bold uppercase tracking-[0.2em] text-[#8B0000] mb-3">
                  01 • {topLevel.title}
                </p>
                {topLevel.nodes.map((node) => (
                  <div
                    key={node.role}
                    className="border-t-4 border-[#0E3A5D] bg-slate-50/70 px-6 py-5"
                  >
                    <p className="text-xs font-bold uppercase tracking-wider text-[#0E3A5D]">
                      {node.role}
                    </p>
                    <p className="mt-1.5 text-xl font-extrabold text-slate-900">{node.name}</p>
                    <p className="mt-1 text-xs text-slate-600">{node.detail}</p>
                  </div>
                ))}
              </div>
            )}

            {/* Vertical Connector 1 -> 2 */}
            <div aria-hidden="true" className="w-px h-10 bg-slate-300" />

            {/* Level 2: Pengurus Harian & Administrasi */}
            {midLevel && (
              <div className="w-full">
                <div aria-hidden="true" className="hidden md:block w-2/3 mx-auto h-px bg-slate-300" />
                <p className="text-center text-[11px] font-bold uppercase tracking-[0.2em] text-[#0E3A5D] mt-4 mb-6">
                  02 • {midLevel.title}
                </p>
                <div className="grid grid-cols-1 md:grid-cols-3 gap-6 md:gap-8">
                  {midLevel.nodes.map((node) => (
                    <div
                      key={node.role}
                      data-reveal="true"
                      className="relative border-t-2 border-[#D4AF37] pt-4 text-center md:text-left"
                    >
                      <p className="text-xs font-bold uppercase tracking-wider text-[#8B0000]">
                        {node.role}
                      </p>
                      <p
                        className={`mt-1.5 text-base font-bold ${
                          node.verified ? "text-slate-900" : "text-slate-500 italic"
                        }`}
                      >
                        {node.name}
                      </p>
                      <p className="mt-1 text-xs text-slate-600 leading-relaxed">{node.detail}</p>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* Vertical Connector 2 -> 3 */}
            <div aria-hidden="true" className="w-px h-10 bg-slate-300 mt-8" />

            {/* Level 3: Divisi Operasional & Pelatihan */}
            {divLevel && (
              <div className="w-full">
                <div aria-hidden="true" className="hidden md:block w-2/3 mx-auto h-px bg-slate-300" />
                <p className="text-center text-[11px] font-bold uppercase tracking-[0.2em] text-[#0E3A5D] mt-4 mb-6">
                  03 • {divLevel.title}
                </p>
                <div className="grid grid-cols-1 md:grid-cols-3 gap-6 md:gap-8">
                  {divLevel.nodes.map((node) => (
                    <div
                      key={node.role}
                      data-reveal="true"
                      className="border-t-2 border-[#0E3A5D] pt-4 text-center md:text-left"
                    >
                      <p className="text-xs font-bold uppercase tracking-wider text-[#0E3A5D]">
                        {node.role}
                      </p>
                      <p
                        className={`mt-1.5 text-base font-bold ${
                          node.verified ? "text-slate-900" : "text-slate-600"
                        }`}
                      >
                        {node.name}
                      </p>
                      <p className="mt-1 text-xs text-slate-600 leading-relaxed">{node.detail}</p>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        </div>
      </section>

      {/* 2. PROFIL & FOTO PENGURUS (Editorial Portrait Grid — Tanpa Card Box) */}
      <section id="foto-pengurus" className="w-full py-16 lg:py-24 bg-slate-50/60">
        <div className="w-full max-w-[1280px] mx-auto px-6 lg:px-8">
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 mb-12">
            <div>
              <p className="text-xs font-bold tracking-[0.18em] uppercase text-[#0E3A5D]">
                JAJARAN PENGURUS &amp; PENGAJAR
              </p>
              <h2 className="mt-1.5 text-2xl sm:text-3xl font-bold text-slate-900">
                Profil &amp; Foto Pengurus
              </h2>
            </div>
            <Link
              href="/about#pendiri"
              className="text-sm font-semibold text-[#8B0000] hover:underline"
            >
              Lihat rekam jejak lengkap pendiri →
            </Link>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-x-8 gap-y-12">
            {org.members.map((member) => (
              <div key={member.id} data-reveal="true" className="group flex flex-col">
                {/* Clean Portrait Frame (No floating card shell) */}
                <div className="relative aspect-[4/5] w-full overflow-hidden bg-[#0E3A5D]/5 border-b-2 border-[#0E3A5D]">
                  {member.hasRealPhoto ? (
                    <img
                      src={member.photo}
                      alt={member.name}
                      loading="lazy"
                      className="w-full h-full object-cover object-top transition-transform duration-700 ease-out group-hover:scale-105"
                    />
                  ) : (
                    <div className="w-full h-full flex flex-col items-center justify-center p-8 text-center bg-gradient-to-b from-slate-100 to-slate-200/70">
                      <img
                        src={member.photo}
                        alt=""
                        aria-hidden="true"
                        className="w-28 h-28 object-contain opacity-60 transition-transform duration-500 group-hover:scale-105"
                      />
                      <span className="mt-4 text-[11px] font-semibold uppercase tracking-[0.16em] text-slate-500">
                        Foto Resmi Menyusul
                      </span>
                    </div>
                  )}
                </div>

                {/* Editorial Info Below Photo */}
                <div className="pt-4 space-y-1.5">
                  <p className="text-[11px] font-bold uppercase tracking-[0.16em] text-[#8B0000]">
                    {member.division}
                  </p>
                  <h3 className="text-lg font-extrabold text-slate-900 leading-snug">
                    {member.name}
                  </h3>
                  <p className="text-xs font-semibold text-[#0E3A5D]">{member.role}</p>
                  <p className="pt-1.5 text-sm text-slate-600 leading-relaxed">{member.bio}</p>

                  <div className="pt-3 flex flex-wrap items-center justify-between gap-2 text-xs text-slate-500 border-t border-slate-200 mt-3">
                    <span>{member.contact}</span>
                    {member.socialUrl && member.socialLabel && (
                      <a
                        href={member.socialUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="font-semibold text-[#0E3A5D] hover:text-[#8B0000] hover:underline"
                      >
                        {member.socialLabel} ↗
                      </a>
                    )}
                  </div>
                </div>
              </div>
            ))}
          </div>

          <p className="mt-12 text-xs text-slate-500 border-l-2 border-[#D4AF37] pl-4 max-w-3xl leading-relaxed">
            <strong className="text-slate-700">Catatan Transparansi Data:</strong> {org.updateNote}
          </p>
        </div>
      </section>
    </div>
  );
}
