import type { Metadata } from "next";
import { getGalleryCollection } from "@/modules/gallery";
import { PageBanner } from "@/shared/components/PageBanner";
import { GalleryExplorer } from "@/modules/gallery/presentation/GalleryExplorer";

export const metadata: Metadata = {
  title: "Galeri Video & Dokumentasi",
  description:
    "Galeri resmi video YouTube Nirwana Art Studio Wonosobo (Jingle, Teaser, Peresmian Allure Square, Latihan Siswa, Instruktur, Testimoni) dan poster pendaftaran."
};

export default function GalleryPage() {
  const gallery = getGalleryCollection();

  return (
    <div className="w-full">
      <PageBanner
        eyebrow="GALERI RESMI"
        title="Video Pementasan & Dokumentasi Kegiatan"
        subtitle="Dokumentasi resmi dari kanal YouTube @NirwanaStudio-u5y dan aset publik Nirwana Art Studio Wonosobo. Klik thumbnail video untuk memutar langsung."
        breadcrumbLabel="Galeri"
        image="/images/gallery/jingle-resmi.jpg"
      />
      <GalleryExplorer videos={gallery.videos} photos={gallery.photos} />
    </div>
  );
}
