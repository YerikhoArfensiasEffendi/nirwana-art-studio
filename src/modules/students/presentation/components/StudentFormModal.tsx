"use client";

import { useEffect, useMemo, useState, type FormEvent } from "react";
import type { DanceProgram } from "@/modules/programs";
import {
  isValidIndonesianPhone,
  normalizeIndonesianPhone
} from "@/modules/registration/domain/value-objects/phone";
import {
  calculateStudentBilling,
  formatIDR,
  OFFICIAL_FEES_IDR,
  type PaymentStatus,
  type StudentRecord,
  type UniformType
} from "@/modules/students/domain/entities/student";
import type { StudentInputPayload } from "@/modules/students/presentation/schemas/student-schema";

interface StudentFormModalProps {
  readonly open: boolean;
  readonly programs: readonly DanceProgram[];
  readonly initialStudent: StudentRecord | null;
  readonly defaultClassSlug?: string;
  readonly submitting: boolean;
  readonly serverError: string | null;
  readonly onClose: () => void;
  readonly onSubmit: (payload: StudentInputPayload) => Promise<void>;
}

function getTodayIso(): string {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, "0");
  const d = String(now.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

export function StudentFormModal({
  open,
  programs,
  initialStudent,
  defaultClassSlug,
  submitting,
  serverError,
  onClose,
  onSubmit
}: StudentFormModalProps) {
  const [fullName, setFullName] = useState("");
  const [classSlug, setClassSlug] = useState<StudentInputPayload["classSlug"]>("kelas-ngrayung");
  const [enrollmentDate, setEnrollmentDate] = useState(getTodayIso());
  const [age, setAge] = useState<string>("");
  const [schoolName, setSchoolName] = useState("");
  const [guardianName, setGuardianName] = useState("");
  const [phone, setPhone] = useState("");
  const [address, setAddress] = useState("");
  const [includeRegistrationFee, setIncludeRegistrationFee] = useState(true);
  const [includeMonthlySpp, setIncludeMonthlySpp] = useState(true);
  const [uniformType, setUniformType] = useState<UniformType>("child");
  const [extraFeeIDR, setExtraFeeIDR] = useState<string>("0");
  const [hasScholarship, setHasScholarship] = useState(false);
  const [scholarshipType, setScholarshipType] = useState("");
  const [scholarshipPercent, setScholarshipPercent] = useState<number>(50);
  const [customDiscountIDR, setCustomDiscountIDR] = useState<string>("0");
  const [paymentStatus, setPaymentStatus] = useState<PaymentStatus>("UNPAID");
  const [paidAmountIDR, setPaidAmountIDR] = useState<string>("0");
  const [notes, setNotes] = useState("");
  const [localError, setLocalError] = useState<string | null>(null);

  useEffect(() => {
    if (!open) return;
    setLocalError(null);

    if (initialStudent) {
      setFullName(initialStudent.fullName);
      setClassSlug(initialStudent.classSlug as StudentInputPayload["classSlug"]);
      setEnrollmentDate(initialStudent.enrollmentDate);
      setAge(initialStudent.age !== null ? String(initialStudent.age) : "");
      setSchoolName(initialStudent.schoolName ?? "");
      setGuardianName(initialStudent.guardianName ?? "");
      setPhone(initialStudent.phone);
      setAddress(initialStudent.address ?? "");
      setIncludeRegistrationFee(initialStudent.includeRegistrationFee);
      setIncludeMonthlySpp(initialStudent.includeMonthlySpp);
      setUniformType(initialStudent.uniformType);
      setExtraFeeIDR(String(initialStudent.extraFeeIDR));
      setHasScholarship(initialStudent.hasScholarship);
      setScholarshipType(initialStudent.scholarshipType ?? "");

      // Preserve exact custom nominal discount if it doesn't match exact percentage calculation
      const percentDiscount = Math.round(
        (initialStudent.baseFeeIDR * initialStudent.scholarshipPercent) / 100
      );
      const isCustomNominal =
        initialStudent.hasScholarship &&
        initialStudent.scholarshipDiscountIDR > 0 &&
        (initialStudent.scholarshipPercent === 0 ||
          percentDiscount !== initialStudent.scholarshipDiscountIDR);

      setScholarshipPercent(isCustomNominal ? 0 : initialStudent.scholarshipPercent);
      setCustomDiscountIDR(
        isCustomNominal ? String(initialStudent.scholarshipDiscountIDR) : "0"
      );
      setPaymentStatus(initialStudent.paymentStatus);
      setPaidAmountIDR(String(initialStudent.paidAmountIDR));
      setNotes(initialStudent.notes ?? "");
    } else {
      const targetClass = (defaultClassSlug ||
        programs[0]?.slug ||
        "kelas-ngrayung") as StudentInputPayload["classSlug"];
      setFullName("");
      setClassSlug(targetClass);
      setEnrollmentDate(getTodayIso());
      setAge("");
      setSchoolName("");
      setGuardianName("");
      setPhone("");
      setAddress("");
      setIncludeRegistrationFee(true);
      setIncludeMonthlySpp(true);
      setUniformType(
        targetClass === "kelas-nikelwarti" || targetClass === "kelas-privat-tari"
          ? "adult"
          : "child"
      );
      setExtraFeeIDR("0");
      setHasScholarship(false);
      setScholarshipType("");
      setScholarshipPercent(50);
      setCustomDiscountIDR("0");
      setPaymentStatus("UNPAID");
      setPaidAmountIDR("0");
      setNotes("");
    }
  }, [open, initialStudent, defaultClassSlug, programs]);

  useEffect(() => {
    if (!open) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [open, onClose]);

  const billing = useMemo(() => {
    return calculateStudentBilling({
      includeRegistrationFee,
      includeMonthlySpp,
      uniformType,
      extraFeeIDR: Number(extraFeeIDR) || 0,
      hasScholarship,
      scholarshipPercent,
      customDiscountIDR: Number(customDiscountIDR) || 0,
      paymentStatus,
      paidAmountIDR: Number(paidAmountIDR) || 0
    });
  }, [
    includeRegistrationFee,
    includeMonthlySpp,
    uniformType,
    extraFeeIDR,
    hasScholarship,
    scholarshipPercent,
    customDiscountIDR,
    paymentStatus,
    paidAmountIDR
  ]);

  if (!open) return null;

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setLocalError(null);

    if (fullName.trim().length < 2) {
      setLocalError("Nama lengkap siswa minimal 2 karakter.");
      return;
    }
    if (!isValidIndonesianPhone(normalizeIndonesianPhone(phone))) {
      setLocalError(
        "Nomor WhatsApp tidak valid. Gunakan format Indonesia, contoh: 0812xxxx atau +62812xxxx."
      );
      return;
    }
    if (hasScholarship && !scholarshipType.trim()) {
      setLocalError("Isi keterangan jenis beasiswa (mis. Beasiswa Prestasi 50%).");
      return;
    }
    if (hasScholarship && scholarshipPercent <= 0 && (Number(customDiscountIDR) || 0) <= 0) {
      setLocalError("Tentukan persentase atau nominal potongan beasiswa.");
      return;
    }
    if (paymentStatus === "PARTIAL" && (Number(paidAmountIDR) || 0) <= 0) {
      setLocalError("Isi nominal yang sudah dibayar untuk status cicilan.");
      return;
    }

    await onSubmit({
      fullName: fullName.trim(),
      classSlug,
      enrollmentDate,
      age: age.trim() ? Number(age) : null,
      schoolName: schoolName.trim(),
      guardianName: guardianName.trim(),
      phone: phone.trim(),
      address: address.trim(),
      includeRegistrationFee,
      includeMonthlySpp,
      uniformType,
      extraFeeIDR: Math.max(0, Number(extraFeeIDR) || 0),
      hasScholarship,
      scholarshipType: hasScholarship ? scholarshipType.trim() : "",
      scholarshipPercent: hasScholarship ? scholarshipPercent : 0,
      customDiscountIDR: hasScholarship ? Math.max(0, Number(customDiscountIDR) || 0) : 0,
      paymentStatus,
      paidAmountIDR: paymentStatus === "PARTIAL" ? Math.max(0, Number(paidAmountIDR) || 0) : 0,
      notes: notes.trim()
    });
  };

  const displayError = localError ?? serverError;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="student-modal-title"
      className="fixed inset-0 z-[1000] flex items-center justify-center bg-slate-950/65 backdrop-blur-sm p-4 sm:p-6 overflow-y-auto print:hidden"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="relative w-full max-w-2xl max-h-[90vh] overflow-y-auto rounded-2xl bg-white shadow-2xl border border-slate-200">
        {/* Sticky Header */}
        <div
          className="sticky top-0 z-10 flex items-center justify-between gap-4 text-white px-6 py-4"
          style={{
            background: "linear-gradient(125deg, #560812 0%, #7F101D 100%)"
          }}
        >
          <div>
            <p className="text-[11px] font-bold uppercase tracking-[0.2em] text-[#F5C542]">
              DASHBOARD ADMIN SISWA
            </p>
            <h2 id="student-modal-title" className="text-lg sm:text-xl font-bold mt-0.5">
              {initialStudent ? `Edit Data: ${initialStudent.fullName}` : "Input Siswa Baru"}
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Tutup form siswa"
            className="w-9 h-9 rounded-full bg-white/15 hover:bg-white/25 text-white flex items-center justify-center transition-colors"
          >
            ✕
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-6 space-y-6">
          {displayError && (
            <div
              role="alert"
              className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm font-medium text-red-800"
            >
              {displayError}
            </div>
          )}

          {/* 1. Identitas Siswa */}
          <div className="space-y-4">
            <h3 className="text-xs font-bold uppercase tracking-[0.18em] text-[#8B0000] border-b border-slate-200 pb-2">
              1. Identitas &amp; Penempatan Kelas
            </h3>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="sm:col-span-2">
                <label htmlFor="student-fullName" className="block text-xs font-bold text-slate-700 mb-1.5">
                  Nama Lengkap Siswa <span className="text-[#8B0000]">*</span>
                </label>
                <input
                  id="student-fullName"
                  name="fullName"
                  type="text"
                  required
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  placeholder="Contoh: Alya Kinanti Putri"
                  className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm text-slate-900 focus:border-[#0E3A5D] focus:outline-none focus:ring-2 focus:ring-[#0E3A5D]/20"
                />
              </div>

              <div>
                <label htmlFor="student-classSlug" className="block text-xs font-bold text-slate-700 mb-1.5">
                  Kelas Resmi <span className="text-[#8B0000]">*</span>
                </label>
                <select
                  id="student-classSlug"
                  name="classSlug"
                  value={classSlug}
                  onChange={(e) =>
                    setClassSlug(e.target.value as StudentInputPayload["classSlug"])
                  }
                  className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm text-slate-900 bg-white focus:border-[#0E3A5D] focus:outline-none focus:ring-2 focus:ring-[#0E3A5D]/20"
                >
                  {programs.map((prog) => (
                    <option key={prog.slug} value={prog.slug}>
                      {prog.name} ({prog.level})
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label htmlFor="student-enrollmentDate" className="block text-xs font-bold text-slate-700 mb-1.5">
                  Tanggal Masuk Siswa <span className="text-[#8B0000]">*</span>
                </label>
                <input
                  id="student-enrollmentDate"
                  name="enrollmentDate"
                  type="date"
                  required
                  value={enrollmentDate}
                  onChange={(e) => setEnrollmentDate(e.target.value)}
                  className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm text-slate-900 focus:border-[#0E3A5D] focus:outline-none focus:ring-2 focus:ring-[#0E3A5D]/20"
                />
              </div>

              <div>
                <label htmlFor="student-age" className="block text-xs font-bold text-slate-700 mb-1.5">
                  Usia (Tahun)
                </label>
                <input
                  id="student-age"
                  name="age"
                  type="number"
                  min={3}
                  max={80}
                  value={age}
                  onChange={(e) => setAge(e.target.value)}
                  placeholder="Contoh: 10"
                  className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm text-slate-900 focus:border-[#0E3A5D] focus:outline-none focus:ring-2 focus:ring-[#0E3A5D]/20"
                />
              </div>

              <div>
                <label htmlFor="student-phone" className="block text-xs font-bold text-slate-700 mb-1.5">
                  Nomor WhatsApp <span className="text-[#8B0000]">*</span>
                </label>
                <input
                  id="student-phone"
                  name="phone"
                  type="tel"
                  required
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  placeholder="0812-xxxx-xxxx"
                  className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm text-slate-900 focus:border-[#0E3A5D] focus:outline-none focus:ring-2 focus:ring-[#0E3A5D]/20"
                />
              </div>

              <div>
                <label htmlFor="student-schoolName" className="block text-xs font-bold text-slate-700 mb-1.5">
                  Asal Sekolah / Instansi
                </label>
                <input
                  id="student-schoolName"
                  name="schoolName"
                  type="text"
                  value={schoolName}
                  onChange={(e) => setSchoolName(e.target.value)}
                  placeholder="Contoh: SD Negeri 1 Wonosobo"
                  className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm text-slate-900 focus:border-[#0E3A5D] focus:outline-none focus:ring-2 focus:ring-[#0E3A5D]/20"
                />
              </div>

              <div>
                <label htmlFor="student-guardianName" className="block text-xs font-bold text-slate-700 mb-1.5">
                  Nama Orang Tua / Wali
                </label>
                <input
                  id="student-guardianName"
                  name="guardianName"
                  type="text"
                  value={guardianName}
                  onChange={(e) => setGuardianName(e.target.value)}
                  placeholder="Contoh: Ibu Rina Wahyuni"
                  className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm text-slate-900 focus:border-[#0E3A5D] focus:outline-none focus:ring-2 focus:ring-[#0E3A5D]/20"
                />
              </div>

              <div className="sm:col-span-2">
                <label htmlFor="student-address" className="block text-xs font-bold text-slate-700 mb-1.5">
                  Alamat Singkat
                </label>
                <input
                  id="student-address"
                  name="address"
                  type="text"
                  value={address}
                  onChange={(e) => setAddress(e.target.value)}
                  placeholder="Contoh: Wonosobo Barat, Kab. Wonosobo"
                  className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm text-slate-900 focus:border-[#0E3A5D] focus:outline-none focus:ring-2 focus:ring-[#0E3A5D]/20"
                />
              </div>
            </div>
          </div>

          {/* 2. Komponen Biaya, Beasiswa & Status Pembayaran */}
          <div className="space-y-4">
            <h3 className="text-xs font-bold uppercase tracking-[0.18em] text-[#7F101D] border-b border-slate-200 pb-2">
              2. Tagihan, Beasiswa &amp; Status Pembayaran
            </h3>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <label className="flex items-center gap-2.5 rounded-xl border border-slate-200 px-3.5 py-2.5 cursor-pointer hover:bg-slate-50">
                <input
                  id="student-includeRegistrationFee"
                  name="includeRegistrationFee"
                  type="checkbox"
                  checked={includeRegistrationFee}
                  onChange={(e) => setIncludeRegistrationFee(e.target.checked)}
                  className="w-4 h-4 accent-[#0E3A5D]"
                />
                <span className="text-xs sm:text-sm text-slate-800">
                  Biaya Pendaftaran (<strong>{formatIDR(OFFICIAL_FEES_IDR.registration)}</strong>)
                </span>
              </label>

              <label className="flex items-center gap-2.5 rounded-xl border border-slate-200 px-3.5 py-2.5 cursor-pointer hover:bg-slate-50">
                <input
                  id="student-includeMonthlySpp"
                  name="includeMonthlySpp"
                  type="checkbox"
                  checked={includeMonthlySpp}
                  onChange={(e) => setIncludeMonthlySpp(e.target.checked)}
                  className="w-4 h-4 accent-[#0E3A5D]"
                />
                <span className="text-xs sm:text-sm text-slate-800">
                  SPP Bulanan (<strong>{formatIDR(OFFICIAL_FEES_IDR.monthlySpp)}</strong>)
                </span>
              </label>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label htmlFor="student-uniformType" className="block text-xs font-bold text-slate-700 mb-1.5">
                  Kaos Seragam Latihan
                </label>
                <select
                  id="student-uniformType"
                  name="uniformType"
                  value={uniformType}
                  onChange={(e) => setUniformType(e.target.value as UniformType)}
                  className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm text-slate-900 bg-white focus:border-[#0E3A5D] focus:outline-none"
                >
                  <option value="none">Belum / Tidak Ambil Seragam (Rp 0)</option>
                  <option value="child">Seragam Anak (Rp 80.000)</option>
                  <option value="adult">Seragam Dewasa (Rp 100.000)</option>
                </select>
              </div>

              <div>
                <label htmlFor="student-extraFeeIDR" className="block text-xs font-bold text-slate-700 mb-1.5">
                  Biaya Tambahan (Opsional, Rp)
                </label>
                <input
                  id="student-extraFeeIDR"
                  name="extraFeeIDR"
                  type="number"
                  min={0}
                  step={1}
                  value={extraFeeIDR}
                  onChange={(e) => setExtraFeeIDR(e.target.value)}
                  className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm text-slate-900 focus:border-[#0E3A5D] focus:outline-none"
                />
              </div>
            </div>

            {/* Beasiswa Toggle & Detail */}
            <div className="rounded-xl border border-amber-200 bg-amber-50/60 p-4 space-y-3">
              <label className="flex items-center justify-between gap-3 cursor-pointer">
                <div>
                  <span className="text-sm font-bold text-slate-900">
                    Siswa Penerima Beasiswa / Keringanan?
                  </span>
                  <p className="text-xs text-slate-600 mt-0.5">
                    Aktifkan bila siswa mendapatkan potongan atau beasiswa penuh dari sanggar.
                  </p>
                </div>
                <input
                  id="student-hasScholarship"
                  name="hasScholarship"
                  type="checkbox"
                  checked={hasScholarship}
                  onChange={(e) => setHasScholarship(e.target.checked)}
                  className="w-5 h-5 accent-[#8B0000] shrink-0"
                />
              </label>

              {hasScholarship && (
                <div className="pt-3 border-t border-amber-200/80 space-y-3">
                  <div>
                    <label htmlFor="student-scholarshipType" className="block text-xs font-bold text-slate-700 mb-1.5">
                      Jenis / Keterangan Beasiswa <span className="text-[#8B0000]">*</span>
                    </label>
                    <input
                      id="student-scholarshipType"
                      name="scholarshipType"
                      type="text"
                      value={scholarshipType}
                      onChange={(e) => setScholarshipType(e.target.value)}
                      placeholder="Contoh: Beasiswa Prestasi 50% / Beasiswa Penuh Binaan"
                      className="w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2 text-sm text-slate-900 focus:border-[#0E3A5D] focus:outline-none"
                    />
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                      <label className="block text-xs font-bold text-slate-700 mb-1.5">
                        Persentase Potongan ({scholarshipPercent}%)
                      </label>
                      <div className="flex flex-wrap gap-1.5">
                        {[25, 50, 75, 100].map((pct) => (
                          <button
                            key={pct}
                            type="button"
                            onClick={() => {
                              setScholarshipPercent(pct);
                              setCustomDiscountIDR("0");
                            }}
                            className={`px-3 py-1.5 rounded-lg text-xs font-bold border transition-colors ${
                              scholarshipPercent === pct && Number(customDiscountIDR) === 0
                                ? "bg-[#7F101D] text-white border-[#7F101D]"
                                : "bg-white text-slate-700 border-slate-300 hover:border-[#7F101D]"
                            }`}
                          >
                            {pct}%
                          </button>
                        ))}
                      </div>
                    </div>

                    <div>
                      <label htmlFor="student-customDiscountIDR" className="block text-xs font-bold text-slate-700 mb-1.5">
                        Atau Nominal Potongan Manual (Rp)
                      </label>
                      <input
                        id="student-customDiscountIDR"
                        name="customDiscountIDR"
                        type="number"
                        min={0}
                        step={1}
                        value={customDiscountIDR}
                        onChange={(e) => {
                          setCustomDiscountIDR(e.target.value);
                          if (Number(e.target.value) > 0) {
                            setScholarshipPercent(0);
                          }
                        }}
                        placeholder="0"
                        className="w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2 text-sm text-slate-900 focus:border-[#0E3A5D] focus:outline-none"
                      />
                    </div>
                  </div>
                </div>
              )}
            </div>

            {/* Status Pembayaran */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label htmlFor="student-paymentStatus" className="block text-xs font-bold text-slate-700 mb-1.5">
                  Status Pembayaran (Payment)
                </label>
                <select
                  id="student-paymentStatus"
                  name="paymentStatus"
                  value={paymentStatus}
                  onChange={(e) => setPaymentStatus(e.target.value as PaymentStatus)}
                  className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm text-slate-900 bg-white focus:border-[#0E3A5D] focus:outline-none"
                >
                  <option value="UNPAID">Belum Bayar</option>
                  <option value="PARTIAL">Cicilan / Bayar Sebagian</option>
                  <option value="PAID">Sudah Bayar (Lunas)</option>
                </select>
              </div>

              {paymentStatus === "PARTIAL" && (
                <div>
                  <label htmlFor="student-paidAmountIDR" className="block text-xs font-bold text-slate-700 mb-1.5">
                    Nominal Sudah Dibayar (Rp)
                  </label>
                  <input
                    id="student-paidAmountIDR"
                    name="paidAmountIDR"
                    type="number"
                    min={0}
                    max={billing.totalDueIDR}
                    step={1}
                    value={paidAmountIDR}
                    onChange={(e) => setPaidAmountIDR(e.target.value)}
                    className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm text-slate-900 focus:border-[#0E3A5D] focus:outline-none"
                  />
                </div>
              )}
            </div>

            <div>
              <label htmlFor="student-notes" className="block text-xs font-bold text-slate-700 mb-1.5">
                Catatan Admin (Opsional)
              </label>
              <input
                id="student-notes"
                name="notes"
                type="text"
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                placeholder="Contoh: Ukuran seragam M, atau jadwal pembayaran berikutnya"
                className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm text-slate-900 focus:border-[#0E3A5D] focus:outline-none"
              />
            </div>

            {/* Live Calculation Banner */}
            <div
              className="rounded-xl text-white p-4 sm:p-5 space-y-2"
              style={{
                background: "linear-gradient(125deg, #4D0610 0%, #7F101D 100%)"
              }}
            >
              <div className="flex items-center justify-between text-xs text-slate-300">
                <span>Biaya Dasar (Pendaftaran + SPP + Seragam + Tambahan)</span>
                <span className="font-semibold tabular-nums">{formatIDR(billing.baseFeeIDR)}</span>
              </div>
              {billing.scholarshipDiscountIDR > 0 && (
                <div className="flex items-center justify-between text-xs text-[#F5C542]">
                  <span>Potongan Beasiswa ({billing.scholarshipPercent}%)</span>
                  <span className="font-semibold tabular-nums">
                    - {formatIDR(billing.scholarshipDiscountIDR)}
                  </span>
                </div>
              )}
              <div className="pt-2 border-t border-white/15 flex items-baseline justify-between gap-4">
                <div>
                  <p className="text-[11px] uppercase tracking-wider text-slate-300 font-bold">
                    Total Harus Dibayar Siswa
                  </p>
                  {billing.paymentStatus === "PARTIAL" && (
                    <p className="text-xs text-amber-300 mt-0.5">
                      Sudah dibayar {formatIDR(billing.paidAmountIDR)} • Sisa{" "}
                      {formatIDR(billing.remainingDueIDR)}
                    </p>
                  )}
                </div>
                <p className="text-2xl font-extrabold tabular-nums text-[#F5C542]">
                  {formatIDR(billing.totalDueIDR)}
                </p>
              </div>
            </div>
          </div>

          {/* Actions */}
          <div className="flex flex-wrap items-center justify-end gap-3 pt-2 border-t border-slate-200">
            <button
              type="button"
              onClick={onClose}
              className="rounded-full border border-slate-300 px-5 py-2.5 text-sm font-semibold text-slate-700 hover:bg-slate-100 transition-colors"
            >
              Batal
            </button>
            <button
              type="submit"
              disabled={submitting}
              className="rounded-full bg-[#7F101D] hover:bg-[#5E0A14] disabled:opacity-60 text-white font-bold px-6 py-2.5 text-sm transition-colors shadow-sm"
            >
              {submitting
                ? "Menyimpan..."
                : initialStudent
                  ? "Simpan Perubahan"
                  : "Simpan Siswa Baru"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
