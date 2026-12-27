export const APP_RELEASE_ID = "2026-12-27-postgres-v1";

export const MIGRATION_NOTICE = {
  releaseId: APP_RELEASE_ID,
  badge: "PEMBARUAN SISTEM • WARDONESOFTWARE",
  title: "Migrasi Data ke Database Baru",
  message:
    "Developer telah melakukan migrasi data ke database baru (PostgreSQL) demi keamanan dan kestabilan sistem. Halaman akan dimuat ulang otomatis satu kali agar seluruh data terbaru tersinkronisasi tanpa risiko kehilangan data."
} as const;
