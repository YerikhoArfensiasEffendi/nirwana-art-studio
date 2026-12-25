import { redirect } from "next/navigation";
import { getStorageMode, isUsingDefaultAdminSecurity } from "@/config/env";
import { getEmailProviderStatus } from "@/infrastructure/email/registration-notifier";
import {
  getAdminSession,
  getSessionDisplayName,
  getSessionRole
} from "@/infrastructure/security/admin-auth";
import {
  canManageUsers,
  canViewAudit,
  toPublicAdminUser
} from "@/modules/admin-users/domain/admin-user";
import { createAdminUserRepository } from "@/modules/admin-users/infrastructure/admin-user-repository";
import { createAuditLogRepository } from "@/modules/audit/infrastructure/audit-log-repository";
import { createEmailRecipientRepository } from "@/modules/notifications/infrastructure/email-recipient-repository";
import { getActivePrograms } from "@/modules/programs";
import { listRegistrationsUseCase } from "@/modules/registration/application/use-cases/manage-registrations";
import { createRegistrationRepository } from "@/modules/registration/infrastructure/repositories/create-registration-repository";
import {
  buildMonthlySppLedger,
  getCurrentSppPeriod
} from "@/modules/spp/domain/spp-record";
import { createSppRepository } from "@/modules/spp/infrastructure/spp-repository";
import { listStudentsUseCase } from "@/modules/students/application/use-cases/manage-students";
import { createStudentRepository } from "@/modules/students/infrastructure/repositories/create-student-repository";
import { AdminDashboardClient } from "@/modules/students/presentation/components/AdminDashboardClient";

export const dynamic = "force-dynamic";

export default async function AdminDashboardPage() {
  // Server-side auth gate: never load or expose student/registration data without a valid signed admin session
  const session = await getAdminSession();
  if (!session) {
    redirect("/admin/login");
  }

  const role = getSessionRole(session);
  const displayName = getSessionDisplayName(session);
  const currentPeriod = getCurrentSppPeriod();

  const studentRepo = createStudentRepository();
  const registrationRepo = createRegistrationRepository();
  const sppRepo = createSppRepository();
  const auditRepo = createAuditLogRepository();
  const userRepo = createAdminUserRepository();
  const emailRecipientRepo = createEmailRecipientRepository();

  const [
    { students },
    { registrations },
    sppRecords,
    auditLogs,
    adminUsers,
    emailRecipients
  ] = await Promise.all([
    listStudentsUseCase(studentRepo),
    listRegistrationsUseCase(registrationRepo),
    sppRepo.listByPeriod(currentPeriod),
    canViewAudit(role) ? auditRepo.listRecent(100) : Promise.resolve([]),
    canManageUsers(role)
      ? userRepo.listAll().then((rows) => rows.map(toPublicAdminUser))
      : Promise.resolve([]),
    emailRecipientRepo.listAll()
  ]);

  const initialSppLedger = buildMonthlySppLedger(students, sppRecords, currentPeriod);
  const programs = getActivePrograms();
  const storageMode = getStorageMode();
  const emailProviderStatus = getEmailProviderStatus();

  return (
    <AdminDashboardClient
      currentUser={{
        userId: session.userId ?? "env-super-admin",
        username: session.username,
        displayName,
        role
      }}
      initialStudents={students}
      initialRegistrations={registrations}
      initialSppPeriod={currentPeriod}
      initialSppRows={initialSppLedger.rows}
      initialSppSummary={initialSppLedger.summary}
      initialAuditLogs={auditLogs}
      initialAdminUsers={adminUsers}
      initialEmailRecipients={emailRecipients}
      emailProviderStatus={emailProviderStatus}
      programs={programs}
      storageMode={storageMode}
      usingDefaultSecurity={isUsingDefaultAdminSecurity()}
    />
  );
}
