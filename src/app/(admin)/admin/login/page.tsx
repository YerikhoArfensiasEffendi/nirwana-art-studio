import { redirect } from "next/navigation";
import { getAdminSession } from "@/infrastructure/security/admin-auth";
import { AdminLoginForm } from "@/modules/students/presentation/components/AdminLoginForm";

export const dynamic = "force-dynamic";

export default async function AdminLoginPage() {
  const session = await getAdminSession();
  if (session) {
    redirect("/admin");
  }

  return <AdminLoginForm />;
}
