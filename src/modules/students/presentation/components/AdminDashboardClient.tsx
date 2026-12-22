"use client";

import { useRouter } from "next/navigation";
import { useEffect, useMemo, useState } from "react";
import { SITE_CONFIG } from "@/config/site";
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
  readonly username: string;
  readonly initialStudents: readonly StudentRecord[];
  readonly programs: readonly DanceProgram[];
}

type NavSection = "dashboard" | "students" | "cards" | "scholarship" | "unpaid";
type PaymentFilter = "ALL" | PaymentStatus;
type ScholarshipFilter = "ALL" | "SCHOLARSHIP" | "REGULAR";

const CLASS_DOT_COLORS: Record<string, string> = {
  "kelas-ngrayung": "bg-[#0E3A5D]",
  "kelas-tawing": "bg-[#8B0000]",
  "kelas-sindhet": "bg-[#C5961C]",
  "kelas-lumaksono": "bg-[#155E75]",
  "kelas-nikelwarti": "bg-[#1E2638]",
  "kelas-privat-tari": "bg-[#5B21B6]"
};

function formatDateId(isoDate: string): string {
  const parts = isoDate.split("-");
  if (parts.length !== 3) return isoDate;
  const dt = new Date(Number(parts[0]), Number(parts[1]) - 1, Number(parts[2]));
  if (Number.isNaN(dt.getTime())) return isoDate;
  return new Intl.DateTimeFormat("id-ID", {
    day: "2-digit",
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

function getPaymentBadge(status: PaymentStatus): { label: string; className: string } {
  if (status === "PAID") {
    return { label: "Lunas", className: "bg-emerald-50 text-emerald-700 border-emerald-200" };
  }
  if (status === "PARTIAL") {
    return { label: "Cicilan", className: "bg-amber-50 text-amber-800 border-amber-200" };
  }
  return { label: "Belum Bayar", className: "bg-red-50 text-red-700 border-red-200" };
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
  username,
  initialStudents,
  programs
}: AdminDashboardClientProps) {
  const router = useRouter();
  const [students, setStudents] = useState<StudentRecord[]>([...initialStudents]);
  const [activeNav, setActiveNav] = useState<NavSection>("dashboard");
  const [selectedStudentId, setSelectedStudentId] = useState<string | null>(
    initialStudents[0]?.id ?? null
  );
  const [showWelcomeBanner, setShowWelcomeBanner] = useState(true);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [profileMenuOpen, setProfileMenuOpen] = useState(false);
  const [loggingOut, setLoggingOut] = useState(false);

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

  useEffect(() => {
    try {
      const raw = window.localStorage.getItem(STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw) as unknown;
        if (Array.isArray(parsed) && parsed.length > 0) {
          const list = parsed as StudentRecord[];
          setStudents(list);
          setSelectedStudentId((curr) => curr ?? list[0]?.id ?? null);
        }
      }
    } catch {
      // Ignore storage read failures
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
    }, 3400);
  };

  const summary = useMemo(() => summarizeStudents(students), [students]);

  const featuredStudent = useMemo(() => {
    return students.find((s) => s.id === selectedStudentId) ?? students[0] ?? null;
  }, [students, selectedStudentId]);

  const scholarshipStudents = useMemo(
    () => students.filter((s) => s.hasScholarship),
    [students]
  );

  const filteredStudents = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return students.filter((s) => {
      if (activeNav === "scholarship" && !s.hasScholarship) return false;
      if (activeNav === "unpaid" && s.paymentStatus === "PAID") return false;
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
  }, [students, activeNav, searchQuery, classFilter, paymentFilter, scholarshipFilter, programMap]);

  const studentsByClass = useMemo(() => {
    return programs.map((program) => {
      const members = filteredStudents.filter((s) => s.classSlug === program.slug);
      const totalAll = students.filter((s) => s.classSlug === program.slug).length;
      const paidCount = members.filter((s) => s.paymentStatus === "PAID").length;
      const scholarshipCount = members.filter((s) => s.hasScholarship).length;
      return { program, members, totalAll, paidCount, scholarshipCount };
    });
  }, [programs, filteredStudents, students]);

  const openCreateModal = (preselectedClass?: string) => {
    setEditingStudent(null);
    setDefaultModalClass(preselectedClass);
    setServerError(null);
    setModalOpen(true);
    setProfileMenuOpen(false);
  };

  const openEditModal = (student: StudentRecord) => {
    setEditingStudent(student);
    setDefaultModalClass(student.classSlug);
    setServerError(null);
    setModalOpen(true);
  };

  const navigateSection = (section: NavSection, resetFilters = true) => {
    setActiveNav(section);
    if (resetFilters) {
      setClassFilter("ALL");
      setPaymentFilter("ALL");
      setScholarshipFilter("ALL");
    }
    setMobileMenuOpen(false);
  };

  const jumpToClassCards = (slug: string) => {
    setActiveNav("cards");
    setClassFilter(slug);
    setPaymentFilter("ALL");
    setScholarshipFilter("ALL");
    setMobileMenuOpen(false);
  };

  const handleLogout = async () => {
    setLoggingOut(true);
    try {
      await fetch("/api/admin/auth/logout", { method: "POST" });
    } finally {
      router.replace("/admin/login");
      router.refresh();
    }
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
        if (res.status === 401) {
          router.replace("/admin/login");
          return;
        }
        const data = (await res.json()) as { student?: StudentRecord; error?: string };

        if (res.ok && data.student) {
          const updated = data.student;
          setStudents((prev) => {
            const next = prev.map((s) => (s.id === updated.id ? updated : s));
            persistLocalBackup(next);
            return next;
          });
          setSelectedStudentId(updated.id);
          setModalOpen(false);
          showToast(`Data ${updated.fullName} berhasil diperbarui.`);
          return;
        }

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
          setSelectedStudentId(localUpdated.id);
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
        if (res.status === 401) {
          router.replace("/admin/login");
          return;
        }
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
        setSelectedStudentId(created.id);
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
      const res = await fetch(`/api/students/${student.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload)
      });
      if (res.status === 401) {
        router.replace("/admin/login");
        return;
      }
      showToast(
        `${student.fullName} ditandai ${nextStatus === "PAID" ? "Lunas" : "Belum Bayar"}.`
      );
    } catch {
      // Retain local optimistic update on ephemeral demo host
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
      const res = await fetch(`/api/students/${student.id}`, { method: "DELETE" });
      if (res.status === 401) {
        router.replace("/admin/login");
        return;
      }
      showToast(`Data ${student.fullName} berhasil dihapus.`);
    } catch {
      // Retain local deletion on ephemeral demo host
    }
  };

  const handleResetDemo = () => {
    window.localStorage.removeItem(STORAGE_KEY);
    setStudents([...initialStudents]);
    setSelectedStudentId(initialStudents[0]?.id ?? null);
    showToast("Data contoh awal telah dimuat ulang.");
  };

  const pageTitleMap: Record<NavSection, string> = {
    dashboard: "Dashboard",
    students: "Semua Siswa & Pembayaran",
    cards: "Kartu Identitas per Kelas",
    scholarship: "Penerima Beasiswa",
    unpaid: "Tagihan Belum Lunas"
  };

  const mainMenuItems: readonly { id: NavSection; label: string; count?: number }[] = [
    { id: "dashboard", label: "Dashboard" },
    { id: "students", label: "Semua Siswa", count: students.length },
    { id: "cards", label: "Kartu per Kelas", count: programs.length },
    { id: "scholarship", label: "Beasiswa", count: summary.scholarshipCount },
    { id: "unpaid", label: "Belum Bayar", count: summary.unpaidCount + summary.partialCount }
  ];

  const unpaidAttentionCount = summary.unpaidCount + summary.partialCount;

  const renderSidebarContent = () => (
    <div className="flex flex-col h-full justify-between py-6">
      <div className="space-y-8">
        {/* Main Menu */}
        <div>
          <p className="px-6 text-[11px] font-semibold text-slate-400 tracking-wide mb-3">
            Main Menu
          </p>
          <nav aria-label="Menu Admin" className="space-y-1">
            {mainMenuItems.map((item) => {
              const isActive = activeNav === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => navigateSection(item.id)}
                  className={`relative w-full flex items-center justify-between px-6 py-2.5 text-[13.5px] transition-colors text-left ${
                    isActive
                      ? "font-bold text-[#7F101D] bg-[#FDF2F3]"
                      : "font-medium text-slate-500 hover:text-[#7F101D] hover:bg-[#FDF2F3]/60"
                  }`}
                >
                  {isActive && (
                    <span
                      aria-hidden="true"
                      className="absolute left-0 top-1.5 bottom-1.5 w-[3px] rounded-r-full bg-[#7F101D]"
                    />
                  )}
                  <span>{item.label}</span>
                  {typeof item.count === "number" && (
                    <span
                      className={`text-[11px] tabular-nums ${
                        isActive ? "font-bold text-[#7F101D]" : "text-slate-400"
                      }`}
                    >
                      {item.count}
                    </span>
                  )}
                </button>
              );
            })}
          </nav>
        </div>

        {/* Quick Links: Jump directly to each Class Card Roster */}
        <div>
          <p className="px-6 text-[11px] font-semibold text-slate-400 tracking-wide mb-3">
            Kelas Sanggar
          </p>
          <div className="space-y-1">
            {programs.map((prog) => {
              const count = students.filter((s) => s.classSlug === prog.slug).length;
              const isSelected = activeNav === "cards" && classFilter === prog.slug;
              return (
                <button
                  key={prog.slug}
                  type="button"
                  onClick={() => jumpToClassCards(prog.slug)}
                  className={`relative w-full flex items-center justify-between px-6 py-2 text-[13px] transition-colors text-left ${
                    isSelected
                      ? "font-bold text-[#7F101D] bg-[#FDF2F3]"
                      : "font-medium text-slate-500 hover:text-[#7F101D] hover:bg-[#FDF2F3]/60"
                  }`}
                >
                  <span className="flex items-center gap-2.5 truncate">
                    <span
                      className={`w-1.5 h-1.5 rounded-full shrink-0 ${
                        CLASS_DOT_COLORS[prog.slug] ?? "bg-[#7F101D]"
                      }`}
                    />
                    <span className="truncate">{prog.shortLabel}</span>
                  </span>
                  <span className="text-[11px] text-slate-400 tabular-nums">{count}</span>
                </button>
              );
            })}
          </div>
        </div>
      </div>

      {/* Bottom Sidebar Action */}
      <div className="px-5 pt-6 border-t border-slate-100 space-y-2">
        <button
          type="button"
          onClick={() => openCreateModal()}
          className="w-full rounded-xl bg-[#7F101D] hover:bg-[#5E0A14] text-white text-xs font-bold py-2.5 px-4 transition-colors shadow-sm"
        >
          + Input Siswa Baru
        </button>
        <button
          type="button"
          onClick={() => void handleLogout()}
          disabled={loggingOut}
          className="w-full rounded-xl border border-slate-200 hover:border-red-200 hover:bg-red-50 hover:text-red-700 text-slate-600 text-xs font-semibold py-2 px-4 transition-colors"
        >
          {loggingOut ? "Keluar..." : "Keluar Sesi Admin"}
        </button>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen w-full flex flex-col bg-[#F7F8FA] text-slate-800">
      {/* Toast Notification */}
      {toastMessage && (
        <div
          role="status"
          aria-live="polite"
          className="fixed bottom-6 right-6 z-[950] rounded-xl bg-[#6E0B16] text-white px-5 py-3 text-sm font-semibold shadow-xl border border-white/10"
        >
          {toastMessage}
        </div>
      )}

      {/* TOP BAR (Pure White Minimalist Header matching reference) */}
      <header className="sticky top-0 z-40 h-16 w-full bg-white border-b border-slate-100 flex items-center justify-between px-4 lg:px-0">
        {/* Left Brand Slot aligned with Sidebar Width */}
        <div className="flex items-center gap-3 lg:w-56 xl:w-60 lg:px-6 shrink-0">
          <button
            type="button"
            onClick={() => setMobileMenuOpen((v) => !v)}
            aria-label="Buka menu navigasi admin"
            className="lg:hidden w-9 h-9 rounded-lg border border-slate-200 flex items-center justify-center text-slate-700 hover:bg-slate-50"
          >
            <svg className="w-5 h-5" fill="none" stroke="currentColor" strokeWidth={2} viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" d="M4 6h16M4 12h16M4 18h16" />
            </svg>
          </button>
          <button
            type="button"
            onClick={() => navigateSection("dashboard")}
            className="flex items-center gap-2.5 text-left"
          >
            <img
              src={SITE_CONFIG.logoPath}
              alt="Nirwana Art Studio"
              width={32}
              height={32}
              className="w-8 h-8 object-contain"
            />
            <span className="text-[15px] font-extrabold tracking-tight text-[#5E0A14]">
              Nirwana
              <span className="font-semibold text-slate-400 ml-1 text-xs">Admin</span>
            </span>
          </button>
        </div>

        {/* Center-Left Search Box + Solid Maroon Magnifier Square Button */}
        <div className="hidden md:flex flex-1 max-w-md lg:ml-6">
          <div className="flex w-full items-stretch rounded-lg overflow-hidden border border-slate-200/80 bg-[#F4F5F7] focus-within:border-[#7F101D]/45 focus-within:bg-white transition-colors">
            <input
              type="search"
              value={searchQuery}
              onChange={(e) => {
                setSearchQuery(e.target.value);
                if (activeNav === "dashboard" && e.target.value.trim().length > 0) {
                  setActiveNav("students");
                }
              }}
              placeholder="Cari nama siswa, kelas, sekolah, wali..."
              aria-label="Cari informasi siswa"
              className="flex-1 bg-transparent px-4 py-2 text-xs sm:text-sm text-slate-800 placeholder:text-slate-400 focus:outline-none"
            />
            <button
              type="button"
              onClick={() => {
                if (activeNav === "dashboard") setActiveNav("students");
              }}
              aria-label="Cari"
              className="w-10 bg-[#7F101D] hover:bg-[#5E0A14] text-white flex items-center justify-center transition-colors shrink-0"
            >
              <svg className="w-4 h-4" fill="none" stroke="currentColor" strokeWidth={2} viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" d="M21 21l-4.35-4.35m0 0A7.5 7.5 0 105.25 5.25a7.5 7.5 0 0011.4 11.4z" />
              </svg>
            </button>
          </div>
        </div>

        {/* Right Controls: Notification Bell + Profile Dropdown */}
        <div className="flex items-center gap-4 lg:pr-7 shrink-0">
          <button
            type="button"
            onClick={() => navigateSection("unpaid")}
            title={`${unpaidAttentionCount} siswa belum lunas`}
            aria-label={`Notifikasi ${unpaidAttentionCount} tagihan belum lunas`}
            className="relative w-9 h-9 rounded-full hover:bg-slate-100 flex items-center justify-center text-slate-600 transition-colors"
          >
            <svg className="w-5 h-5" fill="none" stroke="currentColor" strokeWidth={1.8} viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" d="M15 17h5l-1.405-1.405A2.032 2.032 0 0118 14.158V11a6.002 6.002 0 00-4-5.659V5a2 2 0 10-4 0v.341C7.67 6.165 6 8.388 6 11v3.159c0 .538-.214 1.055-.595 1.436L4 17h5m6 0v1a3 3 0 11-6 0v-1m6 0H9" />
            </svg>
            {unpaidAttentionCount > 0 && (
              <span className="absolute top-1 right-1 min-w-[16px] h-4 px-1 rounded-full bg-[#7F101D] text-white text-[10px] font-bold flex items-center justify-center">
                {unpaidAttentionCount}
              </span>
            )}
          </button>

          <div className="relative">
            <button
              type="button"
              onClick={() => setProfileMenuOpen((v) => !v)}
              className="flex items-center gap-2.5 rounded-full py-1 pl-1 pr-2 hover:bg-slate-100 transition-colors"
            >
              <div className="w-9 h-9 rounded-full bg-[#7F101D] text-white text-xs font-bold flex items-center justify-center">
                {getInitials(username)}
              </div>
              <div className="hidden sm:block text-left leading-tight">
                <p className="text-xs font-bold text-[#2D1216] capitalize">{username}</p>
                <p className="text-[11px] text-slate-400">Pengurus NASW</p>
              </div>
              <svg className="w-3.5 h-3.5 text-slate-400 hidden sm:block" viewBox="0 0 20 20" fill="currentColor">
                <path fillRule="evenodd" d="M5.23 7.21a.75.75 0 011.06.02L10 11.168l3.71-3.938a.75.75 0 111.08 1.04l-4.25 4.5a.75.75 0 01-1.08 0l-4.25-4.5a.75.75 0 01.02-1.06z" clipRule="evenodd" />
              </svg>
            </button>

            {profileMenuOpen && (
              <div className="absolute right-0 mt-2 w-52 rounded-xl bg-white border border-slate-100 shadow-xl py-1.5 z-50 text-xs">
                <button
                  type="button"
                  onClick={() => openCreateModal()}
                  className="w-full text-left px-4 py-2 font-semibold text-slate-700 hover:bg-slate-50"
                >
                  + Input Siswa Baru
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setProfileMenuOpen(false);
                    window.print();
                  }}
                  className="w-full text-left px-4 py-2 font-medium text-slate-700 hover:bg-slate-50"
                >
                  Cetak Ringkasan
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setProfileMenuOpen(false);
                    handleResetDemo();
                  }}
                  className="w-full text-left px-4 py-2 font-medium text-slate-500 hover:bg-slate-50"
                >
                  Muat Ulang Data Contoh
                </button>
                <div className="my-1 border-t border-slate-100" />
                <button
                  type="button"
                  onClick={() => void handleLogout()}
                  className="w-full text-left px-4 py-2 font-bold text-red-700 hover:bg-red-50"
                >
                  Keluar (Logout)
                </button>
              </div>
            )}
          </div>
        </div>
      </header>

      {/* Mobile Sidebar Overlay */}
      {mobileMenuOpen && (
        <div
          className="fixed inset-0 z-50 lg:hidden bg-slate-950/40 backdrop-blur-sm flex"
          onClick={(e) => {
            if (e.target === e.currentTarget) setMobileMenuOpen(false);
          }}
        >
          <aside className="w-64 max-w-[82vw] h-full bg-white shadow-2xl overflow-y-auto">
            <div className="h-16 px-6 flex items-center justify-between border-b border-slate-100">
              <span className="text-sm font-extrabold text-[#5E0A14]">Menu Admin</span>
              <button
                type="button"
                onClick={() => setMobileMenuOpen(false)}
                className="w-8 h-8 rounded-lg hover:bg-slate-100 text-slate-500"
              >
                ✕
              </button>
            </div>
            {renderSidebarContent()}
          </aside>
        </div>
      )}

      {/* 3-COLUMN WORKSPACE SHELL */}
      <div className="flex-1 w-full flex items-stretch">
        {/* Column 1: Left White Sidebar */}
        <aside className="hidden lg:block w-56 xl:w-60 shrink-0 bg-white border-r border-slate-100">
          <div className="sticky top-16 h-[calc(100vh-4rem)] overflow-y-auto">
            {renderSidebarContent()}
          </div>
        </aside>

        {/* Column 2: Center Main Content Stage */}
        <main className="flex-1 min-w-0 px-4 sm:px-6 xl:px-8 py-6 space-y-6">
          {/* Mobile Search Input */}
          <div className="md:hidden">
            <input
              type="search"
              value={searchQuery}
              onChange={(e) => {
                setSearchQuery(e.target.value);
                if (activeNav === "dashboard" && e.target.value.trim().length > 0) {
                  setActiveNav("students");
                }
              }}
              placeholder="Cari nama siswa, kelas, sekolah..."
              className="w-full rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm text-slate-800 focus:outline-none focus:border-[#7F101D]"
            />
          </div>

          {/* Section Title Row + Print & Input CTA */}
          <div className="flex flex-wrap items-center justify-between gap-3">
            <h1 className="text-xl sm:text-2xl font-bold text-[#2D1216] tracking-tight">
              {pageTitleMap[activeNav]}
            </h1>

            <div className="flex items-center gap-3">
              <button
                type="button"
                onClick={() => window.print()}
                className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-500 hover:text-[#7F101D] px-2.5 py-1.5 rounded-lg hover:bg-white transition-colors"
              >
                <svg className="w-4 h-4" fill="none" stroke="currentColor" strokeWidth={1.8} viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" d="M6 9V4h12v5M6 18H4a2 2 0 01-2-2v-5a2 2 0 012-2h16a2 2 0 012 2v5a2 2 0 01-2 2h-2M6 14h12v6H6v-6z" />
                </svg>
                <span>Print</span>
              </button>

              <button
                type="button"
                onClick={() => openCreateModal(classFilter !== "ALL" ? classFilter : undefined)}
                className="inline-flex items-center gap-1.5 rounded-lg bg-[#7F101D] hover:bg-[#5E0A14] text-white text-xs font-bold px-4 py-2 transition-colors shadow-sm"
              >
                <span aria-hidden="true">+</span>
                <span>Input Siswa</span>
              </button>
            </div>
          </div>

          {/* VIEW 1: DASHBOARD OVERVIEW (Clean Minimalist Layout — Maroon Edition) */}
          {activeNav === "dashboard" && (
            <div className="space-y-6">
              {/* Welcome Maroon Hero Banner with Half-Popout Cardless Logo */}
              {showWelcomeBanner && (
                <div className="pt-16 sm:pt-24 lg:pt-28">
                  <div
                    className="relative rounded-2xl text-white px-6 sm:px-8 py-6 sm:py-8 overflow-visible shadow-[0_16px_38px_rgba(110,11,22,0.28)]"
                    style={{
                      background:
                        "linear-gradient(125deg, #4D0610 0%, #7F101D 56%, #9E1A2A 100%)"
                    }}
                  >
                    {/* Subtle Inner Ambient Sheen (clipped cleanly to card radius) */}
                    <div
                      aria-hidden="true"
                      className="absolute inset-0 rounded-2xl overflow-hidden pointer-events-none"
                    >
                      <div
                        className="absolute -right-12 -top-12 w-72 h-72 rounded-full opacity-25 blur-3xl"
                        style={{
                          background:
                            "radial-gradient(circle, rgba(245,197,66,0.42) 0%, rgba(158,26,42,0) 70%)"
                        }}
                      />
                    </div>

                    <button
                      type="button"
                      onClick={() => setShowWelcomeBanner(false)}
                      aria-label="Tutup banner selamat datang"
                      className="absolute top-3.5 right-4 z-20 w-7 h-7 rounded-full hover:bg-white/15 text-white/65 hover:text-white text-sm flex items-center justify-center transition-colors"
                    >
                      ✕
                    </button>

                    {/* Mobile Pop-out Logo (half protruding above card top) */}
                    <div className="sm:hidden flex justify-center -mt-20 mb-3 relative z-10 pointer-events-none select-none">
                      <img
                        src={SITE_CONFIG.logoPath}
                        alt="Emblem Nirwana Art Studio"
                        width={160}
                        height={160}
                        className="w-36 h-36 object-contain drop-shadow-[0_14px_24px_rgba(32,4,8,0.48)]"
                      />
                    </div>

                    <div className="relative z-10 sm:pr-60 lg:pr-[276px]">
                      <div className="max-w-xl space-y-2.5">
                        <h2 className="text-xl sm:text-2xl font-extrabold tracking-tight">
                          Selamat Datang di Portal Admin Nirwana
                        </h2>
                        <p className="text-xs sm:text-sm text-rose-100/90 leading-relaxed">
                          Pantau seluruh data siswa, tanggal masuk, status payment, penerima
                          beasiswa, dan kartu identitas per kelas secara terpisah dari website
                          publik.
                        </p>
                        <div className="pt-2 flex flex-wrap items-center gap-2.5">
                          <button
                            type="button"
                            onClick={() => openCreateModal()}
                            className="rounded-lg bg-white hover:bg-rose-50 text-[#7F101D] text-xs font-bold px-4 py-2.5 transition-colors shadow-sm"
                          >
                            + Input Siswa Baru
                          </button>
                          <button
                            type="button"
                            onClick={() => navigateSection("cards")}
                            className="rounded-lg border border-white/30 hover:bg-white/15 text-white text-xs font-semibold px-4 py-2.5 transition-colors"
                          >
                            Lihat Kartu per Kelas
                          </button>
                        </div>
                      </div>
                    </div>

                    {/* Desktop Enlarged Cardless Logo — Half Protruding Outside Top Edge */}
                    <img
                      src={SITE_CONFIG.logoPath}
                      alt="Emblem Nirwana Art Studio"
                      width={240}
                      height={240}
                      className="hidden sm:block absolute sm:right-10 lg:right-12 sm:-top-24 lg:-top-[112px] sm:w-52 sm:h-52 lg:w-60 lg:h-60 object-contain pointer-events-none select-none z-10 drop-shadow-[0_18px_30px_rgba(35,4,9,0.46)]"
                    />
                  </div>
                </div>
              )}

              {/* Mobile Compact Summary Strip (Right Rail visible on xl+) */}
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 xl:hidden">
                <div className="rounded-xl bg-white p-3.5 border border-slate-100 shadow-[0_2px_12px_rgba(15,23,42,0.03)]">
                  <p className="text-[11px] text-slate-400 font-semibold">Terbayar</p>
                  <p className="text-sm font-extrabold text-[#2D1216] mt-0.5 tabular-nums">
                    {formatIDR(summary.totalCollectedIDR)}
                  </p>
                </div>
                <div className="rounded-xl bg-white p-3.5 border border-slate-100 shadow-[0_2px_12px_rgba(15,23,42,0.03)]">
                  <p className="text-[11px] text-slate-400 font-semibold">Sisa Tagihan</p>
                  <p className="text-sm font-extrabold text-[#7F101D] mt-0.5 tabular-nums">
                    {formatIDR(summary.totalOutstandingIDR)}
                  </p>
                </div>
                <div className="rounded-xl bg-white p-3.5 border border-slate-100 shadow-[0_2px_12px_rgba(15,23,42,0.03)]">
                  <p className="text-[11px] text-slate-400 font-semibold">Beasiswa</p>
                  <p className="text-sm font-extrabold text-[#2D1216] mt-0.5 tabular-nums">
                    {summary.scholarshipCount} Siswa
                  </p>
                </div>
                <div className="rounded-xl bg-white p-3.5 border border-slate-100 shadow-[0_2px_12px_rgba(15,23,42,0.03)]">
                  <p className="text-[11px] text-slate-400 font-semibold">Total Siswa</p>
                  <p className="text-sm font-extrabold text-[#2D1216] mt-0.5 tabular-nums">
                    {summary.totalStudents} Siswa
                  </p>
                </div>
              </div>

              {/* Row 2: Selected Student Profile Card + Scholarship Recipients Stacked Cards */}
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
                {/* Left: Profil Siswa Terpilih (mirrors "User Profile" card) */}
                <div className="lg:col-span-7 space-y-3">
                  <div className="flex items-center justify-between">
                    <h2 className="text-sm font-bold text-[#2D1216]">Identitas Siswa Terpilih</h2>
                    {featuredStudent && (
                      <button
                        type="button"
                        onClick={() => openEditModal(featuredStudent)}
                        className="text-xs font-semibold text-slate-500 hover:text-[#7F101D]"
                      >
                        Edit Data
                      </button>
                    )}
                  </div>

                  {featuredStudent ? (
                    <div className="rounded-2xl bg-white border border-slate-100 shadow-[0_4px_20px_rgba(15,23,42,0.04)] p-5 sm:p-6 space-y-5">
                      <div className="flex flex-col sm:flex-row sm:items-start gap-5">
                        <div
                          className={`w-16 h-16 rounded-full shrink-0 text-white font-extrabold text-lg flex items-center justify-center shadow-sm ${
                            CLASS_DOT_COLORS[featuredStudent.classSlug] ?? "bg-[#7F101D]"
                          }`}
                        >
                          {getInitials(featuredStudent.fullName)}
                        </div>

                        <dl className="flex-1 grid grid-cols-2 gap-x-4 gap-y-2.5 text-xs">
                          <div>
                            <dt className="text-slate-400 font-medium">Nama Siswa</dt>
                            <dd className="font-bold text-[#2D1216] mt-0.5">
                              {featuredStudent.fullName}
                            </dd>
                          </div>
                          <div>
                            <dt className="text-slate-400 font-medium">Tanggal Masuk</dt>
                            <dd className="font-semibold text-slate-700 mt-0.5">
                              {formatDateId(featuredStudent.enrollmentDate)}
                            </dd>
                          </div>
                          <div>
                            <dt className="text-slate-400 font-medium">Kelas</dt>
                            <dd className="font-semibold text-[#7F101D] mt-0.5">
                              {programMap.get(featuredStudent.classSlug)?.name ??
                                featuredStudent.classSlug}
                            </dd>
                          </div>
                          <div>
                            <dt className="text-slate-400 font-medium">Status Payment</dt>
                            <dd className="mt-0.5">
                              <span
                                className={`inline-flex px-2 py-0.5 rounded-full text-[11px] font-bold border ${
                                  getPaymentBadge(featuredStudent.paymentStatus).className
                                }`}
                              >
                                {getPaymentBadge(featuredStudent.paymentStatus).label}
                              </span>
                            </dd>
                          </div>
                        </dl>
                      </div>

                      <div className="pt-4 border-t border-slate-100 grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                        <div>
                          <span className="text-slate-400 font-medium">Sekolah / Wali: </span>
                          <span className="text-slate-700 font-semibold">
                            {featuredStudent.schoolName ?? "-"}
                            {featuredStudent.guardianName
                              ? ` • ${featuredStudent.guardianName}`
                              : ""}
                          </span>
                        </div>
                        <div className="sm:text-right">
                          <span className="text-slate-400 font-medium">Total Harus Dibayar: </span>
                          <span className="text-sm font-extrabold text-[#2D1216] tabular-nums">
                            {formatIDR(featuredStudent.totalDueIDR)}
                          </span>
                        </div>
                      </div>
                    </div>
                  ) : (
                    <div className="rounded-2xl bg-white border border-slate-100 p-6 text-sm text-slate-500">
                      Belum ada data siswa. Klik &ldquo;+ Input Siswa&rdquo; untuk memulai.
                    </div>
                  )}
                </div>

                {/* Right: Penerima Beasiswa (mirrors "Beneficiaries" stacked cards) */}
                <div className="lg:col-span-5 space-y-3">
                  <div className="flex items-center justify-between">
                    <h2 className="text-sm font-bold text-[#2D1216]">Penerima Beasiswa</h2>
                    <button
                      type="button"
                      onClick={() => navigateSection("scholarship")}
                      className="text-xs font-semibold text-slate-400 hover:text-[#7F101D]"
                    >
                      Lihat Semua
                    </button>
                  </div>

                  <div className="space-y-3">
                    {scholarshipStudents.length === 0 ? (
                      <div className="rounded-2xl bg-white border border-slate-100 p-5 text-xs text-slate-500">
                        Belum ada siswa penerima beasiswa tercatat.
                      </div>
                    ) : (
                      scholarshipStudents.slice(0, 2).map((s) => (
                        <button
                          key={s.id}
                          type="button"
                          onClick={() => setSelectedStudentId(s.id)}
                          className="w-full text-left rounded-2xl bg-white border border-slate-100 hover:border-rose-200 shadow-[0_4px_20px_rgba(15,23,42,0.04)] px-5 py-4 flex items-center gap-4 transition-all"
                        >
                          <div className="w-11 h-11 rounded-full shrink-0 bg-[#7F101D]/10 text-[#7F101D] font-extrabold text-xs flex items-center justify-center">
                            {getInitials(s.fullName)}
                          </div>
                          <div className="flex-1 min-w-0 grid grid-cols-2 gap-x-3 gap-y-1 text-xs">
                            <span className="text-slate-400">Nama</span>
                            <span className="font-bold text-[#2D1216] truncate">{s.fullName}</span>
                            <span className="text-slate-400">Kelas</span>
                            <span className="font-medium text-slate-700 truncate">
                              {programMap.get(s.classSlug)?.shortLabel ?? s.classSlug}
                            </span>
                            <span className="text-slate-400">Potongan</span>
                            <span className="font-bold text-emerald-700">
                              {s.scholarshipPercent}% ({formatIDR(s.scholarshipDiscountIDR)})
                            </span>
                          </div>
                        </button>
                      ))
                    )}
                  </div>
                </div>
              </div>

              {/* Row 3: Payment History Table + Class Directory Table (mirrors bottom 2 cards) */}
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
                {/* Left: Riwayat Pembayaran Siswa */}
                <div className="lg:col-span-7 space-y-3">
                  <div className="flex items-center justify-between">
                    <h2 className="text-sm font-bold text-[#2D1216]">Pembayaran Siswa Terbaru</h2>
                    <button
                      type="button"
                      onClick={() => navigateSection("students")}
                      className="text-xs font-semibold text-slate-400 hover:text-[#7F101D]"
                    >
                      Lihat Semua
                    </button>
                  </div>

                  <div className="rounded-2xl bg-white border border-slate-100 shadow-[0_4px_20px_rgba(15,23,42,0.04)] overflow-x-auto">
                    <table className="w-full text-left border-collapse text-xs">
                      <thead>
                        <tr className="text-slate-400 border-b border-slate-100">
                          <th className="py-3.5 pl-5 pr-2 font-semibold">#</th>
                          <th className="py-3.5 px-2 font-semibold">Tgl Masuk</th>
                          <th className="py-3.5 px-2 font-semibold">Nama Siswa</th>
                          <th className="py-3.5 px-2 font-semibold">Payment</th>
                          <th className="py-3.5 pl-2 pr-5 font-semibold text-right">Total</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-50">
                        {students.slice(0, 5).map((s, idx) => {
                          const badge = getPaymentBadge(s.paymentStatus);
                          return (
                            <tr
                              key={s.id}
                              onClick={() => setSelectedStudentId(s.id)}
                              className={`cursor-pointer transition-colors ${
                                featuredStudent?.id === s.id
                                  ? "bg-[#FDF2F3]"
                                  : "hover:bg-slate-50/60"
                              }`}
                            >
                              <td className="py-3 pl-5 pr-2 text-slate-400 tabular-nums">
                                {idx + 1}
                              </td>
                              <td className="py-3 px-2 text-slate-500 whitespace-nowrap">
                                {formatDateId(s.enrollmentDate)}
                              </td>
                              <td className="py-3 px-2 font-semibold text-[#2D1216]">
                                {s.fullName}
                              </td>
                              <td className="py-3 px-2 whitespace-nowrap">
                                <span
                                  className={`inline-flex px-2 py-0.5 rounded-full text-[10px] font-bold border ${badge.className}`}
                                >
                                  {badge.label}
                                </span>
                              </td>
                              <td className="py-3 pl-2 pr-5 text-right font-bold text-[#2D1216] tabular-nums whitespace-nowrap">
                                {formatIDR(s.totalDueIDR)}
                              </td>
                            </tr>
                          );
                        })}
                      </tbody>
                    </table>
                  </div>
                </div>

                {/* Right: Ringkasan Kartu per Kelas */}
                <div className="lg:col-span-5 space-y-3">
                  <div className="flex items-center justify-between">
                    <h2 className="text-sm font-bold text-[#2D1216]">Kartu Siswa per Kelas</h2>
                    <button
                      type="button"
                      onClick={() => navigateSection("cards")}
                      className="text-xs font-semibold text-slate-400 hover:text-[#7F101D]"
                    >
                      Buka Semua
                    </button>
                  </div>

                  <div className="rounded-2xl bg-white border border-slate-100 shadow-[0_4px_20px_rgba(15,23,42,0.04)] overflow-x-auto">
                    <table className="w-full text-left border-collapse text-xs">
                      <thead>
                        <tr className="text-slate-400 border-b border-slate-100">
                          <th className="py-3.5 pl-5 pr-2 font-semibold">#</th>
                          <th className="py-3.5 px-2 font-semibold">Kelas</th>
                          <th className="py-3.5 px-2 font-semibold">Siswa</th>
                          <th className="py-3.5 pl-2 pr-5 font-semibold text-right">Kartu</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-50">
                        {programs.map((prog, idx) => {
                          const count = students.filter((s) => s.classSlug === prog.slug).length;
                          return (
                            <tr
                              key={prog.slug}
                              onClick={() => jumpToClassCards(prog.slug)}
                              className="cursor-pointer hover:bg-slate-50/70 transition-colors"
                            >
                              <td className="py-3 pl-5 pr-2 text-slate-400 tabular-nums">
                                {idx + 1}
                              </td>
                              <td className="py-3 px-2 font-semibold text-[#2D1216]">
                                {prog.shortLabel}
                              </td>
                              <td className="py-3 px-2 text-slate-500 tabular-nums">
                                {count} siswa
                              </td>
                              <td className="py-3 pl-2 pr-5 text-right font-semibold text-[#7F101D]">
                                Buka →
                              </td>
                            </tr>
                          );
                        })}
                      </tbody>
                    </table>
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* VIEW 2: FULL STUDENT PAYMENT / SCHOLARSHIP / UNPAID TABLE */}
          {(activeNav === "students" ||
            activeNav === "scholarship" ||
            activeNav === "unpaid") && (
            <div className="space-y-4">
              {/* Filter Bar */}
              <div className="flex flex-wrap items-center gap-2.5">
                <select
                  aria-label="Filter kelas"
                  value={classFilter}
                  onChange={(e) => setClassFilter(e.target.value)}
                  className="rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-700 focus:outline-none focus:border-[#7F101D]"
                >
                  <option value="ALL">Semua Kelas ({students.length})</option>
                  {programs.map((prog) => (
                    <option key={prog.slug} value={prog.slug}>
                      {prog.name} ({students.filter((s) => s.classSlug === prog.slug).length})
                    </option>
                  ))}
                </select>

                {activeNav === "students" && (
                  <>
                    <select
                      aria-label="Filter status pembayaran"
                      value={paymentFilter}
                      onChange={(e) => setPaymentFilter(e.target.value as PaymentFilter)}
                      className="rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-700 focus:outline-none focus:border-[#7F101D]"
                    >
                      <option value="ALL">Semua Payment</option>
                      <option value="PAID">Lunas</option>
                      <option value="PARTIAL">Cicilan</option>
                      <option value="UNPAID">Belum Bayar</option>
                    </select>

                    <select
                      aria-label="Filter beasiswa"
                      value={scholarshipFilter}
                      onChange={(e) => setScholarshipFilter(e.target.value as ScholarshipFilter)}
                      className="rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-700 focus:outline-none focus:border-[#7F101D]"
                    >
                      <option value="ALL">Semua Beasiswa</option>
                      <option value="SCHOLARSHIP">Penerima Beasiswa</option>
                      <option value="REGULAR">Non Beasiswa</option>
                    </select>
                  </>
                )}

                <span className="ml-auto text-xs text-slate-400">
                  Menampilkan {filteredStudents.length} siswa
                </span>
              </div>

              {/* Clean White Minimalist Full Table */}
              <div className="rounded-2xl bg-white border border-slate-100 shadow-[0_4px_20px_rgba(15,23,42,0.04)] overflow-x-auto">
                <table className="w-full text-left border-collapse text-xs sm:text-sm min-w-[820px]">
                  <thead>
                    <tr className="text-slate-400 border-b border-slate-100 text-xs">
                      <th className="py-3.5 pl-5 pr-3 font-semibold">Nama Siswa &amp; Kelas</th>
                      <th className="py-3.5 px-3 font-semibold">Tanggal Masuk</th>
                      <th className="py-3.5 px-3 font-semibold">Status Payment</th>
                      <th className="py-3.5 px-3 font-semibold">Beasiswa</th>
                      <th className="py-3.5 px-3 font-semibold text-right">Harus Dibayar</th>
                      <th className="py-3.5 pl-3 pr-5 font-semibold text-right">Aksi</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {filteredStudents.length === 0 ? (
                      <tr>
                        <td colSpan={6} className="py-12 px-6 text-center text-sm text-slate-400">
                          Tidak ada data siswa yang cocok dengan filter ini.
                        </td>
                      </tr>
                    ) : (
                      filteredStudents.map((student) => {
                        const prog = programMap.get(student.classSlug);
                        const payBadge = getPaymentBadge(student.paymentStatus);
                        const remaining = Math.max(0, student.totalDueIDR - student.paidAmountIDR);

                        return (
                          <tr key={student.id} className="hover:bg-slate-50/70 transition-colors">
                            <td className="py-3.5 pl-5 pr-3 align-top">
                              <div className="flex items-start gap-3">
                                <div
                                  className={`w-8 h-8 rounded-full shrink-0 text-white text-[11px] font-bold flex items-center justify-center ${
                                    CLASS_DOT_COLORS[student.classSlug] ?? "bg-[#7F101D]"
                                  }`}
                                >
                                  {getInitials(student.fullName)}
                                </div>
                                <div>
                                  <p className="font-bold text-[#2D1216] leading-snug">
                                    {student.fullName}
                                  </p>
                                  <p className="text-[11px] text-slate-400 mt-0.5">
                                    {student.studentCode} •{" "}
                                    <span className="font-semibold text-slate-600">
                                      {prog?.name ?? student.classSlug}
                                    </span>
                                  </p>
                                </div>
                              </div>
                            </td>

                            <td className="py-3.5 px-3 align-top whitespace-nowrap text-xs text-slate-600">
                              <p className="font-semibold text-slate-800">
                                {formatDateId(student.enrollmentDate)}
                              </p>
                              {student.age !== null && (
                                <p className="text-[11px] text-slate-400 mt-0.5">
                                  Usia {student.age} th
                                </p>
                              )}
                            </td>

                            <td className="py-3.5 px-3 align-top whitespace-nowrap">
                              <span
                                className={`inline-flex px-2.5 py-0.5 rounded-full text-[11px] font-bold border ${payBadge.className}`}
                              >
                                {payBadge.label}
                              </span>
                              {student.paymentStatus === "PARTIAL" && (
                                <p className="text-[11px] text-amber-700 mt-1">
                                  Masuk {formatIDR(student.paidAmountIDR)}
                                </p>
                              )}
                            </td>

                            <td className="py-3.5 px-3 align-top text-xs">
                              {student.hasScholarship ? (
                                <div>
                                  <span className="font-bold text-emerald-700">
                                    Ya ({student.scholarshipPercent}%)
                                  </span>
                                  <p className="text-[11px] text-slate-500 mt-0.5">
                                    {student.scholarshipType}
                                  </p>
                                  <p className="text-[11px] text-slate-400">
                                    Potongan {formatIDR(student.scholarshipDiscountIDR)}
                                  </p>
                                </div>
                              ) : (
                                <span className="text-slate-400">Tidak</span>
                              )}
                            </td>

                            <td className="py-3.5 px-3 align-top text-right whitespace-nowrap">
                              {student.scholarshipDiscountIDR > 0 && (
                                <p className="text-[11px] text-slate-400 line-through tabular-nums">
                                  {formatIDR(student.baseFeeIDR)}
                                </p>
                              )}
                              <p className="text-sm font-extrabold text-[#2D1216] tabular-nums">
                                {formatIDR(student.totalDueIDR)}
                              </p>
                              {remaining > 0 && student.paymentStatus !== "PAID" && (
                                <p className="text-[11px] font-semibold text-[#7F101D] tabular-nums">
                                  Sisa {formatIDR(remaining)}
                                </p>
                              )}
                            </td>

                            <td className="py-3.5 pl-3 pr-5 align-top text-right whitespace-nowrap">
                              <div className="inline-flex items-center gap-1.5">
                                <button
                                  type="button"
                                  onClick={() => void handleTogglePayment(student)}
                                  className={`px-2.5 py-1 rounded-lg text-[11px] font-bold border transition-colors ${
                                    student.paymentStatus === "PAID"
                                      ? "border-slate-200 text-slate-600 hover:bg-slate-100"
                                      : "border-[#7F101D] bg-[#7F101D] text-white hover:bg-[#5E0A14]"
                                  }`}
                                >
                                  {student.paymentStatus === "PAID" ? "Belum" : "Lunas"}
                                </button>
                                <button
                                  type="button"
                                  onClick={() => openEditModal(student)}
                                  className="px-2 py-1 rounded-lg text-[11px] font-semibold border border-slate-200 text-slate-600 hover:text-[#7F101D] hover:border-rose-200"
                                >
                                  Edit
                                </button>
                                <button
                                  type="button"
                                  onClick={() => void handleDeleteStudent(student)}
                                  className="px-2 py-1 rounded-lg text-[11px] font-semibold border border-red-100 text-red-600 hover:bg-red-50"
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
          )}

          {/* VIEW 3: KARTU IDENTITAS SISWA PER KELAS */}
          {activeNav === "cards" && (
            <div className="space-y-8">
              {/* Class Filter Pill Bar */}
              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={() => setClassFilter("ALL")}
                  className={`px-3.5 py-1.5 rounded-lg text-xs font-bold border transition-colors ${
                    classFilter === "ALL"
                      ? "bg-[#7F101D] text-white border-[#7F101D]"
                      : "bg-white text-slate-600 border-slate-200 hover:border-rose-200 hover:text-[#7F101D]"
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
                      className={`px-3.5 py-1.5 rounded-lg text-xs font-bold border transition-colors ${
                        active
                          ? "bg-[#7F101D] text-white border-[#7F101D]"
                          : "bg-white text-slate-600 border-slate-200 hover:border-rose-200 hover:text-[#7F101D]"
                      }`}
                    >
                      {prog.shortLabel} ({count})
                    </button>
                  );
                })}
              </div>

              {/* Class Groups */}
              {studentsByClass
                .filter((g) => classFilter === "ALL" || g.program.slug === classFilter)
                .map(({ program, members, paidCount, scholarshipCount }) => (
                  <div key={program.slug} className="space-y-4">
                    <div className="flex flex-wrap items-end justify-between gap-3 pb-3 border-b border-slate-200/80">
                      <div>
                        <div className="flex items-center gap-2">
                          <span
                            className={`w-2 h-2 rounded-full ${
                              CLASS_DOT_COLORS[program.slug] ?? "bg-[#7F101D]"
                            }`}
                          />
                          <h2 className="text-base sm:text-lg font-extrabold text-[#2D1216]">
                            {program.name}
                          </h2>
                          <span className="text-xs text-slate-400 font-medium">
                            ({program.level})
                          </span>
                        </div>
                        <p className="text-xs text-slate-500 mt-1">
                          {members.length} siswa • {paidCount} lunas • {scholarshipCount} beasiswa
                        </p>
                      </div>

                      <button
                        type="button"
                        onClick={() => openCreateModal(program.slug)}
                        className="rounded-lg border border-slate-200 bg-white hover:border-[#7F101D] text-[#7F101D] text-xs font-bold px-3.5 py-1.5 transition-colors"
                      >
                        + Tambah ke {program.shortLabel}
                      </button>
                    </div>

                    {members.length === 0 ? (
                      <div className="rounded-2xl bg-white border border-dashed border-slate-200 py-8 text-center text-xs text-slate-400">
                        Belum ada siswa pada {program.name}.
                      </div>
                    ) : (
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                        {members.map((student) => {
                          const badge = getPaymentBadge(student.paymentStatus);
                          const remaining = Math.max(
                            0,
                            student.totalDueIDR - student.paidAmountIDR
                          );

                          return (
                            <article
                              key={student.id}
                              className="rounded-2xl bg-white border border-slate-100 shadow-[0_4px_20px_rgba(15,23,42,0.04)] p-5 flex flex-col justify-between gap-4"
                            >
                              <div className="space-y-4">
                                {/* Card Top Identity */}
                                <div className="flex items-start justify-between gap-3">
                                  <div className="flex items-center gap-3.5 min-w-0">
                                    <div
                                      className={`w-11 h-11 rounded-full shrink-0 text-white text-xs font-extrabold flex items-center justify-center ${
                                        CLASS_DOT_COLORS[student.classSlug] ?? "bg-[#7F101D]"
                                      }`}
                                    >
                                      {getInitials(student.fullName)}
                                    </div>
                                    <div className="min-w-0">
                                      <h3 className="text-sm font-extrabold text-[#2D1216] truncate">
                                        {student.fullName}
                                      </h3>
                                      <p className="text-[11px] text-slate-400 font-medium">
                                        {student.studentCode} • {program.shortLabel}
                                      </p>
                                    </div>
                                  </div>

                                  <span
                                    className={`shrink-0 px-2.5 py-0.5 rounded-full text-[10px] font-bold border ${badge.className}`}
                                  >
                                    {badge.label}
                                  </span>
                                </div>

                                {/* Scholarship Strip */}
                                {student.hasScholarship && (
                                  <div className="rounded-xl bg-amber-50/80 border border-amber-200/70 px-3 py-2 flex items-center justify-between gap-2 text-[11px]">
                                    <span className="font-bold text-amber-900">
                                      Beasiswa {student.scholarshipPercent}%
                                    </span>
                                    <span className="text-amber-800 truncate">
                                      {student.scholarshipType}
                                    </span>
                                  </div>
                                )}

                                {/* Identity Rows (clean PayPen Profile style) */}
                                <dl className="grid grid-cols-2 gap-x-3 gap-y-2 text-xs pt-2 border-t border-slate-100">
                                  <div>
                                    <dt className="text-slate-400 text-[11px]">Tanggal Masuk</dt>
                                    <dd className="font-semibold text-slate-700 mt-0.5">
                                      {formatDateId(student.enrollmentDate)}
                                    </dd>
                                  </div>
                                  <div>
                                    <dt className="text-slate-400 text-[11px]">Usia</dt>
                                    <dd className="font-semibold text-slate-700 mt-0.5">
                                      {student.age !== null ? `${student.age} tahun` : "-"}
                                    </dd>
                                  </div>
                                  <div>
                                    <dt className="text-slate-400 text-[11px]">Sekolah / Instansi</dt>
                                    <dd className="font-semibold text-slate-700 mt-0.5 truncate">
                                      {student.schoolName ?? "-"}
                                    </dd>
                                  </div>
                                  <div>
                                    <dt className="text-slate-400 text-[11px]">Orang Tua / Wali</dt>
                                    <dd className="font-semibold text-slate-700 mt-0.5 truncate">
                                      {student.guardianName ?? "Mandiri / Dewasa"}
                                    </dd>
                                  </div>
                                  <div>
                                    <dt className="text-slate-400 text-[11px]">WhatsApp</dt>
                                    <dd className="mt-0.5">
                                      <a
                                        href={toWaHref(student.phone)}
                                        target="_blank"
                                        rel="noopener noreferrer"
                                        className="font-semibold text-emerald-700 hover:underline"
                                      >
                                        {student.phone} ↗
                                      </a>
                                    </dd>
                                  </div>
                                  <div>
                                    <dt className="text-slate-400 text-[11px]">Alamat</dt>
                                    <dd className="font-medium text-slate-600 mt-0.5 truncate">
                                      {student.address ?? "-"}
                                    </dd>
                                  </div>
                                </dl>

                                {/* Compact Billing Footer inside Card */}
                                <div className="rounded-xl bg-[#F7F8FA] px-3.5 py-2.5 flex items-center justify-between gap-3">
                                  <div>
                                    <p className="text-[10px] font-semibold uppercase tracking-wider text-slate-400">
                                      Total Harus Dibayar
                                    </p>
                                    {remaining > 0 && student.paymentStatus !== "PAID" && (
                                      <p className="text-[11px] font-semibold text-red-700">
                                        Sisa {formatIDR(remaining)}
                                      </p>
                                    )}
                                  </div>
                                  <div className="text-right">
                                    {student.scholarshipDiscountIDR > 0 && (
                                      <p className="text-[10px] text-slate-400 line-through tabular-nums">
                                        {formatIDR(student.baseFeeIDR)}
                                      </p>
                                    )}
                                    <p className="text-sm font-extrabold text-[#2D1216] tabular-nums">
                                      {formatIDR(student.totalDueIDR)}
                                    </p>
                                  </div>
                                </div>
                              </div>

                              {/* Clean Actions */}
                              <div className="pt-3 border-t border-slate-100 flex items-center justify-between gap-2">
                                <button
                                  type="button"
                                  onClick={() => void handleTogglePayment(student)}
                                  className={`px-3 py-1.5 rounded-lg text-[11px] font-bold border transition-colors ${
                                    student.paymentStatus === "PAID"
                                      ? "border-slate-200 text-slate-600 hover:bg-slate-50"
                                      : "border-[#7F101D] bg-[#7F101D] text-white hover:bg-[#5E0A14]"
                                  }`}
                                >
                                  {student.paymentStatus === "PAID"
                                    ? "Set Belum Bayar"
                                    : "Tandai Lunas"}
                                </button>
                                <div className="flex items-center gap-1.5">
                                  <button
                                    type="button"
                                    onClick={() => openEditModal(student)}
                                    className="px-2.5 py-1.5 rounded-lg text-[11px] font-semibold border border-slate-200 text-slate-600 hover:text-[#7F101D]"
                                  >
                                    Edit
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() => void handleDeleteStudent(student)}
                                    className="px-2.5 py-1.5 rounded-lg text-[11px] font-semibold border border-red-100 text-red-600 hover:bg-red-50"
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
                ))}
            </div>
          )}
        </main>

        {/* Column 3: Right White Rail (mirrors "Account Balance" panel with maroon icon badges) */}
        <aside className="hidden xl:flex flex-col justify-between w-72 shrink-0 bg-white border-l border-slate-100 px-6 py-7">
          <div className="space-y-6">
            <h2 className="text-sm font-bold text-[#2D1216]">Ringkasan Keuangan</h2>

            <div className="space-y-5">
              {/* Balance 1: Terbayar */}
              <div className="flex items-center gap-3.5">
                <div className="w-11 h-11 rounded-xl bg-[#7F101D] text-white font-bold text-xs flex items-center justify-center shrink-0 shadow-sm">
                  Rp
                </div>
                <div className="min-w-0">
                  <p className="text-xs font-bold text-[#2D1216]">Sudah Terbayar</p>
                  <p className="text-sm font-semibold text-emerald-700 tabular-nums mt-0.5">
                    {formatIDR(summary.totalCollectedIDR)}
                  </p>
                </div>
              </div>

              {/* Balance 2: Sisa Tagihan */}
              <div className="flex items-center gap-3.5">
                <div className="w-11 h-11 rounded-xl bg-[#7F101D] text-white font-bold text-sm flex items-center justify-center shrink-0 shadow-sm">
                  !
                </div>
                <div className="min-w-0">
                  <p className="text-xs font-bold text-[#2D1216]">Sisa Tagihan</p>
                  <p className="text-sm font-semibold text-[#7F101D] tabular-nums mt-0.5">
                    {formatIDR(summary.totalOutstandingIDR)}
                  </p>
                </div>
              </div>

              {/* Balance 3: Total Beasiswa */}
              <div className="flex items-center gap-3.5">
                <div className="w-11 h-11 rounded-xl bg-[#7F101D] text-white font-bold text-sm flex items-center justify-center shrink-0 shadow-sm">
                  %
                </div>
                <div className="min-w-0">
                  <p className="text-xs font-bold text-[#2D1216]">Potongan Beasiswa</p>
                  <p className="text-sm font-semibold text-slate-600 tabular-nums mt-0.5">
                    {formatIDR(summary.totalScholarshipDiscountIDR)}
                  </p>
                </div>
              </div>

              {/* Balance 4: Total Siswa */}
              <div className="flex items-center gap-3.5">
                <div className="w-11 h-11 rounded-xl bg-[#7F101D] text-white font-bold text-sm flex items-center justify-center shrink-0 shadow-sm">
                  #
                </div>
                <div className="min-w-0">
                  <p className="text-xs font-bold text-[#2D1216]">Siswa Aktif</p>
                  <p className="text-xs text-slate-500 mt-0.5">
                    <span className="font-bold text-[#2D1216]">{summary.totalStudents}</span> total
                    • {summary.paidCount} lunas
                  </p>
                </div>
              </div>
            </div>

            <div className="pt-5 border-t border-slate-100 space-y-2.5">
              <p className="text-[11px] font-semibold text-slate-400">Aksi Cepat</p>
              <button
                type="button"
                onClick={() => openCreateModal()}
                className="w-full rounded-xl bg-[#FDF2F3] hover:bg-[#7F101D] hover:text-white text-[#7F101D] text-xs font-bold py-2.5 px-3 transition-colors"
              >
                + Input Siswa Baru
              </button>
              <button
                type="button"
                onClick={() => navigateSection("cards")}
                className="w-full rounded-xl bg-[#FDF2F3] hover:bg-[#7F101D] hover:text-white text-[#7F101D] text-xs font-bold py-2.5 px-3 transition-colors"
              >
                Buka Kartu per Kelas
              </button>
            </div>
          </div>

          <div className="pt-4 border-t border-slate-100 text-[11px] text-slate-400 flex items-center justify-between">
            <span>Portal Internal</span>
            <span className="font-semibold text-slate-500">NASW 2026</span>
          </div>
        </aside>
      </div>

      {/* Input / Edit Modal */}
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
