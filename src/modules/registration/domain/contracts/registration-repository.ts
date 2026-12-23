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
}

export interface RegistrationNotifier {
  notifyNewRegistration(payload: RegistrationNotificationPayload): Promise<void>;
}
