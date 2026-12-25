import type { Metadata } from "next";
import { SITE_CONFIG } from "@/config/site";
import { getActivePrograms } from "@/modules/programs";
import { getScheduleData } from "@/modules/schedule";
import { PageBanner } from "@/shared/components/PageBanner";
import { RegistrationForm } from "@/modules/registration/presentation/components/RegistrationForm";

export const metadata: Metadata = {
  title: "Pendaftaran Siswa Baru",
  description:
    "Daftar kelas tari reguler (Ngrayung, Tawing, Sindhet, Lumaksono, Nikelwarti) dan kelas privat Nirwana Art Studio Wonosobo secara online."
};

interface RegistrationPageProps {
  readonly searchParams: Promise<{ program?: string }>;
}

export default async function RegistrationPage({ searchParams }: RegistrationPageProps) {
  const { program } = await searchParams;
  const programs = getActivePrograms();
  const schedule = getScheduleData();

  return (
    <div className="w-full">
      <PageBanner
        eyebrow="PENDAFTARAN SISWA BARU"
        title="Bergabung Bersama Nirwana Art Studio Wonosobo"
        subtitle="Mari bergabung dan menari bersama kami. Tersedia 6 tingkatan kelas dari Ngrayung hingga Nikelwarti serta Kelas Kunthi (Ibu-Ibu), berlatih rutin setiap Sabtu pukul 13.30 WIB di Don Bosco Wonosobo."
        breadcrumbLabel="Pendaftaran"
        image="/images/sanggar/poster-pendaftaran-baru.jpg"
      />

      <section className="w-full pt-10 pb-24 sm:py-16 bg-slate-50">
        <div className="w-full max-w-[1280px] mx-auto px-4 sm:px-6 lg:px-8 grid grid-cols-1 lg:grid-cols-12 gap-6 lg:gap-8 items-start">
          <div className="lg:col-span-8">
            <RegistrationForm programs={programs} defaultProgramSlug={program} />
          </div>

          <aside className="lg:col-span-4 space-y-6">
            <div className="rounded-2xl overflow-hidden bg-white border border-slate-200 shadow-sm">
              <img
                src={SITE_CONFIG.posterPath}
                alt="Poster Pendaftaran Siswa Baru Nirwana Art Studio Wonosobo"
                className="w-full h-auto object-cover"
              />
            </div>

            <div className="rounded-2xl bg-white border border-slate-200 p-6 space-y-4">
              <h3 className="text-base font-bold text-[#0E3A5D]">Rincian Biaya Resmi</h3>
              <ul className="space-y-2 text-sm">
                {schedule.pricing.map((p) => (
                  <li key={p.item} className="flex items-center justify-between gap-2">
                    <span className="text-slate-600">{p.item}</span>
                    <span className="font-bold text-slate-900">{p.formatted}</span>
                  </li>
                ))}
              </ul>
              <div className="pt-4 border-t border-slate-100 space-y-2 text-xs text-slate-600">
                <p>
                  <strong className="text-slate-800">Alternatif Google Form Resmi:</strong>{" "}
                  <a
                    href={SITE_CONFIG.contacts.registrationFormUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="text-[#0E3A5D] font-semibold underline"
                  >
                    forms.gle/Yk8mTG86bcX6GnFKA ↗
                  </a>
                </p>
                <p>
                  <strong className="text-slate-800">Admin 1 (Waket):</strong>{" "}
                  <a
                    href={SITE_CONFIG.contacts.admin1.waHref}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="text-[#0E3A5D] font-semibold hover:underline"
                  >
                    {SITE_CONFIG.contacts.admin1.phoneDisplay}
                  </a>
                </p>
                <p>
                  <strong className="text-slate-800">Admin 2 (Dinta):</strong>{" "}
                  <a
                    href={SITE_CONFIG.contacts.admin2.waHref}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="text-[#0E3A5D] font-semibold hover:underline"
                  >
                    {SITE_CONFIG.contacts.admin2.phoneDisplay}
                  </a>
                </p>
              </div>
            </div>
          </aside>
        </div>
      </section>
    </div>
  );
}
