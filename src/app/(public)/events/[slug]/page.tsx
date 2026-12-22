import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { getEventBySlug, getPublishedEvents } from "@/modules/events";
import { PageBanner } from "@/shared/components/PageBanner";

interface EventDetailPageProps {
  readonly params: Promise<{ slug: string }>;
}

export function generateStaticParams() {
  return getPublishedEvents().map((event) => ({ slug: event.slug }));
}

export async function generateMetadata({
  params
}: EventDetailPageProps): Promise<Metadata> {
  const { slug } = await params;
  const event = getEventBySlug(slug);
  if (!event) return { title: "Acara Tidak Ditemukan" };
  return {
    title: event.title,
    description: event.summary
  };
}

export default async function EventDetailPage({ params }: EventDetailPageProps) {
  const { slug } = await params;
  const event = getEventBySlug(slug);
  if (!event) {
    notFound();
  }

  return (
    <div className="w-full">
      <PageBanner
        eyebrow={event.category}
        title={event.title}
        subtitle={`${event.date} • ${event.location}`}
        breadcrumbLabel={event.category}
        image={event.image}
      />

      <article className="w-full py-16 bg-white">
        <div className="w-full max-w-4xl mx-auto px-6 lg:px-8 space-y-8">
          <div className="rounded-2xl overflow-hidden shadow-md border border-slate-200">
            <img
              src={event.image}
              alt={event.title}
              className="w-full aspect-video object-cover"
            />
          </div>

          <div className="space-y-4 text-slate-700 leading-relaxed text-base">
            {event.body.map((paragraph) => (
              <p key={paragraph}>{paragraph}</p>
            ))}
          </div>

          <div className="pt-6 border-t border-slate-200 flex flex-wrap items-center justify-between gap-4">
            <Link
              href="/events"
              className="text-sm font-semibold text-[#0E3A5D] hover:underline"
            >
              ← Kembali ke Daftar Agenda &amp; Prestasi
            </Link>
            <Link
              href="/registration"
              className="rounded-full bg-[#960E23] hover:bg-[#0B3B66] text-white px-5 py-2.5 text-sm font-semibold transition-colors"
            >
              Daftar Siswa Baru
            </Link>
          </div>
        </div>
      </article>
    </div>
  );
}
