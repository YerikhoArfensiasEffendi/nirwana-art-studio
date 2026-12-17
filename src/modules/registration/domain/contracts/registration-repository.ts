import type {
  CreateRegistrationData,
  RegistrationRecord
} from "@/modules/registration/domain/entities/registration";

export interface RegistrationRepository {
  findRecentDuplicate(params: {
    email: string;
    phone: string;
    programSlug: string;
    since: Date;
  }): Promise<RegistrationRecord | null>;
  create(data: CreateRegistrationData): Promise<RegistrationRecord>;
}

export interface RegistrationNotificationPayload {
  readonly registrationNo: string;
  readonly programSlug: string;
  readonly createdAt: Date;
}

export interface RegistrationNotifier {
  notifyNewRegistration(payload: RegistrationNotificationPayload): Promise<void>;
}
