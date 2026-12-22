import { NextResponse } from "next/server";
import { getAdminSession } from "@/infrastructure/security/admin-auth";
import {
  deleteStudentUseCase,
  listStudentsUseCase,
  updateStudentUseCase
} from "@/modules/students/application/use-cases/manage-students";
import { createStudentRepository } from "@/modules/students/infrastructure/repositories/create-student-repository";
import { studentInputSchema } from "@/modules/students/presentation/schemas/student-schema";

export const dynamic = "force-dynamic";

interface RouteContext {
  params: Promise<{ id: string }>;
}

export async function PATCH(request: Request, context: RouteContext) {
  const session = await getAdminSession();
  if (!session) {
    return NextResponse.json(
      { error: "Akses ditolak. Login admin diperlukan." },
      { status: 401 }
    );
  }

  try {
    const { id } = await context.params;
    const rawBody = (await request.json()) as unknown;
    const parsed = studentInputSchema.safeParse(rawBody);

    if (!parsed.success) {
      return NextResponse.json(
        {
          error: "Data pembaruan siswa tidak valid.",
          fieldErrors: parsed.error.flatten().fieldErrors
        },
        { status: 400 }
      );
    }

    const repository = createStudentRepository();
    const updated = await updateStudentUseCase(repository, id, parsed.data);

    if (!updated) {
      return NextResponse.json({ error: "Data siswa tidak ditemukan." }, { status: 404 });
    }

    const updatedList = await listStudentsUseCase(repository);
    return NextResponse.json(
      {
        student: updated,
        summary: updatedList.summary
      },
      { status: 200 }
    );
  } catch (error) {
    console.error(
      "[PATCH /api/students/[id]] Failed:",
      error instanceof Error ? error.message : "unknown"
    );
    return NextResponse.json(
      { error: "Gagal memperbarui data siswa." },
      { status: 500 }
    );
  }
}

export async function DELETE(_request: Request, context: RouteContext) {
  const session = await getAdminSession();
  if (!session) {
    return NextResponse.json(
      { error: "Akses ditolak. Login admin diperlukan." },
      { status: 401 }
    );
  }

  try {
    const { id } = await context.params;
    const repository = createStudentRepository();
    const removed = await deleteStudentUseCase(repository, id);

    if (!removed) {
      return NextResponse.json({ error: "Data siswa tidak ditemukan." }, { status: 404 });
    }

    const updatedList = await listStudentsUseCase(repository);
    return NextResponse.json(
      {
        deleted: true,
        summary: updatedList.summary
      },
      { status: 200 }
    );
  } catch (error) {
    console.error(
      "[DELETE /api/students/[id]] Failed:",
      error instanceof Error ? error.message : "unknown"
    );
    return NextResponse.json(
      { error: "Gagal menghapus data siswa." },
      { status: 500 }
    );
  }
}
