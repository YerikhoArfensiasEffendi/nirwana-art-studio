import type {
  RegistrationNotificationPayload,
  RegistrationNotifier
} from "@/modules/registration/domain/contracts/registration-repository";
import { getEnv } from "@/config/env";

const RESEND_ENDPOINT = "https://api.resend.com/emails";

export class SafeRegistrationNotifier implements RegistrationNotifier {
  async notifyNewRegistration(
    payload: RegistrationNotificationPayload
  ): Promise<void> {
    const env = getEnv();

    // Never log PII (fullName, email, phone). Log only non-sensitive metadata.
    if (!env.EMAIL_API_KEY || !env.EMAIL_FROM || !env.EMAIL_TO) {
      console.info(
        `[registration] Saved ${payload.registrationNo} (program=${payload.programSlug}); email provider not fully configured.`
      );
      return;
    }

    const res = await fetch(RESEND_ENDPOINT, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${env.EMAIL_API_KEY}`,
        "Content-Type": "application/json"
      },
      body: JSON.stringify({
        from: env.EMAIL_FROM,
        to: [env.EMAIL_TO],
        subject: `[NASW] Pendaftaran Siswa Baru ${payload.registrationNo}`,
        text: [
          "Pendaftaran siswa baru telah diterima di website Nirwana Art Studio Wonosobo.",
          "",
          `Nomor Pendaftaran : ${payload.registrationNo}`,
          `Program / Kelas   : ${payload.programSlug}`,
          `Waktu Masuk       : ${payload.createdAt.toISOString()}`,
          "",
          "Silakan buka Portal Admin (/admin) untuk meninjau detail pendaftar dan mengonversi menjadi siswa aktif."
        ].join("\n")
      }),
      signal: AbortSignal.timeout(5000)
    });

    if (!res.ok) {
      console.warn(
        `[registration] Email dispatch failed for ${payload.registrationNo} (status=${res.status}).`
      );
      throw new Error(`Email provider responded with status ${res.status}`);
    }

    console.info(
      `[registration] Notification dispatched for ${payload.registrationNo} (program=${payload.programSlug}).`
    );
  }
}
