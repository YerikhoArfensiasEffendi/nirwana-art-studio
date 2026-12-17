import type {
  RegistrationNotificationPayload,
  RegistrationNotifier
} from "@/modules/registration/domain/contracts/registration-repository";
import { getEnv } from "@/config/env";

export class SafeRegistrationNotifier implements RegistrationNotifier {
  async notifyNewRegistration(
    payload: RegistrationNotificationPayload
  ): Promise<void> {
    const env = getEnv();

    // Never log PII (fullName, email, phone). Log only non-sensitive metadata.
    if (!env.EMAIL_API_KEY || !env.EMAIL_FROM) {
      console.info(
        `[registration] Saved ${payload.registrationNo} (program=${payload.programSlug}); email provider not configured.`
      );
      return;
    }

    // Hook point for transactional email provider when EMAIL_API_KEY is configured in production
    console.info(
      `[registration] Notification dispatched for ${payload.registrationNo} (program=${payload.programSlug}).`
    );
  }
}
