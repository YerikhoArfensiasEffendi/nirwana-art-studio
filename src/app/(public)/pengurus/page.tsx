import type { Metadata } from "next";
import Link from "next/link";
import {
  getOrganizationData,
  type BoardMember,
  type OrgNode
} from "@/modules/profile";
import { PageBanner } from "@/shared/components/PageBanner";

export const metadata: Metadata = {
  title: "Struktur & Pengurus",
  description:
    "Pohon struktur organisasi beserta foto resmi jajaran pimpinan, pengurus harian, dan divisi Nirwana Art Studio Wonosobo."
};

interface OrgTreeCardProps {
  readonly node: OrgNode;
  readonly member?: BoardMember;
  readonly tier: 1 | 2 | 3;
}

function OrgTreeCard({ node, member, tier }: OrgTreeCardProps) {
  const accentBorder =
    tier === 1
      ? "border-t-4 border-t-[#960E23]"
      : tier === 2
        ? "border-t-[3px] border-t-[#D4AF37]"
        : "border-t-[3px] border-t-[#0B3B66]";

  const roleTextColor =
    tier === 1
      ? "text-[#960E23]"
      : tier === 2
        ? "text-[#960E23]"
        : "text-[#0B3B66]";

  return (
    <article
      data-reveal="true"
      className={`group flex flex-col h-full rounded-2xl bg-white border border-slate-200/90 ${accentBorder} shadow-[0_8px_28px_rgba(11,59,102,0.06)] hover:shadow-[0_14px_34px_rgba(11,59,102,0.12)] transition-shadow overflow-hidden`}
    >
      {/* Portrait Slot */}
      <div
        className={`relative w-full overflow-hidden bg-slate-100 ${
          tier === 1 ? "aspect-[4/4] sm:aspect-[4/5]" : "aspect-[4/5]"
        }`}
      >
        {member?.hasRealPhoto ? (
          <img
            src={member.photo}
            alt={`${node.name} — ${node.role}`}
            loading="lazy"
            decoding="async"
            style={{ objectPosition: member.photoPosition ?? "50% 25%" }}
            className="w-full h-full object-cover transition-transform duration-700 ease-out group-hover:scale-105"
          />
        ) : (
          <div className="w-full h-full flex flex-col items-center justify-center p-6 text-center bg-gradient-to-b from-slate-100 to-slate-200/70">
            <img
              src={member?.photo ?? "/images/sanggar/logo-nirwana.png"}
              alt=""
              aria-hidden="true"
              className="w-20 h-20 object-contain opacity-65 transition-transform duration-500 group-hover:scale-105"
            />
            <span className="mt-3 text-[10px] font-semibold uppercase tracking-[0.16em] text-slate-500">
              Foto Menyusul
            </span>
          </div>
        )}
      </div>

      {/* Identity & Role Info */}
      <div className="flex-1 flex flex-col justify-between p-4 sm:p-5 text-center">
        <div>
          <p
            className={`text-[10px] sm:text-[11px] font-bold uppercase tracking-[0.16em] ${roleTextColor}`}
          >
            {node.role}
          </p>
          <h3
            className={`mt-1 font-extrabold text-slate-900 leading-snug ${
              tier === 1 ? "text-lg sm:text-xl" : "text-base"
            }`}
          >
            {node.name}
          </h3>
          {member?.bio && (
            <p className="mt-2 text-xs text-slate-600 leading-relaxed line-clamp-3">
              {member.bio}
            </p>
          )}
        </div>

        {(member?.socialUrl || tier === 1) && (
          <div className="mt-3.5 pt-3 border-t border-slate-100 flex flex-wrap items-center justify-center gap-x-3 gap-y-1 text-[11px]">
            {member?.socialUrl && member?.socialLabel && (
              <a
                href={member.socialUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="font-semibold text-[#0B3B66] hover:text-[#960E23] hover:underline"
              >
                {member.socialLabel} ↗
              </a>
            )}
            {tier === 1 && (
              <Link
                href="/about#pendiri"
                className="font-semibold text-[#960E23] hover:underline"
              >
                Rekam jejak →
              </Link>
            )}
          </div>
        )}
      </div>
    </article>
  );
}

export default function PengurusPage() {
  const org = getOrganizationData();
  const topLevel = org.structureLevels[0];
  const midLevel = org.structureLevels[1];
  const divLevel = org.structureLevels[2];

  const memberById = new Map<string, BoardMember>(
    org.members.map((m) => [m.id, m])
  );
  const resolveMember = (node: OrgNode): BoardMember | undefined =>
    (node.memberId ? memberById.get(node.memberId) : undefined) ??
    org.members.find(
      (m) => m.name.toLowerCase() === node.name.toLowerCase()
    );

  const groupMember = memberById.get("member-instructors");

  return (
    <div className="w-full bg-white">
      <PageBanner
        eyebrow="KELUARGA BESAR SANGGAR"
        title="Struktur Organisasi & Pengurus"
        subtitle="Para penggerak di balik ruang latihan, pendamping murid, pengelola kostum, dan tim pengajar Nirwana Art Studio Wonosobo."
        breadcrumbLabel="Pengurus"
        image="/images/sanggar/pengurus-instruktur.jpg"
      />

      {/* POHON STRUKTUR PENGURUS TERPADU (Bagan Hierarki + Foto Resmi dalam Satu Pohon) */}
      <section id="struktur" className="w-full py-16 lg:py-24 bg-gradient-to-b from-white to-slate-50/80">
        <div className="w-full max-w-[1280px] mx-auto px-6 lg:px-8">
          <div className="text-center max-w-2xl mx-auto mb-12 lg:mb-16">
            <p className="text-xs font-bold tracking-[0.18em] uppercase text-[#960E23]">
              POHON STRUKTUR PENGURUS
            </p>
            <h2 className="mt-1.5 text-2xl sm:text-3xl lg:text-4xl font-bold text-[#0B3B66]">
              Struktur Kepengurusan Nirwana Art Studio
            </h2>
            <p className="mt-3 text-sm sm:text-base text-slate-600 leading-relaxed">
              Susunan pimpinan, pengurus harian, serta divisi dan biro sanggar yang menggerakkan
              latihan, apresiasi seni, hingga publikasi Nirwana Art Studio Wonosobo.
            </p>
          </div>

          <div className="flex flex-col items-center">
            {/* LEVEL 1: PIMPINAN & PENDIRI */}
            {topLevel && (
              <div className="w-full flex flex-col items-center">
                <span className="inline-flex items-center gap-2 rounded-full bg-[#960E23]/10 text-[#960E23] px-3.5 py-1 text-[11px] font-bold uppercase tracking-[0.18em] mb-5">
                  01 • {topLevel.title}
                </span>
                <div className="w-full max-w-[290px]">
                  {topLevel.nodes.map((node) => (
                    <OrgTreeCard
                      key={node.role}
                      node={node}
                      member={resolveMember(node)}
                      tier={1}
                    />
                  ))}
                </div>
              </div>
            )}

            {/* Vertical Trunk 1 -> 2 */}
            <div aria-hidden="true" className="flex flex-col items-center">
              <div className="w-[2px] h-8 sm:h-10 bg-slate-300" />
              <span className="inline-flex items-center rounded-full bg-white border border-slate-200 px-3.5 py-1 text-[10px] font-bold uppercase tracking-[0.18em] text-[#0B3B66] shadow-xs">
                02 • {midLevel?.title ?? "Pengurus Harian"}
              </span>
              <div className="hidden sm:block w-[2px] h-6 bg-slate-300" />
            </div>

            {/* LEVEL 2: PENGURUS HARIAN (2 Branches) */}
            {midLevel && (
              <div className="w-full max-w-2xl mt-5 sm:mt-0">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
                  {midLevel.nodes.map((node, idx) => (
                    <div key={node.role} className="relative sm:pt-7 flex flex-col">
                      {/* Horizontal branch connector across columns */}
                      <span
                        aria-hidden="true"
                        className={`hidden sm:block absolute top-0 h-[2px] bg-slate-300 ${
                          idx === 0
                            ? "left-1/2 -right-3"
                            : idx === midLevel.nodes.length - 1
                              ? "-left-3 right-1/2"
                              : "-left-3 -right-3"
                        }`}
                      />
                      {/* Vertical drop stem to card center */}
                      <span
                        aria-hidden="true"
                        className="hidden sm:block absolute top-0 left-1/2 -translate-x-1/2 w-[2px] h-7 bg-slate-300"
                      />
                      <OrgTreeCard
                        node={node}
                        member={resolveMember(node)}
                        tier={2}
                      />
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* Vertical Trunk 2 -> 3 */}
            <div aria-hidden="true" className="flex flex-col items-center mt-6 sm:mt-0">
              <div className="hidden sm:block w-[2px] h-8 bg-slate-300" />
              <span className="inline-flex items-center rounded-full bg-white border border-slate-200 px-3.5 py-1 text-[10px] font-bold uppercase tracking-[0.18em] text-[#0B3B66] shadow-xs">
                03 • {divLevel?.title ?? "Divisi & Biro Sanggar"}
              </span>
              <div className="hidden lg:block w-[2px] h-6 bg-slate-300" />
            </div>

            {/* LEVEL 3: DIVISI & BIRO SANGGAR (5 Branches) */}
            {divLevel && (
              <div className="w-full mt-5 lg:mt-0">
                <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-5 gap-5">
                  {divLevel.nodes.map((node, idx) => (
                    <div key={node.role} className="relative lg:pt-7 flex flex-col">
                      {/* Horizontal branch connector across all 5 columns on lg+ */}
                      <span
                        aria-hidden="true"
                        className={`hidden lg:block absolute top-0 h-[2px] bg-slate-300 ${
                          idx === 0
                            ? "left-1/2 -right-3"
                            : idx === divLevel.nodes.length - 1
                              ? "-left-3 right-1/2"
                              : "-left-3 -right-3"
                        }`}
                      />
                      {/* Vertical drop stem to card center */}
                      <span
                        aria-hidden="true"
                        className="hidden lg:block absolute top-0 left-1/2 -translate-x-1/2 w-[2px] h-7 bg-slate-300"
                      />
                      <OrgTreeCard
                        node={node}
                        member={resolveMember(node)}
                        tier={3}
                      />
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>

          {/* Foto Bersama Keluarga Besar Pengurus & Pengajar */}
          {groupMember && (
            <div
              data-reveal="true"
              className="mt-16 pt-12 border-t border-slate-200 grid grid-cols-1 lg:grid-cols-12 gap-8 items-center"
            >
              <div className="lg:col-span-6 overflow-hidden rounded-2xl border border-slate-200 bg-slate-100 aspect-[16/10]">
                <img
                  src={groupMember.photo}
                  alt={groupMember.name}
                  loading="lazy"
                  decoding="async"
                  className="w-full h-full object-cover"
                />
              </div>
              <div className="lg:col-span-6 space-y-3">
                <p className="text-xs font-bold uppercase tracking-[0.18em] text-[#960E23]">
                  {groupMember.division}
                </p>
                <h3 className="text-2xl font-bold text-[#0B3B66]">{groupMember.name}</h3>
                <p className="text-sm sm:text-base text-slate-600 leading-relaxed">
                  {groupMember.bio}
                </p>
                <div className="pt-2 flex flex-wrap items-center gap-4 text-xs">
                  <span className="font-medium text-slate-600">{groupMember.contact}</span>
                  {groupMember.socialUrl && groupMember.socialLabel && (
                    <a
                      href={groupMember.socialUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="font-semibold text-[#0B3B66] hover:text-[#960E23] hover:underline"
                    >
                      {groupMember.socialLabel} ↗
                    </a>
                  )}
                </div>
                <p className="pt-3 text-xs text-slate-500 border-l-2 border-[#D4AF37] pl-4 leading-relaxed">
                  <strong className="text-slate-700">Catatan:</strong> {org.updateNote}
                </p>
              </div>
            </div>
          )}
        </div>
      </section>
    </div>
  );
}
