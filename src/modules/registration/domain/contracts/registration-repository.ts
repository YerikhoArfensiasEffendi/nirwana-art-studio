import type {
  CreateRegistrationData,
  RegistrationRecord,
  RegistrationStatus
} from "@/modules/registration/domain/entities/registration";

export interface RegistrationRepository {
  findRecentDuplicate(params: {
    email: string;
    phone: string;
    programSlug: string;
    since: Date;
  }): Promise<RegistrationRecord | null>;
  create(data: CreateRegistrationData): Promise<RegistrationRecord>;
  listAll(): Promise<RegistrationRecord[]>;
  findById(id: string): Promise<RegistrationRecord | null>;
  updateStatus(id: string, status: RegistrationStatus): Promise<RegistrationRecord | null>;
  remove(id: string): Promise<boolean>;
}

export interface RegistrationNotificationPayload {
  readonly registrationNo: string;
  readonly programSlug: string;
  readonly createdAt: Date;
  readonly fullName?: string;
  readonly email?: string;
  readonly phone?: string;
  readonly age?: number | null;
  readonly guardianName?: string | null;
  readonly message?: string | null;
}

export interface RegistrationAcceptedPayload {
  readonly registrationNo: string;
  readonly studentCode: string;
  readonly fullName: string;
  readonly email: string;
  readonly programSlug: string;
}

export interface RegistrationNotifier {
  notifyNewRegistration(payload: RegistrationNotificationPayload): Promise<void>;
  notifyRegistrationAccepted?(payload: RegistrationAcceptedPayload): Promise<void>;
}
