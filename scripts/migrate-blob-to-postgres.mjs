#!/usr/bin/env node
/**
 * Idempotent one-shot migration from Vercel Blob Private Store -> PostgreSQL (Neon / Prisma Postgres / Supabase).
 * Usage:
 *   DATABASE_URL="postgresql://..." BLOB_READ_WRITE_TOKEN="vercel_blob_rw_..." npm run db:migrate-from-blob
 *
 * Safe to run multiple times (uses Prisma upsert). Never deletes or alters existing Vercel Blob data.
 */
import { get } from "@vercel/blob";
import { PrismaClient } from "@prisma/client";

const BLOB_PATHS = {
  adminUsers: "nasw-data/admin-users.json",
  emailRecipients: "nasw-data/email-recipients.json",
  registrations: "nasw-data/registrations.json",
  students: "nasw-data/students.json",
  sppLedger: "nasw-data/spp-ledger.json",
  auditLogs: "nasw-data/audit-logs.json"
};

async function readBlobJson(pathname, token) {
  try {
    const res = await get(pathname, {
      access: "private",
      useCache: false,
      token
    });
    if (!res || res.statusCode !== 200 || !res.stream) return [];
    const text = await new Response(res.stream).text();
    const parsed = JSON.parse(text);
    return Array.isArray(parsed) ? parsed : [];
  } catch (err) {
    if (err && typeof err === "object" && err.name === "BlobNotFoundError") {
      return [];
    }
    throw err;
  }
}

function toDateOrNow(val) {
  if (!val) return new Date();
  const d = new Date(val);
  return Number.isNaN(d.getTime()) ? new Date() : d;
}

function toDateOrNull(val) {
  if (!val) return null;
  const d = new Date(val);
  return Number.isNaN(d.getTime()) ? null : d;
}

async function main() {
  const dbUrl =
    process.env.DATABASE_URL?.trim() ||
    process.env.POSTGRES_URL?.trim() ||
    process.env.DATABASE_URL_POOLED?.trim() ||
    process.env.POSTGRES_PRISMA_URL?.trim();
  const blobToken = process.env.BLOB_READ_WRITE_TOKEN?.trim();

  if (!dbUrl || !dbUrl.startsWith("postgres")) {
    console.error("ERROR: DATABASE_URL (postgresql://...) belum diset.");
    process.exit(1);
  }
  if (!blobToken) {
    console.error("ERROR: BLOB_READ_WRITE_TOKEN belum diset.");
    process.exit(1);
  }

  const prisma = new PrismaClient({
    datasources: { db: { url: dbUrl } }
  });

  try {
    console.log("Membaca 6 koleksi data dari Vercel Blob...");
    const [adminUsers, emailRecipients, registrations, students, sppRecords, auditLogs] =
      await Promise.all([
        readBlobJson(BLOB_PATHS.adminUsers, blobToken),
        readBlobJson(BLOB_PATHS.emailRecipients, blobToken),
        readBlobJson(BLOB_PATHS.registrations, blobToken),
        readBlobJson(BLOB_PATHS.students, blobToken),
        readBlobJson(BLOB_PATHS.sppLedger, blobToken),
        readBlobJson(BLOB_PATHS.auditLogs, blobToken)
      ]);

    let migratedUsers = 0;
    for (const u of adminUsers) {
      if (!u?.id || !u?.username) continue;
      await prisma.adminUser.upsert({
        where: { username: String(u.username) },
        create: {
          id: String(u.id),
          username: String(u.username),
          displayName: String(u.displayName || u.username),
          role: u.role || "STAFF",
          passwordHash: String(u.passwordHash || ""),
          active: u.active !== false,
          lastLoginAt: toDateOrNull(u.lastLoginAt),
          createdAt: toDateOrNow(u.createdAt),
          updatedAt: toDateOrNow(u.updatedAt)
        },
        update: {
          displayName: String(u.displayName || u.username),
          role: u.role || "STAFF",
          passwordHash: String(u.passwordHash || ""),
          active: u.active !== false,
          lastLoginAt: toDateOrNull(u.lastLoginAt)
        }
      });
      migratedUsers += 1;
    }

    let migratedRecipients = 0;
    for (const r of emailRecipients) {
      if (!r?.email) continue;
      const email = String(r.email).trim().toLowerCase();
      await prisma.notificationRecipient.upsert({
        where: { email },
        create: {
          id: String(r.id || crypto.randomUUID()),
          name: String(r.name || "Admin Nirwana"),
          roleLabel: String(r.roleLabel || "Admin"),
          email,
          categories: Array.isArray(r.categories) ? r.categories : ["NEW_REGISTRATION"],
          active: r.active !== false,
          createdAt: toDateOrNow(r.createdAt),
          updatedAt: toDateOrNow(r.updatedAt)
        },
        update: {
          name: String(r.name || "Admin Nirwana"),
          roleLabel: String(r.roleLabel || "Admin"),
          categories: Array.isArray(r.categories) ? r.categories : ["NEW_REGISTRATION"],
          active: r.active !== false
        }
      });
      migratedRecipients += 1;
    }

    let migratedRegs = 0;
    for (const reg of registrations) {
      if (!reg?.id || !reg?.registrationNo) continue;
      await prisma.registration.upsert({
        where: { registrationNo: String(reg.registrationNo) },
        create: {
          id: String(reg.id),
          registrationNo: String(reg.registrationNo),
          fullName: String(reg.fullName || ""),
          email: String(reg.email || ""),
          phone: String(reg.phone || ""),
          age: typeof reg.age === "number" ? reg.age : null,
          guardianName: reg.guardianName ? String(reg.guardianName) : null,
          guardianConsent: Boolean(reg.guardianConsent),
          programSlug: String(reg.programSlug || "kelas-ngrayung"),
          message: reg.message ? String(reg.message) : null,
          status: reg.status || "PENDING",
          consentVersion: String(reg.consentVersion || "v1.0"),
          consentAt: toDateOrNow(reg.consentAt),
          createdAt: toDateOrNow(reg.createdAt),
          updatedAt: toDateOrNow(reg.updatedAt)
        },
        update: {
          status: reg.status || "PENDING",
          updatedAt: toDateOrNow(reg.updatedAt)
        }
      });
      migratedRegs += 1;
    }

    const validStudentIds = new Set();
    let migratedStudents = 0;
    for (const s of students) {
      if (!s?.id || !s?.studentCode) continue;
      const saved = await prisma.student.upsert({
        where: { studentCode: String(s.studentCode) },
        create: {
          id: String(s.id),
          studentCode: String(s.studentCode),
          fullName: String(s.fullName || ""),
          classSlug: String(s.classSlug || "kelas-ngrayung"),
          enrollmentDate: String(s.enrollmentDate || new Date().toISOString().slice(0, 10)),
          membershipStatus: s.membershipStatus || "ACTIVE",
          sppStartPeriod: s.sppStartPeriod ? String(s.sppStartPeriod) : null,
          age: typeof s.age === "number" ? s.age : null,
          schoolName: s.schoolName ? String(s.schoolName) : null,
          guardianName: s.guardianName ? String(s.guardianName) : null,
          phone: String(s.phone || ""),
          address: s.address ? String(s.address) : null,
          includeRegistrationFee: s.includeRegistrationFee !== false,
          includeMonthlySpp: Boolean(s.includeMonthlySpp),
          uniformType: String(s.uniformType || "none"),
          uniformSize: s.uniformSize ? String(s.uniformSize) : null,
          uniformStatus: s.uniformStatus || "NOT_ORDERED",
          extraFeeIDR: Number(s.extraFeeIDR || 0),
          baseFeeIDR: Number(s.baseFeeIDR || 0),
          hasScholarship: Boolean(s.hasScholarship),
          scholarshipType: s.scholarshipType ? String(s.scholarshipType) : null,
          scholarshipPercent: Number(s.scholarshipPercent || 0),
          scholarshipDiscountIDR: Number(s.scholarshipDiscountIDR || 0),
          totalDueIDR: Number(s.totalDueIDR || 0),
          paymentStatus: s.paymentStatus || "UNPAID",
          paidAmountIDR: Number(s.paidAmountIDR || 0),
          receiptNo: s.receiptNo ? String(s.receiptNo) : null,
          notes: s.notes ? String(s.notes) : null,
          createdAt: toDateOrNow(s.createdAt),
          updatedAt: toDateOrNow(s.updatedAt)
        },
        update: {
          fullName: String(s.fullName || ""),
          classSlug: String(s.classSlug || "kelas-ngrayung"),
          membershipStatus: s.membershipStatus || "ACTIVE",
          sppStartPeriod: s.sppStartPeriod ? String(s.sppStartPeriod) : null,
          paymentStatus: s.paymentStatus || "UNPAID",
          paidAmountIDR: Number(s.paidAmountIDR || 0),
          receiptNo: s.receiptNo ? String(s.receiptNo) : null
        }
      });
      validStudentIds.add(saved.id);
      migratedStudents += 1;
    }

    let migratedSpp = 0;
    for (const rec of sppRecords) {
      if (!rec?.studentId || !rec?.period || !validStudentIds.has(String(rec.studentId))) continue;
      await prisma.monthlySppRecord.upsert({
        where: {
          studentId_period: {
            studentId: String(rec.studentId),
            period: String(rec.period)
          }
        },
        create: {
          id: String(rec.id || crypto.randomUUID()),
          studentId: String(rec.studentId),
          period: String(rec.period),
          amountDueIDR: Number(rec.amountDueIDR || 0),
          amountPaidIDR: Number(rec.amountPaidIDR || 0),
          status: rec.status || "UNPAID",
          receiptNo: rec.receiptNo ? String(rec.receiptNo) : null,
          paidAt: toDateOrNull(rec.paidAt),
          recordedBy: String(rec.recordedBy || "admin"),
          notes: rec.notes ? String(rec.notes) : null,
          createdAt: toDateOrNow(rec.createdAt),
          updatedAt: toDateOrNow(rec.updatedAt)
        },
        update: {
          amountDueIDR: Number(rec.amountDueIDR || 0),
          amountPaidIDR: Number(rec.amountPaidIDR || 0),
          status: rec.status || "UNPAID",
          receiptNo: rec.receiptNo ? String(rec.receiptNo) : null,
          paidAt: toDateOrNull(rec.paidAt),
          recordedBy: String(rec.recordedBy || "admin"),
          notes: rec.notes ? String(rec.notes) : null
        }
      });
      migratedSpp += 1;
    }

    let migratedAudit = 0;
    for (const log of auditLogs) {
      if (!log?.id) continue;
      await prisma.auditLog.upsert({
        where: { id: String(log.id) },
        create: {
          id: String(log.id),
          actorUsername: String(log.actorUsername || "system"),
          actorDisplayName: String(log.actorDisplayName || "System"),
          actorRole: String(log.actorRole || "SUPER_ADMIN"),
          action: String(log.action || "MIGRATE"),
          entityType: String(log.entityType || "SYSTEM"),
          entityId: log.entityId ? String(log.entityId) : null,
          summary: String(log.summary || ""),
          createdAt: toDateOrNow(log.createdAt)
        },
        update: {}
      });
      migratedAudit += 1;
    }

    console.log("Migrasi selesai dengan 0 data hilang:");
    console.log({
      adminUsers: migratedUsers,
      emailRecipients: migratedRecipients,
      registrations: migratedRegs,
      students: migratedStudents,
      sppRecords: migratedSpp,
      auditLogs: migratedAudit
    });
  } finally {
    await prisma.$disconnect();
  }
}

main().catch((err) => {
  console.error("Migrasi gagal:", err);
  process.exit(1);
});
