<p align="center">
  <img src="./public/images/cover.jpg" alt="Nirwana Art Studio Wonosobo Banner" width="100%" />
</p>

<h1 align="center">Nirwana Art Studio Wonosobo</h1>

<p align="center">
  <strong>Meraih Prestasi, Budaya Lestari</strong><br />
  Platform web resmi untuk profil sanggar, katalog program seni, struktur kepengurusan, jadwal dan biaya latihan, galeri dokumentasi, agenda prestasi, serta pendaftaran siswa baru secara daring.
</p>

<p align="center">
  <a href="https://nirwana-art-studio.vercel.app"><strong>Buka Website Live</strong></a>
  &nbsp;&middot;&nbsp;
  <a href="#arsitektur-sistem">Arsitektur Sistem</a>
  &nbsp;&middot;&nbsp;
  <a href="#peta-halaman-dan-endpoint">Peta Halaman</a>
  &nbsp;&middot;&nbsp;
  <a href="#panduan-menjalankan-secara-lokal">Instalasi Lokal</a>
  &nbsp;&middot;&nbsp;
  <a href="./LICENSE">Lisensi MIT</a>
</p>

<p align="center">
  <img src="https://img.shields.io/badge/Next.js-15.5-0E3A5D?style=flat-square&logo=nextdotjs&logoColor=white" alt="Next.js 15.5" />
  <img src="https://img.shields.io/badge/React-19-0E3A5D?style=flat-square&logo=react&logoColor=white" alt="React 19" />
  <img src="https://img.shields.io/badge/TypeScript-Strict-0E3A5D?style=flat-square&logo=typescript&logoColor=white" alt="TypeScript Strict" />
  <img src="https://img.shields.io/badge/Tailwind%20CSS-3.4-0E3A5D?style=flat-square&logo=tailwindcss&logoColor=white" alt="Tailwind CSS" />
  <img src="https://img.shields.io/badge/Prisma-PostgreSQL-8B0000?style=flat-square&logo=prisma&logoColor=white" alt="Prisma PostgreSQL" />
  <img src="https://img.shields.io/badge/License-MIT-D4AF37?style=flat-square" alt="Lisensi MIT" />
</p>

---

## Gambaran Umum Sistem

Website **Nirwana Art Studio Wonosobo (NASW)** dibangun sebagai pusat informasi digital yang resmi, cepat, responsif, dan mudah dipelihara bagi calon siswa, orang tua, sekolah mitra, serta masyarakat umum. Sistem ini menggabungkan penyajian konten statis yang dioptimalkan untuk mesin pencari (SEO) dengan layanan pendaftaran siswa baru berbasis validasi ketat dan penyimpanan basis data relasional.

Seluruh identitas visual mengusung warna khas Nirwana Art Studio Wonosobo, yaitu Biru Dongker (`#0E3A5D` dan `#0B2D4A`), Merah Marun (`#8B0000`), dan Emas (`#D4AF37`), dilengkapi sistem gerak editorial yang halus, layar muat berbasis logo, serta dukungan penuh terhadap preferensi aksesibilitas gerak rendah (`prefers-reduced-motion`).

### Kemampuan Utama

1. **Profil Lembaga & Struktur Kepengurusan:** Menyajikan filosofi nama Nirwana, pengesahan resmi Dinas Pariwisata dan Kebudayaan Kabupaten Wonosobo Tahun 2026, profil pendiri, jejaring sekolah mitra, serta bagan hierarki pengurus dan jajaran pengajar.
2. **Katalog Program Seni & Layanan Studio:** Menampilkan 3 pilar bidang seni (Tari, Karawitan, Drama dan Teater), 5 jenjang kelas reguler (Ngrayung, Tawing, Sindhet, Lumaksono, Nikelwarti), kelas privat, serta 6 layanan profesional (sewa kostum, MUA, koreografi, hiburan tari, workshop, dan kolaborasi pementasan).
3. **Jadwal & Transparansi Biaya:** Menyajikan jadwal latihan rutin setiap Sabtu pukul 13.30 WIB di Training Center SLB/B Karya Bakti "Don Bosco" Wonosobo, indikator status ketersediaan kelas, rincian biaya resmi, dan tautan langsung Google Maps.
4. **Galeri Video & Ruang Kabar:** Menampilkan dokumentasi resmi kanal YouTube Nirwana Art Studio, galeri poster pendaftaran, agenda kegiatan, serta catatan prestasi murid dan sekolah binaan.
5. **Pendaftaran Siswa Daring:** Formulir tervalidasi penuh dengan dukungan persetujuan orang tua/wali otomatis bagi peserta di bawah usia 18 tahun, perlindungan anti spam, pembatasan laju permintaan, dan konfirmasi langsung ke WhatsApp admin sanggar.

---

## Peta Halaman dan Endpoint

| Rute | Mode Render | Fungsi Utama |
| :--- | :--- | :--- |
| `/` | Static | Beranda utama: hero slider, statistik sanggar, sorotan cepat, carousel akses cepat, program dan layanan, ruang kabar, serta sekolah mitra |
| `/about` | Static | Profil lengkap sanggar, filosofi Nirwana, sejarah dan legalitas, rekam jejak pendiri, serta jejaring sekolah dan seniman mitra |
| `/pengurus` | Static | Bagan struktur kepengurusan 3 tingkat dan galeri profil pengurus serta tim instruktur |
| `/programs` | Static | Ringkasan 3 bidang seni, daftar lengkap 5 kelas reguler, kelas privat, dan 6 layanan profesional studio |
| `/programs/[slug]` | SSG | Halaman detail kurikulum, materi latihan, sasaran usia, dan tombol pendaftaran per kelas |
| `/schedule` | Static | Jadwal latihan mingguan, tabel ketersediaan kelas, rincian biaya pendaftaran/SPP/seragam, serta alamat lokasi latihan dan sekretariat |
| `/gallery` | Static | Galeri interaktif video YouTube resmi dengan filter kategori serta slider poster dan dokumentasi studio |
| `/events` | Static | Daftar agenda kegiatan terpublikasi dan papan pencapaian prestasi murid serta sekolah binaan |
| `/events/[slug]` | SSG | Halaman detail liputan kegiatan, tanggal, lokasi, dan dokumentasi masing masing acara |
| `/registration` | Dynamic | Formulir pendaftaran siswa baru daring dengan validasi waktu nyata dan pilihan jenjang kelas otomatis |
| `/privacy` | Static | Kebijakan privasi pengelolaan data pendaftar siswa dan wali |
| `/api/registrations` | Dynamic API | Endpoint `POST` pemrosesan pendaftaran siswa dengan validasi server, rate limiter, dan penyimpanan basis data |
| `/robots.txt` & `/sitemap.xml` | Static | Peta indeksasi otomatis untuk mesin pencari |

---

## Arsitektur Sistem

Aplikasi ini menerapkan pola **Modular Monolith** berlapis agar logika bisnis tetap terpisah dari lapisan tampilan maupun detail basis data. Perubahan pada antarmuka tidak akan mengganggu aturan validasi pendaftaran, dan perubahan penyedia basis data cukup dilakukan pada lapisan infrastruktur.

```mermaid
flowchart LR
    A[Browser Pengunjung] --> B[Next.js App Router & Security Headers]
    B --> C[Halaman Publik & Komponen UI]
    B --> D[API Route /api/registrations]
    C --> E[Modul Konten: profile, programs, schedule, gallery, events]
    E --> F[(Berkas JSON Terstruktur /content)]
    D --> G[Rate Limiter & Validasi Zod]
    G --> H[Use Case SubmitRegistration]
    H --> I[Kontrak RegistrationRepository]
    I --> J[(PostgreSQL via Prisma)]
    I --> K[(Fallback Lokal JSON)]
```

### Pembagian Lapisan

1. **Lapisan Presentasi (`src/app` dan `src/shared`):** Menangani perutean halaman, metadata SEO, tata letak global, animasi antarmuka, serta komponen interaktif seperti navigasi, pencarian cepat, carousel, dan formulir.
2. **Lapisan Modul Domain (`src/modules`):** Setiap domain bisnis (profil, program, jadwal, galeri, acara, dan pendaftaran) dikelompokkan dalam modul tersendiri dengan kontrak tipe TypeScript yang ketat.
3. **Lapisan Aplikasi (`submit-registration.ts`):** Mengatur alur pemrosesan pendaftaran, pembersihan nomor telepon, verifikasi honeypot, dan penyimpanan data melalui antarmuka repositori tanpa bergantung langsung pada Prisma maupun Next.js.
4. **Lapisan Infrastruktur (`src/infrastructure` dan `prisma`):** Menyediakan klien Prisma untuk PostgreSQL, pembatas laju permintaan berbasis IP, pencatat notifikasi aman tanpa membocorkan data pribadi, serta adapter penyimpanan lokal untuk pengujian mandiri.
5. **Lapisan Konten (`content`):** Menyimpan seluruh data publik sanggar dalam format JSON terstruktur sehingga pembaruan informasi dapat dilakukan secara cepat dan aman.

---

## Tumpukan Teknologi

| Kategori | Teknologi | Peran dalam Sistem |
| :--- | :--- | :--- |
| Framework Web | Next.js 15 (App Router) & React 19 | Rendering halaman statis (SSG), dinamis (SSR), perutean API, dan optimasi SEO |
| Bahasa Pemrograman | TypeScript 5.8 (Strict Mode) | Keamanan tipe menyeluruh dari lapisan konten, domain, hingga komponen antarmuka |
| Styling & Tata Letak | Tailwind CSS 3.4 & CSS Custom Motion | Sistem warna konsisten, tata letak responsif tanpa luapan horizontal, dan animasi GPU halus |
| Validasi & Formulir | React Hook Form 7 & Zod 3 | Validasi skema bersama di sisi klien maupun server dengan pesan galat berbahasa Indonesia |
| Basis Data & ORM | Prisma 6 & PostgreSQL | Skema relasional data pendaftaran siswa (`Registration`) beserta status peninjauan |
| Pengujian Otomatis | Vitest 3 | Pengujian unit (normalisasi nomor telepon, rate limiter) dan integrasi alur pendaftaran |
| Linting & Kualitas | ESLint 9 & TypeScript Compiler | Menjaga kebersihan sintaksis, konsistensi kode, dan verifikasi tipe sebelum build |
| Hosting Produksi | Vercel | Deployment otomatis dari branch `main` dengan distribusi jaringan global |

---

## Struktur Direktori

```text
nirwana-art-studio/
├── content/                         # Data terstruktur sanggar (JSON)
│   ├── events/events.json           # Agenda kegiatan & daftar prestasi
│   ├── gallery/media.json           # Katalog 10 video YouTube resmi & dokumentasi
│   ├── profile/organization.json    # Bagan struktur organisasi & daftar pengurus
│   ├── profile/studio.json          # Hero slides, filosofi, pendiri, sekolah mitra
│   ├── programs/programs.json       # Bidang seni, kelas reguler/privat, layanan studio
│   └── schedule/schedule.json       # Jadwal rutin, biaya resmi, dan lokasi
├── prisma/
│   └── schema.prisma                # Model database Registration & enum status
├── public/
│   ├── fonts/                       # Font lokal Plus Jakarta Sans & Tabler Icons
│   └── images/                      # Cover banner, logo resmi, poster, thumbnail video
├── src/
│   ├── app/                         # Rute publik, endpoint API, error/loading boundary, SEO
│   ├── config/                      # Validasi environment, identitas situs, aturan keamanan
│   ├── infrastructure/              # Klien Prisma, rate limiter, notifier aman
│   ├── modules/                     # Modul bisnis (profile, programs, schedule, gallery, events, registration)
│   └── shared/components/           # Header, Footer, Hero, Carousel, Tabs, Splash, Motion
├── tests/
│   ├── unit/                        # Uji normalisasi telepon & pembatas permintaan
│   └── integration/                 # Uji menyeluruh alur submit pendaftaran
├── LICENSE                          # Lisensi MIT
└── package.json                     # Skrip proyek & daftar dependensi
```

---

## Manajemen Konten Terstruktur

Seluruh teks, jadwal, biaya, foto, tautan video, dan daftar pengurus dipisahkan ke dalam direktori `content/` agar mudah diperbarui tanpa mengubah struktur kode React:

| Berkas JSON | Isi Data yang Dikelola |
| :--- | :--- |
| `content/profile/studio.json` | Slide hero beranda, statistik angka sanggar, filosofi, legalitas, rekam jejak pendiri, daftar sekolah mitra, dan dukungan tokoh |
| `content/profile/organization.json` | Hierarki struktur organisasi 3 tingkat serta profil dan foto jajaran pengurus dan instruktur |
| `content/programs/programs.json` | 3 pilar bidang seni, 5 jenjang kelas reguler, kelas privat, kurikulum per kelas, serta 6 layanan profesional studio |
| `content/schedule/schedule.json` | Hari dan jam latihan rutin, status ketersediaan tiap kelas, serta rincian biaya pendaftaran, SPP, dan seragam |
| `content/events/events.json` | Daftar acara terpublikasi, liputan pementasan, workshop, serta daftar prestasi siswa dan sekolah binaan |
| `content/gallery/media.json` | Daftar video YouTube resmi `@NirwanaStudio-u5y` beserta kategori, durasi, dan tautan dokumentasi |

---

## Alur Pendaftaran Siswa dan Basis Data

Endpoint `POST /api/registrations` memproses pendaftaran siswa baru melalui tahapan berikut:

1. **Perlindungan Laju Permintaan:** Setiap alamat IP dibatasi maksimal 5 permintaan dalam jendela 15 menit guna mencegah pengiriman massal otomatis.
2. **Validasi Skema Zod:** Memeriksa nama lengkap, usia, nomor telepon/WhatsApp, pilihan program kelas, persetujuan kebijakan privasi, serta memeriksa kolom umpan (*honeypot*) untuk menyaring bot secara senyap.
3. **Aturan Perlindungan Peserta di Bawah Umur:** Apabila usia pendaftar kurang dari 18 tahun, sistem mewajibkan pengisian nama orang tua atau wali beserta kotak centang persetujuan wali.
4. **Normalisasi Telepon:** Nomor telepon lokal (`08...`, `+62...`, atau `62...`) dinormalisasi menjadi format standar internasional Indonesia (`+62...`) sebelum disimpan.
5. **Strategi Penyimpanan Ganda:** Saat variabel `DATABASE_URL` bertipe PostgreSQL aktif, data disimpan otomatis ke tabel `registrations` melalui `PrismaRegistrationRepository`. Saat dijalankan secara lokal tanpa PostgreSQL, sistem beralih ke `FileRegistrationRepository` (`data/registrations.json`) agar pengujian tetap berjalan lancar.

---

## Standar Keamanan dan Performa

1. **Header Keamanan HTTP (`next.config.ts`):** Menerapkan *Content Security Policy* (CSP) ketat pada mode produksi, `X-Frame-Options: DENY`, `X-Content-Type-Options: nosniff`, `Referrer-Policy: strict-origin-when-cross-origin`, dan `Permissions-Policy`.
2. **Perlindungan Data Pribadi (PII):** Sistem pencatatan notifikasi menyamarkan data sensitif sehingga nomor telepon dan alamat surel pendaftar tidak pernah tercetak polos ke log server.
3. **Aset Lokal & Bebas Kebocoran Jaringan:** Font `Plus Jakarta Sans`, ikon, logo, poster, serta seluruh thumbnail video disimpan secara lokal di `public/` untuk mempercepat pemuatan halaman dan mencegah ketergantungan penuh pada server pihak ketiga.
4. **Aksesibilitas:** Mendukung navigasi papan ketik, tautan lompat langsung ke konten utama (*skip link*), label ARIA pada modal serta tab, dan menonaktifkan animasi berat secara otomatis bagi perangkat dengan pengaturan `prefers-reduced-motion`.

---

## Panduan Menjalankan Secara Lokal

### Prasyarat

Pastikan perangkat sudah memasang **Node.js versi 20 atau lebih baru** dan **npm**. PostgreSQL bersifat opsional untuk pratinjau lokal, namun disarankan untuk lingkungan produksi.

### Langkah Instalasi

1. Kloning repositori ke perangkat lokal:

```bash
git clone https://github.com/YerikhoArfensiasEffendi/nirwana-art-studio.git
cd nirwana-art-studio
```

2. Pasang seluruh dependensi (skrip `postinstall` otomatis menjalankan `prisma generate`):

```bash
npm install
```

3. Salin templat konfigurasi lingkungan apabila ingin menyambungkan PostgreSQL lokal:

```bash
cp .env.example .env.local
```

4. Jalankan server pengembangan:

```bash
npm run dev
```

5. Buka peramban dan akses `http://127.0.0.1:3470/`.

### Variabel Lingkungan

| Variabel | Wajib | Keterangan |
| :--- | :--- | :--- |
| `APP_URL` | Opsional | URL dasar situs untuk metadata SEO dan OpenGraph (bawaan `http://127.0.0.1:3470`) |
| `DATABASE_URL` | Wajib di Produksi | String koneksi PostgreSQL untuk menyimpan data pendaftaran siswa via Prisma |
| `REGISTRATION_NOTIFY_EMAIL` | Opsional | Alamat surel tujuan notifikasi pendaftaran masuk |

---

## Pengujian dan Validasi Kualitas

Sebelum melakukan rilis atau penggabungan kode, jalankan seluruh rangkaian verifikasi berikut:

| Perintah | Tujuan Verifikasi |
| :--- | :--- |
| `npm run typecheck` | Memastikan nol galat tipe TypeScript pada seluruh berkas proyek |
| `npm run lint` | Memeriksa kepatuhan aturan ESLint dan praktik terbaik Next.js |
| `npm run test` | Menjalankan 10 skenario uji unit dan integrasi menggunakan Vitest |
| `npm run build` | Membangun bundel produksi teroptimasi untuk 26 rute statis/SSG dan endpoint API |
| `npm run start` | Menjalankan hasil build produksi secara lokal pada port `3470` |

---

## Deployment Produksi

Proyek ini terhubung langsung ke **Vercel** melalui integrasi GitHub. Setiap perubahan yang didorong ke branch `main` akan memicu proses build dan deployment otomatis ke:

**https://nirwana-art-studio.vercel.app**

Untuk mengaktifkan penyimpanan permanen formulir pendaftaran pada lingkungan produksi:

1. Siapkan layanan basis data PostgreSQL (seperti Neon atau Supabase).
2. Masukkan variabel `DATABASE_URL` dan `APP_URL=https://nirwana-art-studio.vercel.app` pada pengaturan Environment Variables di dasbor Vercel.
3. Jalankan migrasi skema Prisma ke basis data produksi:

```bash
npx prisma migrate deploy
```

---

## Pengembang dan Lisensi

Dirancang dan dikembangkan oleh **[Yerikho Arfensias Effendi](https://github.com/YerikhoArfensiasEffendi)** untuk **Nirwana Art Studio Wonosobo**.

Proyek ini didistribusikan di bawah ketentuan **MIT License**. Informasi lengkap mengenai hak penggunaan, penyalinan, dan modifikasi tersedia pada berkas [LICENSE](./LICENSE).

Hak cipta &copy; 2026 **Yerikho Arfensias Effendi**.
