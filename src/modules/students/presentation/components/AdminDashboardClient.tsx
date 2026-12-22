"use client";

import { useEffect, useMemo, useState } from "react";
import type { DanceProgram } from "@/modules/programs";
import {
  calculateStudentBilling,
  formatIDR,
  summarizeStudents,
  type PaymentStatus,
  type StudentRecord
} from "@/modules/students/domain/entities/student";
import type { StudentInputPayload } from "@/modules/students/presentation/schemas/student-schema";
import { StudentFormModal } from "@/modules/students/presentation/components/StudentFormModal";

const STORAGE_KEY = "nasw_admin_students_v1";

interface AdminDashboardClientProps {
  readonly initialStudents: readonly StudentRecord[];
  readonly programs: readonly DanceProgram[];
}

type ActiveView = "table" | "cards";
type PaymentFilter = "ALL" | PaymentStatus;
type ScholarshipFilter = "ALL" | "SCHOLARSHIP" | "REGULAR";

const CLASS_ACCENT_STYLES: Record<string, { bar: string; badge: string; softBg: string }> = {
  "kelas-ngrayung": {
    bar: "bg-[#0E3A5D]",
    badge: "text-[#0E3A5D] bg-[#0E3A5D]/10",
    softBg: "bg-[#0E3A5D]"
  },
  "kelas-tawing": {
    bar: "bg-[#8B0000]",
    badge: "text-[#8B0000] bg-[#8B0000]/10",
    softBg: "bg-[#8B0000]"
  },
  "kelas-sindhet": {
    bar: "bg-[#B5891B]",
    badge: "text-[#8A650E] bg-[#D4AF37]/20",
    softBg: "bg-[#B5891B]"
  },
  "kelas-lumaksono": {
    bar: "bg-[#155E75]",
    badge: "text-[#155E75] bg-[#155E75]/10",
    softBg: "bg-[#155E75]"
  },
  "kelas-nikelwarti": {
    bar: "bg-[#0B2D4A]",
    badge: "text-[#0B2D4A] bg-[#0B2D4A]/10",
    softBg: "bg-[#0B2D4A]"
  },
  "kelas-privat-tari": {
    bar: "bg-[#6D28D9]",
    badge: "text-[#6D28D9] bg-[#6D28D9]/10",
    softBg: "bg-[#6D28D9]"
  }
};

function formatDateId(isoDate: string): string {
  const parts = isoDate.split("-");
  if (parts.length !== 3) return isoDate;
  const year = Number(parts[0]);
  const month = Number(parts[1]) - 1;
  const day = Number(parts[2]);
  const dt = new Date(year, month, day);
  if (Number.isNaN(dt.getTime())) return isoDate;
  return new Intl.DateTimeFormat("id-ID", {
    day: "numeric",
    month: "short",
    year: "numeric"
  }).format(dt);
}

function getInitials(name: string): string {
  const words = name.trim().split(/\s+/).filter(Boolean);
  if (words.length === 0) return "NS";
  if (words.length === 1) return (words[0] ?? "NS").slice(0, 2).toUpperCase();
  return `${words[0]?.[0] ?? ""}${words[1]?.[0] ?? ""}`.toUpperCase();
}

function toWaHref(phone: string): string {
  const digits = phone.replace(/\D/g, "");
  return `https://wa.me/${digits.startsWith("0") ? `62${digits.slice(1)}` : digits}`;
}

function getPaymentBadge(status: PaymentStatus): {
  label: string;
  className: string;
} {
  if (status === "PAID") {
    return {
      label: "Sudah Lunas",
      className: "bg-emerald-50 text-emerald-700 border-emerald-200"
    };
  }
  if (status === "PARTIAL") {
    return {
      label: "Cicilan / Sebagian",
      className: "bg-amber-50 text-amber-800 border-amber-200"
    };
  }
  return {
    label: "Belum Bayar",
    className: "bg-red-50 text-red-700 border-red-200"
  };
}

function studentToPayload(student: StudentRecord, nextStatus?: PaymentStatus): StudentInputPayload {
  const targetStatus = nextStatus ?? student.paymentStatus;
  return {
    fullName: student.fullName,
    classSlug: student.classSlug as StudentInputPayload["classSlug"],
    enrollmentDate: student.enrollmentDate,
    age: student.age,
    schoolName: student.schoolName ?? "",
    guardianName: student.guardianName ?? "",
    phone: student.phone,
    address: student.address ?? "",
    includeRegistrationFee: student.includeRegistrationFee,
    includeMonthlySpp: student.includeMonthlySpp,
    uniformType: student.uniformType,
    extraFeeIDR: student.extraFeeIDR,
    hasScholarship: student.hasScholarship,
    scholarshipType: student.scholarshipType ?? "",
    scholarshipPercent: student.scholarshipPercent,
    customDiscountIDR:
      student.hasScholarship && student.scholarshipPercent === 0
        ? student.scholarshipDiscountIDR
        : 0,
    paymentStatus: targetStatus,
    paidAmountIDR: targetStatus === "PARTIAL" ? student.paidAmountIDR : 0,
    notes: student.notes ?? ""
  };
}

export function AdminDashboardClient({
  initialStudents,
  programs
}: AdminDashboardClientProps) {
  const [students, setStudents] = useState<StudentRecord[]>([...initialStudents]);
  const [activeView, setActiveView] = useState<ActiveView>("table");
  const [searchQuery, setSearchQuery] = useState("");
  const [classFilter, setClassFilter] = useState<string>("ALL");
  const [paymentFilter, setPaymentFilter] = useState<PaymentFilter>("ALL");
  const [scholarshipFilter, setScholarshipFilter] = useState<ScholarshipFilter>("ALL");

  const [modalOpen, setModalOpen] = useState(false);
  const [editingStudent, setEditingStudent] = useState<StudentRecord | null>(null);
  const [defaultModalClass, setDefaultModalClass] = useState<string | undefined>(undefined);
  const [submitting, setSubmitting] = useState(false);
  const [serverError, setServerError] = useState<string | null>(null);
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  const programMap = useMemo(() => {
    const map = new Map<string, DanceProgram>();
    for (const p of programs) map.set(p.slug, p);
    return map;
  }, [programs]);

  // Hydrate browser backup if user previously added/edited records on ephemeral demo hosting
  useEffect(() => {
    try {
      const raw = window.localStorage.getItem(STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw) as unknown;
        if (Array.isArray(parsed) && parsed.length > 0) {
          setStudents(parsed as StudentRecord[]);
        }
      }
    } catch {
      // Ignore storage errors
    }

    // Handle hash / query shortcuts from navbar dropdown
    if (typeof window !== "undefined") {
      if (window.location.hash === "#kartu-kelas") {
        setActiveView("cards");
      }
      const params = new URLSearchParams(window.location.search);
      if (params.get("action") === "new") {
        setEditingStudent(null);
        setModalOpen(true);
      }
    }
  }, []);

  const persistLocalBackup = (nextList: StudentRecord[]) => {
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(nextList));
    } catch {
      // Ignore storage quota errors
    }
  };

  const showToast = (msg: string) => {
    setToastMessage(msg);
    window.setTimeout(() => {
      setToastMessage((curr) => (curr === msg ? null : curr));
    }, 3600);
  };

  const summary = useMemo(() => summarizeStudents(students), [students]);

  const filteredStudents = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return students.filter((s) => {
      if (classFilter !== "ALL" && s.classSlug !== classFilter) return false;
      if (paymentFilter !== "ALL" && s.paymentStatus !== paymentFilter) return false;
      if (scholarshipFilter === "SCHOLARSHIP" && !s.hasScholarship) return false;
      if (scholarshipFilter === "REGULAR" && s.hasScholarship) return false;
      if (!q) return true;
      const clsName = programMap.get(s.classSlug)?.name.toLowerCase() ?? "";
      return (
        s.fullName.toLowerCase().includes(q) ||
        s.studentCode.toLowerCase().includes(q) ||
        clsName.includes(q) ||
        (s.schoolName ?? "").toLowerCase().includes(q) ||
        (s.guardianName ?? "").toLowerCase().includes(q) ||
        s.phone.toLowerCase().includes(q)
      );
    });
  }, [students, searchQuery, classFilter, paymentFilter, scholarshipFilter, programMap]);

  const studentsByClass = useMemo(() => {
    return programs.map((program) => {
      const members = filteredStudents.filter((s) => s.classSlug === program.slug);
      const totalInClass = students.filter((s) => s.classSlug === program.slug).length;
      const paidInClass = members.filter((s) => s.paymentStatus === "PAID").length;
      const scholarshipInClass = members.filter((s) => s.hasScholarship).length;
      return {
        program,
        members,
        totalInClass,
        paidInClass,
        scholarshipInClass
      };
    });
  }, [programs, filteredStudents, students]);

  const openCreateModal = (preselectedClass?: string) => {
    setEditingStudent(null);
    setDefaultModalClass(preselectedClass);
    setServerError(null);
    setModalOpen(true);
  };

  const openEditModal = (student: StudentRecord) => {
    setEditingStudent(student);
    setDefaultModalClass(student.classSlug);
    setServerError(null);
    setModalOpen(true);
  };

  const handleSaveStudent = async (payload: StudentInputPayload) => {
    setSubmitting(true);
    setServerError(null);

    try {
      if (editingStudent) {
        const res = await fetch(`/api/students/${editingStudent.id}`, {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(payload)
        });
        const data = (await res.json()) as { student?: StudentRecord; error?: string };

        if (res.ok && data.student) {
          const updated = data.student;
          setStudents((prev) => {
            const next = prev.map((s) => (s.id === updated.id ? updated : s));
            persistLocalBackup(next);
            return next;
          });
          setModalOpen(false);
          showToast(`Data ${updated.fullName} berhasil diperbarui.`);
          return;
        }

        // Fallback update if server cold-started ephemeral storage on demo host
        if (res.status === 404) {
          const billing = calculateStudentBilling({
            includeRegistrationFee: payload.includeRegistrationFee,
            includeMonthlySpp: payload.includeMonthlySpp,
            uniformType: payload.uniformType,
            extraFeeIDR: payload.extraFeeIDR,
            hasScholarship: payload.hasScholarship,
            scholarshipPercent: payload.scholarshipPercent,
            customDiscountIDR: payload.customDiscountIDR,
            paymentStatus: payload.paymentStatus,
            paidAmountIDR: payload.paidAmountIDR
          });
          const localUpdated: StudentRecord = {
            ...editingStudent,
            ...payload,
            schoolName: payload.schoolName || null,
            guardianName: payload.guardianName || null,
            address: payload.address || null,
            scholarshipType: payload.hasScholarship ? payload.scholarshipType || "Beasiswa" : null,
            notes: payload.notes || null,
            baseFeeIDR: billing.baseFeeIDR,
            scholarshipPercent: billing.scholarshipPercent,
            scholarshipDiscountIDR: billing.scholarshipDiscountIDR,
            totalDueIDR: billing.totalDueIDR,
            paymentStatus: billing.paymentStatus,
            paidAmountIDR: billing.paidAmountIDR,
            updatedAt: new Date().toISOString()
          };
          setStudents((prev) => {
            const next = prev.map((s) => (s.id === localUpdated.id ? localUpdated : s));
            persistLocalBackup(next);
            return next;
          });
          setModalOpen(false);
          showToast(`Data ${localUpdated.fullName} diperbarui.`);
          return;
        }

        setServerError(data.error ?? "Gagal memperbarui data siswa.");
      } else {
        const res = await fetch("/api/students", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(payload)
        });
        const data = (await res.json()) as { student?: StudentRecord; error?: string };

        if (!res.ok || !data.student) {
          setServerError(data.error ?? "Gagal menyimpan data siswa baru.");
          return;
        }

        const created = data.student;
        setStudents((prev) => {
          const next = [created, ...prev];
          persistLocalBackup(next);
          return next;
        });
        setModalOpen(false);
        showToast(`${created.fullName} (${created.studentCode}) berhasil ditambahkan.`);
      }
    } catch {
      setServerError("Terjadi gangguan jaringan saat menyimpan data.");
    } finally {
      setSubmitting(false);
    }
  };

  const handleTogglePayment = async (student: StudentRecord) => {
    const nextStatus: PaymentStatus = student.paymentStatus === "PAID" ? "UNPAID" : "PAID";
    const payload = studentToPayload(student, nextStatus);

    // Optimistic UI update for crisp admin workflow
    const billing = calculateStudentBilling({
      includeRegistrationFee: student.includeRegistrationFee,
      includeMonthlySpp: student.includeMonthlySpp,
      uniformType: student.uniformType,
      extraFeeIDR: student.extraFeeIDR,
      hasScholarship: student.hasScholarship,
      scholarshipPercent: student.scholarshipPercent,
      customDiscountIDR:
        student.hasScholarship && student.scholarshipPercent === 0
          ? student.scholarshipDiscountIDR
          : 0,
      paymentStatus: nextStatus
    });

    const optimistic: StudentRecord = {
      ...student,
      paymentStatus: billing.paymentStatus,
      paidAmountIDR: billing.paidAmountIDR,
      updatedAt: new Date().toISOString()
    };

    setStudents((prev) => {
      const next = prev.map((s) => (s.id === student.id ? optimistic : s));
      persistLocalBackup(next);
      return next;
    });

    try {
      await fetch(`/api/students/${student.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload)
      });
      showToast(
        `${student.fullName} ditandai ${nextStatus === "PAID" ? "Sudah Lunas" : "Belum Bayar"}.`
      );
    } catch {
      // Keep local update consistent
    }
  };

  const handleDeleteStudent = async (student: StudentRecord) => {
    const confirmed = window.confirm(
      `Hapus data siswa "${student.fullName}" (${student.studentCode}) dari daftar?`
    );
    if (!confirmed) return;

    setStudents((prev) => {
      const next = prev.filter((s) => s.id !== student.id);
      persistLocalBackup(next);
      return next;
    });

    try {
      await fetch(`/api/students/${student.id}`, { method: "DELETE" });
      showToast(`Data ${student.fullName} berhasil dihapus.`);
    } catch {
      // Ignore network error on demo fallback
    }
  };

  const handleResetDemo = () => {
    window.localStorage.removeItem(STORAGE_KEY);
    setStudents([...initialStudents]);
    showToast("Data contoh awal telah dimuat ulang.");
  };

  return (
    <div className="w-full bg-white">
      {/* Toast Notification */}
      {toastMessage && (
        <div
          role="status"
          aria-live="polite"
          className="fixed bottom-6 right-6 z-[900] rounded-xl bg-[#0B2D4A] text-white px-5 py-3 text-sm font-semibold shadow-xl border border-[#D4AF37]/40"
        >
          {toastMessage}
        </div>
      )}

      {/* 1. Seamless Editorial Summary Metrics Strip (No heavy card boxes) */}
      <section className="w-full bg-white border-b border-slate-200 py-10">
        <div className="w-full max-w-[1280px] mx-auto px-6 lg:px-8">
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-y-8 lg:gap-y-0 lg:divide-x lg:divide-slate-200">
            <div className="pr-4 lg:pr-8">
              <p className="text-[11px] font-bold uppercase tracking-[0.18em] text-[#8B0000]">
                TOTAL SISWA TERDAFTAR
              </p>
              <p className="mt-2 text-3xl sm:text-4xl font-extrabold text-[#0E3A5D] tabular-nums">
                {summary.totalStudents}
                <span className="text-base font-bold text-slate-500 ml-1.5">siswa</span>
              </p>
              <p className="mt-1 text-xs text-slate-600">
                Tersebar di {programs.length} jenjang kelas resmi NASW
              </p>
            </div>

            <div className="pr-4 lg:px-8">
              <p className="text-[11px] font-bold uppercase tracking-[0.18em] text-emerald-700">
                STATUS PEMBAYARAN
              </p>
              <p className="mt-2 text-3xl sm:text-4xl font-extrabold text-emerald-700 tabular-nums">
                {summary.paidCount}
                <span className="text-base font-bold text-slate-500 ml-1.5">lunas</span>
              </p>
              <p className="mt-1 text-xs text-slate-600">
                {summary.partialCount} cicilan • {summary.unpaidCount} belum bayar
              </p>
            </div>

            <div className="pr-4 lg:px-8">
              <p className="text-[11px] font-bold uppercase tracking-[0.18em] text-[#B5891B]">
                PENERIMA BEASISWA
              </p>
              <p className="mt-2 text-3xl sm:text-4xl font-extrabold text-[#0E3A5D] tabular-nums">
                {summary.scholarshipCount}
                <span className="text-base font-bold text-slate-500 ml-1.5">siswa</span>
              </p>
              <p className="mt-1 text-xs text-slate-600">
                Total potongan {formatIDR(summary.totalScholarshipDiscountIDR)}
              </p>
            </div>

            <div className="lg:pl-8">
              <p className="text-[11px] font-bold uppercase tracking-[0.18em] text-[#0E3A5D]">
                TOTAL TAGIHAN &amp; TERBAYAR
              </p>
              <p className="mt-2 text-2xl sm:text-3xl font-extrabold text-[#0E3A5D] tabular-nums">
                {formatIDR(summary.totalCollectedIDR)}
              </p>
              <p className="mt-1 text-xs text-slate-600">
                Dari {formatIDR(summary.totalBilledIDR)} • Sisa{" "}
                <span className="font-bold text-[#8B0000]">
                  {formatIDR(summary.totalOutstandingIDR)}
                </span>
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* 2. Control Toolbar: View Switcher, Search, Filters & Primary Input CTA */}
      <section className="w-full bg-slate-50/80 border-b border-slate-200 py-6 sticky top-[76px] z-30 backdrop-blur-md">
        <div className="w-full max-w-[1280px] mx-auto px-6 lg:px-8 space-y-4">
          <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
            {/* View Tabs */}
            <div className="inline-flex items-center gap-2 bg-white p-1.5 rounded-full border border-slate-200 shadow-sm self-start">
              <button
                type="button"
                onClick={() => setActiveView("table")}
                className={`px-4 py-2 rounded-full text-xs sm:text-sm font-bold transition-colors ${
                  activeView === "table"
                    ? "bg-[#0E3A5D] text-white shadow-sm"
                    : "text-slate-700 hover:text-[#0E3A5D]"
                }`}
              >
                Tabel Pembayaran ({filteredStudents.length})
              </button>
              <button
                type="button"
                onClick={() => setActiveView("cards")}
                className={`px-4 py-2 rounded-full text-xs sm:text-sm font-bold transition-colors ${
                  activeView === "cards"
                    ? "bg-[#0E3A5D] text-white shadow-sm"
                    : "text-slate-700 hover:text-[#0E3A5D]"
                }`}
              >
                Kartu Siswa per Kelas
              </button>
            </div>

            {/* Right Actions */}
            <div className="flex flex-wrap items-center gap-3">
              <button
                type="button"
                onClick={handleResetDemo}
                className="text-xs font-semibold text-slate-500 hover:text-[#0E3A5D] underline underline-offset-4"
              >
                Muat Ulang Contoh
              </button>
              <button
                type="button"
                onClick={() => openCreateModal(classFilter !== "ALL" ? classFilter : undefined)}
                className="inline-flex items-center gap-2 rounded-full bg-[#0E3A5D] hover:bg-[#8B0000] text-white font-bold px-5 py-2.5 text-sm shadow-sm transition-colors"
              >
                <span aria-hidden="true">+</span>
                <span>Input Siswa Baru</span>
              </button>
            </div>
          </div>

          {/* Search & Filter Row */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-12 gap-3">
            <div className="lg:col-span-5">
              <input
                type="search"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Cari nama siswa, kode, sekolah, wali, atau nomor WA..."
                aria-label="Cari data siswa"
                className="w-full rounded-xl border border-slate-300 bg-white px-4 py-2.5 text-sm text-slate-900 focus:border-[#0E3A5D] focus:outline-none focus:ring-2 focus:ring-[#0E3A5D]/15"
              />
            </div>

            <div className="lg:col-span-3">
              <select
                aria-label="Filter berdasarkan kelas"
                value={classFilter}
                onChange={(e) => setClassFilter(e.target.value)}
                className="w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-800 focus:border-[#0E3A5D] focus:outline-none"
              >
                <option value="ALL">Semua Kelas ({students.length})</option>
                {programs.map((prog) => {
                  const count = students.filter((s) => s.classSlug === prog.slug).length;
                  return (
                    <option key={prog.slug} value={prog.slug}>
                      {prog.name} ({count})
                    </option>
                  );
                })}
              </select>
            </div>

            <div className="lg:col-span-2">
              <select
                aria-label="Filter status pembayaran"
                value={paymentFilter}
                onChange={(e) => setPaymentFilter(e.target.value as PaymentFilter)}
                className="w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-800 focus:border-[#0E3A5D] focus:outline-none"
              >
                <option value="ALL">Semua Payment</option>
                <option value="PAID">Sudah Lunas</option>
                <option value="PARTIAL">Cicilan / Sebagian</option>
                <option value="UNPAID">Belum Bayar</option>
              </select>
            </div>

            <div className="lg:col-span-2">
              <select
                aria-label="Filter beasiswa"
                value={scholarshipFilter}
                onChange={(e) => setScholarshipFilter(e.target.value as ScholarshipFilter)}
                className="w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-800 focus:border-[#0E3A5D] focus:outline-none"
              >
                <option value="ALL">Semua Beasiswa</option>
                <option value="SCHOLARSHIP">Dapat Beasiswa</option>
                <option value="REGULAR">Non Beasiswa</option>
              </select>
            </div>
          </div>
        </div>
      </section>

      {/* 3. MAIN CONTENT AREA */}
      {activeView === "table" ? (
        <section id="pembayaran" className="w-full py-12 bg-white">
          <div className="w-full max-w-[1280px] mx-auto px-6 lg:px-8 space-y-5">
            <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-2">
              <div>
                <p className="text-xs font-bold uppercase tracking-[0.18em] text-[#8B0000]">
                  REKAPITULASI SISWA &amp; KEUANGAN
                </p>
                <h2 className="mt-1 text-2xl font-bold text-slate-900">
                  Daftar Siswa, Tanggal Masuk, Payment &amp; Beasiswa
                </h2>
              </div>
              <p className="text-xs text-slate-500">
                Menampilkan {filteredStudents.length} dari {students.length} siswa (data awal
                merupakan contoh prototipe dan dapat diubah langsung).
              </p>
            </div>

            <div className="overflow-x-auto rounded-2xl border border-slate-200 shadow-sm">
              <table className="w-full text-left border-collapse text-sm min-w-[920px]">
                <thead>
                  <tr className="bg-slate-100 text-slate-800 border-b border-slate-200">
                    <th className="py-3.5 px-4 font-bold">Nama Siswa &amp; Kelas</th>
                    <th className="py-3.5 px-4 font-bold">Tanggal Masuk</th>
                    <th className="py-3.5 px-4 font-bold">Status Payment</th>
                    <th className="py-3.5 px-4 font-bold">Beasiswa</th>
                    <th className="py-3.5 px-4 font-bold text-right">Total Harus Dibayar</th>
                    <th className="py-3.5 px-4 font-bold text-right">Aksi</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 bg-white">
                  {filteredStudents.length === 0 ? (
                    <tr>
                      <td colSpan={6} className="py-12 px-6 text-center text-slate-500">
                        Tidak ada siswa yang sesuai dengan filter saat ini. Klik{" "}
                        <button
                          type="button"
                          onClick={() => openCreateModal()}
                          className="font-bold text-[#0E3A5D] underline"
                        >
                          Input Siswa Baru
                        </button>{" "}
                        untuk menambah data.
                      </td>
                    </tr>
                  ) : (
                    filteredStudents.map((student) => {
                      const prog = programMap.get(student.classSlug);
                      const payBadge = getPaymentBadge(student.paymentStatus);
                      const remaining = Math.max(0, student.totalDueIDR - student.paidAmountIDR);

                      return (
                        <tr key={student.id} className="hover:bg-slate-50/80 transition-colors">
                          <td className="py-4 px-4 align-top">
                            <div className="flex items-start gap-3">
                              <div
                                className={`w-9 h-9 rounded-full shrink-0 text-white text-xs font-extrabold flex items-center justify-center ${
                                  CLASS_ACCENT_STYLES[student.classSlug]?.softBg ?? "bg-[#0E3A5D]"
                                }`}
                              >
                                {getInitials(student.fullName)}
                              </div>
                              <div>
                                <p className="font-bold text-slate-900 leading-snug">
                                  {student.fullName}
                                </p>
                                <p className="text-xs text-slate-500 mt-0.5">
                                  {student.studentCode} •{" "}
                                  <span className="font-semibold text-[#0E3A5D]">
                                    {prog?.name ?? student.classSlug}
                                  </span>
                                </p>
                                {student.schoolName && (
                                  <p className="text-[11px] text-slate-500 mt-0.5">
                                    {student.schoolName}
                                  </p>
                                )}
                              </div>
                            </div>
                          </td>

                          <td className="py-4 px-4 align-top whitespace-nowrap">
                            <p className="font-semibold text-slate-800">
                              {formatDateId(student.enrollmentDate)}
                            </p>
                            {student.age !== null && (
                              <p className="text-xs text-slate-500 mt-0.5">Usia {student.age} th</p>
                            )}
                          </td>

                          <td className="py-4 px-4 align-top whitespace-nowrap">
                            <span
                              className={`inline-flex items-center px-2.5 py-1 rounded-full text-xs font-bold border ${payBadge.className}`}
                            >
                              {payBadge.label}
                            </span>
                            {student.paymentStatus === "PARTIAL" && (
                              <p className="text-[11px] text-amber-800 mt-1">
                                Masuk: {formatIDR(student.paidAmountIDR)}
                              </p>
                            )}
                          </td>

                          <td className="py-4 px-4 align-top">
                            {student.hasScholarship ? (
                              <div>
                                <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-bold bg-[#D4AF37]/20 text-[#8A650E]">
                                  Ya ({student.scholarshipPercent}%)
                                </span>
                                <p className="text-xs text-slate-700 mt-1">
                                  {student.scholarshipType ?? "Beasiswa"}
                                </p>
                                <p className="text-[11px] text-emerald-700 font-semibold">
                                  Potongan {formatIDR(student.scholarshipDiscountIDR)}
                                </p>
                              </div>
                            ) : (
                              <span className="text-xs text-slate-400 font-medium">
                                Tidak (Reguler)
                              </span>
                            )}
                          </td>

                          <td className="py-4 px-4 align-top text-right whitespace-nowrap">
                            {student.scholarshipDiscountIDR > 0 && (
                              <p className="text-xs text-slate-400 line-through tabular-nums">
                                {formatIDR(student.baseFeeIDR)}
                              </p>
                            )}
                            <p className="text-base font-extrabold text-[#0E3A5D] tabular-nums">
                              {formatIDR(student.totalDueIDR)}
                            </p>
                            {remaining > 0 && student.paymentStatus !== "PAID" && (
                              <p className="text-[11px] font-semibold text-[#8B0000] tabular-nums mt-0.5">
                                Sisa: {formatIDR(remaining)}
                              </p>
                            )}
                          </td>

                          <td className="py-4 px-4 align-top text-right whitespace-nowrap">
                            <div className="inline-flex items-center justify-end gap-1.5">
                              <button
                                type="button"
                                onClick={() => void handleTogglePayment(student)}
                                className={`px-3 py-1.5 rounded-lg text-xs font-bold border transition-colors ${
                                  student.paymentStatus === "PAID"
                                    ? "border-slate-300 text-slate-700 hover:bg-slate-100"
                                    : "border-emerald-600 bg-emerald-600 text-white hover:bg-emerald-700"
                                }`}
                              >
                                {student.paymentStatus === "PAID" ? "Set Belum" : "Tandai Lunas"}
                              </button>
                              <button
                                type="button"
                                onClick={() => openEditModal(student)}
                                className="px-2.5 py-1.5 rounded-lg text-xs font-semibold border border-slate-300 text-slate-700 hover:border-[#0E3A5D] hover:text-[#0E3A5D] transition-colors"
                              >
                                Edit
                              </button>
                              <button
                                type="button"
                                onClick={() => void handleDeleteStudent(student)}
                                className="px-2.5 py-1.5 rounded-lg text-xs font-semibold border border-red-200 text-red-700 hover:bg-red-50 transition-colors"
                              >
                                Hapus
                              </button>
                            </div>
                          </td>
                        </tr>
                      );
                    })
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </section>
      ) : (
        <section id="kartu-kelas" className="w-full py-12 bg-slate-50/50">
          <div className="w-full max-w-[1280px] mx-auto px-6 lg:px-8 space-y-12">
            {/* Quick Class Jump Pills */}
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => setClassFilter("ALL")}
                className={`px-3.5 py-1.5 rounded-full text-xs font-bold border transition-colors ${
                  classFilter === "ALL"
                    ? "bg-[#0E3A5D] text-white border-[#0E3A5D]"
                    : "bg-white text-slate-700 border-slate-300 hover:border-[#0E3A5D]"
                }`}
              >
                Semua Kelas ({students.length})
              </button>
              {programs.map((prog) => {
                const count = students.filter((s) => s.classSlug === prog.slug).length;
                const active = classFilter === prog.slug;
                return (
                  <button
                    key={prog.slug}
                    type="button"
                    onClick={() => setClassFilter(prog.slug)}
                    className={`px-3.5 py-1.5 rounded-full text-xs font-bold border transition-colors ${
                      active
                        ? "bg-[#0E3A5D] text-white border-[#0E3A5D]"
                        : "bg-white text-slate-700 border-slate-300 hover:border-[#0E3A5D]"
                    }`}
                  >
                    {prog.shortLabel} ({count})
                  </button>
                );
              })}
            </div>

            {/* Grouped Class Sections */}
            {studentsByClass
              .filter((group) => classFilter === "ALL" || group.program.slug === classFilter)
              .map(({ program, members, paidInClass, scholarshipInClass }) => {
                const accent = CLASS_ACCENT_STYLES[program.slug] ?? {
                  bar: "bg-[#0E3A5D]",
                  badge: "text-[#0E3A5D] bg-[#0E3A5D]/10",
                  softBg: "bg-[#0E3A5D]"
                };

                return (
                  <div key={program.slug} className="space-y-5">
                    {/* Class Header */}
                    <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 pb-4 border-b border-slate-200">
                      <div>
                        <div className="flex flex-wrap items-center gap-2.5">
                          <span
                            className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-[11px] font-bold uppercase tracking-wider ${accent.badge}`}
                          >
                            {program.level}
                          </span>
                          <span className="text-xs text-slate-500 font-medium">
                            {members.length} siswa • {paidInClass} lunas • {scholarshipInClass}{" "}
                            beasiswa
                          </span>
                        </div>
                        <h2 className="mt-1.5 text-2xl font-extrabold text-slate-900">
                          {program.name}
                        </h2>
                        <p className="text-xs sm:text-sm text-slate-600 mt-0.5">
                          {program.scheduleSummary}
                        </p>
                      </div>

                      <button
                        type="button"
                        onClick={() => openCreateModal(program.slug)}
                        className="self-start sm:self-auto inline-flex items-center gap-1.5 rounded-full border border-[#0E3A5D] text-[#0E3A5D] hover:bg-[#0E3A5D] hover:text-white px-4 py-2 text-xs font-bold transition-colors"
                      >
                        <span aria-hidden="true">+</span>
                        <span>Tambah ke {program.shortLabel}</span>
                      </button>
                    </div>

                    {/* Student Identity Cards Grid */}
                    {members.length === 0 ? (
                      <div className="rounded-xl border border-dashed border-slate-300 bg-white/70 py-8 px-6 text-center text-sm text-slate-500">
                        Belum ada siswa pada {program.name} untuk filter yang dipilih.
                      </div>
                    ) : (
                      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                        {members.map((student) => {
                          const payBadge = getPaymentBadge(student.paymentStatus);
                          const remaining = Math.max(
                            0,
                            student.totalDueIDR - student.paidAmountIDR
                          );

                          return (
                            <article
                              key={student.id}
                              className="rounded-2xl bg-white border border-slate-200 shadow-sm overflow-hidden flex flex-col justify-between"
                            >
                              <div>
                                {/* Top Class Accent Bar */}
                                <div className={`h-1.5 w-full ${accent.bar}`} />

                                <div className="p-5 space-y-4">
                                  {/* Card Header: Avatar + Name + Badges */}
                                  <div className="flex items-start justify-between gap-3">
                                    <div className="flex items-center gap-3 min-w-0">
                                      <div
                                        className={`w-11 h-11 rounded-full shrink-0 text-white font-extrabold text-sm flex items-center justify-center shadow-sm ${accent.softBg}`}
                                      >
                                        {getInitials(student.fullName)}
                                      </div>
                                      <div className="min-w-0">
                                        <h3 className="text-base font-extrabold text-slate-900 leading-snug truncate">
                                          {student.fullName}
                                        </h3>
                                        <p className="text-xs font-semibold text-slate-500">
                                          {student.studentCode}
                                        </p>
                                      </div>
                                    </div>

                                    <span
                                      className={`shrink-0 px-2.5 py-0.5 rounded-full text-[11px] font-bold border ${payBadge.className}`}
                                    >
                                      {payBadge.label}
                                    </span>
                                  </div>

                                  {/* Scholarship Banner if applicable */}
                                  {student.hasScholarship && (
                                    <div className="rounded-xl bg-amber-50 border border-amber-200 px-3 py-2 flex items-center justify-between gap-2 text-xs">
                                      <span className="font-bold text-amber-900">
                                        Beasiswa ({student.scholarshipPercent}%)
                                      </span>
                                      <span className="text-amber-800 truncate">
                                        {student.scholarshipType}
                                      </span>
                                    </div>
                                  )}

                                  {/* Student Identity Details */}
                                  <dl className="space-y-2 text-xs text-slate-600 pt-2 border-t border-slate-100">
                                    <div className="flex items-center justify-between gap-3">
                                      <dt className="text-slate-400 font-semibold">Kelas</dt>
                                      <dd className="font-bold text-[#0E3A5D] text-right">
                                        {program.name}
                                      </dd>
                                    </div>
                                    <div className="flex items-center justify-between gap-3">
                                      <dt className="text-slate-400 font-semibold">Tanggal Masuk</dt>
                                      <dd className="font-semibold text-slate-800 text-right">
                                        {formatDateId(student.enrollmentDate)}
                                      </dd>
                                    </div>
                                    {student.age !== null && (
                                      <div className="flex items-center justify-between gap-3">
                                        <dt className="text-slate-400 font-semibold">Usia</dt>
                                        <dd className="font-semibold text-slate-800 text-right">
                                          {student.age} tahun
                                        </dd>
                                      </div>
                                    )}
                                    <div className="flex items-center justify-between gap-3">
                                      <dt className="text-slate-400 font-semibold">
                                        Sekolah / Instansi
                                      </dt>
                                      <dd className="font-semibold text-slate-800 text-right truncate max-w-[180px]">
                                        {student.schoolName ?? "-"}
                                      </dd>
                                    </div>
                                    <div className="flex items-center justify-between gap-3">
                                      <dt className="text-slate-400 font-semibold">
                                        Orang Tua / Wali
                                      </dt>
                                      <dd className="font-semibold text-slate-800 text-right truncate max-w-[180px]">
                                        {student.guardianName ?? "Mandiri / Dewasa"}
                                      </dd>
                                    </div>
                                    <div className="flex items-center justify-between gap-3">
                                      <dt className="text-slate-400 font-semibold">WhatsApp</dt>
                                      <dd className="text-right">
                                        <a
                                          href={toWaHref(student.phone)}
                                          target="_blank"
                                          rel="noopener noreferrer"
                                          className="font-bold text-emerald-700 hover:underline"
                                        >
                                          {student.phone} ↗
                                        </a>
                                      </dd>
                                    </div>
                                    {student.address && (
                                      <div className="flex items-start justify-between gap-3">
                                        <dt className="text-slate-400 font-semibold shrink-0">
                                          Alamat
                                        </dt>
                                        <dd className="text-slate-700 text-right">
                                          {student.address}
                                        </dd>
                                      </div>
                                    )}
                                  </dl>

                                  {/* Billing Breakdown inside Card */}
                                  <div className="rounded-xl bg-slate-50 border border-slate-200/80 p-3 space-y-1">
                                    <div className="flex items-center justify-between text-[11px] text-slate-500">
                                      <span>Biaya Dasar</span>
                                      <span className="tabular-nums">
                                        {formatIDR(student.baseFeeIDR)}
                                      </span>
                                    </div>
                                    {student.scholarshipDiscountIDR > 0 && (
                                      <div className="flex items-center justify-between text-[11px] text-emerald-700 font-semibold">
                                        <span>Potongan Beasiswa</span>
                                        <span className="tabular-nums">
                                          - {formatIDR(student.scholarshipDiscountIDR)}
                                        </span>
                                      </div>
                                    )}
                                    <div className="pt-1.5 mt-1 border-t border-slate-200 flex items-baseline justify-between">
                                      <span className="text-xs font-bold text-slate-700">
                                        Total Harus Dibayar
                                      </span>
                                      <span className="text-base font-extrabold text-[#0E3A5D] tabular-nums">
                                        {formatIDR(student.totalDueIDR)}
                                      </span>
                                    </div>
                                    {remaining > 0 && student.paymentStatus !== "PAID" && (
                                      <p className="text-[11px] font-semibold text-[#8B0000] text-right">
                                        Sisa tagihan: {formatIDR(remaining)}
                                      </p>
                                    )}
                                  </div>
                                </div>
                              </div>

                              {/* Card Footer Actions */}
                              <div className="px-5 py-3 bg-slate-50 border-t border-slate-200 flex items-center justify-between gap-2">
                                <button
                                  type="button"
                                  onClick={() => void handleTogglePayment(student)}
                                  className={`px-3 py-1.5 rounded-lg text-xs font-bold border transition-colors ${
                                    student.paymentStatus === "PAID"
                                      ? "border-slate-300 bg-white text-slate-700 hover:bg-slate-100"
                                      : "border-emerald-600 bg-emerald-600 text-white hover:bg-emerald-700"
                                  }`}
                                >
                                  {student.paymentStatus === "PAID"
                                    ? "Ubah Belum Bayar"
                                    : "Tandai Lunas"}
                                </button>

                                <div className="flex items-center gap-1.5">
                                  <button
                                    type="button"
                                    onClick={() => openEditModal(student)}
                                    className="px-2.5 py-1.5 rounded-lg text-xs font-semibold border border-slate-300 bg-white text-slate-700 hover:border-[#0E3A5D] hover:text-[#0E3A5D] transition-colors"
                                  >
                                    Edit
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() => void handleDeleteStudent(student)}
                                    className="px-2.5 py-1.5 rounded-lg text-xs font-semibold border border-red-200 bg-white text-red-700 hover:bg-red-50 transition-colors"
                                  >
                                    Hapus
                                  </button>
                                </div>
                              </div>
                            </article>
                          );
                        })}
                      </div>
                    )}
                  </div>
                );
              })}
          </div>
        </section>
      )}

      {/* Input / Edit Student Modal */}
      <StudentFormModal
        open={modalOpen}
        programs={programs}
        initialStudent={editingStudent}
        defaultClassSlug={defaultModalClass}
        submitting={submitting}
        serverError={serverError}
        onClose={() => setModalOpen(false)}
        onSubmit={handleSaveStudent}
      />
    </div>
  );
}
