"use client";

import { useRouter } from "next/navigation";
import { useCallback, useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { SITE_CONFIG } from "@/config/site";
import {
  ADMIN_ROLE_LABELS,
  canDeleteRecords,
  canManageEmailRecipients,
  canManageFinance,
  canManageStudents,
  canManageUsers,
  canViewAudit,
  type AdminRole,
  type PublicAdminUser
} from "@/modules/admin-users/domain/admin-user";
import { AdminAccountSecurityPanel } from "@/modules/admin-users/presentation/components/AdminAccountSecurityPanel";
import type { AuditLogRecord } from "@/modules/audit/domain/audit-log";
import { AuditLogPanel } from "@/modules/audit/presentation/components/AuditLogPanel";
import type { EmailRecipientRecord } from "@/modules/notifications/domain/email-recipient";
import { EmailRecipientsPanel } from "@/modules/notifications/presentation/components/EmailRecipientsPanel";
import type { DanceProgram } from "@/modules/programs";
import type { SerializedRegistration } from "@/modules/registration/application/use-cases/manage-registrations";
import type { RegistrationStatus } from "@/modules/registration/domain/entities/registration";
import type {
  MonthlySppSummary,
  SppLedgerRow
} from "@/modules/spp/domain/spp-record";
import {
  PaymentReceiptModal,
  type ReceiptModalData
} from "@/modules/spp/presentation/components/PaymentReceiptModal";
import {
  SppLedgerPanel,
  type SppExportSnapshot
} from "@/modules/spp/presentation/components/SppLedgerPanel";
import {
  formatIDR,
  generateReceiptNumber,
  getStudentMembershipStatus,
  getStudentSppStartPeriod,
  getStudentUniformStatus,
  MEMBERSHIP_STATUS_LABELS,
  OFFICIAL_FEES_IDR,
  summarizeStudents,
  UNIFORM_STATUS_LABELS,
  type PaymentStatus,
  type StudentRecord
} from "@/modules/students/domain/entities/student";
import { AdminPrintReportSheet } from "@/modules/students/presentation/components/AdminPrintReportSheet";
import { StudentDetailDrawer } from "@/modules/students/presentation/components/StudentDetailDrawer";
import { StudentFormModal } from "@/modules/students/presentation/components/StudentFormModal";
import type { StudentInputPayload } from "@/modules/students/presentation/schemas/student-schema";
import { AdminSlidePager, useSlidePagination } from "@/shared/components/AdminSlidePager";
import { downloadAdminExcelReport } from "@/shared/utils/admin-report";
import {
  buildAuditReportPayload,
  buildRegistrationsReportPayload,
  buildSppLedgerReportPayload,
  buildStudentsReportPayload
} from "@/shared/utils/admin-report-builders";
import { buildCsvContent } from "@/shared/utils/csv";
import {
  buildInitialBillReminderWaLink,
  formatPeriodIndonesian
} from "@/shared/utils/whatsapp-templates";

const LEGACY_STORAGE_KEY = "nasw_admin_students_v1";

interface AdminDashboardClientProps {
  readonly currentUser: {
    readonly userId: string;
    readonly username: string;
    readonly displayName: string;
    readonly role: AdminRole;
  };
  readonly initialStudents: readonly StudentRecord[];
  readonly initialRegistrations: readonly SerializedRegistration[];
  readonly initialSppPeriod: string;
  readonly initialSppRows: readonly SppLedgerRow[];
  readonly initialSppSummary: MonthlySppSummary;
  readonly initialAuditLogs: readonly AuditLogRecord[];
  readonly initialAdminUsers: readonly PublicAdminUser[];
  readonly initialEmailRecipients: readonly EmailRecipientRecord[];
  readonly emailProviderStatus: {
    readonly configured: boolean;
    readonly provider: "smtp" | "resend" | "none";
    readonly senderEmail: string | null;
  };
  readonly programs: readonly DanceProgram[];
  readonly storageMode: "postgresql" | "vercel-blob" | "json-file";
  readonly usingDefaultSecurity: boolean;
}

type NavSection =
  | "dashboard"
  | "registrations"
  | "students"
  | "spp"
  | "cards"
  | "scholarship"
  | "unpaid"
  | "email"
  | "audit"
  | "users";

type PaymentFilter = "ALL" | PaymentStatus;
type ScholarshipFilter = "ALL" | "SCHOLARSHIP" | "REGULAR";
type RegistrationFilter = "ALL" | RegistrationStatus;
type StudentSort = "date_desc" | "date_asc" | "name_asc" | "due_desc";

const CLASS_DOT_COLORS: Record<string, string> = {
  "kelas-ngrayung": "bg-[#0E3A5D]",
  "kelas-tawing": "bg-[#8B0000]",
  "kelas-sindhet": "bg-[#C5961C]",
  "kelas-lumaksono": "bg-[#155E75]",
  "kelas-nikelwarti": "bg-[#1E2638]",
  "kelas-privat-tari": "bg-[#5B21B6]"
};

function formatDateId(isoDate: string): string {
  const datePart = isoDate.slice(0, 10);
  const parts = datePart.split("-");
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

function toWaHref(phone: string, text?: string): string {
  const digits = phone.replace(/\D/g, "");
  const normalized = digits.startsWith("0") ? `62${digits.slice(1)}` : digits;
  return text
    ? `https://wa.me/${normalized}?text=${encodeURIComponent(text)}`
    : `https://wa.me/${normalized}`;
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

function getRegistrationBadge(status: RegistrationStatus): {
  label: string;
  className: string;
} {
  if (status === "ACCEPTED") {
    return { label: "Diterima", className: "bg-emerald-50 text-emerald-700 border-emerald-200" };
  }
  if (status === "CONTACTED") {
    return { label: "Dihubungi", className: "bg-sky-50 text-sky-700 border-sky-200" };
  }
  if (status === "REJECTED") {
    return { label: "Ditolak", className: "bg-slate-100 text-slate-600 border-slate-200" };
  }
  return { label: "Menunggu", className: "bg-amber-50 text-amber-800 border-amber-200" };
}

function studentToPayload(student: StudentRecord, nextStatus?: PaymentStatus): StudentInputPayload {
  const targetStatus = nextStatus ?? student.paymentStatus;
  const percentDiscount = Math.round(
    (student.baseFeeIDR * student.scholarshipPercent) / 100
  );
  const isCustomNominal =
    student.hasScholarship &&
    student.scholarshipDiscountIDR > 0 &&
    (student.scholarshipPercent === 0 ||
      percentDiscount !== student.scholarshipDiscountIDR);

  return {
    fullName: student.fullName,
    classSlug: student.classSlug as StudentInputPayload["classSlug"],
    enrollmentDate: student.enrollmentDate,
    membershipStatus: getStudentMembershipStatus(student),
    sppStartPeriod: getStudentSppStartPeriod(student),
    age: student.age,
    schoolName: student.schoolName ?? "",
    guardianName: student.guardianName ?? "",
    phone: student.phone,
    address: student.address ?? "",
    includeRegistrationFee: student.includeRegistrationFee,
    includeMonthlySpp: student.includeMonthlySpp,
    uniformType: student.uniformType,
    uniformSize: student.uniformSize ?? "",
    uniformStatus: getStudentUniformStatus(student),
    extraFeeIDR: student.extraFeeIDR,
    hasScholarship: student.hasScholarship,
    scholarshipType: student.scholarshipType ?? "",
    scholarshipPercent: isCustomNominal ? 0 : student.scholarshipPercent,
    customDiscountIDR: isCustomNominal ? student.scholarshipDiscountIDR : 0,
    paymentStatus: targetStatus,
    paidAmountIDR: targetStatus === "PARTIAL" ? student.paidAmountIDR : 0,
    notes: student.notes ?? ""
  };
}

function formatFieldErrors(fieldErrors?: Record<string, string[]>): string | null {
  if (!fieldErrors) return null;
  const messages = Object.values(fieldErrors).flat().filter(Boolean);
  return messages.length > 0 ? messages.join(" ") : null;
}

export function AdminDashboardClient({
  currentUser,
  initialStudents,
  initialRegistrations,
  initialSppPeriod,
  initialSppRows,
  initialSppSummary,
  initialAuditLogs,
  initialAdminUsers,
  initialEmailRecipients,
  emailProviderStatus,
  programs,
  storageMode,
  usingDefaultSecurity
}: AdminDashboardClientProps) {
  const router = useRouter();
  const handleUnauthorized = useCallback(() => {
    router.replace("/admin/login");
  }, [router]);
  const handleCloseDrawer = useCallback(() => {
    setDrawerStudentId(null);
  }, []);
  const allowManageStudents = canManageStudents(currentUser.role);
  const allowManageFinance = canManageFinance(currentUser.role);
  const allowDelete = canDeleteRecords(currentUser.role);
  const allowViewAudit = canViewAudit(currentUser.role);
  const allowManageUsers = canManageUsers(currentUser.role);
  const allowManageEmails = canManageEmailRecipients(currentUser.role);

  const [students, setStudents] = useState<StudentRecord[]>([...initialStudents]);
  const [registrations, setRegistrations] = useState<SerializedRegistration[]>([
    ...initialRegistrations
  ]);
  const [sppSummary, setSppSummary] = useState<MonthlySppSummary>(initialSppSummary);
  const [sppSnapshot, setSppSnapshot] = useState<SppExportSnapshot>({
    period: initialSppPeriod,
    rows: initialSppRows,
    summary: initialSppSummary,
    filterDescription: `Periode ${formatPeriodIndonesian(initialSppPeriod)} • Jatuh Tempo Tgl ${initialSppSummary.dueDay}`
  });
  const [exportingExcel, setExportingExcel] = useState(false);
  const [auditLogs, setAuditLogs] = useState<AuditLogRecord[]>([...initialAuditLogs]);
  const [refreshingAudit, setRefreshingAudit] = useState(false);
  const [activeNav, setActiveNav] = useState<NavSection>("dashboard");
  const [selectedStudentId, setSelectedStudentId] = useState<string | null>(
    initialStudents[0]?.id ?? null
  );
  const [drawerStudentId, setDrawerStudentId] = useState<string | null>(null);
  const [activeReceipt, setActiveReceipt] = useState<ReceiptModalData | null>(null);
  const [showWelcomeBanner, setShowWelcomeBanner] = useState(true);
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [profileMenuOpen, setProfileMenuOpen] = useState(false);
  const [loggingOut, setLoggingOut] = useState(false);
  const [syncing, setSyncing] = useState(false);
  const [lastSyncedAt, setLastSyncedAt] = useState<string | null>(null);
  const [idleMode, setIdleMode] = useState<"active" | "resting" | "sleeping">("active");
  const [busyRecordId, setBusyRecordId] = useState<string | null>(null);

  const [searchQuery, setSearchQuery] = useState("");
  const [classFilter, setClassFilter] = useState<string>("ALL");
  const [paymentFilter, setPaymentFilter] = useState<PaymentFilter>("ALL");
  const [scholarshipFilter, setScholarshipFilter] = useState<ScholarshipFilter>("ALL");
  const [registrationFilter, setRegistrationFilter] = useState<RegistrationFilter>("ALL");
  const [studentSort, setStudentSort] = useState<StudentSort>("date_desc");

  const [modalOpen, setModalOpen] = useState(false);
  const [editingStudent, setEditingStudent] = useState<StudentRecord | null>(null);
  const [defaultModalClass, setDefaultModalClass] = useState<string | undefined>(undefined);
  const [submitting, setSubmitting] = useState(false);
  const [serverError, setServerError] = useState<string | null>(null);
  const [toast, setToast] = useState<{ message: string; variant: "info" | "error" } | null>(
    null
  );

  const profileMenuRef = useRef<HTMLDivElement | null>(null);
  const syncInFlightRef = useRef(false);
  const lastActivityAtRef = useRef<number>(Date.now());
  const idleModeRef = useRef<"active" | "resting" | "sleeping">("active");

  const programMap = useMemo(() => {
    const map = new Map<string, DanceProgram>();
    for (const p of programs) map.set(p.slug, p);
    return map;
  }, [programs]);

  // Scrub any legacy unencrypted student PII from browser localStorage
  useEffect(() => {
    try {
      window.localStorage.removeItem(LEGACY_STORAGE_KEY);
    } catch {
      // Ignore storage access errors
    }
  }, []);

  // Close profile dropdown on outside click or Escape key
  useEffect(() => {
    if (!profileMenuOpen) return;
    const onPointerDown = (e: PointerEvent) => {
      if (profileMenuRef.current && !profileMenuRef.current.contains(e.target as Node)) {
        setProfileMenuOpen(false);
      }
    };
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") setProfileMenuOpen(false);
    };
    document.addEventListener("pointerdown", onPointerDown);
    document.addEventListener("keydown", onKeyDown);
    return () => {
      document.removeEventListener("pointerdown", onPointerDown);
      document.removeEventListener("keydown", onKeyDown);
    };
  }, [profileMenuOpen]);

  const showToast = useCallback((message: string, variant: "info" | "error" = "info") => {
    setToast({ message, variant });
    window.setTimeout(() => {
      setToast((curr) => (curr?.message === message ? null : curr));
    }, 3600);
  }, []);

  const summary = useMemo(() => summarizeStudents(students), [students]);

  const registrationSummary = useMemo(() => {
    let pendingCount = 0;
    let contactedCount = 0;
    let acceptedCount = 0;
    let rejectedCount = 0;
    for (const r of registrations) {
      if (r.status === "PENDING") pendingCount++;
      else if (r.status === "CONTACTED") contactedCount++;
      else if (r.status === "ACCEPTED") acceptedCount++;
      else if (r.status === "REJECTED") rejectedCount++;
    }
    return {
      total: registrations.length,
      pendingCount,
      contactedCount,
      acceptedCount,
      rejectedCount
    };
  }, [registrations]);

  const featuredStudent = useMemo(() => {
    return students.find((s) => s.id === selectedStudentId) ?? students[0] ?? null;
  }, [students, selectedStudentId]);

  const drawerStudent = useMemo(() => {
    if (!drawerStudentId) return null;
    return students.find((s) => s.id === drawerStudentId) ?? null;
  }, [students, drawerStudentId]);

  const openInitialBillReceipt = useCallback(
    (student: StudentRecord) => {
      const programName = programMap.get(student.classSlug)?.name ?? student.classSlug;
      const items: { label: string; amountIDR: number }[] = [];
      if (student.includeRegistrationFee) {
        items.push({
          label: "Biaya Pendaftaran Siswa Baru",
          amountIDR: OFFICIAL_FEES_IDR.registration
        });
      }
      if (student.includeMonthlySpp) {
        items.push({
          label: "SPP Bulan Pertama",
          amountIDR: OFFICIAL_FEES_IDR.monthlySpp
        });
      }
      if (student.uniformType === "child") {
        items.push({
          label: `Seragam Latihan Anak${student.uniformSize ? ` (Ukuran ${student.uniformSize})` : ""}`,
          amountIDR: OFFICIAL_FEES_IDR.uniformChild
        });
      } else if (student.uniformType === "adult") {
        items.push({
          label: `Seragam Latihan Dewasa${student.uniformSize ? ` (Ukuran ${student.uniformSize})` : ""}`,
          amountIDR: OFFICIAL_FEES_IDR.uniformAdult
        });
      }
      if (student.extraFeeIDR > 0) {
        items.push({
          label: "Biaya Tambahan / Perlengkapan",
          amountIDR: student.extraFeeIDR
        });
      }
      if (items.length === 0) {
        items.push({ label: "Administrasi Siswa", amountIDR: student.baseFeeIDR });
      }

      setActiveReceipt({
        receiptNo:
          student.receiptNo ??
          generateReceiptNumber("REG", student.enrollmentDate, student.studentCode),
        issuedDate: student.updatedAt,
        studentName: student.fullName,
        studentCode: student.studentCode,
        programName,
        phone: student.phone,
        guardianName: student.guardianName,
        itemLabel: "Registrasi & Perlengkapan Awal",
        items,
        discountIDR: student.scholarshipDiscountIDR,
        totalDueIDR: student.totalDueIDR,
        amountPaidIDR: student.paidAmountIDR,
        statusLabel:
          student.paymentStatus === "PAID"
            ? "LUNAS"
            : student.paymentStatus === "PARTIAL"
              ? "CICILAN"
              : "BELUM BAYAR",
        recordedBy: currentUser.displayName,
        notes: student.notes
      });
    },
    [programMap, currentUser.displayName]
  );

  const scholarshipStudents = useMemo(
    () => students.filter((s) => s.hasScholarship),
    [students]
  );

  const filteredStudents = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    const matched = students.filter((s) => {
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

    return [...matched].sort((a, b) => {
      if (studentSort === "date_asc") {
        return a.enrollmentDate.localeCompare(b.enrollmentDate);
      }
      if (studentSort === "name_asc") {
        return a.fullName.localeCompare(b.fullName, "id");
      }
      if (studentSort === "due_desc") {
        const remA = Math.max(0, a.totalDueIDR - a.paidAmountIDR);
        const remB = Math.max(0, b.totalDueIDR - b.paidAmountIDR);
        return remB - remA || b.totalDueIDR - a.totalDueIDR;
      }
      return b.enrollmentDate.localeCompare(a.enrollmentDate);
    });
  }, [
    students,
    activeNav,
    searchQuery,
    classFilter,
    paymentFilter,
    scholarshipFilter,
    studentSort,
    programMap
  ]);

  const filteredRegistrations = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return registrations.filter((r) => {
      if (registrationFilter !== "ALL" && r.status !== registrationFilter) return false;
      if (classFilter !== "ALL" && r.programSlug !== classFilter) return false;
      if (!q) return true;
      const clsName = programMap.get(r.programSlug)?.name.toLowerCase() ?? "";
      return (
        r.fullName.toLowerCase().includes(q) ||
        r.registrationNo.toLowerCase().includes(q) ||
        r.email.toLowerCase().includes(q) ||
        r.phone.toLowerCase().includes(q) ||
        clsName.includes(q) ||
        (r.guardianName ?? "").toLowerCase().includes(q)
      );
    });
  }, [registrations, registrationFilter, classFilter, searchQuery, programMap]);

  const studentsByClass = useMemo(() => {
    return programs.map((program) => {
      const members = filteredStudents.filter((s) => s.classSlug === program.slug);
      const totalAll = students.filter((s) => s.classSlug === program.slug).length;
      const paidCount = members.filter((s) => s.paymentStatus === "PAID").length;
      const scholarshipCount = members.filter((s) => s.hasScholarship).length;
      return { program, members, totalAll, paidCount, scholarshipCount };
    });
  }, [programs, filteredStudents, students]);

  const cardDeckEntries = useMemo(() => {
    return studentsByClass
      .filter((g) => classFilter === "ALL" || g.program.slug === classFilter)
      .flatMap((g) => g.members.map((student) => ({ student, program: g.program })));
  }, [studentsByClass, classFilter]);

  const dashboardRecentStudentsPager = useSlidePagination(students, 5);
  const dashboardClassPager = useSlidePagination(programs, 5);
  const dashboardScholarshipPager = useSlidePagination(scholarshipStudents, 2);
  const registrationsPager = useSlidePagination(filteredRegistrations, 6);
  const studentsPager = useSlidePagination(filteredStudents, 7);
  const cardsPager = useSlidePagination(cardDeckEntries, 4);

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
      setRegistrationFilter("ALL");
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

  const handleSyncFromServer = useCallback(
    async (options?: { silent?: boolean }) => {
      if (syncInFlightRef.current) return;
      syncInFlightRef.current = true;
      const silent = options?.silent ?? false;
      if (!silent) setSyncing(true);

      try {
        const [studentsRes, regsRes, sppRes] = await Promise.all([
          fetch("/api/students", { cache: "no-store" }),
          fetch("/api/registrations", { cache: "no-store" }),
          fetch(`/api/spp?period=${encodeURIComponent(initialSppPeriod)}`, { cache: "no-store" })
        ]);

        if (studentsRes.status === 401 || regsRes.status === 401 || sppRes.status === 401) {
          router.replace("/admin/login");
          return;
        }

        if (!studentsRes.ok || !regsRes.ok) {
          if (!silent) showToast("Gagal menyinkronkan data dari server.", "error");
          return;
        }

        const [studentsData, regsData, sppData] = (await Promise.all([
          studentsRes.json(),
          regsRes.json(),
          sppRes.ok ? sppRes.json() : Promise.resolve({})
        ])) as [
          { students?: StudentRecord[] },
          { registrations?: SerializedRegistration[] },
          { summary?: MonthlySppSummary }
        ];

        if (Array.isArray(studentsData.students)) {
          const latestStudents = studentsData.students;
          setStudents(latestStudents);
          setSelectedStudentId((curr) =>
            latestStudents.some((s) => s.id === curr)
              ? curr
              : (latestStudents[0]?.id ?? null)
          );
        }
        if (Array.isArray(regsData.registrations)) {
          setRegistrations(regsData.registrations);
        }
        if (sppData.summary) {
          setSppSummary(sppData.summary);
        }
        setLastSyncedAt(
          new Intl.DateTimeFormat("id-ID", {
            hour: "2-digit",
            minute: "2-digit",
            second: "2-digit"
          }).format(new Date())
        );
        if (!silent) {
          showToast("Data siswa dan pendaftar berhasil disinkronkan.");
        }
      } catch {
        if (!silent) showToast("Gangguan jaringan saat menyinkronkan data.", "error");
      } finally {
        syncInFlightRef.current = false;
        if (!silent) setSyncing(false);
      }
    },
    [initialSppPeriod, router, showToast]
  );

  // Smart 2-stage Idle Sleep + Quota-Friendly Sync:
  // - 4 min no user activity -> pause all background polling so Neon Postgres auto-sleeps (0 CU-hours)
  // - 30 min no user activity -> show gentle Rest Screen until admin clicks resume & sync
  useEffect(() => {
    let lastAutoSyncAt = Date.now();
    let lastActivityThrottle = Date.now();
    const FOCUS_COOLDOWN_MS = 30_000;
    const INTERVAL_MS = 180_000;
    const IDLE_REST_MS = 4 * 60_000;
    const DEEP_SLEEP_MS = 30 * 60_000;

    const triggerSilentSync = (forceInterval = false) => {
      const now = Date.now();
      if (idleModeRef.current !== "active") return;
      if (now - lastActivityAtRef.current >= IDLE_REST_MS) return;
      if (!forceInterval && now - lastAutoSyncAt < FOCUS_COOLDOWN_MS) {
        return;
      }
      if (
        document.visibilityState === "visible" &&
        !modalOpen &&
        !submitting &&
        busyRecordId === null
      ) {
        lastAutoSyncAt = now;
        void handleSyncFromServer({ silent: true });
      }
    };

    const markUserActive = () => {
      const now = Date.now();
      // Deep sleep overlay requires explicit click on "Aktifkan Kembali" so accidental mouse bumps do not wake DB
      if (idleModeRef.current === "sleeping") return;
      if (now - lastActivityThrottle < 1000 && idleModeRef.current === "active") {
        return;
      }
      lastActivityThrottle = now;
      const wasResting = idleModeRef.current === "resting";
      lastActivityAtRef.current = now;
      if (wasResting) {
        idleModeRef.current = "active";
        setIdleMode("active");
        triggerSilentSync(false);
      }
    };

    const evaluateIdleState = () => {
      const elapsed = Date.now() - lastActivityAtRef.current;
      if (elapsed >= DEEP_SLEEP_MS) {
        if (idleModeRef.current !== "sleeping") {
          idleModeRef.current = "sleeping";
          setIdleMode("sleeping");
        }
      } else if (elapsed >= IDLE_REST_MS || document.visibilityState !== "visible") {
        if (idleModeRef.current === "active") {
          idleModeRef.current = "resting";
          setIdleMode("resting");
        }
      }
    };

    const onInterval = () => {
      evaluateIdleState();
      triggerSilentSync(true);
    };

    const onFocusOrVisibility = () => {
      if (document.visibilityState === "visible") {
        if (idleModeRef.current === "resting") {
          lastActivityAtRef.current = Date.now();
          idleModeRef.current = "active";
          setIdleMode("active");
        }
        triggerSilentSync(false);
      } else {
        evaluateIdleState();
      }
    };

    const idleCheckId = window.setInterval(evaluateIdleState, 30_000);
    const intervalId = window.setInterval(onInterval, INTERVAL_MS);
    window.addEventListener("pointerdown", markUserActive, { passive: true });
    window.addEventListener("mousemove", markUserActive, { passive: true });
    window.addEventListener("keydown", markUserActive, { passive: true });
    window.addEventListener("scroll", markUserActive, { passive: true });
    window.addEventListener("touchstart", markUserActive, { passive: true });
    window.addEventListener("wheel", markUserActive, { passive: true });
    window.addEventListener("focus", onFocusOrVisibility);
    document.addEventListener("visibilitychange", onFocusOrVisibility);

    return () => {
      window.clearInterval(idleCheckId);
      window.clearInterval(intervalId);
      window.removeEventListener("pointerdown", markUserActive);
      window.removeEventListener("mousemove", markUserActive);
      window.removeEventListener("keydown", markUserActive);
      window.removeEventListener("scroll", markUserActive);
      window.removeEventListener("touchstart", markUserActive);
      window.removeEventListener("wheel", markUserActive);
      window.removeEventListener("focus", onFocusOrVisibility);
      document.removeEventListener("visibilitychange", onFocusOrVisibility);
    };
  }, [handleSyncFromServer, modalOpen, submitting, busyRecordId]);

  const handleResumeFromSleep = useCallback(() => {
    lastActivityAtRef.current = Date.now();
    idleModeRef.current = "active";
    setIdleMode("active");
    void handleSyncFromServer({ silent: false });
  }, [handleSyncFromServer]);

  const handleLogout = async () => {
    setLoggingOut(true);
    try {
      try {
        window.localStorage.removeItem(LEGACY_STORAGE_KEY);
      } catch {
        // Ignore storage errors
      }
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
        const data = (await res.json()) as {
          student?: StudentRecord;
          error?: string;
          fieldErrors?: Record<string, string[]>;
        };

        if (!res.ok || !data.student) {
          setServerError(
            formatFieldErrors(data.fieldErrors) ??
              data.error ??
              "Gagal memperbarui data siswa."
          );
          return;
        }

        const updated = data.student;
        setStudents((prev) => prev.map((s) => (s.id === updated.id ? updated : s)));
        setSelectedStudentId(updated.id);
        setModalOpen(false);
        showToast(`Data ${updated.fullName} berhasil diperbarui.`);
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
        const data = (await res.json()) as {
          student?: StudentRecord;
          error?: string;
          fieldErrors?: Record<string, string[]>;
        };

        if (!res.ok || !data.student) {
          setServerError(
            formatFieldErrors(data.fieldErrors) ??
              data.error ??
              "Gagal menyimpan data siswa baru."
          );
          return;
        }

        const created = data.student;
        setStudents((prev) => [created, ...prev]);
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
    setBusyRecordId(student.id);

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
      const data = (await res.json()) as { student?: StudentRecord; error?: string };
      if (!res.ok || !data.student) {
        showToast(data.error ?? "Gagal mengubah status pembayaran.", "error");
        return;
      }

      const updated = data.student;
      setStudents((prev) => prev.map((s) => (s.id === updated.id ? updated : s)));
      showToast(
        `${updated.fullName} ditandai ${updated.paymentStatus === "PAID" ? "Lunas" : "Belum Bayar"}.`
      );
    } catch {
      showToast("Gangguan jaringan saat memperbarui status pembayaran.", "error");
    } finally {
      setBusyRecordId(null);
    }
  };

  const handleDeleteStudent = async (student: StudentRecord) => {
    const confirmed = window.confirm(
      `Hapus data siswa "${student.fullName}" (${student.studentCode}) dari daftar?`
    );
    if (!confirmed) return;

    setBusyRecordId(student.id);
    try {
      const res = await fetch(`/api/students/${student.id}`, { method: "DELETE" });
      if (res.status === 401) {
        router.replace("/admin/login");
        return;
      }
      const data = (await res.json()) as { deleted?: boolean; error?: string };
      if (!res.ok || !data.deleted) {
        showToast(data.error ?? "Gagal menghapus data siswa.", "error");
        return;
      }

      const remainingStudents = students.filter((s) => s.id !== student.id);
      setStudents(remainingStudents);
      if (selectedStudentId === student.id) {
        setSelectedStudentId(remainingStudents[0]?.id ?? null);
      }
      showToast(`Data ${student.fullName} berhasil dihapus.`);
    } catch {
      showToast("Gangguan jaringan saat menghapus data siswa.", "error");
    } finally {
      setBusyRecordId(null);
    }
  };

  const isRegistrationLinkedToStudent = useCallback(
    (reg: SerializedRegistration) =>
      students.some((s) => (s.notes ?? "").includes(reg.registrationNo)),
    [students]
  );

  const handleEnrollRegistration = async (reg: SerializedRegistration) => {
    const progName = programMap.get(reg.programSlug)?.name ?? reg.programSlug;
    const isSyncOnly = reg.status === "ACCEPTED" && !isRegistrationLinkedToStudent(reg);
    const confirmed = window.confirm(
      isSyncOnly
        ? `Masukkan pendaftar "${reg.fullName}" (${reg.registrationNo}) yang sudah berstatus Diterima ke daftar Semua Siswa (${progName})?`
        : `Terima pendaftar "${reg.fullName}" (${reg.registrationNo}) dan masukkan langsung sebagai siswa aktif pada ${progName}?`
    );
    if (!confirmed) return;

    setBusyRecordId(reg.id);
    try {
      const res = await fetch(`/api/registrations/${reg.id}/enroll`, {
        method: "POST"
      });
      if (res.status === 401) {
        router.replace("/admin/login");
        return;
      }
      const data = (await res.json()) as {
        student?: StudentRecord;
        registration?: SerializedRegistration;
        error?: string;
      };

      if (!res.ok || !data.student || !data.registration) {
        showToast(data.error ?? "Gagal menerima pendaftar menjadi siswa.", "error");
        return;
      }

      const createdStudent = data.student;
      const updatedReg = data.registration;
      setStudents((prev) => [
        createdStudent,
        ...prev.filter((s) => s.id !== createdStudent.id)
      ]);
      setRegistrations((prev) =>
        prev.map((r) => (r.id === updatedReg.id ? updatedReg : r))
      );
      setSelectedStudentId(createdStudent.id);
      showToast(
        `${createdStudent.fullName} resmi masuk ke Semua Siswa (${createdStudent.studentCode}).`
      );
      void handleSyncFromServer({ silent: true });
      void handleRefreshAudit();
    } catch {
      showToast("Gangguan jaringan saat memproses penerimaan siswa.", "error");
    } finally {
      setBusyRecordId(null);
    }
  };

  const handleRegistrationStatusChange = async (
    reg: SerializedRegistration,
    nextStatus: RegistrationStatus
  ) => {
    if (reg.status === nextStatus) return;

    // Choosing "Diterima" from the dropdown must enroll the applicant directly into Semua Siswa
    if (nextStatus === "ACCEPTED") {
      await handleEnrollRegistration(reg);
      return;
    }

    setBusyRecordId(reg.id);

    try {
      const res = await fetch(`/api/registrations/${reg.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status: nextStatus })
      });
      if (res.status === 401) {
        router.replace("/admin/login");
        return;
      }
      const data = (await res.json()) as {
        registration?: SerializedRegistration;
        student?: StudentRecord | null;
        error?: string;
      };
      if (!res.ok || !data.registration) {
        showToast(data.error ?? "Gagal memperbarui status pendaftaran.", "error");
        return;
      }

      const updated = data.registration;
      setRegistrations((prev) => prev.map((r) => (r.id === updated.id ? updated : r)));
      if (data.student) {
        const enrolledStudent = data.student;
        setStudents((prev) => [
          enrolledStudent,
          ...prev.filter((s) => s.id !== enrolledStudent.id)
        ]);
      }
      showToast(`Status ${updated.registrationNo} diperbarui ke ${getRegistrationBadge(updated.status).label}.`);
      void handleRefreshAudit();
    } catch {
      showToast("Gangguan jaringan saat memperbarui pendaftaran.", "error");
    } finally {
      setBusyRecordId(null);
    }
  };

  const handleDeleteRegistration = async (reg: SerializedRegistration) => {
    const confirmed = window.confirm(
      `Hapus data pendaftaran "${reg.fullName}" (${reg.registrationNo})?`
    );
    if (!confirmed) return;

    setBusyRecordId(reg.id);
    try {
      const res = await fetch(`/api/registrations/${reg.id}`, {
        method: "DELETE"
      });
      if (res.status === 401) {
        router.replace("/admin/login");
        return;
      }
      const data = (await res.json()) as { deleted?: boolean; error?: string };
      if (!res.ok || !data.deleted) {
        showToast(data.error ?? "Gagal menghapus data pendaftaran.", "error");
        return;
      }

      setRegistrations((prev) => prev.filter((r) => r.id !== reg.id));
      showToast(`Pendaftaran ${reg.registrationNo} telah dihapus.`);
    } catch {
      showToast("Gangguan jaringan saat menghapus pendaftaran.", "error");
    } finally {
      setBusyRecordId(null);
    }
  };

  const currentReportPayload = useMemo(() => {
    const printedByName = currentUser.displayName;
    const printedByRole = ADMIN_ROLE_LABELS[currentUser.role];

    if (activeNav === "registrations") {
      const descParts: string[] = [];
      if (registrationFilter !== "ALL") {
        descParts.push(`Status: ${getRegistrationBadge(registrationFilter).label}`);
      }
      if (searchQuery.trim()) descParts.push(`Pencarian: "${searchQuery.trim()}"`);
      return buildRegistrationsReportPayload({
        registrations: filteredRegistrations,
        programs,
        filterDescription: descParts.length > 0 ? descParts.join(" • ") : "Seluruh Pendaftar Online",
        printedByName,
        printedByRole
      });
    }

    if (activeNav === "spp") {
      return buildSppLedgerReportPayload({
        period: sppSnapshot.period,
        rows: sppSnapshot.rows,
        summary: sppSnapshot.summary,
        programs,
        filterDescription: sppSnapshot.filterDescription,
        printedByName,
        printedByRole
      });
    }

    if (activeNav === "audit") {
      return buildAuditReportPayload({
        logs: auditLogs,
        printedByName,
        printedByRole
      });
    }

    const exportList = activeNav === "dashboard" ? students : filteredStudents;
    const mode =
      activeNav === "scholarship"
        ? "scholarship"
        : activeNav === "unpaid"
          ? "unpaid"
          : activeNav === "cards"
            ? "cards"
            : "all";
    const descParts: string[] = [];
    if (activeNav !== "dashboard") {
      if (classFilter !== "ALL") {
        descParts.push(`Kelas: ${programMap.get(classFilter)?.name ?? classFilter}`);
      }
      if (paymentFilter !== "ALL") {
        descParts.push(`Pembayaran: ${getPaymentBadge(paymentFilter).label}`);
      }
      if (scholarshipFilter !== "ALL") {
        descParts.push(
          scholarshipFilter === "SCHOLARSHIP" ? "Khusus Penerima Beasiswa" : "Khusus Siswa Reguler"
        );
      }
      if (searchQuery.trim()) {
        descParts.push(`Pencarian: "${searchQuery.trim()}"`);
      }
    }

    return buildStudentsReportPayload({
      students: exportList,
      programs,
      mode,
      filterDescription: descParts.length > 0 ? descParts.join(" • ") : "Seluruh Kelas & Status",
      printedByName,
      printedByRole
    });
  }, [
    activeNav,
    auditLogs,
    classFilter,
    currentUser.displayName,
    currentUser.role,
    filteredRegistrations,
    filteredStudents,
    paymentFilter,
    programMap,
    programs,
    registrationFilter,
    scholarshipFilter,
    searchQuery,
    sppSnapshot,
    students
  ]);

  const handleExportExcel = async () => {
    if (exportingExcel) return;
    setExportingExcel(true);
    try {
      const result = await downloadAdminExcelReport(currentReportPayload);
      if (result.unauthorized) {
        router.replace("/admin/login");
        return;
      }
      if (!result.ok) {
        showToast(result.error ?? "Gagal mengekspor laporan Excel.", "error");
        return;
      }
      showToast(`File ${result.fileName} (ber-Kop Surat siap print) berhasil diunduh.`);
    } catch {
      showToast("Gangguan jaringan saat membuat file Excel.", "error");
    } finally {
      setExportingExcel(false);
    }
  };

  const handleExportCsv = () => {
    const today = new Date().toISOString().slice(0, 10);
    let filename: string;
    let csv: string;

    if (activeNav === "registrations") {
      filename = `nasw-pendaftar-online-${today}.csv`;
      csv = buildCsvContent(
        [
          "No Pendaftaran",
          "Tanggal Daftar",
          "Nama Lengkap",
          "Email",
          "WhatsApp",
          "Usia",
          "Orang Tua / Wali",
          "Kelas Pilihan",
          "Status",
          "Catatan"
        ],
        filteredRegistrations.map((r) => [
          r.registrationNo,
          r.createdAt.slice(0, 10),
          r.fullName,
          r.email,
          r.phone,
          r.age ?? "",
          r.guardianName ?? "",
          programMap.get(r.programSlug)?.name ?? r.programSlug,
          r.status,
          r.message ?? ""
        ])
      );
    } else {
      filename = `nasw-data-siswa-${today}.csv`;
      const exportList = activeNav === "dashboard" ? students : filteredStudents;
      csv = buildCsvContent(
        [
          "Kode Siswa",
          "Nama Lengkap",
          "Kelas",
          "Tanggal Masuk",
          "Status Keaktifan",
          "Mulai SPP",
          "Status Seragam",
          "Ukuran Seragam",
          "Usia",
          "Sekolah",
          "Orang Tua / Wali",
          "WhatsApp",
          "Alamat",
          "Biaya Dasar (IDR)",
          "Beasiswa",
          "Potongan Beasiswa (IDR)",
          "Total Tagihan Awal (IDR)",
          "Sudah Dibayar (IDR)",
          "Sisa Tagihan (IDR)",
          "Status Payment",
          "No Kuitansi",
          "Catatan"
        ],
        exportList.map((s) => [
          s.studentCode,
          s.fullName,
          programMap.get(s.classSlug)?.name ?? s.classSlug,
          s.enrollmentDate,
          MEMBERSHIP_STATUS_LABELS[getStudentMembershipStatus(s)],
          getStudentSppStartPeriod(s),
          UNIFORM_STATUS_LABELS[getStudentUniformStatus(s)],
          s.uniformSize ?? "",
          s.age ?? "",
          s.schoolName ?? "",
          s.guardianName ?? "",
          s.phone,
          s.address ?? "",
          s.baseFeeIDR,
          s.hasScholarship ? `${s.scholarshipType ?? "Ya"} (${s.scholarshipPercent}%)` : "Tidak",
          s.scholarshipDiscountIDR,
          s.totalDueIDR,
          s.paidAmountIDR,
          Math.max(0, s.totalDueIDR - s.paidAmountIDR),
          s.paymentStatus,
          s.receiptNo ?? "",
          s.notes ?? ""
        ])
      );
    }

    const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = filename;
    document.body.appendChild(link);
    link.click();
    link.remove();
    URL.revokeObjectURL(url);
    showToast(`File ${filename} berhasil diunduh.`);
  };

  const handleRefreshAudit = useCallback(async () => {
    if (!allowViewAudit) return;
    setRefreshingAudit(true);
    try {
      const res = await fetch("/api/admin/audit?limit=100", { cache: "no-store" });
      if (res.status === 401) {
        router.replace("/admin/login");
        return;
      }
      if (res.ok) {
        const data = (await res.json()) as { logs?: AuditLogRecord[] };
        if (Array.isArray(data.logs)) {
          setAuditLogs(data.logs);
        }
      }
    } finally {
      setRefreshingAudit(false);
    }
  }, [allowViewAudit, router]);

  const pageTitleMap: Record<NavSection, string> = {
    dashboard: "Dashboard",
    registrations: "Pendaftar Online Masuk",
    students: "Semua Siswa & Pembayaran",
    spp: "Buku SPP Bulanan",
    cards: "Kartu Identitas per Kelas",
    scholarship: "Penerima Beasiswa",
    unpaid: "Tagihan Belum Lunas",
    email: "Notifikasi Email Admin",
    audit: "Log Aktivitas & Audit Pembayaran",
    users: "Akun Pengurus & Keamanan"
  };

  const unpaidAttentionCount = summary.unpaidCount + summary.partialCount;
  const totalNotifications =
    registrationSummary.pendingCount + unpaidAttentionCount + sppSummary.overdueCount;

  const mainMenuItems: readonly {
    id: NavSection;
    label: string;
    count?: number;
    highlight?: boolean;
  }[] = [
    { id: "dashboard", label: "Dashboard" },
    {
      id: "registrations",
      label: "Pendaftar Online",
      count: registrationSummary.pendingCount > 0 ? registrationSummary.pendingCount : registrationSummary.total,
      highlight: registrationSummary.pendingCount > 0
    },
    { id: "students", label: "Semua Siswa", count: students.length },
    {
      id: "spp",
      label: "Buku SPP Bulanan",
      count: sppSummary.overdueCount > 0 ? sppSummary.overdueCount : undefined,
      highlight: sppSummary.overdueCount > 0
    },
    { id: "cards", label: "Kartu per Kelas", count: programs.length },
    { id: "scholarship", label: "Beasiswa", count: summary.scholarshipCount },
    { id: "unpaid", label: "Belum Bayar", count: unpaidAttentionCount },
    {
      id: "email",
      label: "Notifikasi Email",
      count: initialEmailRecipients.filter((r) => r.active).length
    },
    ...(allowViewAudit ? [{ id: "audit" as const, label: "Log Aktivitas" }] : []),
    { id: "users", label: allowManageUsers ? "Akun & Keamanan" : "Keamanan Akun" }
  ];

  useEffect(() => {
    try {
      const saved = window.localStorage.getItem("nasw_admin_sidebar_collapsed");
      if (saved === "1") setSidebarCollapsed(true);
    } catch {
      // Ignore storage access errors
    }
  }, []);

  const toggleSidebarMode = useCallback(() => {
    setSidebarCollapsed((prev) => {
      const next = !prev;
      try {
        window.localStorage.setItem("nasw_admin_sidebar_collapsed", next ? "1" : "0");
      } catch {
        // Ignore storage access errors
      }
      return next;
    });
  }, []);

  const renderNavIcon = (id: NavSection): ReactNode => {
    const cls = "w-[18px] h-[18px] shrink-0";
    switch (id) {
      case "dashboard":
        return (
          <svg className={cls} fill="none" stroke="currentColor" strokeWidth={1.85} viewBox="0 0 24 24" aria-hidden="true">
            <rect x="3" y="3" width="7" height="7" rx="1.5" />
            <rect x="14" y="3" width="7" height="7" rx="1.5" />
            <rect x="3" y="14" width="7" height="7" rx="1.5" />
            <rect x="14" y="14" width="7" height="7" rx="1.5" />
          </svg>
        );
      case "registrations":
        return (
          <svg className={cls} fill="none" stroke="currentColor" strokeWidth={1.85} viewBox="0 0 24 24" aria-hidden="true">
            <path strokeLinecap="round" strokeLinejoin="round" d="M16 21v-2a4 4 0 00-4-4H5a4 4 0 00-4 4v2" />
            <circle cx="8.5" cy="7" r="4" />
            <path strokeLinecap="round" strokeLinejoin="round" d="M20 8v6M23 11h-6" />
          </svg>
        );
      case "students":
        return (
          <svg className={cls} fill="none" stroke="currentColor" strokeWidth={1.85} viewBox="0 0 24 24" aria-hidden="true">
            <path strokeLinecap="round" strokeLinejoin="round" d="M17 21v-2a4 4 0 00-4-4H5a4 4 0 00-4 4v2" />
            <circle cx="9" cy="7" r="4" />
            <path strokeLinecap="round" strokeLinejoin="round" d="M23 21v-2a4 4 0 00-3-3.87M16 3.13a4 4 0 010 7.75" />
          </svg>
        );
      case "spp":
        return (
          <svg className={cls} fill="none" stroke="currentColor" strokeWidth={1.85} viewBox="0 0 24 24" aria-hidden="true">
            <rect x="3" y="4" width="18" height="18" rx="2" />
            <path strokeLinecap="round" strokeLinejoin="round" d="M16 2v4M8 2v4M3 10h18M8 14h4M8 18h8" />
          </svg>
        );
      case "cards":
        return (
          <svg className={cls} fill="none" stroke="currentColor" strokeWidth={1.85} viewBox="0 0 24 24" aria-hidden="true">
            <rect x="2" y="5" width="20" height="14" rx="2" />
            <circle cx="8" cy="12" r="2" />
            <path strokeLinecap="round" strokeLinejoin="round" d="M13 10h5M13 14h4" />
          </svg>
        );
      case "scholarship":
        return (
          <svg className={cls} fill="none" stroke="currentColor" strokeWidth={1.85} viewBox="0 0 24 24" aria-hidden="true">
            <circle cx="12" cy="8" r="5" />
            <path strokeLinecap="round" strokeLinejoin="round" d="M8.5 12.5L7 21l5-2.5L17 21l-1.5-8.5" />
          </svg>
        );
      case "unpaid":
        return (
          <svg className={cls} fill="none" stroke="currentColor" strokeWidth={1.85} viewBox="0 0 24 24" aria-hidden="true">
            <circle cx="12" cy="12" r="9" />
            <path strokeLinecap="round" strokeLinejoin="round" d="M12 7v5l3 2" />
          </svg>
        );
      case "email":
        return (
          <svg className={cls} fill="none" stroke="currentColor" strokeWidth={1.85} viewBox="0 0 24 24" aria-hidden="true">
            <rect x="3" y="5" width="18" height="14" rx="2" />
            <path strokeLinecap="round" strokeLinejoin="round" d="M3 7l9 6 9-6" />
          </svg>
        );
      case "audit":
        return (
          <svg className={cls} fill="none" stroke="currentColor" strokeWidth={1.85} viewBox="0 0 24 24" aria-hidden="true">
            <path strokeLinecap="round" strokeLinejoin="round" d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2" />
            <rect x="9" y="3" width="6" height="4" rx="1" />
            <path strokeLinecap="round" strokeLinejoin="round" d="M9 12h6M9 16h4" />
          </svg>
        );
      case "users":
        return (
          <svg className={cls} fill="none" stroke="currentColor" strokeWidth={1.85} viewBox="0 0 24 24" aria-hidden="true">
            <path strokeLinecap="round" strokeLinejoin="round" d="M12 3l7 4v5c0 4.5-3 8-7 9-4-1-7-4.5-7-9V7l7-4z" />
            <path strokeLinecap="round" strokeLinejoin="round" d="M9.5 12.2l1.8 1.8 3.5-3.8" />
          </svg>
        );
    }
  };

  const renderSidebarContent = (compact: boolean = false) => (
    <div className={`flex flex-col h-full justify-between ${compact ? "py-4" : "py-5"}`}>
      <div className={compact ? "space-y-5" : "space-y-7"}>
        {/* Main Menu */}
        <div>
          {!compact ? (
            <p className="px-5 text-[11px] font-semibold text-slate-500 uppercase tracking-wider mb-2.5">
              Main Menu
            </p>
          ) : (
            <p className="sr-only">Main Menu</p>
          )}
          <nav
            aria-label="Menu Admin"
            className={compact ? "px-2.5 space-y-1.5" : "px-2.5 space-y-1"}
          >
            {mainMenuItems.map((item) => {
              const isActive = activeNav === item.id;
              const tooltipText =
                typeof item.count === "number"
                  ? `${item.label} (${item.count})`
                  : item.label;

              if (compact) {
                return (
                  <button
                    key={item.id}
                    type="button"
                    title={tooltipText}
                    aria-label={tooltipText}
                    aria-current={isActive ? "page" : undefined}
                    onClick={() => navigateSection(item.id)}
                    className={`relative w-full h-11 rounded-xl flex items-center justify-center transition-colors ${
                      isActive
                        ? "bg-[#FDF2F3] text-[#7F101D] shadow-[inset_0_0_0_1px_rgba(127,16,29,0.16)]"
                        : "text-slate-600 hover:text-[#7F101D] hover:bg-[#FDF2F3]/70"
                    }`}
                  >
                    {isActive && (
                      <span
                        aria-hidden="true"
                        className="absolute -left-2.5 top-2 bottom-2 w-[3px] rounded-r-full bg-[#7F101D]"
                      />
                    )}
                    {renderNavIcon(item.id)}
                    {typeof item.count === "number" && item.count > 0 && item.highlight && (
                      <span
                        aria-hidden="true"
                        className="absolute top-1.5 right-1.5 min-w-[16px] h-4 px-1 rounded-full bg-[#7F101D] text-white text-[9px] font-bold flex items-center justify-center tabular-nums"
                      >
                        {item.count > 99 ? "99+" : item.count}
                      </span>
                    )}
                  </button>
                );
              }

              return (
                <button
                  key={item.id}
                  type="button"
                  aria-current={isActive ? "page" : undefined}
                  onClick={() => navigateSection(item.id)}
                  className={`relative w-full flex items-center justify-between gap-2.5 px-3.5 py-2.5 rounded-xl text-[13.5px] transition-colors text-left ${
                    isActive
                      ? "font-bold text-[#7F101D] bg-[#FDF2F3]"
                      : "font-medium text-slate-600 hover:text-[#7F101D] hover:bg-[#FDF2F3]/60"
                  }`}
                >
                  {isActive && (
                    <span
                      aria-hidden="true"
                      className="absolute -left-2.5 top-2 bottom-2 w-[3px] rounded-r-full bg-[#7F101D]"
                    />
                  )}
                  <span className="flex items-center gap-3 min-w-0">
                    {renderNavIcon(item.id)}
                    <span className="truncate">{item.label}</span>
                  </span>
                  {typeof item.count === "number" && (
                    <span
                      className={`text-[11px] tabular-nums shrink-0 ${
                        item.highlight
                          ? "px-1.5 py-0.5 rounded-full bg-[#7F101D] text-white font-bold"
                          : isActive
                            ? "font-bold text-[#7F101D]"
                            : "text-slate-500"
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
        <div className={compact ? "pt-3 border-t border-slate-100" : ""}>
          {!compact && (
            <p className="px-5 text-[11px] font-semibold text-slate-500 uppercase tracking-wider mb-2.5">
              Kelas Sanggar
            </p>
          )}
          <div className="px-2.5 space-y-1">
            {programs.map((prog) => {
              const count = students.filter((s) => s.classSlug === prog.slug).length;
              const isSelected = activeNav === "cards" && classFilter === prog.slug;
              const shortCode = prog.shortLabel.replace(/[^A-Za-z]/g, "").slice(0, 2).toUpperCase();

              if (compact) {
                return (
                  <button
                    key={prog.slug}
                    type="button"
                    title={`${prog.name} (${count} siswa)`}
                    aria-label={`${prog.name} (${count} siswa)`}
                    onClick={() => jumpToClassCards(prog.slug)}
                    className={`relative w-full h-9 rounded-lg flex items-center justify-center gap-1 text-[11px] font-bold transition-colors ${
                      isSelected
                        ? "bg-[#FDF2F3] text-[#7F101D]"
                        : "text-slate-600 hover:bg-slate-100 hover:text-[#7F101D]"
                    }`}
                  >
                    <span
                      className={`w-1.5 h-1.5 rounded-full shrink-0 ${
                        CLASS_DOT_COLORS[prog.slug] ?? "bg-[#7F101D]"
                      }`}
                    />
                    <span>{shortCode}</span>
                  </button>
                );
              }

              return (
                <button
                  key={prog.slug}
                  type="button"
                  onClick={() => jumpToClassCards(prog.slug)}
                  className={`relative w-full flex items-center justify-between px-3.5 py-2 rounded-xl text-[13px] transition-colors text-left ${
                    isSelected
                      ? "font-bold text-[#7F101D] bg-[#FDF2F3]"
                      : "font-medium text-slate-600 hover:text-[#7F101D] hover:bg-[#FDF2F3]/60"
                  }`}
                >
                  <span className="flex items-center gap-2.5 truncate">
                    <span
                      className={`w-2 h-2 rounded-full shrink-0 ${
                        CLASS_DOT_COLORS[prog.slug] ?? "bg-[#7F101D]"
                      }`}
                    />
                    <span className="truncate">{prog.shortLabel}</span>
                  </span>
                  <span className="text-[11px] text-slate-500 tabular-nums">{count}</span>
                </button>
              );
            })}
          </div>
        </div>
      </div>

      {/* Bottom Sidebar Action */}
      <div className={`${compact ? "px-2.5 pt-4" : "px-4 pt-5"} border-t border-slate-100 space-y-2`}>
        {compact ? (
          <>
            <button
              type="button"
              onClick={() => openCreateModal()}
              title="Input Siswa Baru"
              aria-label="Input Siswa Baru"
              className="w-full h-10 rounded-xl bg-[#7F101D] hover:bg-[#5E0A14] text-white flex items-center justify-center transition-colors shadow-sm"
            >
              <svg className="w-5 h-5" fill="none" stroke="currentColor" strokeWidth={2.2} viewBox="0 0 24 24" aria-hidden="true">
                <path strokeLinecap="round" strokeLinejoin="round" d="M12 5v14M5 12h14" />
              </svg>
            </button>
            <button
              type="button"
              onClick={() => void handleLogout()}
              disabled={loggingOut}
              title="Keluar Sesi Admin"
              aria-label="Keluar Sesi Admin"
              className="w-full h-10 rounded-xl border border-slate-200 hover:border-red-200 hover:bg-red-50 hover:text-red-700 text-slate-600 flex items-center justify-center transition-colors"
            >
              <svg className="w-[18px] h-[18px]" fill="none" stroke="currentColor" strokeWidth={1.9} viewBox="0 0 24 24" aria-hidden="true">
                <path strokeLinecap="round" strokeLinejoin="round" d="M17 16l4-4m0 0l-4-4m4 4H9m4 4v1a2 2 0 01-2 2H6a2 2 0 01-2-2V7a2 2 0 012-2h5a2 2 0 012 2v1" />
              </svg>
            </button>
          </>
        ) : (
          <>
            <button
              type="button"
              onClick={() => openCreateModal()}
              className="w-full rounded-xl bg-[#7F101D] hover:bg-[#5E0A14] text-white text-xs font-bold py-2.5 px-4 transition-colors shadow-sm inline-flex items-center justify-center gap-1.5"
            >
              <svg className="w-4 h-4" fill="none" stroke="currentColor" strokeWidth={2.2} viewBox="0 0 24 24" aria-hidden="true">
                <path strokeLinecap="round" strokeLinejoin="round" d="M12 5v14M5 12h14" />
              </svg>
              <span>Input Siswa Baru</span>
            </button>
            <button
              type="button"
              onClick={() => void handleLogout()}
              disabled={loggingOut}
              className="w-full rounded-xl border border-slate-200 hover:border-red-200 hover:bg-red-50 hover:text-red-700 text-slate-600 text-xs font-semibold py-2 px-4 transition-colors inline-flex items-center justify-center gap-1.5"
            >
              <svg className="w-4 h-4" fill="none" stroke="currentColor" strokeWidth={1.9} viewBox="0 0 24 24" aria-hidden="true">
                <path strokeLinecap="round" strokeLinejoin="round" d="M17 16l4-4m0 0l-4-4m4 4H9m4 4v1a2 2 0 01-2 2H6a2 2 0 01-2-2V7a2 2 0 012-2h5a2 2 0 012 2v1" />
              </svg>
              <span>{loggingOut ? "Keluar..." : "Keluar Sesi Admin"}</span>
            </button>
          </>
        )}
      </div>
    </div>
  );

  return (
    <div className="min-h-screen w-full flex flex-col bg-[#F7F8FA] text-slate-800">
      {/* Toast Notification */}
      {toast && (
        <div
          role={toast.variant === "error" ? "alert" : "status"}
          aria-live="polite"
          className={`fixed bottom-6 right-6 z-[950] rounded-xl px-5 py-3 text-sm font-semibold shadow-xl border border-white/10 print:hidden ${
            toast.variant === "error"
              ? "bg-red-700 text-white"
              : "bg-[#6E0B16] text-white"
          }`}
        >
          {toast.message}
        </div>
      )}

      {/* TOP BAR */}
      <header className="sticky top-0 z-40 h-16 w-full bg-white border-b border-slate-100 flex items-center justify-between px-4 lg:px-0 print:hidden">
        {/* Left Brand Slot aligned smoothly with Sidebar Width */}
        <div
          className={`flex items-center gap-2.5 shrink-0 transition-[width,padding] duration-200 ease-out lg:border-r lg:border-slate-100 lg:h-full ${
            sidebarCollapsed
              ? "lg:w-[72px] lg:justify-center lg:px-2"
              : "lg:w-60 lg:justify-between lg:px-5"
          }`}
        >
          <button
            type="button"
            onClick={() => setMobileMenuOpen((v) => !v)}
            aria-label="Buka menu navigasi admin"
            className="lg:hidden min-w-[44px] min-h-[44px] rounded-xl border border-slate-200 flex items-center justify-center text-slate-700 hover:bg-slate-50"
          >
            <svg className="w-5 h-5" fill="none" stroke="currentColor" strokeWidth={2} viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" d="M4 6h16M4 12h16M4 18h16" />
            </svg>
          </button>
          <button
            type="button"
            onClick={() => navigateSection("dashboard")}
            title="Nirwana Art Studio Admin"
            className="flex items-center gap-2.5 text-left min-w-0"
          >
            <img
              src={SITE_CONFIG.logoPath}
              alt="Nirwana Art Studio"
              width={32}
              height={32}
              className="w-8 h-8 object-contain shrink-0"
            />
            <span
              className={`text-[15px] font-extrabold tracking-tight text-[#5E0A14] whitespace-nowrap ${
                sidebarCollapsed ? "lg:hidden" : ""
              }`}
            >
              Nirwana
              <span className="font-semibold text-slate-600 ml-1 text-xs">Admin</span>
            </span>
          </button>
        </div>

        {/* Desktop Sidebar Mode Toggle (Icon Mode <-> Wide Mode) + Search Box */}
        <div className="hidden md:flex flex-1 items-center gap-3 lg:ml-4 max-w-xl">
          <button
            type="button"
            onClick={toggleSidebarMode}
            aria-pressed={sidebarCollapsed}
            title={sidebarCollapsed ? "Perlebar sidebar (Mode Lebar)" : "Ringkas sidebar (Mode Ikon)"}
            aria-label={sidebarCollapsed ? "Perlebar sidebar ke mode lebar" : "Ringkas sidebar ke mode ikon"}
            className="hidden lg:inline-flex items-center justify-center w-9 h-9 rounded-lg border border-slate-200 bg-white hover:bg-[#FDF2F3] hover:border-[#7F101D]/30 hover:text-[#7F101D] text-slate-600 transition-colors shrink-0"
          >
            {sidebarCollapsed ? (
              <svg className="w-[18px] h-[18px]" fill="none" stroke="currentColor" strokeWidth={1.85} viewBox="0 0 24 24" aria-hidden="true">
                <rect x="3" y="4" width="18" height="16" rx="2" />
                <path strokeLinecap="round" strokeLinejoin="round" d="M9 4v16M13 10l2.5 2-2.5 2" />
              </svg>
            ) : (
              <svg className="w-[18px] h-[18px]" fill="none" stroke="currentColor" strokeWidth={1.85} viewBox="0 0 24 24" aria-hidden="true">
                <rect x="3" y="4" width="18" height="16" rx="2" />
                <path strokeLinecap="round" strokeLinejoin="round" d="M9 4v16M15.5 10L13 12l2.5 2" />
              </svg>
            )}
          </button>

          <div className="flex flex-1 max-w-md items-stretch rounded-lg overflow-hidden border border-slate-200/80 bg-[#F4F5F7] focus-within:border-[#7F101D]/45 focus-within:bg-white transition-colors">
            <input
              id="admin-search-desktop"
              name="q"
              type="search"
              value={searchQuery}
              onChange={(e) => {
                setSearchQuery(e.target.value);
                if (activeNav === "dashboard" && e.target.value.trim().length > 0) {
                  setActiveNav("students");
                }
              }}
              placeholder="Cari nama siswa, pendaftar, kelas, wali..."
              aria-label="Cari informasi siswa atau pendaftar"
              className="flex-1 bg-transparent px-4 py-2 text-xs sm:text-sm text-slate-800 placeholder:text-slate-600 focus:outline-none"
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
        <div className="flex items-center gap-3 lg:pr-7 shrink-0">
          <button
            type="button"
            onClick={() =>
              navigateSection(
                registrationSummary.pendingCount > 0 ? "registrations" : "unpaid"
              )
            }
            title={`${registrationSummary.pendingCount} pendaftar menunggu • ${unpaidAttentionCount} belum lunas`}
            aria-label={`Notifikasi: ${registrationSummary.pendingCount} pendaftar baru dan ${unpaidAttentionCount} tagihan belum lunas`}
            className="relative w-9 h-9 rounded-full hover:bg-slate-100 flex items-center justify-center text-slate-600 transition-colors"
          >
            <svg className="w-5 h-5" fill="none" stroke="currentColor" strokeWidth={1.8} viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" d="M15 17h5l-1.405-1.405A2.032 2.032 0 0118 14.158V11a6.002 6.002 0 00-4-5.659V5a2 2 0 10-4 0v.341C7.67 6.165 6 8.388 6 11v3.159c0 .538-.214 1.055-.595 1.436L4 17h5m6 0v1a3 3 0 11-6 0v-1m6 0H9" />
            </svg>
            {totalNotifications > 0 && (
              <span
                aria-hidden="true"
                className="absolute top-1 right-1 min-w-[16px] h-4 px-1 rounded-full bg-[#7F101D] text-white text-[10px] font-bold flex items-center justify-center"
              >
                {totalNotifications}
              </span>
            )}
          </button>

          <div ref={profileMenuRef} className="relative">
            <button
              type="button"
              onClick={() => setProfileMenuOpen((v) => !v)}
              aria-expanded={profileMenuOpen}
              aria-haspopup="menu"
              className="flex items-center gap-2.5 rounded-full py-1 pl-1 pr-2 hover:bg-slate-100 transition-colors"
            >
              <div className="w-9 h-9 rounded-full bg-[#7F101D] text-white text-xs font-bold flex items-center justify-center">
                {getInitials(currentUser.displayName)}
              </div>
              <div className="hidden sm:block text-left leading-tight">
                <p className="text-xs font-bold text-[#2D1216] max-w-[140px] truncate">
                  {currentUser.displayName}
                </p>
                <p className="text-[11px] text-slate-600 max-w-[140px] truncate">
                  {ADMIN_ROLE_LABELS[currentUser.role]}
                </p>
              </div>
              <svg className="w-3.5 h-3.5 text-slate-600 hidden sm:block" viewBox="0 0 20 20" fill="currentColor">
                <path fillRule="evenodd" d="M5.23 7.21a.75.75 0 011.06.02L10 11.168l3.71-3.938a.75.75 0 111.08 1.04l-4.25 4.5a.75.75 0 01-1.08 0l-4.25-4.5a.75.75 0 01.02-1.06z" clipRule="evenodd" />
              </svg>
            </button>

            {profileMenuOpen && (
              <div
                role="menu"
                className="absolute right-0 mt-2 w-56 rounded-xl bg-white border border-slate-100 shadow-xl py-1.5 z-50 text-xs"
              >
                <button
                  type="button"
                  role="menuitem"
                  onClick={() => openCreateModal()}
                  className="w-full text-left px-4 py-2 font-semibold text-slate-700 hover:bg-slate-50"
                >
                  + Input Siswa Baru
                </button>
                <button
                  type="button"
                  role="menuitem"
                  onClick={() => {
                    setProfileMenuOpen(false);
                    void handleSyncFromServer();
                  }}
                  className="w-full text-left px-4 py-2 font-medium text-slate-700 hover:bg-slate-50"
                >
                  Sinkronkan Data Server
                </button>
                <button
                  type="button"
                  role="menuitem"
                  disabled={exportingExcel}
                  onClick={() => {
                    setProfileMenuOpen(false);
                    void handleExportExcel();
                  }}
                  className="w-full text-left px-4 py-2 font-semibold text-[#7F101D] hover:bg-[#FDF2F3] disabled:opacity-50"
                >
                  {exportingExcel ? "Menyiapkan Excel..." : "Ekspor Excel (.xlsx Siap Print)"}
                </button>
                <button
                  type="button"
                  role="menuitem"
                  onClick={() => {
                    setProfileMenuOpen(false);
                    handleExportCsv();
                  }}
                  className="w-full text-left px-4 py-2 font-medium text-slate-500 hover:bg-slate-50"
                >
                  Ekspor CSV Mentah
                </button>
                <button
                  type="button"
                  role="menuitem"
                  onClick={() => {
                    setProfileMenuOpen(false);
                    navigateSection("users");
                  }}
                  className="w-full text-left px-4 py-2 font-medium text-slate-700 hover:bg-slate-50"
                >
                  Akun &amp; Ganti Password
                </button>
                <div className="my-1 border-t border-slate-100" />
                <button
                  type="button"
                  role="menuitem"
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
          className="fixed inset-0 z-50 lg:hidden bg-slate-950/40 backdrop-blur-sm flex print:hidden"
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
                className="w-8 h-8 rounded-lg hover:bg-slate-100 text-slate-600"
              >
                ✕
              </button>
            </div>
            {renderSidebarContent(false)}
          </aside>
        </div>
      )}

      {/* 3-COLUMN WORKSPACE SHELL */}
      <div className="flex-1 w-full flex items-stretch print:hidden">
        {/* Column 1: Left White Collapsible Sidebar (Wide Mode <-> Icon Mode) */}
        <aside
          className={`hidden lg:block shrink-0 bg-white border-r border-slate-100 transition-[width] duration-200 ease-out print:hidden ${
            sidebarCollapsed ? "w-[72px]" : "w-60"
          }`}
        >
          <div className="sticky top-16 h-[calc(100vh-4rem)] overflow-y-auto overflow-x-hidden">
            {renderSidebarContent(sidebarCollapsed)}
          </div>
        </aside>

        {/* Column 2: Center Main Content Stage */}
        <main className="flex-1 min-w-0 px-4 sm:px-6 xl:px-8 py-6 space-y-6">
          {/* Default Credentials Security Advisory */}
          {usingDefaultSecurity && (
            <div
              role="note"
              className="rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-xs text-amber-900 flex flex-wrap items-center justify-between gap-2 print:hidden"
            >
              <span>
                <strong>Peringatan Keamanan:</strong> Kredensial atau secret sesi admin masih
                menggunakan nilai bawaan. Sebelum tayang ke publik, atur{" "}
                <code className="font-mono bg-amber-100 px-1 py-0.5 rounded">ADMIN_PASSWORD</code>{" "}
                (atau <code className="font-mono bg-amber-100 px-1 py-0.5 rounded">ADMIN_PASSWORD_HASH</code>)
                dan <code className="font-mono bg-amber-100 px-1 py-0.5 rounded">ADMIN_SESSION_SECRET</code> di{" "}
                <code className="font-mono bg-amber-100 px-1 py-0.5 rounded">.env.local</code> / Vercel.
              </span>
            </div>
          )}

          {/* Mobile Search Input */}
          <div className="md:hidden print:hidden">
            <input
              id="admin-search-mobile"
              name="q_mobile"
              type="search"
              aria-label="Cari nama siswa, pendaftar, atau kelas"
              value={searchQuery}
              onChange={(e) => {
                setSearchQuery(e.target.value);
                if (activeNav === "dashboard" && e.target.value.trim().length > 0) {
                  setActiveNav("students");
                }
              }}
              placeholder="Cari nama siswa, pendaftar, kelas..."
              className="w-full rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm text-slate-800 focus:outline-none focus:border-[#7F101D]"
            />
          </div>

          {/* Section Title Row + Sync, Export CSV, Print & Input CTA */}
          <div className="flex flex-wrap items-center justify-between gap-3">
            <h1 className="text-xl sm:text-2xl font-bold text-[#2D1216] tracking-tight">
              {pageTitleMap[activeNav]}
            </h1>

            <div className="flex flex-wrap items-center gap-2 print:hidden">
              <button
                type="button"
                onClick={() => void handleSyncFromServer()}
                disabled={syncing}
                title={
                  lastSyncedAt
                    ? `Sinkron terakhir ${lastSyncedAt} (otomatis tiap 15 detik)`
                    : "Sinkronkan data live dari server"
                }
                className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-600 hover:text-[#7F101D] px-2.5 py-1.5 rounded-lg hover:bg-white transition-colors disabled:opacity-50"
              >
                <span>{syncing ? "Menyinkronkan..." : "Sinkronkan"}</span>
              </button>

              <button
                type="button"
                disabled={exportingExcel}
                onClick={() => void handleExportExcel()}
                title="Unduh file Excel (.xlsx) rapi ber-Kop Surat, margin A4 Landscape siap print"
                className="inline-flex items-center gap-1.5 text-xs font-semibold text-emerald-800 bg-emerald-50 hover:bg-emerald-100 border border-emerald-200/80 px-3 py-1.5 rounded-lg transition-colors disabled:opacity-60"
              >
                <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" strokeWidth={2} viewBox="0 0 24 24" aria-hidden="true">
                  <path strokeLinecap="round" strokeLinejoin="round" d="M12 10v6m0 0l-3-3m3 3l3-3M4 16v2a2 2 0 002 2h12a2 2 0 002-2v-2M7 4h10a2 2 0 012 2v4H5V6a2 2 0 012-2z" />
                </svg>
                <span>{exportingExcel ? "Menyiapkan Excel..." : "Export Excel"}</span>
              </button>

              {allowManageStudents && (
                <button
                  type="button"
                  onClick={() => openCreateModal(classFilter !== "ALL" ? classFilter : undefined)}
                  className="inline-flex items-center gap-1.5 rounded-lg bg-[#7F101D] hover:bg-[#5E0A14] text-white text-xs font-bold px-4 py-2 transition-colors shadow-sm"
                >
                  <span aria-hidden="true">+</span>
                  <span>Input Siswa</span>
                </button>
              )}
            </div>
          </div>

          {/* VIEW 1: DASHBOARD OVERVIEW */}
          {activeNav === "dashboard" && (
            <div className="space-y-6">
              {/* Welcome Maroon Hero Banner */}
              {showWelcomeBanner && (
                <div className="pt-16 sm:pt-24 lg:pt-28 print:hidden">
                  <div
                    className="relative rounded-2xl text-white px-6 sm:px-8 py-6 sm:py-8 overflow-visible shadow-[0_16px_38px_rgba(110,11,22,0.28)]"
                    style={{
                      background:
                        "linear-gradient(125deg, #4D0610 0%, #7F101D 56%, #9E1A2A 100%)"
                    }}
                  >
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
                      title="Tutup banner"
                      className="absolute top-3 right-3 z-30 w-8 h-8 rounded-full bg-white/10 hover:bg-white/20 text-white/80 hover:text-white flex items-center justify-center transition-colors"
                    >
                      <svg className="w-4 h-4" fill="none" stroke="currentColor" strokeWidth={2.2} viewBox="0 0 24 24" aria-hidden="true">
                        <path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" />
                      </svg>
                    </button>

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
                          Kelola pendaftar online dari website publik, konversi langsung menjadi
                          siswa aktif, pantau status pembayaran, penerima beasiswa, dan kartu
                          identitas per kelas dalam satu panel terintegrasi.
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
                            onClick={() => navigateSection("registrations")}
                            className="rounded-lg border border-white/30 hover:bg-white/15 text-white text-xs font-semibold px-4 py-2.5 transition-colors"
                          >
                            Pendaftar Online ({registrationSummary.pendingCount} baru)
                          </button>
                        </div>
                      </div>
                    </div>

                    <img
                      src={SITE_CONFIG.logoPath}
                      alt="Emblem Nirwana Art Studio"
                      width={240}
                      height={240}
                      className="hidden sm:block absolute sm:right-14 lg:right-16 sm:-top-24 lg:-top-[112px] sm:w-52 sm:h-52 lg:w-60 lg:h-60 object-contain pointer-events-none select-none z-10 drop-shadow-[0_18px_30px_rgba(35,4,9,0.46)]"
                    />
                  </div>
                </div>
              )}

              {/* Compact Summary Strip (visible on < xl) */}
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 xl:hidden">
                <div className="rounded-xl bg-white p-3.5 border border-slate-100 shadow-[0_2px_12px_rgba(15,23,42,0.03)]">
                  <p className="text-[11px] text-slate-600 font-semibold">Kas Gabungan</p>
                  <p className="text-sm font-extrabold text-emerald-700 mt-0.5 tabular-nums">
                    {formatIDR(summary.totalCollectedIDR + sppSummary.totalCollectedIDR)}
                  </p>
                </div>
                <div className="rounded-xl bg-white p-3.5 border border-slate-100 shadow-[0_2px_12px_rgba(15,23,42,0.03)]">
                  <p className="text-[11px] text-slate-600 font-semibold">
                    SPP {formatPeriodIndonesian(sppSummary.period)}
                  </p>
                  <p className="text-sm font-extrabold text-[#7F101D] mt-0.5 tabular-nums">
                    {formatIDR(sppSummary.totalCollectedIDR)}
                    {sppSummary.overdueCount > 0 ? ` (${sppSummary.overdueCount} telat)` : ""}
                  </p>
                </div>
                <div className="rounded-xl bg-white p-3.5 border border-slate-100 shadow-[0_2px_12px_rgba(15,23,42,0.03)]">
                  <p className="text-[11px] text-slate-600 font-semibold">Pendaftar Baru</p>
                  <p className="text-sm font-extrabold text-amber-700 mt-0.5 tabular-nums">
                    {registrationSummary.pendingCount} Menunggu
                  </p>
                </div>
                <div className="rounded-xl bg-white p-3.5 border border-slate-100 shadow-[0_2px_12px_rgba(15,23,42,0.03)]">
                  <p className="text-[11px] text-slate-600 font-semibold">Total Siswa</p>
                  <p className="text-sm font-extrabold text-[#2D1216] mt-0.5 tabular-nums">
                    {summary.totalStudents} Siswa
                  </p>
                </div>
              </div>

              {/* Incoming Registrations Alert Card (when registrations exist) */}
              {registrations.length > 0 && (
                <div className="rounded-2xl bg-white border border-slate-100 shadow-[0_4px_20px_rgba(15,23,42,0.04)] p-5 space-y-3">
                  <div className="flex items-center justify-between gap-3">
                    <div>
                      <h2 className="text-sm font-bold text-[#2D1216]">
                        Pendaftaran Online Terbaru
                      </h2>
                      <p className="text-xs text-slate-600">
                        {registrationSummary.pendingCount} menunggu konfirmasi dari total{" "}
                        {registrationSummary.total} pendaftar website publik
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => navigateSection("registrations")}
                      className="text-xs font-bold text-[#7F101D] hover:underline"
                    >
                      Kelola Semua →
                    </button>
                  </div>

                  <div className="divide-y divide-slate-100">
                    {registrations.slice(0, 3).map((reg) => {
                      const badge = getRegistrationBadge(reg.status);
                      const progName = programMap.get(reg.programSlug)?.shortLabel ?? reg.programSlug;
                      return (
                        <div
                          key={reg.id}
                          className="py-2.5 flex flex-wrap items-center justify-between gap-3 text-xs"
                        >
                          <div className="min-w-0">
                            <p className="font-bold text-[#2D1216]">
                              {reg.fullName}{" "}
                              <span className="font-normal text-slate-600">
                                ({reg.registrationNo})
                              </span>
                            </p>
                            <p className="text-slate-600 mt-0.5">
                              {progName} • {reg.phone} • {formatDateId(reg.createdAt)}
                            </p>
                          </div>
                          <div className="flex items-center gap-2">
                            <span
                              className={`inline-flex px-2 py-0.5 rounded-full text-[10px] font-bold border ${badge.className}`}
                            >
                              {badge.label}
                            </span>
                            {(!isRegistrationLinkedToStudent(reg)) && (
                              <button
                                type="button"
                                disabled={busyRecordId === reg.id}
                                onClick={() => void handleEnrollRegistration(reg)}
                                className={`px-2.5 py-1 rounded-lg text-white text-[11px] font-bold transition-colors disabled:opacity-50 ${
                                  reg.status === "ACCEPTED"
                                    ? "bg-amber-600 hover:bg-amber-700"
                                    : "bg-[#7F101D] hover:bg-[#5E0A14]"
                                }`}
                              >
                                {reg.status === "ACCEPTED"
                                  ? "Sinkron → Siswa"
                                  : "Terima → Siswa"}
                              </button>
                            )}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}

              {/* Row 2: Selected Student Profile Card + Scholarship Recipients */}
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
                <div className="lg:col-span-7 space-y-3">
                  <div className="flex items-center justify-between gap-2">
                    <h2 className="text-sm font-bold text-[#2D1216]">Identitas Siswa Terpilih</h2>
                    {featuredStudent && (
                      <div className="flex items-center gap-3 print:hidden">
                        <button
                          type="button"
                          onClick={() => setDrawerStudentId(featuredStudent.id)}
                          className="text-xs font-bold text-[#7F101D] hover:underline"
                        >
                          Kartu SPP 12 Bln →
                        </button>
                        {allowManageStudents && (
                          <button
                            type="button"
                            onClick={() => openEditModal(featuredStudent)}
                            className="text-xs font-semibold text-slate-600 hover:text-[#7F101D]"
                          >
                            Edit Data
                          </button>
                        )}
                      </div>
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
                            <dt className="text-slate-600 font-medium">Nama Siswa</dt>
                            <dd className="font-bold text-[#2D1216] mt-0.5">
                              {featuredStudent.fullName}
                            </dd>
                          </div>
                          <div>
                            <dt className="text-slate-600 font-medium">Tanggal Masuk</dt>
                            <dd className="font-semibold text-slate-700 mt-0.5">
                              {formatDateId(featuredStudent.enrollmentDate)}
                            </dd>
                          </div>
                          <div>
                            <dt className="text-slate-600 font-medium">Kelas</dt>
                            <dd className="font-semibold text-[#7F101D] mt-0.5">
                              {programMap.get(featuredStudent.classSlug)?.name ??
                                featuredStudent.classSlug}
                            </dd>
                          </div>
                          <div>
                            <dt className="text-slate-600 font-medium">Status Payment</dt>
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

                      <div className="pt-4 border-t border-slate-100 flex flex-wrap items-center justify-between gap-3 text-xs">
                        <div>
                          <span className="text-slate-600 font-medium">Seragam &amp; Keaktifan: </span>
                          <span className="text-slate-800 font-semibold">
                            {MEMBERSHIP_STATUS_LABELS[getStudentMembershipStatus(featuredStudent)]} •{" "}
                            {UNIFORM_STATUS_LABELS[getStudentUniformStatus(featuredStudent)]}
                            {featuredStudent.uniformSize ? ` (${featuredStudent.uniformSize})` : ""}
                          </span>
                        </div>
                        <div className="flex flex-wrap items-center gap-2 print:hidden">
                          {(featuredStudent.paymentStatus === "PAID" ||
                            featuredStudent.paymentStatus === "PARTIAL") && (
                            <button
                              type="button"
                              onClick={() => openInitialBillReceipt(featuredStudent)}
                              className="px-2.5 py-1 rounded-lg bg-[#FDF2F3] text-[#7F101D] hover:bg-[#7F101D] hover:text-white text-[11px] font-bold transition-colors"
                            >
                              Kuitansi PDF
                            </button>
                          )}
                          {Math.max(0, featuredStudent.totalDueIDR - featuredStudent.paidAmountIDR) > 0 && (
                            <a
                              href={buildInitialBillReminderWaLink({
                                student: featuredStudent,
                                programName:
                                  programMap.get(featuredStudent.classSlug)?.name ??
                                  featuredStudent.classSlug
                              })}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="px-2.5 py-1 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-[11px] font-bold transition-colors"
                            >
                              Tagih WA ↗
                            </a>
                          )}
                        </div>
                      </div>
                    </div>
                  ) : (
                    <div className="rounded-2xl bg-white border border-slate-100 p-6 text-sm text-slate-600">
                      Belum ada data siswa. Klik &ldquo;+ Input Siswa&rdquo; untuk memulai.
                    </div>
                  )}
                </div>

                {/* Right: Penerima Beasiswa */}
                <div className="lg:col-span-5 space-y-3">
                  <div className="flex items-center justify-between">
                    <h2 className="text-sm font-bold text-[#2D1216]">Penerima Beasiswa</h2>
                    <button
                      type="button"
                      onClick={() => navigateSection("scholarship")}
                      className="text-xs font-semibold text-slate-600 hover:text-[#7F101D] print:hidden"
                    >
                      Lihat Semua
                    </button>
                  </div>

                  <div className="space-y-3">
                    {dashboardScholarshipPager.pageItems.length === 0 ? (
                      <div className="rounded-2xl bg-white border border-slate-100 p-5 text-xs text-slate-600">
                        Belum ada siswa penerima beasiswa tercatat.
                      </div>
                    ) : (
                      <>
                        {dashboardScholarshipPager.pageItems.map((s) => (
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
                              <span className="text-slate-600">Nama</span>
                              <span className="font-bold text-[#2D1216] truncate">{s.fullName}</span>
                              <span className="text-slate-600">Kelas</span>
                              <span className="font-medium text-slate-700 truncate">
                                {programMap.get(s.classSlug)?.shortLabel ?? s.classSlug}
                              </span>
                              <span className="text-slate-600">Potongan</span>
                              <span className="font-bold text-emerald-700">
                                {s.scholarshipPercent}% ({formatIDR(s.scholarshipDiscountIDR)})
                              </span>
                            </div>
                          </button>
                        ))}
                        {dashboardScholarshipPager.totalPages > 1 && (
                          <div className="rounded-xl bg-white border border-slate-100 overflow-hidden">
                            <AdminSlidePager
                              currentPage={dashboardScholarshipPager.currentPage}
                              totalPages={dashboardScholarshipPager.totalPages}
                              totalItems={dashboardScholarshipPager.totalItems}
                              startNumber={dashboardScholarshipPager.startNumber}
                              endNumber={dashboardScholarshipPager.endNumber}
                              itemLabel="beasiswa"
                              compact
                              onPageChange={dashboardScholarshipPager.setPage}
                            />
                          </div>
                        )}
                      </>
                    )}
                  </div>
                </div>
              </div>

              {/* Row 3: Payment History Table + Class Directory Table */}
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
                <div className="lg:col-span-7 space-y-3">
                  <div className="flex items-center justify-between">
                    <h2 className="text-sm font-bold text-[#2D1216]">Pembayaran Siswa Terbaru</h2>
                    <button
                      type="button"
                      onClick={() => navigateSection("students")}
                      className="text-xs font-semibold text-slate-600 hover:text-[#7F101D] print:hidden"
                    >
                      Lihat Semua
                    </button>
                  </div>

                  <div className="rounded-2xl bg-white border border-slate-100 shadow-[0_4px_20px_rgba(15,23,42,0.04)] overflow-hidden">
                    <div className="max-h-[300px] overflow-y-auto overflow-x-auto overscroll-contain">
                      <table className="w-full text-left border-collapse text-xs">
                        <thead className="sticky top-0 z-10 bg-white shadow-[0_1px_0_0_rgba(241,245,249,1)]">
                          <tr className="text-slate-600">
                            <th className="py-3.5 pl-5 pr-2 font-semibold">#</th>
                            <th className="py-3.5 px-2 font-semibold">Tgl Masuk</th>
                            <th className="py-3.5 px-2 font-semibold">Nama Siswa</th>
                            <th className="py-3.5 px-2 font-semibold">Payment</th>
                            <th className="py-3.5 pl-2 pr-5 font-semibold text-right">Total</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-50">
                          {dashboardRecentStudentsPager.pageItems.map((s, idx) => {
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
                                <td className="py-3 pl-5 pr-2 text-slate-600 tabular-nums">
                                  {dashboardRecentStudentsPager.startNumber + idx}
                                </td>
                                <td className="py-3 px-2 text-slate-600 whitespace-nowrap">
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
                    <AdminSlidePager
                      currentPage={dashboardRecentStudentsPager.currentPage}
                      totalPages={dashboardRecentStudentsPager.totalPages}
                      totalItems={dashboardRecentStudentsPager.totalItems}
                      startNumber={dashboardRecentStudentsPager.startNumber}
                      endNumber={dashboardRecentStudentsPager.endNumber}
                      itemLabel="siswa"
                      compact
                      onPageChange={dashboardRecentStudentsPager.setPage}
                    />
                  </div>
                </div>

                <div className="lg:col-span-5 space-y-3">
                  <div className="flex items-center justify-between">
                    <h2 className="text-sm font-bold text-[#2D1216]">Kartu Siswa per Kelas</h2>
                    <button
                      type="button"
                      onClick={() => navigateSection("cards")}
                      className="text-xs font-semibold text-slate-600 hover:text-[#7F101D] print:hidden"
                    >
                      Buka Semua
                    </button>
                  </div>

                  <div className="rounded-2xl bg-white border border-slate-100 shadow-[0_4px_20px_rgba(15,23,42,0.04)] overflow-hidden">
                    <div className="max-h-[300px] overflow-y-auto overflow-x-auto overscroll-contain">
                      <table className="w-full text-left border-collapse text-xs">
                        <thead className="sticky top-0 z-10 bg-white shadow-[0_1px_0_0_rgba(241,245,249,1)]">
                          <tr className="text-slate-600">
                            <th className="py-3.5 pl-5 pr-2 font-semibold">#</th>
                            <th className="py-3.5 px-2 font-semibold">Kelas</th>
                            <th className="py-3.5 px-2 font-semibold">Siswa</th>
                            <th className="py-3.5 pl-2 pr-5 font-semibold text-right">Kartu</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-50">
                          {dashboardClassPager.pageItems.map((prog, idx) => {
                            const count = students.filter((s) => s.classSlug === prog.slug).length;
                            return (
                              <tr
                                key={prog.slug}
                                onClick={() => jumpToClassCards(prog.slug)}
                                className="cursor-pointer hover:bg-slate-50/70 transition-colors"
                              >
                                <td className="py-3 pl-5 pr-2 text-slate-600 tabular-nums">
                                  {dashboardClassPager.startNumber + idx}
                                </td>
                                <td className="py-3 px-2 font-semibold text-[#2D1216]">
                                  {prog.shortLabel}
                                </td>
                                <td className="py-3 px-2 text-slate-600 tabular-nums">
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
                    <AdminSlidePager
                      currentPage={dashboardClassPager.currentPage}
                      totalPages={dashboardClassPager.totalPages}
                      totalItems={dashboardClassPager.totalItems}
                      startNumber={dashboardClassPager.startNumber}
                      endNumber={dashboardClassPager.endNumber}
                      itemLabel="kelas"
                      compact
                      onPageChange={dashboardClassPager.setPage}
                    />
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* VIEW 2: PENDAFTAR ONLINE MASUK (Integrated with /registration) */}
          {activeNav === "registrations" && (
            <div className="space-y-4">
              {/* Status Summary Strip */}
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                <div className="rounded-xl bg-white p-3.5 border border-slate-100">
                  <p className="text-[11px] text-slate-600 font-semibold">Menunggu</p>
                  <p className="text-lg font-extrabold text-amber-700 mt-0.5 tabular-nums">
                    {registrationSummary.pendingCount}
                  </p>
                </div>
                <div className="rounded-xl bg-white p-3.5 border border-slate-100">
                  <p className="text-[11px] text-slate-600 font-semibold">Sudah Dihubungi</p>
                  <p className="text-lg font-extrabold text-sky-700 mt-0.5 tabular-nums">
                    {registrationSummary.contactedCount}
                  </p>
                </div>
                <div className="rounded-xl bg-white p-3.5 border border-slate-100">
                  <p className="text-[11px] text-slate-600 font-semibold">Diterima (Siswa)</p>
                  <p className="text-lg font-extrabold text-emerald-700 mt-0.5 tabular-nums">
                    {registrationSummary.acceptedCount}
                  </p>
                </div>
                <div className="rounded-xl bg-white p-3.5 border border-slate-100">
                  <p className="text-[11px] text-slate-600 font-semibold">Ditolak</p>
                  <p className="text-lg font-extrabold text-slate-600 mt-0.5 tabular-nums">
                    {registrationSummary.rejectedCount}
                  </p>
                </div>
              </div>

              {/* Filter Bar */}
              <div className="flex flex-wrap items-center gap-2.5 print:hidden">
                <select
                  aria-label="Filter status pendaftaran"
                  value={registrationFilter}
                  onChange={(e) => setRegistrationFilter(e.target.value as RegistrationFilter)}
                  className="rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-700 focus:outline-none focus:border-[#7F101D]"
                >
                  <option value="ALL">Semua Status ({registrations.length})</option>
                  <option value="PENDING">Menunggu ({registrationSummary.pendingCount})</option>
                  <option value="CONTACTED">Dihubungi ({registrationSummary.contactedCount})</option>
                  <option value="ACCEPTED">Diterima ({registrationSummary.acceptedCount})</option>
                  <option value="REJECTED">Ditolak ({registrationSummary.rejectedCount})</option>
                </select>

                <select
                  aria-label="Filter kelas pendaftar"
                  value={classFilter}
                  onChange={(e) => setClassFilter(e.target.value)}
                  className="rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-700 focus:outline-none focus:border-[#7F101D]"
                >
                  <option value="ALL">Semua Kelas</option>
                  {programs.map((prog) => (
                    <option key={prog.slug} value={prog.slug}>
                      {prog.name}
                    </option>
                  ))}
                </select>

                <span className="ml-auto text-xs text-slate-600">
                  Menampilkan {filteredRegistrations.length} pendaftar
                </span>
              </div>

              {/* Registrations Table (Max-Height Capped + Slide Pagination) */}
              <div className="rounded-2xl bg-white border border-slate-100 shadow-[0_4px_20px_rgba(15,23,42,0.04)] overflow-hidden">
                <div className="max-h-[440px] overflow-y-auto overflow-x-auto overscroll-contain">
                  <table className="w-full text-left border-collapse text-xs sm:text-sm min-w-[880px]">
                    <thead className="sticky top-0 z-10 bg-white shadow-[0_1px_0_0_rgba(241,245,249,1)]">
                      <tr className="text-slate-600 text-xs">
                        <th className="py-3.5 pl-5 pr-3 font-semibold">Pendaftar &amp; Nomor</th>
                        <th className="py-3.5 px-3 font-semibold">Kelas Pilihan</th>
                        <th className="py-3.5 px-3 font-semibold">Kontak &amp; Wali</th>
                        <th className="py-3.5 px-3 font-semibold">Status</th>
                        <th className="py-3.5 pl-3 pr-5 font-semibold text-right print:hidden">Aksi</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {registrationsPager.pageItems.length === 0 ? (
                        <tr>
                          <td colSpan={5} className="py-12 px-6 text-center text-sm text-slate-600">
                            Belum ada data pendaftaran online yang cocok dengan filter ini.
                          </td>
                        </tr>
                      ) : (
                        registrationsPager.pageItems.map((reg) => {
                        const prog = programMap.get(reg.programSlug);
                        const isBusy = busyRecordId === reg.id;
                        const waGreeting = `Halo ${reg.fullName}, terima kasih telah mendaftar di Nirwana Art Studio Wonosobo (${reg.registrationNo}) untuk ${prog?.name ?? reg.programSlug}.`;

                        return (
                          <tr key={reg.id} className="hover:bg-slate-50/70 transition-colors">
                            <td className="py-3.5 pl-5 pr-3 align-top">
                              <p className="font-bold text-[#2D1216]">{reg.fullName}</p>
                              <p className="text-[11px] text-slate-600 mt-0.5">
                                {reg.registrationNo} • {formatDateId(reg.createdAt)}
                                {reg.age !== null ? ` • Usia ${reg.age} th` : ""}
                              </p>
                              {reg.message && (
                                <p className="text-[11px] text-slate-600 mt-1 max-w-xs line-clamp-2">
                                  &ldquo;{reg.message}&rdquo;
                                </p>
                              )}
                            </td>

                            <td className="py-3.5 px-3 align-top whitespace-nowrap text-xs">
                              <span className="font-semibold text-[#7F101D]">
                                {prog?.name ?? reg.programSlug}
                              </span>
                            </td>

                            <td className="py-3.5 px-3 align-top text-xs space-y-0.5">
                              <p>
                                <a
                                  href={toWaHref(reg.phone, waGreeting)}
                                  target="_blank"
                                  rel="noopener noreferrer"
                                  className="font-semibold text-emerald-700 hover:underline"
                                >
                                  {reg.phone} ↗
                                </a>
                              </p>
                              <p className="text-[11px] text-slate-600">{reg.email}</p>
                              {reg.guardianName && (
                                <p className="text-[11px] text-slate-600">
                                  Wali: {reg.guardianName}
                                </p>
                              )}
                            </td>

                            <td className="py-3.5 px-3 align-top whitespace-nowrap">
                              <select
                                aria-label={`Ubah status ${reg.fullName}`}
                                value={reg.status}
                                disabled={isBusy}
                                onChange={(e) =>
                                  void handleRegistrationStatusChange(
                                    reg,
                                    e.target.value as RegistrationStatus
                                  )
                                }
                                className={`rounded-full px-2.5 py-1 text-[11px] font-bold border focus:outline-none ${
                                  getRegistrationBadge(reg.status).className
                                }`}
                              >
                                <option value="PENDING">Menunggu</option>
                                <option value="CONTACTED">Dihubungi</option>
                                <option value="ACCEPTED">Diterima</option>
                                <option value="REJECTED">Ditolak</option>
                              </select>
                            </td>

                            <td className="py-3.5 pl-3 pr-5 align-top text-right whitespace-nowrap print:hidden">
                              <div className="inline-flex items-center gap-1.5">
                                {!isRegistrationLinkedToStudent(reg) ? (
                                  <button
                                    type="button"
                                    disabled={isBusy}
                                    onClick={() => void handleEnrollRegistration(reg)}
                                    className={`px-2.5 py-1 rounded-lg text-[11px] font-bold text-white disabled:opacity-50 transition-colors ${
                                      reg.status === "ACCEPTED"
                                        ? "border border-amber-600 bg-amber-600 hover:bg-amber-700"
                                        : "border border-[#7F101D] bg-[#7F101D] hover:bg-[#5E0A14]"
                                    }`}
                                  >
                                    {reg.status === "ACCEPTED"
                                      ? "Sinkron → Siswa"
                                      : "Terima → Siswa"}
                                  </button>
                                ) : (
                                  <span className="px-2 py-1 text-[11px] font-semibold text-emerald-700">
                                    ✓ Masuk Siswa
                                  </span>
                                )}
                                <button
                                  type="button"
                                  disabled={isBusy}
                                  onClick={() => void handleDeleteRegistration(reg)}
                                  className="px-2 py-1 rounded-lg text-[11px] font-semibold border border-red-100 text-red-600 hover:bg-red-50 disabled:opacity-50"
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
                <AdminSlidePager
                  currentPage={registrationsPager.currentPage}
                  totalPages={registrationsPager.totalPages}
                  totalItems={registrationsPager.totalItems}
                  startNumber={registrationsPager.startNumber}
                  endNumber={registrationsPager.endNumber}
                  itemLabel="pendaftar"
                  onPageChange={registrationsPager.setPage}
                />
              </div>
            </div>
          )}

          {/* VIEW 3: FULL STUDENT PAYMENT / SCHOLARSHIP / UNPAID TABLE */}
          {(activeNav === "students" ||
            activeNav === "scholarship" ||
            activeNav === "unpaid") && (
            <div className="space-y-4">
              {/* Filter Bar */}
              <div className="flex flex-wrap items-center gap-2.5 print:hidden">
                <select
                  id="admin-filter-class"
                  name="classFilter"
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
                      id="admin-filter-payment"
                      name="paymentFilter"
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
                      id="admin-filter-scholarship"
                      name="scholarshipFilter"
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

                <select
                  id="admin-sort-students"
                  name="studentSort"
                  aria-label="Urutkan daftar siswa"
                  value={studentSort}
                  onChange={(e) => setStudentSort(e.target.value as StudentSort)}
                  className="rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-700 focus:outline-none focus:border-[#7F101D]"
                >
                  <option value="date_desc">Urut: Tgl Masuk Terbaru</option>
                  <option value="date_asc">Urut: Tgl Masuk Terlama</option>
                  <option value="name_asc">Urut: Nama A–Z</option>
                  <option value="due_desc">Urut: Sisa Tagihan Terbesar</option>
                </select>

                <span className="ml-auto text-xs text-slate-600">
                  Menampilkan {filteredStudents.length} siswa
                </span>
              </div>

              <div className="rounded-2xl bg-white border border-slate-100 shadow-[0_4px_20px_rgba(15,23,42,0.04)] overflow-hidden">
                <div className="max-h-[460px] overflow-y-auto overflow-x-auto overscroll-contain">
                  <table className="w-full text-left border-collapse text-xs sm:text-sm min-w-[820px]">
                    <thead className="sticky top-0 z-10 bg-white shadow-[0_1px_0_0_rgba(241,245,249,1)]">
                      <tr className="text-slate-600 text-xs">
                        <th className="py-3.5 pl-5 pr-3 font-semibold">Nama Siswa &amp; Kelas</th>
                        <th className="py-3.5 px-3 font-semibold">Tanggal Masuk</th>
                        <th className="py-3.5 px-3 font-semibold">Status Payment</th>
                        <th className="py-3.5 px-3 font-semibold">Beasiswa</th>
                        <th className="py-3.5 px-3 font-semibold text-right">Harus Dibayar</th>
                        <th className="py-3.5 pl-3 pr-5 font-semibold text-right print:hidden">Aksi</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {studentsPager.pageItems.length === 0 ? (
                        <tr>
                          <td colSpan={6} className="py-12 px-6 text-center text-sm text-slate-600">
                            Tidak ada data siswa yang cocok dengan filter ini.
                          </td>
                        </tr>
                      ) : (
                        studentsPager.pageItems.map((student) => {
                        const prog = programMap.get(student.classSlug);
                        const payBadge = getPaymentBadge(student.paymentStatus);
                        const remaining = Math.max(0, student.totalDueIDR - student.paidAmountIDR);
                        const isBusy = busyRecordId === student.id;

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
                                  <button
                                    type="button"
                                    onClick={() => setDrawerStudentId(student.id)}
                                    className="text-left group"
                                  >
                                    <p className="font-bold text-[#2D1216] leading-snug group-hover:text-[#7F101D] group-hover:underline">
                                      {student.fullName}
                                    </p>
                                  </button>
                                  <p className="text-[11px] text-slate-600 mt-0.5">
                                    {student.studentCode} •{" "}
                                    <span className="font-semibold text-slate-600">
                                      {prog?.name ?? student.classSlug}
                                    </span>
                                  </p>
                                  <div className="flex flex-wrap items-center gap-1.5 mt-1">
                                    {getStudentMembershipStatus(student) !== "ACTIVE" && (
                                      <span className="inline-flex px-1.5 py-0.5 rounded bg-amber-100 text-amber-800 text-[10px] font-bold">
                                        {MEMBERSHIP_STATUS_LABELS[getStudentMembershipStatus(student)]}
                                      </span>
                                    )}
                                    {student.uniformType !== "none" && (
                                      <span className="inline-flex px-1.5 py-0.5 rounded bg-slate-100 text-slate-600 text-[10px] font-semibold">
                                        Seragam: {UNIFORM_STATUS_LABELS[getStudentUniformStatus(student)]}
                                        {student.uniformSize ? ` (${student.uniformSize})` : ""}
                                      </span>
                                    )}
                                  </div>
                                </div>
                              </div>
                            </td>

                            <td className="py-3.5 px-3 align-top whitespace-nowrap text-xs text-slate-600">
                              <p className="font-semibold text-slate-800">
                                {formatDateId(student.enrollmentDate)}
                              </p>
                              {student.age !== null && (
                                <p className="text-[11px] text-slate-600 mt-0.5">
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
                                  <p className="text-[11px] text-slate-600 mt-0.5">
                                    {student.scholarshipType}
                                  </p>
                                  <p className="text-[11px] text-slate-600">
                                    Potongan {formatIDR(student.scholarshipDiscountIDR)}
                                  </p>
                                </div>
                              ) : (
                                <span className="text-slate-600">Tidak</span>
                              )}
                            </td>

                            <td className="py-3.5 px-3 align-top text-right whitespace-nowrap">
                              {student.scholarshipDiscountIDR > 0 && (
                                <p className="text-[11px] text-slate-600 line-through tabular-nums">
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

                            <td className="py-3.5 pl-3 pr-5 align-top text-right whitespace-nowrap print:hidden">
                              <div className="inline-flex flex-wrap items-center justify-end gap-1.5">
                                <button
                                  type="button"
                                  onClick={() => setDrawerStudentId(student.id)}
                                  className="px-2 py-1 rounded-lg text-[11px] font-bold border border-slate-200 text-slate-700 hover:border-[#7F101D] hover:text-[#7F101D]"
                                >
                                  Kartu 12 Bln
                                </button>
                                {allowManageFinance && (
                                  <button
                                    type="button"
                                    disabled={isBusy || student.totalDueIDR === 0}
                                    onClick={() => void handleTogglePayment(student)}
                                    className={`px-2.5 py-1 rounded-lg text-[11px] font-bold border transition-colors disabled:opacity-40 ${
                                      student.paymentStatus === "PAID"
                                        ? "border-slate-200 text-slate-600 hover:bg-slate-100"
                                        : "border-[#7F101D] bg-[#7F101D] text-white hover:bg-[#5E0A14]"
                                    }`}
                                  >
                                    {student.paymentStatus === "PAID" ? "Belum" : "Lunas"}
                                  </button>
                                )}
                                {(student.paymentStatus === "PAID" ||
                                  student.paymentStatus === "PARTIAL") && (
                                  <button
                                    type="button"
                                    onClick={() => openInitialBillReceipt(student)}
                                    className="px-2 py-1 rounded-lg text-[11px] font-bold bg-[#FDF2F3] text-[#7F101D] hover:bg-[#7F101D] hover:text-white transition-colors"
                                  >
                                    Kuitansi
                                  </button>
                                )}
                                {remaining > 0 && student.paymentStatus !== "PAID" && (
                                  <a
                                    href={buildInitialBillReminderWaLink({
                                      student,
                                      programName: prog?.name ?? student.classSlug
                                    })}
                                    target="_blank"
                                    rel="noopener noreferrer"
                                    className="px-2 py-1 rounded-lg text-[11px] font-bold bg-emerald-600 hover:bg-emerald-700 text-white transition-colors"
                                  >
                                    Tagih WA ↗
                                  </a>
                                )}
                                {allowManageStudents && (
                                  <button
                                    type="button"
                                    disabled={isBusy}
                                    onClick={() => openEditModal(student)}
                                    className="px-2 py-1 rounded-lg text-[11px] font-semibold border border-slate-200 text-slate-600 hover:text-[#7F101D] hover:border-rose-200 disabled:opacity-40"
                                  >
                                    Edit
                                  </button>
                                )}
                                {allowDelete && (
                                  <button
                                    type="button"
                                    disabled={isBusy}
                                    onClick={() => void handleDeleteStudent(student)}
                                    className="px-2 py-1 rounded-lg text-[11px] font-semibold border border-red-100 text-red-600 hover:bg-red-50 disabled:opacity-40"
                                  >
                                    Hapus
                                  </button>
                                )}
                              </div>
                            </td>
                          </tr>
                        );
                      })
                    )}
                    </tbody>
                  </table>
                </div>
                <AdminSlidePager
                  currentPage={studentsPager.currentPage}
                  totalPages={studentsPager.totalPages}
                  totalItems={studentsPager.totalItems}
                  startNumber={studentsPager.startNumber}
                  endNumber={studentsPager.endNumber}
                  itemLabel="siswa"
                  onPageChange={studentsPager.setPage}
                />
              </div>
            </div>
          )}

          {/* VIEW 4B: BUKU SPP BULANAN */}
          {activeNav === "spp" && (
            <SppLedgerPanel
              initialPeriod={initialSppPeriod}
              initialRows={initialSppRows}
              initialSummary={initialSppSummary}
              programs={programs}
              canManageFinance={allowManageFinance}
              printedByName={currentUser.displayName}
              printedByRole={ADMIN_ROLE_LABELS[currentUser.role]}
              onUnauthorized={handleUnauthorized}
              onToast={showToast}
              onOpenReceipt={setActiveReceipt}
              onSelectStudent={(student) => setDrawerStudentId(student.id)}
              onSummaryChange={setSppSummary}
              onLedgerSnapshotChange={setSppSnapshot}
              onAuditMutated={() => void handleRefreshAudit()}
            />
          )}

          {/* VIEW 4C: NOTIFIKASI EMAIL ADMIN */}
          {activeNav === "email" && (
            <EmailRecipientsPanel
              initialRecipients={initialEmailRecipients}
              providerStatus={emailProviderStatus}
              canManage={allowManageEmails}
              onUnauthorized={() => router.replace("/admin/login")}
              onToast={showToast}
              onAuditMutated={() => void handleRefreshAudit()}
            />
          )}

          {/* VIEW 5: LOG AKTIVITAS & AUDIT */}
          {activeNav === "audit" && allowViewAudit && (
            <AuditLogPanel
              logs={auditLogs}
              refreshing={refreshingAudit}
              onRefresh={() => void handleRefreshAudit()}
            />
          )}

          {/* VIEW 6: AKUN PENGURUS & KEAMANAN */}
          {activeNav === "users" && (
            <AdminAccountSecurityPanel
              currentUser={currentUser}
              canManageUsers={allowManageUsers}
              initialUsers={initialAdminUsers}
              onUnauthorized={() => router.replace("/admin/login")}
              onToast={showToast}
              onAuditMutated={() => void handleRefreshAudit()}
            />
          )}

          {/* VIEW 4: KARTU IDENTITAS SISWA PER KELAS */}
          {activeNav === "cards" && (
            <div className="space-y-8">
              <div className="flex flex-wrap items-center gap-2 print:hidden">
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

              {/* Active Class Header + Capped Slide Deck (4 cards per slide) */}
              {(() => {
                const activeGroup =
                  classFilter === "ALL"
                    ? null
                    : studentsByClass.find((g) => g.program.slug === classFilter) ?? null;
                const deckPaid = cardDeckEntries.filter(
                  ({ student }) => student.paymentStatus === "PAID"
                ).length;
                const deckScholarship = cardDeckEntries.filter(
                  ({ student }) => student.hasScholarship
                ).length;

                return (
                  <div className="rounded-2xl bg-white border border-slate-100 shadow-[0_4px_20px_rgba(15,23,42,0.04)] overflow-hidden">
                    <div className="px-5 py-4 border-b border-slate-100 flex flex-wrap items-center justify-between gap-3">
                      <div>
                        <div className="flex items-center gap-2">
                          <span
                            className={`w-2 h-2 rounded-full ${
                              activeGroup
                                ? (CLASS_DOT_COLORS[activeGroup.program.slug] ?? "bg-[#7F101D]")
                                : "bg-[#7F101D]"
                            }`}
                          />
                          <h2 className="text-base sm:text-lg font-extrabold text-[#2D1216]">
                            {activeGroup ? activeGroup.program.name : "Semua Kelas Sanggar"}
                          </h2>
                          {activeGroup && (
                            <span className="text-xs text-slate-600 font-medium">
                              ({activeGroup.program.level})
                            </span>
                          )}
                        </div>
                        <p className="text-xs text-slate-600 mt-0.5">
                          {cardDeckEntries.length} siswa • {deckPaid} lunas • {deckScholarship} beasiswa
                        </p>
                      </div>

                      {allowManageStudents && (
                        <button
                          type="button"
                          onClick={() => openCreateModal(activeGroup?.program.slug)}
                          className="rounded-lg border border-slate-200 bg-white hover:border-[#7F101D] text-[#7F101D] text-xs font-bold px-3.5 py-1.5 transition-colors print:hidden"
                        >
                          {activeGroup ? `+ Tambah ke ${activeGroup.program.shortLabel}` : "+ Input Siswa"}
                        </button>
                      )}
                    </div>

                    {cardsPager.pageItems.length === 0 ? (
                      <div className="py-12 px-6 text-center text-xs text-slate-600">
                        Belum ada siswa pada {activeGroup ? activeGroup.program.name : "filter ini"}.
                      </div>
                    ) : (
                      <div className="max-h-[540px] overflow-y-auto overscroll-contain p-4 sm:p-5 bg-[#F7F8FA]/60">
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                          {cardsPager.pageItems.map(({ student, program }) => {
                            const badge = getPaymentBadge(student.paymentStatus);
                            const remaining = Math.max(
                              0,
                              student.totalDueIDR - student.paidAmountIDR
                            );
                            const isBusy = busyRecordId === student.id;

                            return (
                              <article
                                key={student.id}
                                className="rounded-2xl bg-white border border-slate-100 shadow-[0_4px_20px_rgba(15,23,42,0.04)] p-5 flex flex-col justify-between gap-4 break-inside-avoid"
                              >
                                <div className="space-y-4">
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
                                        <p className="text-[11px] text-slate-600 font-medium">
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

                                  <dl className="grid grid-cols-2 gap-x-3 gap-y-2 text-xs pt-2 border-t border-slate-100">
                                    <div>
                                      <dt className="text-slate-600 text-[11px]">Tanggal Masuk</dt>
                                      <dd className="font-semibold text-slate-700 mt-0.5">
                                        {formatDateId(student.enrollmentDate)}
                                      </dd>
                                    </div>
                                    <div>
                                      <dt className="text-slate-600 text-[11px]">Usia</dt>
                                      <dd className="font-semibold text-slate-700 mt-0.5">
                                        {student.age !== null ? `${student.age} tahun` : "-"}
                                      </dd>
                                    </div>
                                    <div>
                                      <dt className="text-slate-600 text-[11px]">Sekolah / Instansi</dt>
                                      <dd className="font-semibold text-slate-700 mt-0.5 truncate">
                                        {student.schoolName ?? "-"}
                                      </dd>
                                    </div>
                                    <div>
                                      <dt className="text-slate-600 text-[11px]">Orang Tua / Wali</dt>
                                      <dd className="font-semibold text-slate-700 mt-0.5 truncate">
                                        {student.guardianName ?? "Mandiri / Dewasa"}
                                      </dd>
                                    </div>
                                    <div>
                                      <dt className="text-slate-600 text-[11px]">WhatsApp</dt>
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
                                      <dt className="text-slate-600 text-[11px]">Alamat</dt>
                                      <dd className="font-medium text-slate-600 mt-0.5 truncate">
                                        {student.address ?? "-"}
                                      </dd>
                                    </div>
                                  </dl>

                                  <div className="rounded-xl bg-[#F7F8FA] px-3.5 py-2.5 flex items-center justify-between gap-3">
                                    <div>
                                      <p className="text-[10px] font-semibold uppercase tracking-wider text-slate-600">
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
                                        <p className="text-[10px] text-slate-600 line-through tabular-nums">
                                          {formatIDR(student.baseFeeIDR)}
                                        </p>
                                      )}
                                      <p className="text-sm font-extrabold text-[#2D1216] tabular-nums">
                                        {formatIDR(student.totalDueIDR)}
                                      </p>
                                    </div>
                                  </div>
                                </div>

                                <div className="pt-3 border-t border-slate-100 flex flex-wrap items-center justify-between gap-2 print:hidden">
                                  <div className="flex flex-wrap items-center gap-1.5">
                                    <button
                                      type="button"
                                      onClick={() => setDrawerStudentId(student.id)}
                                      className="px-2.5 py-1.5 rounded-lg text-[11px] font-bold border border-slate-200 text-slate-700 hover:border-[#7F101D] hover:text-[#7F101D]"
                                    >
                                      Kartu 12 Bln
                                    </button>
                                    {allowManageFinance && (
                                      <button
                                        type="button"
                                        disabled={isBusy || student.totalDueIDR === 0}
                                        onClick={() => void handleTogglePayment(student)}
                                        className={`px-2.5 py-1.5 rounded-lg text-[11px] font-bold border transition-colors disabled:opacity-40 ${
                                          student.paymentStatus === "PAID"
                                            ? "border-slate-200 text-slate-600 hover:bg-slate-50"
                                            : "border-[#7F101D] bg-[#7F101D] text-white hover:bg-[#5E0A14]"
                                        }`}
                                      >
                                        {student.paymentStatus === "PAID"
                                          ? "Set Belum Bayar"
                                          : "Tandai Lunas"}
                                      </button>
                                    )}
                                    {(student.paymentStatus === "PAID" ||
                                      student.paymentStatus === "PARTIAL") && (
                                      <button
                                        type="button"
                                        onClick={() => openInitialBillReceipt(student)}
                                        className="px-2.5 py-1.5 rounded-lg text-[11px] font-bold bg-[#FDF2F3] text-[#7F101D] hover:bg-[#7F101D] hover:text-white transition-colors"
                                      >
                                        Kuitansi
                                      </button>
                                    )}
                                    {remaining > 0 && student.paymentStatus !== "PAID" && (
                                      <a
                                        href={buildInitialBillReminderWaLink({
                                          student,
                                          programName: program.name
                                        })}
                                        target="_blank"
                                        rel="noopener noreferrer"
                                        className="px-2.5 py-1.5 rounded-lg text-[11px] font-bold bg-emerald-600 hover:bg-emerald-700 text-white transition-colors"
                                      >
                                        Tagih WA ↗
                                      </a>
                                    )}
                                  </div>
                                  <div className="flex items-center gap-1.5">
                                    {allowManageStudents && (
                                      <button
                                        type="button"
                                        disabled={isBusy}
                                        onClick={() => openEditModal(student)}
                                        className="px-2.5 py-1.5 rounded-lg text-[11px] font-semibold border border-slate-200 text-slate-600 hover:text-[#7F101D]"
                                      >
                                        Edit
                                      </button>
                                    )}
                                    {allowDelete && (
                                      <button
                                        type="button"
                                        disabled={isBusy}
                                        onClick={() => void handleDeleteStudent(student)}
                                        className="px-2.5 py-1.5 rounded-lg text-[11px] font-semibold border border-red-100 text-red-600 hover:bg-red-50"
                                      >
                                        Hapus
                                      </button>
                                    )}
                                  </div>
                                </div>
                              </article>
                            );
                          })}
                        </div>
                      </div>
                    )}

                    <AdminSlidePager
                      currentPage={cardsPager.currentPage}
                      totalPages={cardsPager.totalPages}
                      totalItems={cardsPager.totalItems}
                      startNumber={cardsPager.startNumber}
                      endNumber={cardsPager.endNumber}
                      itemLabel="kartu siswa"
                      onPageChange={cardsPager.setPage}
                    />
                  </div>
                );
              })()}
            </div>
          )}

          <footer className="xl:hidden pt-4 border-t border-slate-200/80 text-center text-[11px] text-slate-500 print:hidden">
            {SITE_CONFIG.developerCredit.label}:{" "}
            <span className="font-medium text-slate-700">
              {SITE_CONFIG.developerCredit.members}
            </span>{" "}
            by{" "}
            <span className="font-semibold text-[#7F101D]">
              {SITE_CONFIG.developerCredit.studio}
            </span>
          </footer>
        </main>

        {/* Column 3: Right White Rail */}
        <aside className="hidden xl:flex flex-col justify-between w-72 shrink-0 bg-white border-l border-slate-100 px-6 py-7 print:hidden">
          <div className="space-y-6">
            <div>
              <h2 className="text-sm font-bold text-[#2D1216]">Ringkasan Keuangan</h2>
              <p className="text-[11px] text-slate-500 mt-0.5">
                Terpisah rapi: Registrasi Awal &amp; SPP Bulanan
              </p>
            </div>

            <div className="space-y-4">
              <div className="rounded-xl bg-[#FDF2F3] border border-rose-100 p-3.5">
                <p className="text-[11px] font-bold text-[#7F101D] uppercase tracking-wider">
                  Total Kas Terkumpul
                </p>
                <p className="text-lg font-extrabold text-[#2D1216] tabular-nums mt-0.5">
                  {formatIDR(summary.totalCollectedIDR + sppSummary.totalCollectedIDR)}
                </p>
              </div>

              <div className="flex items-start gap-3">
                <div className="w-10 h-10 rounded-xl bg-[#7F101D] text-white font-bold text-[11px] flex items-center justify-center shrink-0 shadow-sm">
                  REG
                </div>
                <div className="min-w-0">
                  <p className="text-xs font-bold text-[#2D1216]">Registrasi &amp; Seragam</p>
                  <p className="text-sm font-semibold text-emerald-700 tabular-nums mt-0.5">
                    {formatIDR(summary.totalCollectedIDR)}
                  </p>
                  <p className="text-[11px] text-slate-500 tabular-nums">
                    Sisa {formatIDR(summary.totalOutstandingIDR)}
                  </p>
                </div>
              </div>

              <div className="flex items-start gap-3">
                <div className="w-10 h-10 rounded-xl bg-[#7F101D] text-white font-bold text-[11px] flex items-center justify-center shrink-0 shadow-sm">
                  SPP
                </div>
                <div className="min-w-0">
                  <p className="text-xs font-bold text-[#2D1216]">
                    SPP {formatPeriodIndonesian(sppSummary.period)}
                  </p>
                  <p className="text-sm font-semibold text-emerald-700 tabular-nums mt-0.5">
                    {formatIDR(sppSummary.totalCollectedIDR)}
                  </p>
                  <p className="text-[11px] text-slate-500 tabular-nums">
                    Belum {formatIDR(sppSummary.totalOutstandingIDR)}
                    {sppSummary.overdueCount > 0 && (
                      <span className="text-red-600 font-bold">
                        {" "}
                        • {sppSummary.overdueCount} jatuh tempo
                      </span>
                    )}
                  </p>
                </div>
              </div>

              <div className="flex items-start gap-3">
                <div className="w-10 h-10 rounded-xl bg-slate-800 text-white font-bold text-xs flex items-center justify-center shrink-0 shadow-sm">
                  #
                </div>
                <div className="min-w-0">
                  <p className="text-xs font-bold text-[#2D1216]">Siswa &amp; Beasiswa</p>
                  <p className="text-xs text-slate-600 mt-0.5">
                    <span className="font-bold text-[#2D1216]">{summary.totalStudents}</span> siswa •{" "}
                    {summary.scholarshipCount} beasiswa
                  </p>
                  <p className="text-[11px] text-slate-500 tabular-nums">
                    Potongan {formatIDR(summary.totalScholarshipDiscountIDR)}
                  </p>
                </div>
              </div>
            </div>

            <div className="pt-5 border-t border-slate-100 space-y-2.5">
              <p className="text-[11px] font-semibold text-slate-600">Aksi Cepat</p>
              {allowManageStudents && (
                <button
                  type="button"
                  onClick={() => openCreateModal()}
                  className="w-full rounded-xl bg-[#FDF2F3] hover:bg-[#7F101D] hover:text-white text-[#7F101D] text-xs font-bold py-2.5 px-3 transition-colors"
                >
                  + Input Siswa Baru
                </button>
              )}
              <button
                type="button"
                onClick={() => navigateSection("spp")}
                className="w-full rounded-xl bg-[#FDF2F3] hover:bg-[#7F101D] hover:text-white text-[#7F101D] text-xs font-bold py-2.5 px-3 transition-colors"
              >
                Buku SPP Bulanan
                {sppSummary.overdueCount > 0 ? ` (${sppSummary.overdueCount} Telat)` : ""}
              </button>
              <button
                type="button"
                onClick={() => navigateSection("registrations")}
                className="w-full rounded-xl bg-[#FDF2F3] hover:bg-[#7F101D] hover:text-white text-[#7F101D] text-xs font-bold py-2.5 px-3 transition-colors"
              >
                Pendaftar Online ({registrationSummary.pendingCount})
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

          <div className="pt-4 border-t border-slate-100 text-[11px] text-slate-600 space-y-1">
            <div className="flex items-center justify-between">
              <span>Penyimpanan</span>
              <span className="font-semibold text-slate-600">
                {storageMode === "postgresql"
                  ? "PostgreSQL Cloud"
                  : storageMode === "vercel-blob"
                    ? "Vercel Blob Cloud"
                    : "JSON Lokal"}
                {lastSyncedAt ? ` • ${lastSyncedAt}` : ""}
              </span>
            </div>
            <div className="flex items-center justify-between">
              <span>Status Koneksi</span>
              {idleMode === "active" ? (
                <span className="inline-flex items-center gap-1.5 font-semibold text-emerald-700">
                  <span className="h-1.5 w-1.5 rounded-full bg-emerald-500" />
                  Aktif
                </span>
              ) : (
                <button
                  type="button"
                  onClick={handleResumeFromSleep}
                  className="inline-flex items-center gap-1.5 font-semibold text-amber-700 hover:underline cursor-pointer"
                >
                  <span className="h-1.5 w-1.5 rounded-full bg-amber-500" />
                  Mode Istirahat (Hemat DB)
                </button>
              )}
            </div>
            <div className="flex items-center justify-between">
              <span>Portal Internal</span>
              <span className="font-semibold text-slate-600">NASW 2026</span>
            </div>
            <div className="pt-2 mt-2 border-t border-slate-100 space-y-0.5">
              <div className="flex items-center justify-between gap-2">
                <span>{SITE_CONFIG.developerCredit.label}</span>
                <span className="font-semibold text-[#7F101D]">
                  {SITE_CONFIG.developerCredit.studio}
                </span>
              </div>
              <p className="text-[10px] text-slate-500 text-right">
                {SITE_CONFIG.developerCredit.members}
              </p>
            </div>
          </div>
        </aside>
      </div>

      {/* 30-Minute Deep Sleep Overlay (Keeps Neon Postgres sleeping at 0 CU-hours when tab is forgotten) */}
      {idleMode === "sleeping" && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="nasw-idle-sleep-title"
          className="fixed inset-0 z-[80] flex items-center justify-center bg-slate-950/70 backdrop-blur-sm p-4"
        >
          <div className="w-full max-w-md rounded-2xl border border-slate-200 bg-white p-6 shadow-2xl space-y-4 text-center">
            <div className="mx-auto inline-flex items-center gap-2 rounded-full bg-amber-50 border border-amber-200 px-3 py-1 text-[11px] font-bold uppercase tracking-wider text-amber-800">
              <span className="h-2 w-2 rounded-full bg-amber-500" />
              Mode Istirahat Otomatis
            </div>
            <h2
              id="nasw-idle-sleep-title"
              className="text-lg font-extrabold text-slate-900"
            >
              Portal Admin Sedang Beristirahat
            </h2>
            <p className="text-sm text-slate-600 leading-relaxed">
              Tidak terdeteksi aktivitas selama 30 menit. Sinkronisasi database otomatis dijeda
              agar server dan database PostgreSQL beristirahat hemat kuota. Data yang sedang
              dibuka tetap aman.
            </p>
            <div className="pt-1 flex flex-col sm:flex-row items-center justify-center gap-2.5">
              <button
                type="button"
                onClick={handleResumeFromSleep}
                className="w-full sm:w-auto inline-flex items-center justify-center rounded-xl bg-[#7F101D] hover:bg-[#960E23] text-white font-bold text-sm px-5 py-2.5 min-h-[42px] transition-colors cursor-pointer"
              >
                Aktifkan Kembali &amp; Sinkronkan
              </button>
            </div>
          </div>
        </div>
      )}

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

      {/* 360 Student Profile & 12-Month SPP Payment Card Drawer */}
      <StudentDetailDrawer
        student={drawerStudent}
        program={drawerStudent ? programMap.get(drawerStudent.classSlug) : undefined}
        canManageFinance={allowManageFinance}
        canManageStudents={allowManageStudents}
        onClose={handleCloseDrawer}
        onEditStudent={(student) => openEditModal(student)}
        onOpenReceipt={setActiveReceipt}
        onUnauthorized={handleUnauthorized}
        onToast={showToast}
        onDataChanged={() => {
          void handleSyncFromServer({ silent: true });
          void handleRefreshAudit();
        }}
      />

      {/* Formal A4 Landscape Print / Save PDF Sheet (hidden on screen, active on print when no receipt modal is open) */}
      {!activeReceipt && <AdminPrintReportSheet report={currentReportPayload} />}

      {/* Official Digital Receipt / Printable PDF Modal */}
      <PaymentReceiptModal
        receipt={activeReceipt}
        onClose={() => setActiveReceipt(null)}
      />
    </div>
  );
}
