import nodemailer from "nodemailer";
import { getEnv } from "@/config/env";
import { SITE_CONFIG } from "@/config/site";
import {
  buildAdminEnrollmentAcceptedEmail,
  buildAdminNewRegistrationEmail,
  buildAdminTestEmail,
  buildApplicantAcceptedEmail,
  buildApplicantConfirmationEmail,
  resolveEmailPublicBaseUrl
} from "@/infrastructure/email/email-templates";
import { resolveRecipientEmailsForCategory } from "@/modules/notifications/infrastructure/email-recipient-repository";
import { getActivePrograms } from "@/modules/programs";
import type {
  RegistrationAcceptedPayload,
  RegistrationNotificationPayload,
  RegistrationNotifier
} from "@/modules/registration/domain/contracts/registration-repository";

const RESEND_ENDPOINT = "https://api.resend.com/emails";

interface OutgoingEmail {
  readonly to: string | readonly string[];
  readonly subject: string;
  readonly text: string;
  readonly html?: string;
  readonly replyTo?: string;
}

export function getEmailProviderStatus(): {
  readonly configured: boolean;
  readonly provider: "smtp" | "resend" | "none";
  readonly senderEmail: string | null;
} {
  const env = getEnv();
  if (env.SMTP_USER && env.SMTP_PASS) {
    return {
      configured: true,
      provider: "smtp",
      senderEmail: env.SMTP_USER
    };
  }
  if (env.EMAIL_API_KEY && env.EMAIL_FROM) {
    return {
      configured: true,
      provider: "resend",
      senderEmail: env.EMAIL_FROM
    };
  }
  return {
    configured: false,
    provider: "none",
    senderEmail: null
  };
}

function resolveProgramName(slug: string): string {
  return getActivePrograms().find((p) => p.slug === slug)?.name ?? slug;
}

function normalizeRecipients(to: string | readonly string[]): string[] {
  const list = Array.isArray(to) ? to : [to];
  return Array.from(
    new Set(list.map((e) => e.trim()).filter((e) => e.length > 0 && e.includes("@")))
  );
}

async function sendViaSmtp(email: OutgoingEmail): Promise<boolean> {
  const env = getEnv();
  if (!env.SMTP_USER || !env.SMTP_PASS) return false;

  const recipients = normalizeRecipients(email.to);
  if (recipients.length === 0) return false;

  const host = env.SMTP_HOST || "smtp.gmail.com";
  const port = Number(env.SMTP_PORT) || 465;
  const from = env.EMAIL_FROM || `"${SITE_CONFIG.name}" <${env.SMTP_USER}>`;

  const transporter = nodemailer.createTransport({
    host,
    port,
    secure: port === 465,
    auth: {
      user: env.SMTP_USER,
      pass: env.SMTP_PASS
    }
  });

  await transporter.sendMail({
    from,
    to: recipients.join(", "),
    subject: email.subject,
    text: email.text,
    ...(email.html ? { html: email.html } : {}),
    ...(email.replyTo ? { replyTo: email.replyTo } : {})
  });
  return true;
}

async function sendViaResend(email: OutgoingEmail): Promise<boolean> {
  const env = getEnv();
  if (!env.EMAIL_API_KEY || !env.EMAIL_FROM) return false;

  const recipients = normalizeRecipients(email.to);
  if (recipients.length === 0) return false;

  const res = await fetch(RESEND_ENDPOINT, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${env.EMAIL_API_KEY}`,
      "Content-Type": "application/json"
    },
    body: JSON.stringify({
      from: env.EMAIL_FROM,
      to: recipients,
      subject: email.subject,
      text: email.text,
      ...(email.html ? { html: email.html } : {}),
      ...(email.replyTo ? { reply_to: email.replyTo } : {})
    }),
    signal: AbortSignal.timeout(8000)
  });

  if (!res.ok) {
    throw new Error(`Resend API responded with status ${res.status}`);
  }
  return true;
}

async function dispatchEmail(email: OutgoingEmail): Promise<boolean> {
  const env = getEnv();
  if (env.SMTP_USER && env.SMTP_PASS) {
    return sendViaSmtp(email);
  }
  if (env.EMAIL_API_KEY && env.EMAIL_FROM) {
    return sendViaResend(email);
  }
  return false;
}

export async function sendTestNotificationEmail(
  targetEmails: readonly string[],
  triggeredBy: string
): Promise<{ readonly sent: boolean; readonly count: number }> {
  const status = getEmailProviderStatus();
  if (!status.configured) {
    throw new Error("Penyedia email SMTP / Resend belum dikonfigurasi pada server.");
  }

  const recipients = normalizeRecipients(targetEmails);
  if (recipients.length === 0) {
    throw new Error("Tidak ada alamat email penerima yang aktif untuk diuji.");
  }

  const env = getEnv();
  const baseUrl = resolveEmailPublicBaseUrl(env.APP_URL);
  const built = buildAdminTestEmail({
    baseUrl,
    senderEmail: status.senderEmail ?? "-",
    triggeredBy,
    recipients,
    sentAt: new Date()
  });

  await dispatchEmail({
    to: recipients,
    subject: built.subject,
    text: built.text,
    html: built.html
  });

  return { sent: true, count: recipients.length };
}

export class SafeRegistrationNotifier implements RegistrationNotifier {
  async notifyNewRegistration(
    payload: RegistrationNotificationPayload
  ): Promise<void> {
    const status = getEmailProviderStatus();

    // Never log PII (fullName, email, phone). Log only non-sensitive metadata.
    if (!status.configured) {
      console.info(
        `[registration] Saved ${payload.registrationNo} (program=${payload.programSlug}); email provider not configured.`
      );
      return;
    }

    const env = getEnv();
    const baseUrl = resolveEmailPublicBaseUrl(env.APP_URL);
    const programName = resolveProgramName(payload.programSlug);
    const adminRecipients = await resolveRecipientEmailsForCategory("NEW_REGISTRATION");
    const primaryReplyTo = adminRecipients[0] || env.EMAIL_TO || env.SMTP_USER || undefined;

    // 1. Admin Notification Email to ALL active assigned recipients (with Reply-To -> applicant)
    if (adminRecipients.length > 0) {
      const adminEmail = buildAdminNewRegistrationEmail({
        baseUrl,
        registrationNo: payload.registrationNo,
        fullName: payload.fullName ?? "-",
        email: payload.email ?? "-",
        phone: payload.phone ?? "-",
        programName,
        age: payload.age,
        guardianName: payload.guardianName,
        message: payload.message,
        createdAt: payload.createdAt
      });

      await dispatchEmail({
        to: adminRecipients,
        replyTo: payload.email,
        subject: adminEmail.subject,
        text: adminEmail.text,
        html: adminEmail.html
      });
    }

    // 2. Auto-Reply Confirmation Email to Applicant
    if (payload.email) {
      try {
        const applicantEmail = buildApplicantConfirmationEmail({
          baseUrl,
          registrationNo: payload.registrationNo,
          fullName: payload.fullName ?? "Calon Siswa",
          programName,
          createdAt: payload.createdAt
        });

        await dispatchEmail({
          to: payload.email,
          replyTo: primaryReplyTo,
          subject: applicantEmail.subject,
          text: applicantEmail.text,
          html: applicantEmail.html
        });
      } catch (err) {
        console.warn(
          `[registration] Auto-reply failed for ${payload.registrationNo}:`,
          err instanceof Error ? err.message : "unknown"
        );
      }
    }

    console.info(
      `[registration] Email notifications processed for ${payload.registrationNo} (recipients=${adminRecipients.length}).`
    );
  }

  async notifyRegistrationAccepted(payload: RegistrationAcceptedPayload): Promise<void> {
    const status = getEmailProviderStatus();
    if (!status.configured) return;

    const env = getEnv();
    const baseUrl = resolveEmailPublicBaseUrl(env.APP_URL);
    const programName = resolveProgramName(payload.programSlug);
    const acceptRecipients = await resolveRecipientEmailsForCategory("ENROLLMENT_ACCEPTED");
    const primaryReplyTo = acceptRecipients[0] || env.EMAIL_TO || env.SMTP_USER || undefined;

    // 1. Official Acceptance Email to Applicant
    try {
      const acceptedEmail = buildApplicantAcceptedEmail({
        baseUrl,
        registrationNo: payload.registrationNo,
        studentCode: payload.studentCode,
        fullName: payload.fullName,
        programName
      });

      await dispatchEmail({
        to: payload.email,
        replyTo: primaryReplyTo,
        subject: acceptedEmail.subject,
        text: acceptedEmail.text,
        html: acceptedEmail.html
      });
    } catch (err) {
      console.warn(
        `[registration] Acceptance email failed for ${payload.registrationNo}:`,
        err instanceof Error ? err.message : "unknown"
      );
    }

    // 2. Internal Admin Copy to assigned Pengurus (e.g. Bendahara & Pimpinan)
    if (acceptRecipients.length > 0) {
      try {
        const internalEmail = buildAdminEnrollmentAcceptedEmail({
          baseUrl,
          registrationNo: payload.registrationNo,
          studentCode: payload.studentCode,
          fullName: payload.fullName,
          email: payload.email,
          programName
        });

        await dispatchEmail({
          to: acceptRecipients,
          replyTo: payload.email,
          subject: internalEmail.subject,
          text: internalEmail.text,
          html: internalEmail.html
        });
      } catch (err) {
        console.warn(
          `[registration] Internal acceptance copy failed for ${payload.registrationNo}:`,
          err instanceof Error ? err.message : "unknown"
        );
      }
    }
  }
}
