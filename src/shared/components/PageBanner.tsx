import Link from "next/link";
import {
  MorphingBlob,
  ScrambleText,
  SplitRevealText
} from "@/shared/components/KineticMotion";

interface PageBannerProps {
  readonly eyebrow: string;
  readonly title: string;
  readonly subtitle: string;
  readonly breadcrumbLabel: string;
  readonly image?: string;
}

export function PageBanner({
  eyebrow,
  title,
  subtitle,
  breadcrumbLabel,
  image = "/images/sanggar/layanan/event-tari-01.jpg"
}: PageBannerProps) {
  return (
    <section className="relative w-full pt-24 pb-10 sm:pt-28 sm:pb-14 lg:pt-36 lg:pb-20 overflow-hidden bg-[#70091A] text-white border-b-[4px] border-[#D4AF37]">
      <img
        src={image}
        alt=""
        aria-hidden="true"
        decoding="async"
        data-parallax="10"
        className="absolute inset-0 w-full h-full object-cover opacity-25"
      />
      <div
        className="absolute inset-0"
        style={{
          background:
            "linear-gradient(135deg, rgba(92, 7, 21, 0.94) 0%, rgba(150, 14, 35, 0.86) 100%)"
        }}
      />
      <MorphingBlob
        color="rgba(212, 175, 55, 0.14)"
        className="absolute -right-16 -top-12 w-72 h-72"
      />
      <div className="relative z-10 w-full max-w-[1280px] mx-auto px-4 sm:px-6 lg:px-8">
        <nav aria-label="Breadcrumb" className="text-xs text-rose-100/85 mb-3 sm:mb-4 flex items-center gap-2">
          <Link href="/" className="hover:text-white hover:underline">
            Beranda
          </Link>
          <span aria-hidden="true">/</span>
          <span className="text-[#F5C542] font-semibold">{breadcrumbLabel}</span>
        </nav>
        <ScrambleText
          text={eyebrow}
          className="text-xs font-bold tracking-[0.18em] uppercase text-[#F5C542] mb-2"
        />
        <SplitRevealText
          as="h1"
          text={title}
          immediate
          staggerMs={45}
          className="text-2xl sm:text-4xl lg:text-5xl font-extrabold leading-tight max-w-3xl"
        />
        <p data-reveal="true" className="mt-4 text-sm sm:text-base text-rose-50/90 leading-relaxed max-w-2xl">
          {subtitle}
        </p>
        <div className="mt-6 w-16 h-1 rounded bg-[#D4AF37]" />
      </div>
    </section>
  );
}
