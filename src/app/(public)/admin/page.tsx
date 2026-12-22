import type { Metadata } from "next";
import { getActivePrograms } from "@/modules/programs";
import { listStudentsUseCase } from "@/modules/students/application/use-cases/manage-students";
import { createStudentRepository } from "@/modules/students/infrastructure/repositories/create-student-repository";
import { AdminDashboardClient } from "@/modules/students/presentation/components/AdminDashboardClient";
import { PageBanner } from "@/shared/components/PageBanner";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Dashboard Admin Siswa",
  description:
    "Panel pengelolaan data siswa, tanggal masuk, status pembayaran, beasiswa, total tagihan, serta kartu identitas siswa per kelas Nirwana Art Studio Wonosobo.",
  robots: {
    index: false,
    follow: false
  }
};

export default async function AdminDashboardPage() {
  const repository = createStudentRepository();
  const { students } = await listStudentsUseCase(repository);
  const programs = getActivePrograms();

  return (
    <div className="w-full bg-white">
      <PageBanner
        eyebrow="DASHBOARD ADMIN SANGGAR"
        title="Data Siswa, Pembayaran & Kartu Kelas"
        subtitle="Pantau daftar seluruh siswa aktif, tanggal masuk, status payment, penerima beasiswa, total tagihan otomatis, serta kartu identitas siswa yang dikelompokkan per jenjang kelas."
        breadcrumbLabel="Dashboard Admin"
        image="/images/gallery/siswa-latihan.jpg"
      />

      <AdminDashboardClient initialStudents={students} programs={programs} />
    </div>
  );
}
