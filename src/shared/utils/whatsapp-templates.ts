import { SITE_CONFIG } from "@/config/site";
import { formatIDR, type StudentRecord } from "@/modules/students/domain/entities/student";

function toWaNumber(phone: string): string {
  const digits = phone.replace(/\D/g, "");
  return digits.startsWith("0") ? `62${digits.slice(1)}` : digits;
}

export function buildWaLink(phone: string, message: string): string {
  return `https://wa.me/${toWaNumber(phone)}?text=${encodeURIComponent(message)}`;
}

export function formatPeriodIndonesian(period: string): string {
  const [yStr, mStr] = period.split("-");
  const y = Number(yStr);
  const m = Number(mStr);
  if (!y || !m) return period;
  return new Intl.DateTimeFormat("id-ID", {
    month: "long",
    year: "numeric"
  }).format(new Date(y, m - 1, 1));
}

export function buildSppReminderWaLink(params: {
  readonly student: StudentRecord;
  readonly programName: string;
  readonly period: string;
  readonly remainingDueIDR: number;
  readonly isOverdue: boolean;
}): string {
  const periodLabel = formatPeriodIndonesian(params.period);
  const greeting = params.student.guardianName
    ? `Halo ${params.student.guardianName} (wali dari ${params.student.fullName})`
    : `Halo ${params.student.fullName}`;

  const statusLine = params.isOverdue
    ? `Kami informasikan bahwa iuran SPP bulan ${periodLabel} telah melewati batas tanggal 10 dan masih tercatat belum lunas.`
    : `Kami mengingatkan dengan hormat untuk pembayaran iuran SPP bulan ${periodLabel} (jatuh tempo tanggal 10 setiap bulan).`;

  const lines = [
    `${greeting}, salam budaya dari ${SITE_CONFIG.name}.`,
    "",
    statusLine,
    "",
    `• Kode Siswa : ${params.student.studentCode}`,
    `• Nama Siswa : ${params.student.fullName}`,
    `• Kelas      : ${params.programName}`,
    `• Periode    : SPP ${periodLabel}`,
    `• Tagihan    : ${formatIDR(params.remainingDueIDR)}`,
    "",
    `Pembayaran dapat dilakukan langsung saat latihan Sabtu di Training Center Don Bosco atau transfer ke rekening resmi ${SITE_CONFIG.paymentAccount.bankName} ${SITE_CONFIG.paymentAccount.accountNumber} a.n. ${SITE_CONFIG.paymentAccount.accountHolder}. Kirimkan bukti pembayaran ke nomor WhatsApp Bendahara (${SITE_CONFIG.contacts.admin2.name}): ${SITE_CONFIG.paymentAccount.confirmationPhoneDisplay}.`,
    "",
    "Terima kasih atas dukungan Bapak/Ibu. Meraih Prestasi, Budaya Lestari."
  ];

  return buildWaLink(params.student.phone, lines.join("\n"));
}

export function buildInitialBillReminderWaLink(params: {
  readonly student: StudentRecord;
  readonly programName: string;
}): string {
  const remaining = Math.max(0, params.student.totalDueIDR - params.student.paidAmountIDR);
  const greeting = params.student.guardianName
    ? `Halo ${params.student.guardianName} (wali dari ${params.student.fullName})`
    : `Halo ${params.student.fullName}`;

  const lines = [
    `${greeting}, salam budaya dari ${SITE_CONFIG.name}.`,
    "",
    "Berikut rincian tagihan administrasi pendaftaran & perlengkapan siswa:",
    `• Kode Siswa   : ${params.student.studentCode}`,
    `• Nama Siswa   : ${params.student.fullName}`,
    `• Kelas        : ${params.programName}`,
    `• Total Tagihan: ${formatIDR(params.student.totalDueIDR)}`,
    ...(params.student.paidAmountIDR > 0
      ? [`• Sudah Masuk  : ${formatIDR(params.student.paidAmountIDR)}`]
      : []),
    `• Sisa Tagihan : ${formatIDR(remaining)}`,
    "",
    `Pembayaran dapat ditransfer ke rekening resmi ${SITE_CONFIG.paymentAccount.bankName} ${SITE_CONFIG.paymentAccount.accountNumber} a.n. ${SITE_CONFIG.paymentAccount.accountHolder}, lalu kirimkan bukti pembayaran ke nomor WhatsApp Bendahara (${SITE_CONFIG.contacts.admin2.name}): ${SITE_CONFIG.paymentAccount.confirmationPhoneDisplay} (atau tunai saat latihan Sabtu di Don Bosco Wonosobo).`,
    "",
    "Terima kasih atas kerja samanya."
  ];

  return buildWaLink(params.student.phone, lines.join("\n"));
}

export function buildPaymentReceiptWaLink(params: {
  readonly phone: string;
  readonly guardianName: string | null;
  readonly studentName: string;
  readonly studentCode: string;
  readonly programName: string;
  readonly receiptNo: string;
  readonly itemLabel: string;
  readonly amountPaidIDR: number;
  readonly statusLabel: string;
  readonly recordedBy: string;
}): string {
  const greeting = params.guardianName
    ? `Halo ${params.guardianName}`
    : `Halo ${params.studentName}`;

  const lines = [
    `${greeting}, terima kasih! Berikut bukti tanda terima pembayaran resmi ${SITE_CONFIG.name}:`,
    "",
    `• No. Kuitansi : ${params.receiptNo}`,
    `• Nama Siswa   : ${params.studentName} (${params.studentCode})`,
    `• Kelas        : ${params.programName}`,
    `• Pembayaran   : ${params.itemLabel}`,
    `• Nominal      : ${formatIDR(params.amountPaidIDR)}`,
    `• Status       : ${params.statusLabel}`,
    `• Pencatat     : ${params.recordedBy}`,
    "",
    "Mohon simpan pesan ini sebagai bukti pembayaran resmi sanggar. Meraih Prestasi, Budaya Lestari."
  ];

  return buildWaLink(params.phone, lines.join("\n"));
}
