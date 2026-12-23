import { redirect } from "next/navigation";
import { getStorageMode, isUsingDefaultAdminSecurity } from "@/config/env";
import { getAdminSession } from "@/infrastructure/security/admin-auth";
import { getActivePrograms } from "@/modules/programs";
import { listRegistrationsUseCase } from "@/modules/registration/application/use-cases/manage-registrations";
import { createRegistrationRepository } from "@/modules/registration/infrastructure/repositories/create-registration-repository";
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

  const studentRepo = createStudentRepository();
  const registrationRepo = createRegistrationRepository();

  const [{ students }, { registrations }] = await Promise.all([
    listStudentsUseCase(studentRepo),
    listRegistrationsUseCase(registrationRepo)
  ]);

  const programs = getActivePrograms();
  const storageMode = getStorageMode();

  return (
    <AdminDashboardClient
      username={session.username}
      initialStudents={students}
      initialRegistrations={registrations}
      programs={programs}
      storageMode={storageMode}
      usingDefaultSecurity={isUsingDefaultAdminSecurity()}
    />
  );
}
