import type {
  CreateStudentData,
  StudentRecord,
  UpdateStudentData
} from "@/modules/students/domain/entities/student";

export interface StudentRepository {
  listAll(): Promise<StudentRecord[]>;
  findById(id: string): Promise<StudentRecord | null>;
  create(data: CreateStudentData): Promise<StudentRecord>;
  update(id: string, data: UpdateStudentData): Promise<StudentRecord | null>;
  remove(id: string): Promise<boolean>;
}
