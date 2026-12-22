import {
  calculateStudentBilling,
  type StudentRecord,
  type UniformType,
  type PaymentStatus
} from "@/modules/students/domain/entities/student";

interface SeedRow {
  id: string;
  studentCode: string;
  fullName: string;
  classSlug: string;
  enrollmentDate: string;
  age: number;
  schoolName: string;
  guardianName: string | null;
  phone: string;
  address: string;
  includeRegistrationFee: boolean;
  includeMonthlySpp: boolean;
  uniformType: UniformType;
  extraFeeIDR: number;
  hasScholarship: boolean;
  scholarshipType: string | null;
  scholarshipPercent: number;
  paymentStatus: PaymentStatus;
  paidAmountIDR?: number;
  notes: string;
}

const RAW_SEED: readonly SeedRow[] = [
  {
    id: "seed-nasw-001",
    studentCode: "NASW-2026-001",
    fullName: "Alya Kinanti Putri",
    classSlug: "kelas-ngrayung",
    enrollmentDate: "2026-09-05",
    age: 5,
    schoolName: "TK Pertiwi Wonosobo",
    guardianName: "Ibu Rina Wahyuni",
    phone: "+6281234001001",
    address: "Wonosobo Barat, Wonosobo",
    includeRegistrationFee: true,
    includeMonthlySpp: true,
    uniformType: "child",
    extraFeeIDR: 0,
    hasScholarship: false,
    scholarshipType: null,
    scholarshipPercent: 0,
    paymentStatus: "PAID",
    notes: "Data contoh prototipe — Seragam ukuran S sudah diambil"
  },
  {
    id: "seed-nasw-002",
    studentCode: "NASW-2026-002",
    fullName: "Bagas Pramudya",
    classSlug: "kelas-ngrayung",
    enrollmentDate: "2026-09-12",
    age: 6,
    schoolName: "TK Aisyiyah Bustanul Athfal",
    guardianName: "Bapak Hendra Wijaya",
    phone: "+6281234001002",
    address: "Jaraksari, Wonosobo",
    includeRegistrationFee: true,
    includeMonthlySpp: true,
    uniformType: "child",
    extraFeeIDR: 0,
    hasScholarship: false,
    scholarshipType: null,
    scholarshipPercent: 0,
    paymentStatus: "UNPAID",
    notes: "Data contoh prototipe — Menunggu konfirmasi transfer pendaftaran"
  },
  {
    id: "seed-nasw-003",
    studentCode: "NASW-2026-003",
    fullName: "Citra Sekar Larasati",
    classSlug: "kelas-tawing",
    enrollmentDate: "2026-09-05",
    age: 8,
    schoolName: "SD Negeri 1 Wonosobo",
    guardianName: "Ibu Dewi Lestari",
    phone: "+6281234001003",
    address: "Sambek, Wonosobo Barat",
    includeRegistrationFee: true,
    includeMonthlySpp: true,
    uniformType: "child",
    extraFeeIDR: 0,
    hasScholarship: true,
    scholarshipType: "Beasiswa Prestasi 50%",
    scholarshipPercent: 50,
    paymentStatus: "PAID",
    notes: "Data contoh prototipe — Potongan 50% prestasi lomba tari tingkat kecamatan"
  },
  {
    id: "seed-nasw-004",
    studentCode: "NASW-2026-004",
    fullName: "Nadine Azzahra",
    classSlug: "kelas-tawing",
    enrollmentDate: "2026-10-03",
    age: 7,
    schoolName: "SD Negeri 2 Wonosobo",
    guardianName: "Ibu Ratna Sari",
    phone: "+6281234001004",
    address: "Kejiwan, Wonosobo",
    includeRegistrationFee: true,
    includeMonthlySpp: true,
    uniformType: "none",
    extraFeeIDR: 0,
    hasScholarship: false,
    scholarshipType: null,
    scholarshipPercent: 0,
    paymentStatus: "PARTIAL",
    paidAmountIDR: 50000,
    notes: "Data contoh prototipe — Sudah bayar biaya pendaftaran, sisa SPP bulan pertama"
  },
  {
    id: "seed-nasw-005",
    studentCode: "NASW-2026-005",
    fullName: "Kirana Ayu Ningtyas",
    classSlug: "kelas-sindhet",
    enrollmentDate: "2026-09-05",
    age: 10,
    schoolName: "SD Negeri 3 Wonosobo",
    guardianName: "Bapak Agus Santoso",
    phone: "+6281234001005",
    address: "Mudal, Mojotengah",
    includeRegistrationFee: true,
    includeMonthlySpp: true,
    uniformType: "child",
    extraFeeIDR: 0,
    hasScholarship: true,
    scholarshipType: "Beasiswa Penuh Binaan 100%",
    scholarshipPercent: 100,
    paymentStatus: "PAID",
    notes: "Data contoh prototipe — Siswa binaan penuh persiapan FLS2N"
  },
  {
    id: "seed-nasw-006",
    studentCode: "NASW-2026-006",
    fullName: "Raka Mahendra",
    classSlug: "kelas-lumaksono",
    enrollmentDate: "2026-09-19",
    age: 11,
    schoolName: "SD Negeri 1 Kertek",
    guardianName: "Ibu Sri Mulyani",
    phone: "+6281234001006",
    address: "Kertek, Wonosobo",
    includeRegistrationFee: true,
    includeMonthlySpp: true,
    uniformType: "child",
    extraFeeIDR: 0,
    hasScholarship: false,
    scholarshipType: null,
    scholarshipPercent: 0,
    paymentStatus: "PAID",
    notes: "Data contoh prototipe — Aktif repertoar tari Jathilan & Ganong"
  },
  {
    id: "seed-nasw-007",
    studentCode: "NASW-2026-007",
    fullName: "Salsabila Maharani",
    classSlug: "kelas-nikelwarti",
    enrollmentDate: "2026-09-05",
    age: 15,
    schoolName: "SMP Negeri 1 Wonosobo",
    guardianName: "Ibu Endang Sulistyowati",
    phone: "+6281234001007",
    address: "Wonosobo Timur, Wonosobo",
    includeRegistrationFee: true,
    includeMonthlySpp: true,
    uniformType: "adult",
    extraFeeIDR: 0,
    hasScholarship: true,
    scholarshipType: "Beasiswa Binaan Sanggar 50%",
    scholarshipPercent: 50,
    paymentStatus: "PAID",
    notes: "Data contoh prototipe — Persiapan pementasan Road to Exhibition 2026"
  },
  {
    id: "seed-nasw-008",
    studentCode: "NASW-2026-008",
    fullName: "Dimas Aditya Pratama",
    classSlug: "kelas-nikelwarti",
    enrollmentDate: "2026-11-14",
    age: 19,
    schoolName: "UNSIQ Jawa Tengah di Wonosobo",
    guardianName: null,
    phone: "+6281234001008",
    address: "Kalibeber, Mojotengah",
    includeRegistrationFee: true,
    includeMonthlySpp: true,
    uniformType: "adult",
    extraFeeIDR: 0,
    hasScholarship: false,
    scholarshipType: null,
    scholarshipPercent: 0,
    paymentStatus: "UNPAID",
    notes: "Data contoh prototipe — Pendaftar baru pasca Grand Launching Allure Square"
  },
  {
    id: "seed-nasw-009",
    studentCode: "NASW-2026-009",
    fullName: "Larasati Kusuma Wardani",
    classSlug: "kelas-privat-tari",
    enrollmentDate: "2026-10-18",
    age: 14,
    schoolName: "SMP Negeri 2 Wonosobo",
    guardianName: "Bapak Bambang Hermawan",
    phone: "+6281234001009",
    address: "Kramatan, Wonosobo",
    includeRegistrationFee: true,
    includeMonthlySpp: true,
    uniformType: "adult",
    extraFeeIDR: 150000,
    hasScholarship: false,
    scholarshipType: null,
    scholarshipPercent: 0,
    paymentStatus: "PAID",
    notes: "Data contoh prototipe — Pendampingan intensif koreografi lomba solo"
  }
];

export function buildSeedStudents(): StudentRecord[] {
  const nowIso = "2026-11-15T06:30:00.000Z";
  return RAW_SEED.map((row) => {
    const billing = calculateStudentBilling({
      includeRegistrationFee: row.includeRegistrationFee,
      includeMonthlySpp: row.includeMonthlySpp,
      uniformType: row.uniformType,
      extraFeeIDR: row.extraFeeIDR,
      hasScholarship: row.hasScholarship,
      scholarshipPercent: row.scholarshipPercent,
      paymentStatus: row.paymentStatus,
      paidAmountIDR: row.paidAmountIDR
    });

    return {
      id: row.id,
      studentCode: row.studentCode,
      fullName: row.fullName,
      classSlug: row.classSlug,
      enrollmentDate: row.enrollmentDate,
      age: row.age,
      schoolName: row.schoolName,
      guardianName: row.guardianName,
      phone: row.phone,
      address: row.address,
      includeRegistrationFee: row.includeRegistrationFee,
      includeMonthlySpp: row.includeMonthlySpp,
      uniformType: row.uniformType,
      extraFeeIDR: row.extraFeeIDR,
      baseFeeIDR: billing.baseFeeIDR,
      hasScholarship: row.hasScholarship,
      scholarshipType: row.scholarshipType,
      scholarshipPercent: billing.scholarshipPercent,
      scholarshipDiscountIDR: billing.scholarshipDiscountIDR,
      totalDueIDR: billing.totalDueIDR,
      paymentStatus: billing.paymentStatus,
      paidAmountIDR: billing.paidAmountIDR,
      notes: row.notes,
      createdAt: nowIso,
      updatedAt: nowIso
    };
  });
}
