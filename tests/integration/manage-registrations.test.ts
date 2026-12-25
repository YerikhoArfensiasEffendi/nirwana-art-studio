import fs from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import { describe, expect, it } from "vitest";
import { isActiveProgramSlug } from "@/modules/programs";
import {
  deleteRegistrationUseCase,
  enrollRegistrationAsStudentUseCase,
  listRegistrationsUseCase,
  updateRegistrationStatusUseCase
} from "@/modules/registration/application/use-cases/manage-registrations";
import { submitRegistrationUseCase } from "@/modules/registration/application/use-cases/submit-registration";
import { FileRegistrationRepository } from "@/modules/registration/infrastructure/repositories/file-registration-repository";
import { listStudentsUseCase } from "@/modules/students/application/use-cases/manage-students";
import { FileStudentRepository } from "@/modules/students/infrastructure/repositories/file-student-repository";

describe("end-to-end registration to admin student enrollment integration", () => {
  it("submits public registration, lists/updates in admin, enrolls into student, blocks double enroll, and deletes cleanly", async () => {
    const suffix = `${Date.now()}-${Math.random().toString(16).slice(2)}`;
    const regFile = path.join(os.tmpdir(), `nasw-reg-int-${suffix}.json`);
    const stuFile = path.join(os.tmpdir(), `nasw-stu-int-${suffix}.json`);

    const regRepo = new FileRegistrationRepository(regFile);
    const stuRepo = new FileStudentRepository(stuFile);

    try {
      // 1. Visitor submits public registration form
      const submitted = await submitRegistrationUseCase(
        {
          fullName: "Dewi Saraswati",
          email: "dewi@example.com",
          phone: "0812-9988-7766",
          age: 12,
          guardianName: "Ibu Kartini",
          guardianConsent: true,
          programSlug: "kelas-lumaksono",
          message: "Ingin ikut latihan hari Sabtu",
          consentAccepted: true,
          website: ""
        },
        {
          repository: regRepo,
          notifier: { async notifyNewRegistration() {} },
          isActiveProgramSlug,
          consentVersion: "v1.0-2026-12",
          deduplicationWindowMs: 600_000
        }
      );

      expect(submitted.ok).toBe(true);
      if (!submitted.ok) return;

      // 2. Admin lists registrations and sees PENDING entry
      const listed = await listRegistrationsUseCase(regRepo);
      expect(listed.registrations).toHaveLength(1);
      expect(listed.summary.pendingCount).toBe(1);
      const regId = listed.registrations[0]!.id;

      // 3. Admin updates status to CONTACTED
      const contacted = await updateRegistrationStatusUseCase(regRepo, regId, "CONTACTED");
      expect(contacted?.status).toBe("CONTACTED");

      // 4. Admin enrolls registrant directly into active students
      const beforeStudents = await listStudentsUseCase(stuRepo);
      const enrolled = await enrollRegistrationAsStudentUseCase(
        regRepo,
        stuRepo,
        regId,
        new Date("2026-12-23T00:00:00Z")
      );

      expect(enrolled.ok).toBe(true);
      if (!enrolled.ok) return;
      expect(enrolled.registration.status).toBe("ACCEPTED");
      expect(enrolled.student.fullName).toBe("Dewi Saraswati");
      expect(enrolled.student.classSlug).toBe("kelas-lumaksono");
      expect(enrolled.student.phone).toBe("+6281299887766");
      expect(enrolled.student.notes).toContain(submitted.registration.registrationNo);

      const afterStudents = await listStudentsUseCase(stuRepo);
      expect(afterStudents.students.length).toBe(beforeStudents.students.length + 1);

      // 5. Re-enrolling an already ACCEPTED registration is blocked (idempotency)
      const secondEnroll = await enrollRegistrationAsStudentUseCase(regRepo, stuRepo, regId);
      expect(secondEnroll.ok).toBe(false);
      if (!secondEnroll.ok) {
        expect(secondEnroll.code).toBe("ALREADY_ACCEPTED");
      }

      // 6. Admin can delete registration record
      const removed = await deleteRegistrationUseCase(regRepo, regId);
      expect(removed).toBe(true);
      const afterDelete = await listRegistrationsUseCase(regRepo);
      expect(afterDelete.registrations).toHaveLength(0);
    } finally {
      await Promise.all([
        fs.rm(regFile, { force: true }),
        fs.rm(stuFile, { force: true })
      ]);
    }
  });

  it("recovers an orphaned ACCEPTED registration that was not yet created in students, then blocks duplicates", async () => {
    const suffix = `${Date.now()}-${Math.random().toString(16).slice(2)}`;
    const regFile = path.join(os.tmpdir(), `nasw-reg-orphan-${suffix}.json`);
    const stuFile = path.join(os.tmpdir(), `nasw-stu-orphan-${suffix}.json`);

    const regRepo = new FileRegistrationRepository(regFile);
    const stuRepo = new FileStudentRepository(stuFile);

    try {
      const submitted = await submitRegistrationUseCase(
        {
          fullName: "Bagus Santoso",
          email: "bagus@example.com",
          phone: "0813-4455-6677",
          age: 19,
          guardianName: "",
          guardianConsent: false,
          programSlug: "kelas-nikelwarti",
          message: "Siap latihan Sabtu",
          consentAccepted: true,
          website: ""
        },
        {
          repository: regRepo,
          notifier: { async notifyNewRegistration() {} },
          isActiveProgramSlug,
          consentVersion: "v1.0-2026-12",
          deduplicationWindowMs: 600_000
        }
      );

      expect(submitted.ok).toBe(true);
      if (!submitted.ok) return;

      const regId = submitted.registration.id;
      // Simulate legacy bug: status set to ACCEPTED without student record
      await updateRegistrationStatusUseCase(regRepo, regId, "ACCEPTED");
      expect((await listStudentsUseCase(stuRepo)).students).toHaveLength(0);

      // Recovery enroll must succeed and add student into Semua Siswa
      const recovered = await enrollRegistrationAsStudentUseCase(regRepo, stuRepo, regId);
      expect(recovered.ok).toBe(true);
      if (!recovered.ok) return;
      expect(recovered.student.fullName).toBe("Bagus Santoso");
      expect((await listStudentsUseCase(stuRepo)).students).toHaveLength(1);

      // Subsequent enroll must still be blocked to prevent duplicate student entries
      const duplicate = await enrollRegistrationAsStudentUseCase(regRepo, stuRepo, regId);
      expect(duplicate.ok).toBe(false);
      if (!duplicate.ok) {
        expect(duplicate.code).toBe("ALREADY_ACCEPTED");
      }
    } finally {
      await Promise.all([
        fs.rm(regFile, { force: true }),
        fs.rm(stuFile, { force: true })
      ]);
    }
  });
});
