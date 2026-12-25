import nodemailer from "nodemailer";
import { getEnv } from "@/config/env";
import { SITE_CONFIG } from "@/config/site";
import { getActivePrograms } from "@/modules/programs";
import type {
  RegistrationAcceptedPayload,
  RegistrationNotificationPayload,
  RegistrationNotifier
} from "@/modules/registration/domain/contracts/registration-repository";

const RESEND_ENDPOINT = "https://api.resend.com/emails";

interface OutgoingEmail {
  readonly to: string;
  readonly subject: string;
  readonly text: string;
  readonly replyTo?: string;
}

function resolveProgramName(slug: string): string {
  return getActivePrograms().find((p) => p.slug === slug)?.name ?? slug;
}

async function sendViaSmtp(email: OutgoingEmail): Promise<boolean> {
  const env = getEnv();
  if (!env.SMTP_USER || !env.SMTP_PASS) return false;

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
    to: email.to,
    subject: email.subject,
    text: email.text,
    ...(email.replyTo ? { replyTo: email.replyTo } : {})
  });
  return true;
}

async function sendViaResend(email: OutgoingEmail): Promise<boolean> {
  const env = getEnv();
  if (!env.EMAIL_API_KEY || !env.EMAIL_FROM) return false;

  const res = await fetch(RESEND_ENDPOINT, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${env.EMAIL_API_KEY}`,
      "Content-Type": "application/json"
    },
    body: JSON.stringify({
      from: env.EMAIL_FROM,
      to: [email.to],
      subject: email.subject,
      text: email.text,
      ...(email.replyTo ? { reply_to: email.replyTo } : {})
    }),
    signal: AbortSignal.timeout(5000)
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

export class SafeRegistrationNotifier implements RegistrationNotifier {
  async notifyNewRegistration(
    payload: RegistrationNotificationPayload
  ): Promise<void> {
    const env = getEnv();
    const hasSmtp = Boolean(env.SMTP_USER && env.SMTP_PASS);
    const hasResend = Boolean(env.EMAIL_API_KEY && env.EMAIL_FROM);
    const adminRecipient = env.EMAIL_TO || env.SMTP_USER;

    // Never log PII (fullName, email, phone). Log only non-sensitive metadata.
    if (!hasSmtp && !hasResend) {
      console.info(
        `[registration] Saved ${payload.registrationNo} (program=${payload.programSlug}); email provider not configured.`
      );
      return;
    }

    const programName = resolveProgramName(payload.programSlug);
    const adminPortalUrl = `${env.APP_URL.replace(/\/$/, "")}/admin`;

    // 1. Admin Notification Email (with Reply-To pointing straight to registrant)
    if (adminRecipient) {
      await dispatchEmail({
        to: adminRecipient,
        replyTo: payload.email,
        subject: `[NASW] Pendaftaran Siswa Baru ${payload.registrationNo} — ${programName}`,
        text: [
          `Pendaftaran siswa baru telah diterima di website ${SITE_CONFIG.name}.`,
          "",
          `Nomor Pendaftaran : ${payload.registrationNo}`,
          `Nama Lengkap      : ${payload.fullName ?? "-"}`,
          `Program / Kelas   : ${programName}`,
          `Nomor WhatsApp    : ${payload.phone ?? "-"}`,
          `Email Pendaftar   : ${payload.email ?? "-"}`,
          ...(payload.age !== null && payload.age !== undefined
            ? [`Usia              : ${payload.age} tahun`]
            : []),
          ...(payload.guardianName ? [`Orang Tua / Wali  : ${payload.guardianName}`] : []),
          ...(payload.message ? [`Catatan           : ${payload.message}`] : []),
          `Waktu Masuk       : ${payload.createdAt.toISOString()}`,
          "",
          `Kelola & terima menjadi siswa aktif di Dashboard Admin: ${adminPortalUrl}`,
          "(Anda dapat langsung membalas email ini untuk menghubungi pendaftar.)"
        ].join("\n")
      });
    }

    // 2. Auto-Reply Confirmation Email to Applicant
    if (payload.email) {
      try {
        await dispatchEmail({
          to: payload.email,
          replyTo: adminRecipient || undefined,
          subject: `[${SITE_CONFIG.shortName}] Konfirmasi Pendaftaran ${payload.registrationNo} — ${programName}`,
          text: [
            `Halo ${payload.fullName ?? "Calon Siswa"},`,
            "",
            `Terima kasih telah mendaftar di ${SITE_CONFIG.name}! Data pendaftaran Anda telah kami terima dengan rincian:`,
            "",
            `• Nomor Pendaftaran : ${payload.registrationNo}`,
            `• Kelas Pilihan     : ${programName}`,
            "• Jadwal Latihan    : Setiap Hari Sabtu, pukul 13.30 WIB – Selesai",
            `• Lokasi Latihan    : ${SITE_CONFIG.locations.trainingCenter.name}`,
            `                      ${SITE_CONFIG.locations.trainingCenter.address}`,
            "",
            "Rincian Biaya Resmi Sanggar:",
            "• Biaya Pendaftaran : Rp 50.000 (sekali di awal)",
            "• SPP Bulanan       : Rp 75.000 / bulan (jatuh tempo tgl 10 tiap bulan)",
            "• Seragam Latihan   : Rp 80.000 (Anak) / Rp 100.000 (Dewasa)",
            "",
            "Pengurus kami akan segera menghubungi Anda. Untuk konfirmasi cepat jadwal latihan perdana, silakan hubungi WhatsApp Admin:",
            `• ${SITE_CONFIG.contacts.admin1.shortName}: ${SITE_CONFIG.contacts.admin1.phoneDisplay} (${SITE_CONFIG.contacts.admin1.waHref})`,
            `• ${SITE_CONFIG.contacts.admin2.shortName}: ${SITE_CONFIG.contacts.admin2.phoneDisplay} (${SITE_CONFIG.contacts.admin2.waHref})`,
            "",
            "Salam budaya — Meraih Prestasi, Budaya Lestari.",
            SITE_CONFIG.name
          ].join("\n")
        });
      } catch (err) {
        console.warn(
          `[registration] Auto-reply failed for ${payload.registrationNo}:`,
          err instanceof Error ? err.message : "unknown"
        );
      }
    }

    console.info(
      `[registration] Email notifications processed for ${payload.registrationNo} (program=${payload.programSlug}).`
    );
  }

  async notifyRegistrationAccepted(payload: RegistrationAcceptedPayload): Promise<void> {
    const env = getEnv();
    const hasSmtp = Boolean(env.SMTP_USER && env.SMTP_PASS);
    const hasResend = Boolean(env.EMAIL_API_KEY && env.EMAIL_FROM);
    if (!hasSmtp && !hasResend) return;

    const programName = resolveProgramName(payload.programSlug);
    const adminRecipient = env.EMAIL_TO || env.SMTP_USER;

    try {
      await dispatchEmail({
        to: payload.email,
        replyTo: adminRecipient || undefined,
        subject: `[${SITE_CONFIG.shortName}] Selamat! Pendaftaran ${payload.registrationNo} Diterima (${payload.studentCode})`,
        text: [
          `Halo ${payload.fullName},`,
          "",
          `Selamat bergabung di keluarga besar ${SITE_CONFIG.name}! Pendaftaran Anda telah resmi DITERIMA sebagai siswa aktif:`,
          "",
          `• Kode Siswa Resmi : ${payload.studentCode}`,
          `• Nomor Pendaftaran: ${payload.registrationNo}`,
          `• Kelas            : ${programName}`,
          "• Jadwal Latihan   : Setiap Hari Sabtu, 13.30 WIB – Selesai",
          `• Training Center  : ${SITE_CONFIG.locations.trainingCenter.name}`,
          "",
          `Untuk informasi pembayaran & seragam latihan, silakan hubungi Bendahara (${SITE_CONFIG.contacts.admin2.name} — ${SITE_CONFIG.contacts.admin2.phoneDisplay}).`,
          "",
          "Sampai jumpa di ruang latihan! Meraih Prestasi, Budaya Lestari.",
          SITE_CONFIG.name
        ].join("\n")
      });
    } catch (err) {
      console.warn(
        `[registration] Acceptance email failed for ${payload.registrationNo}:`,
        err instanceof Error ? err.message : "unknown"
      );
    }
  }
}
