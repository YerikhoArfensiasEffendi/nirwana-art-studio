import type { PrismaClient, Student as PrismaStudent } from "@prisma/client";
import type { StudentRepository } from "@/modules/students/domain/contracts/student-repository";
import type {
  CreateStudentData,
  MembershipStatus,
  PaymentStatus,
  StudentRecord,
  UniformFulfillmentStatus,
  UniformType,
  UpdateStudentData
} from "@/modules/students/domain/entities/student";

function toUniformType(raw: string): UniformType {
  if (raw === "child" || raw === "adult") return raw;
  return "none";
}

function toRecord(row: PrismaStudent): StudentRecord {
  return {
    id: row.id,
    studentCode: row.studentCode,
    fullName: row.fullName,
    classSlug: row.classSlug,
    enrollmentDate: row.enrollmentDate,
    membershipStatus: row.membershipStatus as MembershipStatus,
    sppStartPeriod: row.sppStartPeriod,
    age: row.age,
    schoolName: row.schoolName,
    guardianName: row.guardianName,
    phone: row.phone,
    address: row.address,
    includeRegistrationFee: row.includeRegistrationFee,
    includeMonthlySpp: row.includeMonthlySpp,
    uniformType: toUniformType(row.uniformType),
    uniformSize: row.uniformSize,
    uniformStatus: row.uniformStatus as UniformFulfillmentStatus,
    extraFeeIDR: row.extraFeeIDR,
    baseFeeIDR: row.baseFeeIDR,
    hasScholarship: row.hasScholarship,
    scholarshipType: row.scholarshipType,
    scholarshipPercent: row.scholarshipPercent,
    scholarshipDiscountIDR: row.scholarshipDiscountIDR,
    totalDueIDR: row.totalDueIDR,
    paymentStatus: row.paymentStatus as PaymentStatus,
    paidAmountIDR: row.paidAmountIDR,
    receiptNo: row.receiptNo,
    notes: row.notes,
    createdAt: row.createdAt.toISOString(),
    updatedAt: row.updatedAt.toISOString()
  };
}

export class PrismaStudentRepository implements StudentRepository {
  constructor(private readonly prisma: PrismaClient) {}

  async listAll(): Promise<StudentRecord[]> {
    const rows = await this.prisma.student.findMany({
      orderBy: [{ enrollmentDate: "desc" }, { createdAt: "desc" }]
    });
    return rows.map(toRecord);
  }

  async findById(id: string): Promise<StudentRecord | null> {
    const row = await this.prisma.student.findUnique({ where: { id } });
    return row ? toRecord(row) : null;
  }

  async create(data: CreateStudentData): Promise<StudentRecord> {
    const row = await this.prisma.student.create({ data });
    return toRecord(row);
  }

  async update(id: string, data: UpdateStudentData): Promise<StudentRecord | null> {
    const existing = await this.prisma.student.findUnique({ where: { id } });
    if (!existing) return null;
    const row = await this.prisma.student.update({
      where: { id },
      data
    });
    return toRecord(row);
  }

  async remove(id: string): Promise<boolean> {
    const existing = await this.prisma.student.findUnique({ where: { id } });
    if (!existing) return false;
    await this.prisma.student.delete({ where: { id } });
    return true;
  }
}
