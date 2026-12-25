export interface NavSubItem {
  readonly label: string;
  readonly href: string;
  readonly description?: string;
}

export interface NavItem {
  readonly label: string;
  readonly labelEn: string;
  readonly href: string;
  readonly children?: readonly NavSubItem[];
}

export const SITE_CONFIG = {
  name: "Nirwana Art Studio Wonosobo",
  shortName: "NASW",
  tagline: "Meraih Prestasi, Budaya Lestari",
  taglineEn: "Achieving Excellence, Preserving Culture",
  subTaglines: [
    "Menari, Berkarya, Melestarikan Budaya",
    "Ruang Tumbuh Seni Tari, Karawitan, dan Teater Wonosobo",
    "Merawat Tradisi dalam Suasana Sanggar yang Hangat"
  ],
  description:
    "Wadah atau tempat memfasilitasi bakat minat siswa dalam bidang seni tidak hanya sekedar melestarikan namun dapat berprestasi melalui seni tersebut.",
  descriptionEn:
    "A platform designed to foster students' artistic talents and interests, enabling students both to preserve traditional art forms and to achieve excellence through them.",
  logoPath: "/images/sanggar/logo-nirwana.png",
  posterPath: "/images/sanggar/poster-pendaftaran-baru.jpg",
  foundedDate: "24 Agustus 2026",
  grandLaunchingDate: "13 November 2026",
  launchingVenue: "Allure Square Wonosobo",
  legalStatus:
    "Disahkan oleh Dinas Pariwisata dan Kebudayaan (Disparbud) Kabupaten Wonosobo Tahun 2026",
  consentVersion: "v1.0-2026-12",
  developerCredit: {
    label: "Developer Team",
    members: "Damar, Yerikho, Valteri",
    studio: "WardoneSoftware",
    fullText: "Developer Team: Damar, Yerikho, Valteri by WardoneSoftware"
  },
  contacts: {
    admin1: {
      name: "Waket Prasudi Puger, S.Pd.",
      shortName: "Admin 1 (Waket)",
      phoneDisplay: "0813-1817-8580",
      phoneHref: "tel:+6281318178580",
      waHref: "https://wa.me/6281318178580"
    },
    admin2: {
      name: "Dinta",
      shortName: "Admin 2 (Dinta)",
      phoneDisplay: "0895-6196-26333",
      phoneHref: "tel:+62895619626333",
      waHref: "https://wa.me/62895619626333"
    },
    eventContact: {
      name: "Damar (Narahubung Event & Lomba Video)",
      phoneDisplay: "0882-0088-60707",
      phoneHref: "tel:+62882008860707",
      waHref: "https://wa.me/62882008860707"
    },
    registrationFormUrl: "https://forms.gle/Yk8mTG86bcX6GnFKA"
  },
  paymentAccount: {
    bankName: "Bank Mandiri",
    accountNumber: "1850011440010",
    accountHolder: "Dinta Candra Pri Ar",
    confirmationContactName: "Dinta (Bendahara)",
    confirmationPhoneDisplay: "0895-6196-26333",
    confirmationWaHref: "https://wa.me/62895619626333"
  },
  locations: {
    trainingCenter: {
      label: "Training Center (Lokasi Latihan)",
      name: 'SLB/B Karya Bakti "Don Bosco" Wonosobo',
      address:
        "Jl. Sambek No. 33, Senden Kulon, Wonosobo Barat, Kec. Wonosobo, Kab. Wonosobo, Jawa Tengah 56311",
      mapsUrl:
        "https://www.google.com/maps/place/?q=place_id:ChIJe9FL6v2gei4RGost5Vo0Two",
      lat: -7.3637183,
      lng: 109.8972919
    },
    secretariat: {
      label: "Sekretariat / Domisili Sanggar",
      name: "Perum Griya Nirwana Asri Blok K7",
      address:
        "Jl. Lurah Soedarto, Perum Griya Nirwana Asri Blok K7, RT 01 RW 11, Mudal, Kec. Mojotengah, Kab. Wonosobo, Jawa Tengah 56351",
      mapsUrl: "https://maps.app.goo.gl/A2SzWTfhakP2BePFA",
      lat: -7.3413662,
      lng: 109.9164004
    }
  },
  socials: {
    linktree: "https://linktr.ee/NirwanaArtStudio",
    instagram: "https://www.instagram.com/nirwana_art_studio_wonosobo",
    instagramHandle: "@nirwana_art_studio_wonosobo",
    instagramCostume: "https://www.instagram.com/nirwana_art_costum",
    instagramCostumeHandle: "@nirwana_art_costum",
    tiktok: "https://www.tiktok.com/@nirwana.art.studio.wsb",
    tiktokHandle: "@nirwana.art.studio.wsb",
    youtube: "https://www.youtube.com/@NirwanaStudio-u5y",
    officialNews:
      "https://pesonafm.wonosobokab.go.id/news-detail/nirwana-art-studio-buka-ruang-seni-pelajar"
  },
  navigation: [
    {
      label: "Tentang Kami",
      labelEn: "About Us",
      href: "/about",
      children: [
        { label: "Filosofi, Visi & Misi", href: "/about#profil" },
        { label: "Sejarah & Legalitas Disparbud", href: "/about#sejarah" },
        { label: "Pendiri & Instruktur Utama", href: "/about#pendiri" },
        { label: "Struktur & Pengurus", href: "/pengurus" },
        { label: "Program Kemitraan & Tokoh", href: "/about#mitra" }
      ]
    },
    {
      label: "Program & Kelas",
      labelEn: "Programs & Classes",
      href: "/programs",
      children: [
        { label: "Semua Program & Bidang Seni", href: "/programs" },
        { label: "Kelas Ngrayung (KB & TK)", href: "/programs/kelas-ngrayung" },
        { label: "Kelas Tawing (SD Kelas 1–2)", href: "/programs/kelas-tawing" },
        { label: "Kelas Sindhet (SD Kelas 3–4)", href: "/programs/kelas-sindhet" },
        { label: "Kelas Lumaksono (SD Kelas 5–6)", href: "/programs/kelas-lumaksono" },
        { label: "Kelas Nikelwarti (SMP–Umum)", href: "/programs/kelas-nikelwarti" },
        { label: "Kelas Kunthi (Ibu-Ibu)", href: "/programs/kelas-privat-tari" },
        { label: "Layanan Sanggar & Kostum", href: "/programs#layanan" }
      ]
    },
    {
      label: "Jadwal & Biaya",
      labelEn: "Schedule & Tuition",
      href: "/schedule",
      children: [
        { label: "Jadwal Latihan Mingguan", href: "/schedule#jadwal" },
        { label: "Rincian Biaya Resmi", href: "/schedule#biaya" },
        { label: "Lokasi Training Center", href: "/schedule#lokasi" }
      ]
    },
    {
      label: "Agenda & Prestasi",
      labelEn: "Events & Awards",
      href: "/events",
      children: [
        { label: "Agenda Rutin", href: "/events#agenda-rutin" },
        { label: "Extravaganza", href: "/events#extravaganza" },
        { label: "Prestasi Murid & Binaan", href: "/events#prestasi" }
      ]
    },
    {
      label: "Galeri",
      labelEn: "Gallery",
      href: "/gallery",
      children: [
        { label: "Video Resmi YouTube", href: "/gallery#video" },
        { label: "Poster & Dokumentasi Kegiatan", href: "/gallery#foto" }
      ]
    }
  ] as readonly NavItem[]
} as const;
