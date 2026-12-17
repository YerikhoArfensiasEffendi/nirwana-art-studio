# Website Profil & Informasi — Nirwana Art Studio Wonosobo (NASW)

Website resmi profil, program kelas, jadwal & biaya, galeri video YouTube, agenda & prestasi, serta pendaftaran siswa baru untuk **Nirwana Art Studio Wonosobo** ("Meraih Prestasi, Budaya Lestari").

Dibangun dengan pola arsitektur modular monolith menggunakan Next.js App Router, React, TypeScript strict, Tailwind CSS, Zod, Prisma/PostgreSQL, dan Vitest.

## Struktur Folder Utama

```text
nirwana-art-studio/
├── content/                         # Sumber data terstruktur (mudah diperbarui tanpa ubah UI)
│   ├── profile/studio.json          # Hero slides, filosofi, pendiri, sekolah mitra, dukungan tokoh
│   ├── profile/organization.json    # Bagan struktur kepengurusan & profil pengurus
│   ├── programs/programs.json       # 3 bidang seni, 5 kelas reguler + privat, 6 layanan studio
│   ├── schedule/schedule.json       # Jadwal Sabtu 13.30 WIB, rincian biaya, lokasi Don Bosco
│   ├── events/events.json           # Agenda kegiatan & prestasi 2026
│   └── gallery/media.json           # 10 video YouTube resmi & dokumentasi foto/poster
├── prisma/schema.prisma             # Skema PostgreSQL Registration & RegistrationStatus
├── public/images/                   # Logo resmi, poster pendaftaran, thumbnail YouTube lokal
├── src/
│   ├── app/                         # Next.js App Router ((public)/*, api/registrations, SEO)
│   ├── config/                      # env.ts, site.ts, security.ts
│   ├── infrastructure/              # Prisma client, rate limiter, safe notifier
│   ├── modules/                     # profile, programs, schedule, gallery, events, registration
│   └── shared/components/           # Header, Footer, Hero, Carousel, Tabs, Splash, Motion
└── tests/                           # Unit & integration tests (Vitest)
```

## Menjalankan Secara Lokal

```bash
npm install
npx prisma generate
npm run dev
# Akses di http://127.0.0.1:3470/
```

## Quality Gate (Lint, Typecheck, Test, Production Build)

```bash
npm run typecheck
npm run lint
npm run test
npm run build
```

## Konfigurasi PostgreSQL (Opsional untuk Lokal, Wajib untuk Production)

1. Salin `.env.example` menjadi `.env.local` dan isi `DATABASE_URL` PostgreSQL.
2. Jalankan migrasi Prisma (`npx prisma migrate dev --name init`).
3. Jika `DATABASE_URL` belum diisi saat preview lokal, endpoint `POST /api/registrations` otomatis menggunakan `FileRegistrationRepository` (`data/registrations.json`) sehingga alur pendaftaran tetap dapat diuji end-to-end.
