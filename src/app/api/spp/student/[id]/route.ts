import { getAdminSession } from "@/infrastructure/security/admin-auth";
import {
  isValidRecordId,
  noStoreJson
} from "@/infrastructure/security/request-guard";
import { buildStudentYearSppMatrix } from "@/modules/spp/domain/spp-record";
import { createSppRepository } from "@/modules/spp/infrastructure/spp-repository";
import { createStudentRepository } from "@/modules/students/infrastructure/repositories/create-student-repository";

export const dynamic = "force-dynamic";

interface RouteContext {
  params: Promise<{ id: string }>;
}

export async function GET(request: Request, context: RouteContext) {
  const session = await getAdminSession();
  if (!session) {
    return noStoreJson({ error: "Akses ditolak. Login admin diperlukan." }, { status: 401 });
  }

  const { id } = await context.params;
  if (!isValidRecordId(id)) {
    return noStoreJson({ error: "ID siswa tidak valid." }, { status: 400 });
  }

  const url = new URL(request.url);
  const rawYear = Number(url.searchParams.get("year") ?? new Date().getFullYear());
  const year =
    Number.isInteger(rawYear) && rawYear >= 2020 && rawYear <= 2100
      ? rawYear
      : new Date().getFullYear();

  try {
    const studentRepo = createStudentRepository();
    const student = await studentRepo.findById(id);
    if (!student) {
      return noStoreJson({ error: "Data siswa tidak ditemukan." }, { status: 404 });
    }

    const sppRepo = createSppRepository();
    const records = await sppRepo.listByStudent(id);
    const months = buildStudentYearSppMatrix(student, records, year);

    return noStoreJson(
      {
        student,
        year,
        months
      },
      { status: 200 }
    );
  } catch (error) {
    console.error(
      "[GET /api/spp/student/[id]] Failed:",
      error instanceof Error ? error.message : "unknown"
    );
    return noStoreJson({ error: "Gagal memuat kartu SPP 12 bulan siswa." }, { status: 500 });
  }
}
