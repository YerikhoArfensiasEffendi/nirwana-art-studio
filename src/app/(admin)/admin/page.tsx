import { redirect } from "next/navigation";
import { getAdminSession } from "@/infrastructure/security/admin-auth";
import { getActivePrograms } from "@/modules/programs";
import { listStudentsUseCase } from "@/modules/students/application/use-cases/manage-students";
import { createStudentRepository } from "@/modules/students/infrastructure/repositories/create-student-repository";
import { AdminDashboardClient } from "@/modules/students/presentation/components/AdminDashboardClient";

export const dynamic = "force-dynamic";

export default async function AdminDashboardPage() {
  // Server-side auth gate: never load or expose student data without a valid signed admin session
  const session = await getAdminSession();
  if (!session) {
    redirect("/admin/login");
  }

  const repository = createStudentRepository();
  const { students } = await listStudentsUseCase(repository);
  const programs = getActivePrograms();

  return (
    <AdminDashboardClient
      username={session.username}
      initialStudents={students}
      programs={programs}
    />
  );
}
