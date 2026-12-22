import { NextResponse } from "next/server";
import { getAdminSession } from "@/infrastructure/security/admin-auth";
import {
  createStudentUseCase,
  listStudentsUseCase
} from "@/modules/students/application/use-cases/manage-students";
import { createStudentRepository } from "@/modules/students/infrastructure/repositories/create-student-repository";
import { studentInputSchema } from "@/modules/students/presentation/schemas/student-schema";

export const dynamic = "force-dynamic";

export async function GET() {
  const session = await getAdminSession();
  if (!session) {
    return NextResponse.json(
      { error: "Akses ditolak. Login admin diperlukan." },
      { status: 401 }
    );
  }

  try {
    const repository = createStudentRepository();
    const data = await listStudentsUseCase(repository);
    return NextResponse.json(data, { status: 200 });
  } catch (error) {
    console.error("[GET /api/students] Failed:", error instanceof Error ? error.message : "unknown");
    return NextResponse.json(
      { error: "Gagal memuat data siswa. Silakan coba lagi." },
      { status: 500 }
    );
  }
}

export async function POST(request: Request) {
  const session = await getAdminSession();
  if (!session) {
    return NextResponse.json(
      { error: "Akses ditolak. Login admin diperlukan." },
      { status: 401 }
    );
  }

  try {
    const rawBody = (await request.json()) as unknown;
    const parsed = studentInputSchema.safeParse(rawBody);

    if (!parsed.success) {
      return NextResponse.json(
        {
          error: "Data siswa belum lengkap atau tidak valid.",
          fieldErrors: parsed.error.flatten().fieldErrors
        },
        { status: 400 }
      );
    }

    const repository = createStudentRepository();
    const created = await createStudentUseCase(repository, parsed.data);
    const updatedList = await listStudentsUseCase(repository);

    return NextResponse.json(
      {
        student: created,
        summary: updatedList.summary
      },
      { status: 201 }
    );
  } catch (error) {
    console.error("[POST /api/students] Failed:", error instanceof Error ? error.message : "unknown");
    return NextResponse.json(
      { error: "Gagal menyimpan data siswa baru." },
      { status: 500 }
    );
  }
}
