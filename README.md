<p align="center">
  <img src="./public/images/cover.jpg" alt="Nirwana Art Studio Wonosobo Banner" width="100%" />
</p>

<h1 align="center">Nirwana Art Studio Wonosobo</h1>

<p align="center">
  <strong>Meraih Prestasi, Budaya Lestari</strong><br />
  Platform web resmi dan portal administrasi komersial terpadu untuk profil sanggar, pengalaman 3D WebGL Scrollytelling rekam jejak seni (2016–2026), katalog 6 jenjang kelas tari dan layanan budaya, pohon struktur kepengurusan, jadwal dan biaya resmi, galeri dokumentasi, agenda prestasi, pendaftaran siswa daring, buku SPP bulanan pintar, kuitansi digital, laporan Excel ber-kop resmi, hingga otomasi email HTML 3-in-1.
</p>

<p align="center">
  <a href="https://nirwana-art-studio.vercel.app"><strong>Website Produksi Live</strong></a>
  &nbsp;&middot;&nbsp;
  <a href="#pengalaman-3d-webgl-scrollytelling-rekam-jejak">3D Scrollytelling</a>
  &nbsp;&middot;&nbsp;
  <a href="#portal-admin-dan-sistem-penagihan">Portal Admin &amp; SPP</a>
  &nbsp;&middot;&nbsp;
  <a href="#peta-halaman-dan-api-endpoint">Peta Rute &amp; API</a>
  &nbsp;&middot;&nbsp;
  <a href="#panduan-menjalankan-secara-lokal">Instalasi Lokal</a>
  &nbsp;&middot;&nbsp;
  <a href="./LICENSE">Lisensi MIT</a>
</p>

<p align="center">
  <img src="https://img.shields.io/badge/Next.js-15.5-7F101D?style=flat-square&logo=nextdotjs&logoColor=white" alt="Next.js 15.5" />
  <img src="https://img.shields.io/badge/React-19-0B3B66?style=flat-square&logo=react&logoColor=white" alt="React 19" />
  <img src="https://img.shields.io/badge/Three.js_+_GSAP_+_Lenis-3D_Scrollytelling-7F101D?style=flat-square&logo=threedotjs&logoColor=white" alt="Three.js GSAP Lenis 3D" />
  <img src="https://img.shields.io/badge/TypeScript-5.8_Strict-0B3B66?style=flat-square&logo=typescript&logoColor=white" alt="TypeScript 5.8 Strict" />
  <img src="https://img.shields.io/badge/Prisma_6_+_Vercel_Blob-Cloud_Live-7F101D?style=flat-square&logo=prisma&logoColor=white" alt="Prisma 6 and Vercel Blob" />
  <img src="https://img.shields.io/badge/Tests-57_Passing_(14_Suites)-15803D?style=flat-square&logo=vitest&logoColor=white" alt="57 Vitest Tests Passing" />
  <img src="https://img.shields.io/badge/Team-WardoneSoftware-D4AF37?style=flat-square" alt="WardoneSoftware" />
  <img src="https://img.shields.io/badge/License-MIT-D4AF37?style=flat-square" alt="Lisensi MIT" />
</p>

---

## Daftar Isi

1. [Gambaran Umum Sistem](#gambaran-umum-sistem)
2. [Fitur Website Publik](#fitur-website-publik)
3. [Pengalaman 3D WebGL Scrollytelling Rekam Jejak](#pengalaman-3d-webgl-scrollytelling-rekam-jejak)
4. [Portal Admin dan Sistem Penagihan](#portal-admin-dan-sistem-penagihan)
5. [Kontrol Akses Multi-Akun (RBAC)](#kontrol-akses-multi-akun-rbac)
6. [Otomasi Email HTML 3-in-1 dan WhatsApp](#otomasi-email-html-3-in-1-dan-whatsapp)
7. [Arsitektur Sistem dan Penyimpanan 3-Tingkat](#arsitektur-sistem-dan-penyimpanan-3-tingkat)
8. [Peta Halaman dan API Endpoint](#peta-halaman-dan-api-endpoint)
9. [Model Basis Data (Prisma Schema)](#model-basis-data-prisma-schema)
10. [Tumpukan Teknologi](#tumpukan-teknologi)
11. [Struktur Direktori](#struktur-direktori)
12. [Standar Keamanan, Performa, dan Responsif](#standar-keamanan-performa-dan-responsif)
13. [Panduan Menjalankan Secara Lokal](#panduan-menjalankan-secara-lokal)
14. [Konfigurasi Variabel Lingkungan](#konfigurasi-variabel-lingkungan)
15. [Pengujian dan Validasi Kualitas](#pengujian-dan-validasi-kualitas)
16. [Deployment Produksi di Vercel](#deployment-produksi-di-vercel)
17. [Pengembang dan Lisensi](#pengembang-dan-lisensi)

---

## Gambaran Umum Sistem

Platform **Nirwana Art Studio Wonosobo (NASW)** dibangun sebagai ekosistem web komersial penuh yang menyatukan dua sisi operasional dalam satu aplikasi:

1. **Website Publik Resmi:** Pusat informasi sanggar yang cepat, ramah mesin pencari (SEO), dan responsif penuh di ponsel, tablet, hingga layar lebar bagi calon siswa, orang tua, sekolah mitra, dan masyarakat umum.
2. **Portal Admin Internal (`/admin`):** Sistem operasional terpadu bagi pengurus sanggar (Pimpinan, Bendahara, Sekretaris, dan Staff) dengan penyimpanan cloud live (PostgreSQL atau Vercel Blob Private Store), sinkronisasi otomatis antar perangkat setiap 15 detik, manajemen pendaftar daring, buku SPP bulanan berbasis kalender, kartu riwayat SPP 12 bulan per siswa, kuitansi digital siap cetak PDF, pengingat WhatsApp 1 klik, serta log audit aktivitas lengkap.

Identitas visual menggunakan palet resmi Nirwana Art Studio Wonosobo: Merah Marun (`#960E23` / `#7F101D`), Biru Dongker (`#0B3B66` / `#0E3A5D`), dan Emas (`#D4AF37` / `#F5C542`), dengan dukungan penuh preferensi aksesibilitas gerak rendah (`prefers-reduced-motion`).

---

## Fitur Website Publik

### 1. Beranda Editorial dan Pengalaman Visual (`/`)
- **Full-Bleed Hero Slider (`HeroCarousel`):** Pergantian foto full-bleed bertinggi adaptif (`76svh` mobile hingga `100svh` desktop) dengan progress bar 5 tab yang dapat dikendalikan via sentuhan maupun tombol panah keyboard.
- **Statistik & Ruang Kabar (`MetricsCounterStrip` & `NewsRoomTabs`):** Ringkasan metrik sanggar dengan animasi hitung halus serta tab Agenda & Kegiatan, Prestasi Murid & Binaan, dan Video YouTube Resmi.
- **Ruang Berkesenian (`SpotlightCardCarousel`):** Carousel kartu akses cepat dengan geser snap-scroll sentuh native pada layar HP dan tampilan tumpang-tindih interaktif di tablet/desktop.
- **Jenjang Kelas & Layanan Sanggar (`ProgramsAndServicesTabs`):** Katalog visual 6 kelas tari dan 6 layanan sanggar dengan grid 1/2/3 kolom responsif.
- **Kontrol Musik Latar (`BackgroundAudioPlayer`):** Tombol audio ambient di pojok kanan bawah (`62x44px` ringkas di HP, pill berlabel di layar lebih lebar) menggunakan Web Audio GainNode fade-in/fade-out halus tanpa menutupi tombol atau formulir.

### 2. Profil, Legalitas Resmi, dan Pohon Struktur Pengurus (`/about`, `/pengurus`)
- Filosofi nama Nirwana, visi dan misi sanggar, rekam jejak pendiri **Waket Prasudi Puger, S.Pd.** (2016–2026) dalam panggung 3D interaktif, sekolah mitra, dan dukungan tokoh/seniman.
- Dokumentasi resmi **Surat Pengesahan Dinas Pariwisata dan Kebudayaan (Disparbud) Kabupaten Wonosobo Nomor 400.6.1/094/2026**.
- **Pohon Struktur Pengurus Terpadu (`/pengurus`):** Bagan hierarki 3 tingkat yang menyatukan langsung 8 potret resmi pengurus (Tingkat 1: Pimpinan & Pendiri, Tingkat 2: Pengurus Harian, Tingkat 3: 5 Divisi & Biro Sanggar) dilengkapi tautan Instagram masing-masing pengurus serta foto keluarga besar pengajar, dengan tata letak responsif 1-2-2 kolom di ponsel hingga pohon 5 cabang penuh di desktop.
- **Layar Pembuka Marun (`SplashScreen`):** Transisi pembuka bernuansa merah marun resmi (`#7A0C1B`) yang selaras dengan identitas sanggar.

### 3. Katalog Program Seni, 6 Kelas Tari, dan 6 Layanan Sanggar (`/programs`, `/programs/[slug]`)
- **3 Pilar Bidang Seni:** Seni Tari, Karawitan, serta Drama & Teater.
- **6 Jenjang Kelas Tari Resmi:**
  1. `kelas-ngrayung` — Kelas Ngrayung (KB, TK A, TK B)
  2. `kelas-tawing` — Kelas Tawing (SD Kelas 1 & 2)
  3. `kelas-sindhet` — Kelas Sindhet (SD Kelas 3 & 4)
  4. `kelas-lumaksono` — Kelas Lumaksono (SD Kelas 5 & 6)
  5. `kelas-nikelwarti` — Kelas Nikelwarti (SMP, SMA, Mahasiswa, Umum)
  6. `kelas-privat-tari` — Kelas Kunthi (Kelas Ibu-Ibu / Privat Tari)
- **6 Layanan Sanggar:** Sewa Kostum Tari (`@nirwana_art_costum`), Tata Rias Panggung (MUA), Pelatih & Garap Koreografi, Juri Lomba Tari, Sajian Event Tari & Hiburan, serta Workshop & Kolaborasi Seni.

### 4. Jadwal Latihan, Biaya Resmi, Galeri, dan Agenda (`/schedule`, `/gallery`, `/events`)
- Jadwal latihan rutin setiap **Sabtu pukul 13.30 WIB** di **Training Center SLB/B Karya Bakti "Don Bosco" Wonosobo** beserta peta Google Maps lokasi latihan dan sekretariat sanggar.
- Pada layar HP (`< 768px`), tabel jadwal otomatis berubah menjadi kartu kelas bertumpuk tanpa gulir menyamping.
- Transparansi biaya resmi: Pendaftaran **Rp 50.000**, SPP Bulanan **Rp 75.000/bulan**, Seragam Anak **Rp 80.000**, Seragam Dewasa **Rp 100.000**.
- Galeri 10 video YouTube resmi `@NirwanaStudio-u5y` dengan filter kategori, slider poster dokumentasi, kalender agenda rutin (Pelatihan Rutin, Tengah Cawu, Akhir Cawu, Wisuda), liputan Extravaganza, dan papan prestasi 2026.

### 5. Formulir Pendaftaran Siswa Daring (`/registration`)
- Validasi skema bersama (React Hook Form + Zod) di sisi klien dan server.
- Otomatis memunculkan kolom **Nama Orang Tua / Wali** dan **Persetujuan Wali** bila usia peserta di bawah 18 tahun.
- Normalisasi nomor telepon Indonesia otomatis (`08...` / `62...` / `+62...` menjadi `+62...`), ukuran font input `16px` di mobile (mencegah auto-zoom Safari iOS), honeypot anti-bot, deduplikasi pengiriman 10 menit, dan penerbitan nomor registrasi unik (`NASW-YYYYMMDD-XXXXXX`).
- Data langsung masuk secara real-time ke **Inbox Pendaftar Online** di Portal Admin.

---

## Pengalaman 3D WebGL Scrollytelling Rekam Jejak

Section **Pengalaman dalam Bidang Seni & Budaya (`/about#rekam-jejak`)** menyajikan 9 tonggak perjalanan (2016–2026) dalam panggung **3D WebGL full-bleed** menggunakan **Three.js**, **GSAP ScrollTrigger**, dan **Lenis Smooth Scroll**:

- **Benang Sutra Fantasi & Jarum 3D (`Jarum Sutra`):** Benang sutra marun-emas tipis dengan shader GLSL Fresnel + jarum jahit perak-emas 3D yang mulai masuk dari tepi kosong layar begitu pengguna mulai menggulir, lalu memperlambat gerak secara halus (`0.28x`) di setiap pos milestone (`warpProgressWithMilestoneDwell`) agar cerita mudah dibaca tanpa terlewat.
- **7 Model 3D PBR Kustom (`public/models/*.glb`):** Seluruh model dikompresi dengan `gltf-transform` (tekstur WebP `EXT_texture_webp` + mesh quantization & simplification) dari ~370 MB mentah menjadi **10 MB total** (~1,0–1,49 MB transfer Brotli per model):
  - `2018` (`nirwana-2018-3d.glb`) — Pendopo Joglo Jawa
  - `2019` (`nirwana-2019-3d.glb`) — Diorama Penari Lengger & Gunung Sindoro-Sumbing
  - `2020` (`nirwana-2020-3d.glb`) — Lentera Emas Budaya
  - `2021` (`nirwana-2021-3d.glb`) — Piala Emas Eurofest / EAFF Cekoslovakia
  - `2022–2023` (`nirwana-2022-3d.glb`) — Dipisah otomatis saat load via `Int32Array` menjadi Mahkota utama di tengah yang dikelilingi 4 Busur & Panah mengorbit
  - `2024–2025` (`nirwana-2024-3d.glb`) — Figur Penari Klasik Jawa 3D
  - `2026` (`nirwana-finale-3d.glb`) — Emblem 3D Resmi Nirwana Art Studio Wonosobo
- **Depth-Blur Latar Belakang, Reveal Halus, & Motion Blur Ringan:** Monumen di belakang dilunakkan oleh lapisan veil Gaussian `velvetMist` dan `FogExp2(0.068)` lalu menjadi 100% tajam saat masuk fokus, model GLB yang baru di-stream muncul halus (~0,8 detik) tanpa blink kasar, serta desktop mendapat motion blur berbasis kecepatan scroll memakai 1 quad WebGL 2-segitiga (`0%` beban tambahan saat diam).
- **Optimasi Performa Multi-Device:**
  - Dynamic `import()` pada `SilkJourneyScrollytelling.tsx` menunda pemuatan Three.js hingga pengguna mendekati `#rekam-jejak` (**0 file `.glb`** diunduh di atas halaman, First Load JS `/about` turun dari 327 kB ke **167 kB**).
  - Antrean streaming GLB 1-per-1 berdasarkan jarak terdekat, 2 spotlight tracking bersama menggantikan 14 lampu statis (`15 → 3 PointLight`), distance culling (`dist <= 2.75`), pause otomatis saat tab tidak aktif (`visibilitychange`), pemulihan `webglcontextlost`, serta tier geometri/DPR/swap-chain adaptif untuk perangkat mobile & CPU rendah.

---

## Portal Admin dan Sistem Penagihan

Portal internal `/admin` dilindungi autentikasi cookie bertanda tangan HMAC-SHA256 dan dirancang untuk operasional harian sanggar secara komersial.

### 1. Alur Pendaftar Online ke Siswa Aktif
- Setiap pendaftar dari `/registration` tampil pada menu **Pendaftar Online** dengan status `PENDING`, `CONTACTED`, `ACCEPTED`, atau `REJECTED`.
- Tombol **Terima → Siswa** mengonversi pendaftar langsung menjadi data siswa aktif (dengan `studentCode` otomatis `NASW-YYYY-NNN` dan mekanisme retry saat bentrok kode unik), menandai pendaftaran sebagai `ACCEPTED`, memblokir konversi ganda (HTTP 409), dan mengirim email penerimaan resmi ke pendaftar.

### 2. Pemisahan Tagihan Awal vs SPP Bulanan (Bebas Dobel Hitung)
- **Tagihan Awal (Sekali di Awal):** Mencakup Biaya Pendaftaran (`Rp 50.000`), Kaos Seragam (`Anak Rp 80.000` / `Dewasa Rp 100.000` / `Tidak Ambil`), dan Biaya Tambahan opsional. Kolom `includeMonthlySpp` default bernilai `false` pada siswa baru maupun hasil konversi pendaftar online agar iuran bulanan tidak terhitung ganda.
- **Perlindungan Paket Gabungan:** Apabila bendahara secara sengaja mencentang `includeMonthlySpp: true` di tagihan awal dan menandainya `PAID`, mesin SPP otomatis menandai bulan masuk siswa pada Buku SPP Bulanan sebagai `PAID` (`Termasuk di Tagihan Awal`) sehingga mustahil menagih dua kali.
- **Pelacakan Seragam & Siklus Keaktifan Siswa:** Setiap siswa memiliki atribut `membershipStatus` (`ACTIVE`, `ON_LEAVE`, `INACTIVE`), `sppStartPeriod` (`YYYY-MM`, dilengkapi tombol cepat **Mulai Bulan Depan** untuk pendaftar akhir bulan), `uniformSize`, dan `uniformStatus` (`NOT_ORDERED`, `ORDERED`, `DELIVERED`).
- **Kalkulator Beasiswa Fleksibel:** Mendukung potongan persentase cepat (`25%`, `50%`, `75%`, `100%`) maupun nominal potongan manual. Beasiswa `100%` otomatis menyetel tagihan awal `Rp 0` (`PAID`) dan SPP bulanan `WAIVED`.

### 3. Buku SPP Bulanan Pintar (`SppLedgerPanel`)
- **Bebas Tunggakan Fiktif:** Bulan sebelum `sppStartPeriod` siswa tidak pernah dimunculkan sebagai tagihan.
- **Deteksi Jatuh Tempo Otomatis:** Batas bayar SPP ditetapkan tanggal **10 setiap bulan** (`SPP_DUE_DAY = 10`). Siswa yang belum lunas lewat tanggal 10 otomatis ditandai badge merah **Jatuh Tempo** dan dapat difilter dalam 1 klik.
- **Jeda Cuti/Nonaktif Tanpa Menghapus Sejarah:** Siswa berstatus `ON_LEAVE` (Cuti Sementara) atau `INACTIVE` (Nonaktif/Alumni) otomatis dihentikan penagihannya pada bulan berjalan dan bulan mendatang, sementara seluruh riwayat pembayaran bulan sebelumnya tetap tersimpan utuh.
- **Pencatatan Lengkap:** Mendukung aksi **Lunas**, **Cicil (`PARTIAL`)**, dan **Reset**, lengkap dengan nama pencatat (`recordedBy`), stempel waktu bayar (`paidAt`), dan ekspor CSV per periode (`nasw-buku-spp-YYYY-MM.csv`).

### 4. Kartu Siswa 360° & Matriks SPP 12 Bulan (`StudentDetailDrawer`)
- Klik nama siswa di tabel mana pun atau tombol **Kartu 12 Bln** untuk membuka laci profil 360° siswa.
- Menampilkan grid interaktif **Januari sampai Desember** dengan navigasi lintas tahun (`GET /api/spp/student/[id]?year=YYYY`) dan 8 status visual jelas: `Belum Masuk`, `Lunas`, `Cicilan`, `Jatuh Tempo`, `Belum Bayar`, `Beasiswa 100%`, `Akan Datang`, serta `Cuti / Nonaktif`.
- Bendahara dapat melunasi bulan tertentu, mencetak kuitansi bulan itu, atau mengirim pengingat WhatsApp langsung dari kartu bulanan.

### 5. Kuitansi Digital Resmi Siap Cetak PDF (`PaymentReceiptModal`)
- Setiap pelunasan atau cicilan tagihan awal dan SPP bulanan menerbitkan nomor kuitansi unik:
  - Tagihan Awal: `KWT-REG-YYYYMM-XXXX`
  - SPP Bulanan: `KWT-SPP-YYYYMM-XXXX`
- Modal kuitansi menampilkan kop resmi Nirwana Art Studio Wonosobo, rincian komponen biaya, potongan beasiswa, nominal dibayarkan, sisa tagihan, nama bendahara pencatat, tombol **Cetak / Simpan PDF**, serta tombol **Kirim Bukti via WhatsApp ↗**.

### 6. Ringkasan Keuangan Terpadu & Sinkronisasi Live
- Panel kanan dashboard menampilkan pemisahan kas secara transparan:
  - **Total Kas Terkumpul (Gabungan)**
  - **Kas Registrasi & Seragam** (terkumpul dan sisa tagihan)
  - **Kas SPP Bulan Ini** (terkumpul, belum masuk, dan jumlah jatuh tempo)
  - **Siswa & Beasiswa** (jumlah siswa dan total potongan beasiswa)
- Sinkronisasi latar otomatis berjalan setiap **15 detik** dan saat tab browser kembali aktif sehingga perubahan oleh satu pengurus langsung terlihat di perangkat pengurus lain.
- **Navigasi Sidebar Adaptif & Paginasi Tabel:** Sidebar portal admin mendukung mode **Lebar** maupun mode **Ikon Ringkas**, seluruh tabel utama dibatasi per halaman (slide) agar halaman tidak terlalu panjang, dan **Log Aktivitas & Audit Trail** (`/api/admin/audit`) tampil dalam feed ringkas bergulir.
- **Laporan Excel Resmi Siap Cetak (`/api/admin/export/excel`):** Menggunakan `ExcelJS` untuk menghasilkan file `.xlsx` ber-kop surat resmi Nirwana Art Studio Wonosobo, logo tersemat, margin cetak A4 landscape, rumus `SUM` otomatis, dan blok tanda tangan ganda (Bendahara & Pimpinan).

---

## Kontrol Akses Multi-Akun (RBAC)

Portal admin menyediakan 4 tingkatan peran (*Role-Based Access Control*) yang ditegakkan langsung di setiap API route server maupun antarmuka:

| Kemampuan / Aksi | `SUPER_ADMIN` (Pimpinan) | `TREASURER` (Bendahara) | `SECRETARY` (Sekretaris) | `STAFF` (Pengajar/Staff) |
| :--- | :---: | :---: | :---: | :---: |
| Lihat daftar siswa, kartu kelas, & buku SPP | Ya | Ya | Ya | Ya |
| Tambah / edit data siswa & terima pendaftar online | Ya | Ya | Ya | Tidak (403) |
| Catat pembayaran tagihan awal & SPP bulanan | Ya | Ya | Tidak (403) | Tidak (403) |
| Hapus data siswa atau pendaftaran | Ya | Ya | Tidak (403) | Tidak (403) |
| Lihat Log Aktivitas & Audit (`/api/admin/audit`) | Ya | Ya | Ya | Tidak (403) |
| Kelola akun pengurus (`/api/admin/users`) | Ya | Tidak (403) | Tidak (403) | Tidak (403) |
| Ganti password akun sendiri | Ya | Ya | Ya | Ya |

Catatan keamanan akun:
- Sistem menyimpan hash password menggunakan **`scrypt` + salt acak 16-byte** (`scrypt$<saltHex>$<64ByteHex>`) dengan perbandingan `crypto.timingSafeEqual`.
- Sistem melindungi agar `SUPER_ADMIN` aktif terakhir tidak dapat dinonaktifkan, diturunkan perannya, atau dihapus.
- Pengurus dapat mengganti password masing-masing kapan saja melalui menu **Akun & Keamanan** di dashboard admin.

---

## Otomasi Email HTML 3-in-1 dan WhatsApp

### Otomasi Email HTML 3-in-1 (`SafeRegistrationNotifier`)
Sistem mendukung dua opsi penyedia email yang dipilih otomatis dari environment variable:
- **Opsi A — Gmail SMTP via `nodemailer`:** Aktif otomatis saat `SMTP_USER` dan `SMTP_PASS` (16 digit Google App Password) diisi.
- **Opsi B — Resend HTTP API:** Aktif saat `EMAIL_API_KEY` diisi.

Tiga alur email HTML terstruktur (dilengkapi tabel rincian biodata/biaya, nomor rekening resmi **Bank Mandiri 1850011440010 a.n. Dinta Candra Pri Ar**, serta instruksi kirim bukti bayar ke WhatsApp Bendahara) yang ditangani otomatis:
1. **Notifikasi ke Daftar Email Admin:** Dikirim ke seluruh alamat penerima aktif yang dapat ditambah, diubah, atau diuji langsung dari Portal Admin (`/api/admin/email-recipients`), lengkap dengan `Reply-To` langsung ke pendaftar.
2. **Auto-Reply Konfirmasi ke Pendaftar:** Balasan otomatis berisi nomor pendaftaran (`NASW-...`), pilihan kelas, jadwal latihan Sabtu 13.30 WIB, tabel rincian biaya resmi, dan informasi rekening resmi.
3. **Email Penerimaan Resmi Siswa:** Dikirim otomatis ke pendaftar saat admin menekan tombol **Terima → Siswa** di portal admin, memuat kode siswa baru (`NASW-YYYY-NNN`), tabel status registrasi, dan informasi latihan perdana.

### Template WhatsApp 1 Klik (`src/shared/utils/whatsapp-templates.ts`)
- **Tagih WA (Tagihan Awal):** Pesan sopan terformat rapi dengan kode siswa, kelas, rincian sisa tagihan awal, serta kontak konfirmasi Bendahara.
- **Tagih WA (SPP Bulanan):** Menyesuaikan redaksi otomatis antara pengingat normal dan pengingat lewat jatuh tempo tanggal 10.
- **Kirim Bukti Lunas via WA:** Mengirim ringkasan nomor kuitansi (`KWT-REG-...` / `KWT-SPP-...`), nominal lunas, dan nama pencatat langsung ke WhatsApp siswa/wali.

---

## Arsitektur Sistem dan Penyimpanan 3-Tingkat

Aplikasi menerapkan pola **Modular Monolith** berlapis dengan pemisahan domain, use-case aplikasi, dan repositori infrastruktur sehingga pergantian backend penyimpanan tidak mengubah logika bisnis.

```mermaid
flowchart LR
    A["Pengunjung / Pengurus"] --> B["Next.js 15 App Router & Security Headers"]
    B --> C["Halaman Publik SSG/SSR"]
    B --> D["Portal Admin /admin (RBAC + HMAC Session)"]
    B --> E["API Routes (/api/*)"]
    C --> F["Modul Konten (/content/*.json)"]
    E --> G["Origin Guard, Rate Limiter & Zod"]
    G --> H["Use Cases & Smart SPP Engine"]
    H --> I["Email 3-in-1 (SMTP / Resend)"]
    H --> J["Repository Factory (3-Tier)"]
    J --> K[("Prioritas 1: PostgreSQL via Prisma")]
    J --> L[("Prioritas 2: Vercel Blob Private Store")]
    J --> M[("Prioritas 3: Atomic JSON Lokal (Dev)")]
```

### Prioritas Backend Penyimpanan Otomatis
Setiap repositori (`Student`, `Registration`, `AdminUser`, `MonthlySppRecord`, `AuditLog`) secara otomatis memilih penyimpanan berdasarkan environment:
1. **PostgreSQL via Prisma** — aktif otomatis bila `DATABASE_URL` diisi (`postgresql://...`).
2. **Vercel Blob Private Store (`@vercel/blob`)** — aktif otomatis bila `BLOB_READ_WRITE_TOKEN` tersedia (mode aktif di produksi Vercel saat ini, menggunakan `useCache: false` dan `allowOverwrite: true` agar konsisten real-time).
3. **Atomic JSON Lokal (`data/*.json`)** — fallback otomatis untuk pengembangan lokal tanpa konfigurasi database eksternal.

Produksi berjalan dengan kebijakan **Zero-Dummy Production**: seeding siswa contoh dinonaktifkan otomatis di lingkungan produksi (`NODE_ENV === "production"` / `VERCEL === "1"`).

---

## Peta Halaman dan API Endpoint

### Halaman Web

| Rute | Mode Render | Deskripsi |
| :--- | :--- | :--- |
| `/` | Static | Beranda: hero slider, statistik, ruang kabar & video, sorotan cepat, carousel akses cepat, tab 6 kelas & 6 layanan, mitra sekolah/sanggar |
| `/about` | Static | Filosofi Nirwana, visi misi, sejarah, Surat Pengesahan Disparbud `400.6.1/094/2026`, rekam jejak pendiri, mitra & dukungan tokoh |
| `/pengurus` | Static | Pohon Struktur Pengurus Terpadu 3 tingkat dengan 8 potret resmi pengurus dan foto keluarga besar instruktur |
| `/programs` | Static | 3 bidang seni (Tari, Karawitan, Drama & Teater), 6 jenjang kelas tari, dan 6 layanan sanggar |
| `/programs/[slug]` | SSG (6 rute) | Detail kurikulum, materi, sasaran peserta, dan tombol daftar langsung per kelas |
| `/schedule` | Static | Jadwal latihan Sabtu 13.30 WIB (kartu mobile / tabel desktop), biaya resmi, dan peta lokasi latihan & sekretariat |
| `/events` | Static | Agenda rutin (Pelatihan, Tengah Cawu, Akhir Cawu, Wisuda), Extravaganza pementasan, dan Prestasi 2026 |
| `/events/[slug]` | SSG (5 rute) | Detail liputan acara, tanggal, lokasi, dan dokumentasi |
| `/gallery` | Static | 10 video YouTube resmi dengan filter kategori & slider poster/dokumentasi foto |
| `/registration` | Dynamic | Formulir pendaftaran daring tervalidasi penuh dengan aturan persetujuan wali (< 18 tahun) |
| `/kebijakan-aplikasi` | Static | Pusat kebijakan aplikasi, transparansi cookie, keamanan portal admin, aksesibilitas, dan pelaporan |
| `/privacy` | Static | Kebijakan privasi & perlindungan data pribadi sesuai prinsip UU PDP (termasuk data anak < 18 tahun) |
| `/terms` | Static | Syarat & ketentuan penggunaan situs, tata tertib latihan, layanan sewa kostum/MUA/event, dan hak cipta |
| `/kebijakan-pembayaran` | Static | Kebijakan biaya resmi, pemisahan tagihan awal vs SPP bulanan, jatuh tempo tgl 10, cuti, beasiswa, kuitansi & refund |
| `/admin/login` | Dynamic | Halaman masuk portal pengurus sanggar |
| `/admin` | Dynamic | Dashboard operasional: ringkasan keuangan, pendaftar online, semua siswa, buku SPP bulanan, kartu per kelas, beasiswa, belum bayar, log audit, akun & keamanan |
| `/robots.txt` & `/sitemap.xml` | Static | Konfigurasi perayapan dan peta situs SEO otomatis |

### Endpoint API

| Endpoint | Method | Akses | Fungsi |
| :--- | :--- | :--- | :--- |
| `/api/registrations` | `POST` | Publik | Submit pendaftaran daring (CSRF origin check, rate limit, Zod, honeypot, deduplikasi, email 3-in-1) |
| `/api/registrations` | `GET` | Login Admin | Daftar seluruh pendaftar daring beserta ringkasan status |
| `/api/registrations/[id]` | `PATCH`, `DELETE` | `SECRETARY+` / `TREASURER+` | Ubah status pendaftar atau hapus data pendaftar |
| `/api/registrations/[id]/enroll` | `POST` | `SECRETARY+` | Konversi pendaftar menjadi siswa aktif + kirim email penerimaan |
| `/api/students` | `GET`, `POST` | Login / `SECRETARY+` | Daftar siswa + ringkasan kas awal; tambah siswa baru |
| `/api/students/[id]` | `PATCH`, `DELETE` | `SECRETARY+` / `TREASURER+` | Perbarui biodata/keaktifan/seragam/pembayaran awal atau hapus siswa (cascade SPP) |
| `/api/spp` | `GET`, `PUT` | Login / `TREASURER+` | Ambil buku SPP periode `YYYY-MM`; catat status `PAID`/`PARTIAL`/`UNPAID` + nomor kuitansi |
| `/api/spp/student/[id]` | `GET` | Login Admin | Ambil profil siswa dan matriks 12 bulan SPP (`?year=YYYY`) |
| `/api/admin/auth/login` | `POST` | Publik (Origin Guard) | Autentikasi pengurus & penerbitan cookie sesi HttpOnly HMAC-SHA256 |
| `/api/admin/auth/logout` | `POST` | Login Admin | Hapus sesi & catat log audit keluar |
| `/api/admin/auth/me` | `GET` | Login Admin | Informasi identitas, username, dan role sesi aktif |
| `/api/admin/auth/change-password` | `POST` | Login Admin | Ganti password akun pengurus aktif (verifikasi password lama) |
| `/api/admin/users` | `GET`, `POST` | `SUPER_ADMIN` | Daftar dan tambah akun pengurus baru |
| `/api/admin/users/[id]` | `PATCH`, `DELETE` | `SUPER_ADMIN` | Ubah role/status aktif/reset password atau hapus akun pengurus |
| `/api/admin/email-recipients` | `GET`, `POST` | `SECRETARY+` | Kelola daftar dinamis email pengurus penerima notifikasi |
| `/api/admin/email-recipients/[id]` | `PATCH`, `DELETE` | `SECRETARY+` | Ubah peran/status aktif atau hapus penerima email notifikasi |
| `/api/admin/email-recipients/test` | `POST` | `SECRETARY+` | Kirim email uji coba SMTP/HTML ke daftar penerima aktif |
| `/api/admin/export/excel` | `GET` | Login Admin | Unduh laporan Excel (`.xlsx`) resmi ber-kop surat, logo, rumus `SUM`, & blok tanda tangan |
| `/api/admin/audit` | `GET` | `SECRETARY+` | Ambil riwayat log audit aktivitas terbaru (`?limit=100`) |

---

## Model Basis Data (Prisma Schema)

Skema lengkap pada [prisma/schema.prisma](./prisma/schema.prisma) mendefinisikan **5 model utama** dan **6 enum**:

- **`Registration`** (`RegistrationStatus`: `PENDING`, `CONTACTED`, `ACCEPTED`, `REJECTED`) — data pendaftar daring beserta versi dan waktu persetujuan privasi.
- **`Student`** (`PaymentStatus`, `MembershipStatus`, `UniformFulfillmentStatus`) — identitas siswa, penempatan kelas, `sppStartPeriod`, ukuran & status seragam, komponen biaya awal, beasiswa, nomor kuitansi `receiptNo`, serta relasi `sppRecords`.
- **`MonthlySppRecord`** (`SppStatus`: `UNPAID`, `PARTIAL`, `PAID`, `WAIVED`) — catatan iuran per `(studentId, period)` dengan `receiptNo`, `paidAt`, `recordedBy`, dan `onDelete: Cascade`.
- **`AdminUser`** (`AdminRole`: `SUPER_ADMIN`, `TREASURER`, `SECRETARY`, `STAFF`) — akun pengurus dengan `passwordHash` scrypt, flag `active`, dan `lastLoginAt`.
- **`AuditLog`** — jejak audit permanen siapa melakukan aksi apa, pada entitas mana, dan kapan.

---

## Tumpukan Teknologi

| Kategori | Teknologi | Versi | Peran |
| :--- | :--- | :--- | :--- |
| Framework Web | Next.js (App Router) & React | `15.5.31` / `19.1.0` | Rendering SSG/SSR, API routes, optimasi SEO & aset |
| 3D & Animasi | Three.js, GSAP ScrollTrigger & Lenis | `0.188` / `3.14` / `1.3` | 3D WebGL Scrollytelling, PBR GLB WebP, smooth scroll |
| Bahasa | TypeScript (Strict Mode) | `5.8.3` | Keamanan tipe lintas domain, API, dan UI |
| Styling | Tailwind CSS | `3.4.17` | Desain responsif multi-breakpoint & sistem warna terpadu |
| Validasi & Form | React Hook Form & Zod | `7.56.4` / `3.24.4` | Validasi bersama klien & server berbahasa Indonesia |
| Penyimpanan Cloud | Prisma ORM & Vercel Blob | `6.8.2` / `3.0.1` | Persistensi cloud PostgreSQL & Private Blob Store (`sin1`) |
| Laporan & Email | ExcelJS, Nodemailer & Resend API | `4.4` / `11.1` | Laporan `.xlsx` ber-kop resmi & email HTML 3-in-1 |
| Pengujian | Vitest | `3.2.7` | 14 suite pengujian unit dan integrasi (57 skenario) |
| Hosting | Vercel | Production | CI/CD otomatis dari branch `main` |

---

## Struktur Direktori

```text
nirwana-art-studio/
├── content/                               # Data konten publik terstruktur (JSON)
│   ├── events/events.json                 # Agenda rutin, Extravaganza, & Prestasi 2026
│   ├── gallery/media.json                 # Katalog 10 video YouTube & dokumentasi foto
│   ├── profile/organization.json          # Pohon struktur 3 tingkat & 8 pengurus resmi
│   ├── profile/studio.json                # Hero slides, filosofi, pendiri, sekolah mitra
│   ├── programs/programs.json             # 3 bidang seni, 6 kelas tari, 6 layanan sanggar
│   └── schedule/schedule.json             # Jadwal Sabtu 13.30 WIB, biaya resmi, lokasi
├── prisma/
│   └── schema.prisma                      # 5 model relasional + 6 enum PostgreSQL
├── public/
│   ├── audio/                             # Musik latar ambient sanggar
│   ├── models/                            # 7 model 3D PBR WebP GLB (2018–2026, total 10 MB)
│   └── images/sanggar/                    # Logo, Surat Pengesahan Disparbud, 6 foto kelas, 8 potret pengurus, poster & event
├── src/
│   ├── app/
│   │   ├── (public)/                      # Halaman publik (/, about, pengurus, programs, schedule, events, gallery, registration, privacy)
│   │   ├── admin/                         # Portal admin (/admin & /admin/login)
│   │   └── api/                           # 14 endpoint REST (registrations, students, spp, spp/student, admin/auth, admin/users, admin/audit)
│   ├── config/                            # Validasi env, identitas situs, konfigurasi keamanan
│   ├── infrastructure/
│   │   ├── database/                      # Prisma client, Vercel Blob JSON adapter, Atomic JSON store
│   │   ├── email/                         # SafeRegistrationNotifier (3-in-1 Gmail SMTP / Resend)
│   │   └── security/                      # HMAC session, scrypt hash, rate limiter, CSRF/origin guard
│   ├── modules/
│   │   ├── admin-users/                   # Domain RBAC, repo multi-backend, panel Akun & Keamanan
│   │   ├── audit/                         # Domain audit log, repo multi-backend, panel Log Aktivitas
│   │   ├── events/                        # Konten agenda & prestasi
│   │   ├── gallery/                       # Konten galeri & GalleryExplorer
│   │   ├── profile/                       # Konten profil & struktur pengurus
│   │   ├── programs/                      # Konten bidang seni, kelas, & layanan
│   │   ├── registration/                  # Validasi, use-case submit & enroll, repo, formulir
│   │   ├── schedule/                      # Konten jadwal & rincian biaya
│   │   ├── spp/                           # Mesin SPP pintar, matriks 12 bulan, repo, SppLedgerPanel, PaymentReceiptModal
│   │   └── students/                      # Kalkulasi tagihan, use-case CRUD, repo, AdminDashboardClient, StudentFormModal, StudentDetailDrawer
│   └── shared/
│       ├── components/                    # SiteHeader, SiteFooter, HeroCarousel, NewsRoomTabs, ProgramsAndServicesTabs, SpotlightCardCarousel, BackgroundAudioPlayer, PageBanner
│       └── utils/                         # CSV builder & template tautan WhatsApp 1 klik
├── tests/
│   ├── unit/                              # 8 file uji unit (auth, billing, blob, enterprise RBAC/SPP/WA, file repo, phone, rate-limit, request-guard)
│   └── integration/                       # 2 file uji integrasi (submit-registration, manage-registrations -> enroll)
├── .env.example                           # Templat seluruh variabel lingkungan
├── LICENSE                                # Lisensi MIT
└── package.json                           # Skrip proyek & dependensi
```

---

## Standar Keamanan, Performa, dan Responsif

1. **Keamanan Aplikasi:**
   - Cookie sesi admin `HttpOnly`, `SameSite=Lax`, `Secure` (di produksi), ditandatangani HMAC-SHA256 dengan validasi panjang secret minimal 32 karakter.
   - Proteksi CSRF lewat verifikasi `Origin`/`Referer` (`isOriginAllowed`) pada seluruh endpoint mutasi, pembatas ukuran body JSON (`readJsonBodyWithLimit`), rate limiter berbasis IP, dan validasi ID ketat (`isValidRecordId`).
   - Header HTTP ketat pada `next.config.ts` (CSP produksi, `X-Frame-Options: DENY`, `X-Content-Type-Options: nosniff`, `Referrer-Policy`, `Permissions-Policy`) dan `Cache-Control: no-store` pada seluruh respons API sensitif.
   - Tidak ada data PII siswa yang disimpan di `localStorage` browser maupun tercetak polos ke log server.
   - Dilengkapi peringatan keamanan **Self-XSS Console Banner** (`ConsoleNotice.tsx`) beridentitas **WARDONESOFTWARE** yang otomatis tampil di DevTools Console pada seluruh halaman publik maupun admin.
2. **Optimasi Aset, WebGL 3D, & Benchmark Live:**
   - Gambar berat telah dikompresi di bawah 200 KB dan seluruh 7 aset 3D GLB dikompresi WebP (`23 MB → 10 MB`, turun ~97% dari ~370 MB file mentah).
   - Seluruh halaman statis/SSG diprerender saat build (`28/28` rute statis) dengan shared first-load JS ringkas (`103 kB`) dan `/about` First Load JS **`167 kB`** berkat code-splitting Three.js.
   - Hasil benchmark Chrome DevTools live di produksi:
     - Desktop (1x CPU): TTFB `123 ms`, LCP `1.214 ms`, 0 `.glb` di atas halaman, 3D diam **60,4 FPS** (`0` jank), scroll cepat sambil stream 7 GLB **58,0 FPS**, memori akhir `22,7 MB`.
     - Mobile simulasi CPU rendah (`390x844`, 4x CPU slowdown, Fast 4G): FCP `596 ms`, load `1.163 ms`, 3D diam **60,4 FPS** (`0` jank), scroll hangat antar pos **43,7 FPS**, memori akhir `33,8–39,5 MB`.
3. **Desain Responsif Teruji (360px hingga 1440px+):**
   - Diverifikasi langsung di browser pada viewport HP (`360x740`, `390x844`), Tablet (`768x700`), Laptop layar pendek (`1366x610`), dan Desktop (`1440x900`) dengan hasil **0 horizontal overflow**, **0 gambar rusak**, **0 error console/WebGL/CSP**, target sentuh minimal **44x44px**, dan bebas tumpukan elemen melayang.

---

## Panduan Menjalankan Secara Lokal

### Prasyarat
- **Node.js 20+** dan **npm**
- PostgreSQL bersifat opsional untuk pengembangan lokal (otomatis menggunakan fallback `data/*.json` bila `DATABASE_URL` dan `BLOB_READ_WRITE_TOKEN` kosong).

### Langkah Instalasi

```bash
git clone https://github.com/YerikhoArfensiasEffendi/nirwana-art-studio.git
cd nirwana-art-studio
npm install
cp .env.example .env.local
npm run dev
```

Buka browser ke:
- Website Publik: `http://127.0.0.1:3470/`
- Portal Admin: `http://127.0.0.1:3470/admin/login`

---

## Konfigurasi Variabel Lingkungan

Salin `.env.example` ke `.env.local` (atau atur di **Vercel Project Settings -> Environment Variables**):

| Variabel | Wajib di Produksi | Keterangan |
| :--- | :---: | :--- |
| `APP_URL` | Ya | URL kanonik situs (`https://nirwana-art-studio.vercel.app`) untuk SEO dan validasi `Origin` |
| `BLOB_READ_WRITE_TOKEN` | Salah satu (Blob / DB) | Token Vercel Blob Private Store untuk penyimpanan cloud live |
| `DATABASE_URL` | Salah satu (DB / Blob) | String koneksi PostgreSQL Prisma (prioritas tertinggi bila diisi) |
| `ADMIN_USERNAME` | Ya | Username akun master cadangan admin |
| `ADMIN_PASSWORD_HASH` | Disarankan | Hash scrypt (`scrypt$<saltHex>$<hashHex>`) pengganti password plaintext |
| `ADMIN_SESSION_SECRET` | Ya | Kunci rahasia penandatanganan sesi minimal 32 karakter acak |
| `SMTP_HOST` | Opsional (Email) | Host SMTP (default `smtp.gmail.com`) |
| `SMTP_PORT` | Opsional (Email) | Port SMTP TLS (default `465`) |
| `SMTP_USER` | Opsional (Email) | Alamat email Gmail sanggar untuk mengirim email 3-in-1 |
| `SMTP_PASS` | Opsional (Email) | 16 digit Google App Password (bukan password login akun) |
| `EMAIL_API_KEY` | Opsional (Email) | Alternatif Resend API key bila tidak memakai Gmail SMTP |
| `EMAIL_FROM` | Opsional (Email) | Nama & alamat pengirim email (contoh `Nirwana Art Studio <email@gmail.com>`) |
| `EMAIL_TO` | Opsional (Email) | Alamat email admin penerima notifikasi pendaftar baru |
| `RATE_LIMIT_STORE_URL` | Opsional | URL shared store untuk rate limiter lintas instance |

---

## Pengujian dan Validasi Kualitas

| Perintah | Cakupan Verifikasi |
| :--- | :--- |
| `npm run typecheck` | Pemeriksaan tipe TypeScript ketat (`tsc --noEmit`) |
| `npm run lint` | Pemeriksaan ESLint & aturan Next.js (`next lint`) |
| `npm run test` | Menjalankan 14 suite pengujian Vitest (57 kasus uji unit & integrasi) |
| `npm run build` | Build produksi Next.js (prarender 28 halaman statis/SSG + kompilasi 18 API route) |
| `npm run prisma:validate` | Validasi sintaksis dan relasi skema `prisma/schema.prisma` |
| `npm run db:push` | Sinkronisasi skema Prisma ke database PostgreSQL |

Cakupan 14 file pengujian di direktori `tests/`:
- `tests/unit/enterprise-admin.test.ts` — RBAC 4 role, multi-akun pengurus, sesi token, mesin SPP pintar (bebas tunggakan pramasuk, jatuh tempo tanggal 10, anti dobel hitung bulan 1, jeda `ON_LEAVE`, matriks 12 bulan), template WhatsApp, dan log audit.
- `tests/unit/student-billing.test.ts` — kalkulator tagihan awal, beasiswa persentase & cicilan, `receiptNo`, lifecycle CRUD, dan retry bentrok kode siswa `P2002`.
- `tests/unit/spp-card-matrix.test.ts` — navigasi tahun kartu SPP 12 bulan & perlindungan status pramasuk/beasiswa/cuti lintas tahun.
- `tests/unit/silk-journey.test.ts` — pemetaan off-screen entry benang sutra 3D, perlambatan dwell per pos milestone, dan koordinat lompat pos.
- `tests/unit/email-templates.test.ts` — generator email HTML 3-in-1 (tabel rincian, rekening Bank Mandiri resmi, auto-reply pendaftar, dan penerimaan siswa).
- `tests/unit/excel-report-generator.test.ts` — generator laporan `.xlsx` ber-kop surat, logo, margin A4 landscape, rumus `SUM`, dan blok tanda tangan ganda.
- `tests/unit/blob-repositories.test.ts` — persistensi repositori Vercel Blob untuk siswa dan pendaftar.
- `tests/unit/admin-auth.test.ts` — hashing & verifikasi scrypt, tanda tangan & kedaluwarsa cookie HMAC.
- `tests/unit/request-guard.test.ts` — proteksi CSRF `Origin`, batas ukuran JSON, dan validasi ID.
- `tests/unit/phone.test.ts` — normalisasi & validasi nomor WhatsApp Indonesia.
- `tests/unit/rate-limiter.test.ts` — pembatasan permintaan berbasis jendela waktu.
- `tests/unit/file-registration-repository.test.ts` — penyimpanan atomik JSON lokal.
- `tests/integration/submit-registration.test.ts` — alur validasi, honeypot, persetujuan wali, dan deduplikasi pendaftaran publik.
- `tests/integration/manage-registrations.test.ts` — alur end-to-end daftar daring -> inbox admin -> ubah status -> konversi siswa -> blokir konversi ganda -> hapus.

---

## Deployment Produksi di Vercel

Repositori terhubung langsung ke **Vercel** melalui integrasi GitHub. Setiap `push` ke branch `main` otomatis membangun dan merilis versi terbaru ke:

**https://nirwana-art-studio.vercel.app**

Ringkasan checklist aktivasi produksi:
1. Hubungkan **Vercel Blob Private Store** (`BLOB_READ_WRITE_TOKEN`) atau database **PostgreSQL** (`DATABASE_URL` + `npx prisma db push`).
2. Pastikan `APP_URL`, `ADMIN_USERNAME`, `ADMIN_PASSWORD_HASH`, dan `ADMIN_SESSION_SECRET` sudah terpasang di Environment Variables Vercel.
3. Opsional: isi `SMTP_USER`, `SMTP_PASS`, `EMAIL_FROM`, dan `EMAIL_TO` untuk mengaktifkan otomasi email 3-in-1 (notifikasi admin, auto-reply pendaftar, dan email penerimaan siswa).

---

## Pengembang dan Lisensi

Dirancang dan dikembangkan oleh **Developer Team: Damar, [Yerikho](https://github.com/YerikhoArfensiasEffendi), Valteri by WardoneSoftware** untuk **Nirwana Art Studio Wonosobo**.

Didistribusikan di bawah lisensi **MIT** ([LICENSE](./LICENSE)).

Hak cipta &copy; 2026 **WardoneSoftware / Nirwana Art Studio Wonosobo**.
