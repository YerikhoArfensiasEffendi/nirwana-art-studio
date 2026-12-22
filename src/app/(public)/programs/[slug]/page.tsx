import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { getAllPrograms, getProgramBySlug } from "@/modules/programs";
import { getScheduleData } from "@/modules/schedule";
import { PageBanner } from "@/shared/components/PageBanner";

interface ProgramDetailPageProps {
  readonly params: Promise<{ slug: string }>;
}

export function generateStaticParams() {
  return getAllPrograms().map((program) => ({ slug: program.slug }));
}

export async function generateMetadata({
  params
}: ProgramDetailPageProps): Promise<Metadata> {
  const { slug } = await params;
  const program = getProgramBySlug(slug);
  if (!program) return { title: "Program Tidak Ditemukan" };
  return {
    title: `${program.name} (${program.level})`,
    description: program.summary
  };
}

export default async function ProgramDetailPage({ params }: ProgramDetailPageProps) {
  const { slug } = await params;
  const program = getProgramBySlug(slug);
  if (!program) {
    notFound();
  }

  const schedule = getScheduleData();

  return (
    <div className="w-full bg-white">
      <PageBanner
        eyebrow={program.category === "privat" ? "KELAS PRIVAT" : "KELAS REGULER NASW"}
        title={program.name}
        subtitle={`${program.level} • ${program.ageGroup}`}
        breadcrumbLabel={program.name}
        image={program.image}
      />

      <section className="w-full py-16 lg:py-20 bg-white">
        <div className="w-full max-w-[1280px] mx-auto px-6 lg:px-8 grid grid-cols-1 lg:grid-cols-12 gap-12 items-start">
          <div className="lg:col-span-8 space-y-10">
            <div data-reveal="left" className="overflow-hidden bg-slate-900">
              <img
                src={program.image}
                alt={program.name}
                className="w-full aspect-video object-cover"
              />
            </div>

            <div>
              <h2 className="text-2xl font-bold text-slate-900">Deskripsi Program</h2>
              <p className="mt-3 text-base text-slate-700 leading-relaxed">{program.summary}</p>
            </div>

            <div className="pt-6 border-t border-slate-200">
              <h3 className="text-lg font-bold text-[#0E3A5D] mb-4">
                Fokus Materi &amp; Pembinaan
              </h3>
              <ul className="divide-y divide-slate-200 border-t border-b border-slate-200">
                {program.highlights.map((item) => (
                  <li
                    key={item}
                    className="py-3.5 text-sm sm:text-base text-slate-700 flex items-start gap-3"
                  >
                    <span className="mt-2 w-2 h-2 rounded-full bg-[#8B0000] shrink-0" />
                    <span>{item}</span>
                  </li>
                ))}
              </ul>
            </div>

            <div>
              <h3 className="text-lg font-bold text-[#0E3A5D] mb-4">Persyaratan Peserta</h3>
              <ul className="space-y-2.5 text-sm sm:text-base text-slate-700">
                {program.requirements.map((req) => (
                  <li key={req} className="flex items-start gap-2.5">
                    <span className="text-[#D4AF37] font-bold">✓</span>
                    <span>{req}</span>
                  </li>
                ))}
              </ul>
            </div>
          </div>

          <aside className="lg:col-span-4 space-y-8">
            <div className="space-y-4">
              <p className="text-xs font-bold uppercase tracking-[0.18em] text-[#8B0000]">
                RINGKASAN KELAS
              </p>
              <dl className="divide-y divide-slate-200 border-t border-b border-slate-200 text-sm">
                <div className="py-3">
                  <dt className="text-xs text-slate-500">Jenjang / Usia</dt>
                  <dd className="font-semibold text-slate-900 mt-0.5">{program.level}</dd>
                </div>
                <div className="py-3">
                  <dt className="text-xs text-slate-500">Jadwal Latihan</dt>
                  <dd className="font-semibold text-slate-900 mt-0.5">{program.scheduleSummary}</dd>
                </div>
                <div className="py-3">
                  <dt className="text-xs text-slate-500">Status Pendaftaran</dt>
                  <dd className="font-semibold text-[#0E3A5D] mt-0.5">
                    {program.isActive ? "Aktif & Terbuka" : "Ditutup Sementara"}
                  </dd>
                </div>
              </dl>
              <Link
                href={`/registration?program=${program.slug}`}
                className="block w-full text-center rounded-full bg-[#960E23] hover:bg-[#0B3B66] text-white font-bold py-3.5 text-sm transition-colors"
              >
                Daftar {program.name} →
              </Link>
            </div>

            {/* Card khusus angka biaya resmi */}
            <div className="rounded-2xl border border-slate-200 bg-slate-50 p-6">
              <h3 className="text-base font-bold text-slate-900 mb-3">Rincian Biaya Resmi</h3>
              <ul className="space-y-2.5 text-sm">
                {schedule.pricing.map((p) => (
                  <li key={p.item} className="flex items-center justify-between gap-2">
                    <span className="text-slate-600">{p.item}</span>
                    <span className="font-bold text-[#0E3A5D]">{p.formatted}</span>
                  </li>
                ))}
              </ul>
              <Link
                href="/schedule"
                className="mt-4 inline-block text-xs font-bold text-[#8B0000] hover:underline"
              >
                Lihat lokasi &amp; jadwal lengkap →
              </Link>
            </div>
          </aside>
        </div>
      </section>
    </div>
  );
}
