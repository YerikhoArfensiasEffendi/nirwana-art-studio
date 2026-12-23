import { getPrismaClient } from "@/infrastructure/database/prisma-client";
import type { RegistrationRepository } from "@/modules/registration/domain/contracts/registration-repository";
import type {
  CreateRegistrationData,
  RegistrationRecord,
  RegistrationStatus
} from "@/modules/registration/domain/entities/registration";

export class PrismaRegistrationRepository implements RegistrationRepository {
  async findRecentDuplicate(params: {
    email: string;
    phone: string;
    programSlug: string;
    since: Date;
  }): Promise<RegistrationRecord | null> {
    const prisma = getPrismaClient();
    const existing = await prisma.registration.findFirst({
      where: {
        programSlug: params.programSlug,
        createdAt: { gte: params.since },
        OR: [{ email: params.email }, { phone: params.phone }]
      },
      orderBy: { createdAt: "desc" }
    });
    return existing;
  }

  async create(data: CreateRegistrationData): Promise<RegistrationRecord> {
    const prisma = getPrismaClient();
    return prisma.registration.create({
      data: {
        registrationNo: data.registrationNo,
        fullName: data.fullName,
        email: data.email,
        phone: data.phone,
        age: data.age,
        guardianName: data.guardianName,
        guardianConsent: data.guardianConsent,
        programSlug: data.programSlug,
        message: data.message,
        status: "PENDING",
        consentVersion: data.consentVersion,
        consentAt: data.consentAt
      }
    });
  }

  async listAll(): Promise<RegistrationRecord[]> {
    const prisma = getPrismaClient();
    return prisma.registration.findMany({
      orderBy: { createdAt: "desc" }
    });
  }

  async findById(id: string): Promise<RegistrationRecord | null> {
    const prisma = getPrismaClient();
    return prisma.registration.findUnique({ where: { id } });
  }

  async updateStatus(
    id: string,
    status: RegistrationStatus
  ): Promise<RegistrationRecord | null> {
    const prisma = getPrismaClient();
    const existing = await prisma.registration.findUnique({ where: { id } });
    if (!existing) return null;
    return prisma.registration.update({
      where: { id },
      data: { status }
    });
  }

  async remove(id: string): Promise<boolean> {
    const prisma = getPrismaClient();
    const existing = await prisma.registration.findUnique({ where: { id } });
    if (!existing) return false;
    await prisma.registration.delete({ where: { id } });
    return true;
  }
}
