import Link from "next/link";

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
  image = "/images/gallery/peresmian-allure.jpg"
}: PageBannerProps) {
  return (
    <section className="relative w-full pt-28 pb-14 lg:pt-36 lg:pb-20 overflow-hidden bg-[#0B3B66] text-white border-b-[4px] border-[#960E23]">
      <img
        src={image}
        alt=""
        aria-hidden="true"
        className="absolute inset-0 w-full h-full object-cover opacity-25"
      />
      <div
        className="absolute inset-0"
        style={{
          background:
            "linear-gradient(135deg, rgba(7, 38, 69, 0.94) 0%, rgba(11, 59, 102, 0.86) 100%)"
        }}
      />
      <div className="relative z-10 w-full max-w-[1280px] mx-auto px-6 lg:px-8">
        <nav aria-label="Breadcrumb" className="text-xs text-slate-300 mb-4 flex items-center gap-2">
          <Link href="/" className="hover:text-white hover:underline">
            Beranda
          </Link>
          <span aria-hidden="true">/</span>
          <span className="text-[#F5C542] font-semibold">{breadcrumbLabel}</span>
        </nav>
        <p data-reveal="true" className="text-xs font-bold tracking-[0.18em] uppercase text-[#F5C542] mb-2">
          {eyebrow}
        </p>
        <h1 data-reveal="true" className="text-3xl sm:text-4xl lg:text-5xl font-extrabold leading-tight max-w-3xl">
          {title}
        </h1>
        <p data-reveal="true" className="mt-4 text-sm sm:text-base text-slate-200 leading-relaxed max-w-2xl">
          {subtitle}
        </p>
        <div className="mt-6 w-16 h-1 rounded bg-[#D4AF37]" />
      </div>
    </section>
  );
}
