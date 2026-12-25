import { SITE_CONFIG } from "@/config/site";

const PRODUCTION_FALLBACK_URL = "https://nirwana-art-studio.vercel.app";
const SERIF_FONT = "'Playfair Display', Georgia, 'Times New Roman', serif";
const SANS_FONT =
  "'Plus Jakarta Sans', -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, 'Helvetica Neue', Arial, sans-serif";

export interface BuiltEmailMessage {
  readonly subject: string;
  readonly text: string;
  readonly html: string;
}

export interface EmailDetailRow {
  readonly label: string;
  readonly value: string;
  readonly href?: string;
  readonly emphasisColor?: string;
  readonly mono?: boolean;
}

export interface EmailFeeRow {
  readonly item: string;
  readonly amount: string;
  readonly note: string;
}

export interface EmailCtaButton {
  readonly label: string;
  readonly href: string;
  readonly variant: "primary" | "secondary";
}

export function escapeHtml(value: string): string {
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

export function resolveEmailPublicBaseUrl(appUrl?: string): string {
  const raw = (appUrl ?? "").trim().replace(/\/$/, "");
  if (!raw) return PRODUCTION_FALLBACK_URL;
  try {
    const parsed = new URL(raw);
    const host = parsed.hostname.toLowerCase();
    if (host === "localhost" || host === "127.0.0.1" || host === "::1") {
      return PRODUCTION_FALLBACK_URL;
    }
    return raw;
  } catch {
    return PRODUCTION_FALLBACK_URL;
  }
}

export function formatWibDateTime(date: Date): string {
  return `${new Intl.DateTimeFormat("id-ID", {
    dateStyle: "full",
    timeStyle: "short",
    timeZone: "Asia/Jakarta"
  }).format(date)} WIB`;
}

function toWhatsappHref(phone: string): string | undefined {
  const digits = phone.replace(/\D/g, "");
  if (!digits) return undefined;
  const intl = digits.startsWith("0")
    ? `62${digits.slice(1)}`
    : digits.startsWith("62")
      ? digits
      : digits;
  return `https://wa.me/${intl}`;
}

function renderDetailTable(title: string, rows: readonly EmailDetailRow[]): string {
  const bodyRows = rows
    .map((row, idx) => {
      const rowBg = idx % 2 === 0 ? "#FFFFFF" : "#FCFBF8";
      const borderTop = idx === 0 ? "none" : "1px solid #EFEAE2";
      const safeLabel = escapeHtml(row.label);
      const safeValue = escapeHtml(row.value);
      const fontStack = row.mono
        ? `font-family:${SANS_FONT};letter-spacing:0.06em;font-variant-numeric:tabular-nums;`
        : `font-family:${SANS_FONT};`;

      let valueHtml: string;
      if (row.href) {
        valueHtml = `<a href="${escapeHtml(row.href)}" target="_blank" rel="noopener noreferrer" style="color:${row.emphasisColor ?? "#0B3B66"};font-weight:600;text-decoration:underline;${fontStack}">${safeValue}</a>`;
      } else {
        const textColor = row.emphasisColor ?? "#231F1D";
        const weight = row.emphasisColor || row.mono ? "700" : "600";
        valueHtml = `<span style="color:${textColor};font-weight:${weight};${fontStack}">${safeValue}</span>`;
      }

      return `
        <tr style="background-color:${rowBg};">
          <td width="38%" valign="top" style="padding:12px 16px;border-top:${borderTop};font-family:${SANS_FONT};font-size:13px;line-height:1.55;color:#7A6F66;font-weight:500;">
            ${safeLabel}
          </td>
          <td width="62%" valign="top" style="padding:12px 16px;border-top:${borderTop};font-family:${SANS_FONT};font-size:13.5px;line-height:1.55;color:#231F1D;">
            ${valueHtml}
          </td>
        </tr>`;
    })
    .join("");

  return `
    <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="margin:24px 0 0 0;">
      <tr>
        <td style="padding:0 0 10px 0;font-family:${SANS_FONT};font-size:11px;font-weight:700;letter-spacing:0.15em;text-transform:uppercase;color:#8D0E22;">
          ${escapeHtml(title)}
        </td>
      </tr>
      <tr>
        <td>
          <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="width:100%;border-collapse:collapse;background-color:#FFFFFF;border-top:1px solid #DFD7CC;border-bottom:1px solid #DFD7CC;">
            ${bodyRows}
          </table>
        </td>
      </tr>
    </table>`;
}

function renderFeeTable(title: string, rows: readonly EmailFeeRow[]): string {
  const bodyRows = rows
    .map((row, idx) => {
      const rowBg = idx % 2 === 0 ? "#FFFFFF" : "#FCFBF8";
      return `
        <tr style="background-color:${rowBg};">
          <td valign="top" style="padding:12px 16px;border-top:1px solid #EFEAE2;font-family:${SANS_FONT};font-size:13px;line-height:1.45;color:#231F1D;font-weight:600;">
            ${escapeHtml(row.item)}
            <div style="font-size:11.5px;font-weight:400;color:#7A6F66;margin-top:2px;">${escapeHtml(row.note)}</div>
          </td>
          <td valign="top" align="right" style="padding:12px 16px;border-top:1px solid #EFEAE2;font-family:${SANS_FONT};font-size:13.5px;line-height:1.45;color:#70091A;font-weight:700;font-variant-numeric:tabular-nums;white-space:nowrap;">
            ${escapeHtml(row.amount)}
          </td>
        </tr>`;
    })
    .join("");

  return `
    <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="margin:24px 0 0 0;">
      <tr>
        <td style="padding:0 0 10px 0;font-family:${SANS_FONT};font-size:11px;font-weight:700;letter-spacing:0.15em;text-transform:uppercase;color:#0B3B66;">
          ${escapeHtml(title)}
        </td>
      </tr>
      <tr>
        <td>
          <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="width:100%;border-collapse:collapse;background-color:#FFFFFF;border-top:1px solid #DFD7CC;border-bottom:1px solid #DFD7CC;">
            <tr style="background-color:#F5F0E8;">
              <th align="left" style="padding:10px 16px;font-family:${SANS_FONT};font-size:11px;font-weight:700;letter-spacing:0.08em;text-transform:uppercase;color:#665B52;">
                Komponen Biaya
              </th>
              <th align="right" style="padding:10px 16px;font-family:${SANS_FONT};font-size:11px;font-weight:700;letter-spacing:0.08em;text-transform:uppercase;color:#665B52;">
                Nominal
              </th>
            </tr>
            ${bodyRows}
          </table>
        </td>
      </tr>
    </table>`;
}

function renderPaymentAccountSection(waMessage: string): string {
  const pay = SITE_CONFIG.paymentAccount;
  const waProofUrl = `${pay.confirmationWaHref}?text=${encodeURIComponent(waMessage)}`;

  const bankTable = renderDetailTable("Rekening Resmi Pembayaran Sanggar", [
    { label: "Nama Bank", value: pay.bankName },
    {
      label: "Nomor Rekening",
      value: pay.accountNumber,
      mono: true,
      emphasisColor: "#0B3B66"
    },
    { label: "Atas Nama", value: pay.accountHolder }
  ]);

  return `${bankTable}
    <p style="margin:12px 0 0 0;font-family:${SANS_FONT};font-size:13px;line-height:1.65;color:#554E48;">
      Kirimkan bukti pembayaran ke nomor WhatsApp Bendahara (${escapeHtml(SITE_CONFIG.contacts.admin2.name)}):
      <a href="${escapeHtml(waProofUrl)}" target="_blank" rel="noopener noreferrer" style="color:#8D0E22;font-weight:700;text-decoration:underline;font-variant-numeric:tabular-nums;">${escapeHtml(pay.confirmationPhoneDisplay)}</a>
    </p>`;
}

function renderButtons(buttons: readonly EmailCtaButton[]): string {
  if (buttons.length === 0) return "";
  const items = buttons
    .map((btn) => {
      const style =
        btn.variant === "primary"
          ? `display:inline-block;padding:12px 22px;border-radius:6px;background-color:#8D0E22;color:#FFFFFF;font-family:${SANS_FONT};font-size:13.5px;font-weight:700;text-decoration:none;letter-spacing:0.02em;`
          : `display:inline-block;padding:11px 20px;border-radius:6px;background-color:transparent;color:#0B3B66;border:1px solid #BFCBD8;font-family:${SANS_FONT};font-size:13px;font-weight:700;text-decoration:none;letter-spacing:0.01em;`;
      return `<td style="padding:0 10px 10px 0;"><a href="${escapeHtml(btn.href)}" target="_blank" rel="noopener noreferrer" style="${style}">${escapeHtml(btn.label)}</a></td>`;
    })
    .join("");

  return `
    <table role="presentation" cellpadding="0" cellspacing="0" border="0" style="margin:26px 0 4px 0;">
      <tr>${items}</tr>
    </table>`;
}

interface EditorialShellOptions {
  readonly baseUrl: string;
  readonly preheader: string;
  readonly heroImageFile:
    | "hero-pendaftaran.jpg"
    | "hero-diterima.jpg"
    | "hero-admin.jpg"
    | "hero-sistem.jpg";
  readonly heroAlt: string;
  readonly eyebrow?: string;
  readonly eyebrowColor?: string;
  readonly heading: string;
  readonly leadParagraphs: readonly string[];
  readonly sectionsHtml: string;
  readonly noteBox?: string;
  readonly buttons?: readonly EmailCtaButton[];
}

function renderEditorialShell(opts: EditorialShellOptions): string {
  const heroUrl = `${opts.baseUrl}/images/email/${opts.heroImageFile}?v=2`;
  const safeHeroUrl = escapeHtml(heroUrl);
  const paragraphsHtml = opts.leadParagraphs
    .map(
      (p) =>
        `<p style="margin:0 0 14px 0;font-family:${SANS_FONT};font-size:14.5px;line-height:1.78;color:#554E48;">${p}</p>`
    )
    .join("");

  const noteHtml = opts.noteBox
    ? `<p style="margin:22px 0 0 0;padding:14px 0 0 0;border-top:1px solid #E4DDD3;font-family:${SANS_FONT};font-size:13px;line-height:1.68;color:#6A6058;">
         ${escapeHtml(opts.noteBox)}
       </p>`
    : "";

  const eyebrowHtml = opts.eyebrow
    ? `<p style="margin:0 0 10px 0;font-family:${SANS_FONT};font-size:11px;font-weight:700;letter-spacing:0.18em;text-transform:uppercase;color:${opts.eyebrowColor ?? "#8D0E22"};">${escapeHtml(opts.eyebrow)}</p>`
    : "";

  return `<!DOCTYPE html>
<html lang="id">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <meta http-equiv="X-UA-Compatible" content="IE=edge" />
  <title>${escapeHtml(opts.heading)}</title>
  <link rel="preconnect" href="https://fonts.googleapis.com" />
  <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin />
  <link href="https://fonts.googleapis.com/css2?family=Playfair+Display:ital,wght@0,500;0,600;0,700;1,500&family=Plus+Jakarta+Sans:wght@400;500;600;700&display=swap" rel="stylesheet" />
  <style>
    @media only screen and (max-width: 620px) {
      .email-shell { width: 100% !important; }
      .email-hero-td, .email-hero-spacer { height: 215px !important; line-height: 215px !important; }
      .email-body { padding: 10px 22px 30px 22px !important; }
      .email-footer { padding: 20px 22px 28px 22px !important; }
      .email-h1 { font-size: 24px !important; line-height: 1.3 !important; }
    }
  </style>
</head>
<body style="margin:0;padding:0;background-color:#E4E9F0;font-family:${SANS_FONT};-webkit-font-smoothing:antialiased;color:#231F1D;">
  <div style="display:none;max-height:0;overflow:hidden;mso-hide:all;font-size:1px;line-height:1px;color:#E4E9F0;opacity:0;">
    ${escapeHtml(opts.preheader)}
  </div>
  <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="background-color:#E4E9F0;padding:24px 12px;">
    <tr>
      <td align="center">
        <table role="presentation" class="email-shell" width="600" cellpadding="0" cellspacing="0" border="0" style="width:600px;max-width:600px;background-color:#FAF8F4;overflow:hidden;box-shadow:0 12px 34px rgba(15,23,42,0.08);">
          <!-- Full-Bleed Hosted Background Hero (visible across devices without Gmail img download overlay) -->
          <tr>
            <td
              class="email-hero-td"
              role="img"
              aria-label="${escapeHtml(opts.heroAlt)}"
              width="600"
              height="340"
              background="${safeHeroUrl}"
              valign="top"
              style="width:100%;height:340px;background-color:#70091A;background-image:url('${safeHeroUrl}');background-size:cover;background-position:center bottom;background-repeat:no-repeat;pointer-events:none;user-select:none;-webkit-user-select:none;-webkit-touch-callout:none;padding:0;margin:0;line-height:1px;font-size:1px;"
            >
              <!--[if gte mso 9]>
              <v:rect xmlns:v="urn:schemas-microsoft-com:vml" fill="true" stroke="false" style="width:600px;height:340px;">
                <v:fill type="frame" src="${safeHeroUrl}" color="#70091A" />
                <v:textbox inset="0,0,0,0">
              <![endif]-->
              <div class="email-hero-spacer" style="height:340px;line-height:340px;font-size:1px;width:100%;pointer-events:none;user-select:none;">&nbsp;</div>
              <!--[if gte mso 9]>
                </v:textbox>
              </v:rect>
              <![endif]-->
            </td>
          </tr>

          <!-- Editorial Body Content -->
          <tr>
            <td class="email-body" style="padding:12px 42px 36px 42px;background-color:#FAF8F4;">
              ${eyebrowHtml}
              <h1 class="email-h1" style="margin:0 0 18px 0;font-family:${SERIF_FONT};font-size:28px;line-height:1.28;font-weight:600;letter-spacing:-0.01em;color:#2B1B1A;">
                ${escapeHtml(opts.heading)}
              </h1>

              ${paragraphsHtml}

              <!-- Subtle Editorial Hairline Divider -->
              <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="margin:22px 0 4px 0;">
                <tr>
                  <td style="height:1px;background-color:#E4DDD3;line-height:1px;font-size:1px;">&nbsp;</td>
                </tr>
              </table>

              ${opts.sectionsHtml}
              ${noteHtml}
              ${renderButtons(opts.buttons ?? [])}
            </td>
          </tr>

          <!-- Quiet Editorial Footer -->
          <tr>
            <td class="email-footer" style="padding:24px 42px 30px 42px;background-color:#F3EFE7;border-top:1px solid #E6DFD5;">
              <p style="margin:0 0 4px 0;font-family:${SERIF_FONT};font-size:16px;font-weight:600;color:#2B1B1A;">
                ${escapeHtml(SITE_CONFIG.name)}
              </p>
              <p style="margin:0 0 10px 0;font-family:${SERIF_FONT};font-style:italic;font-size:12.5px;color:#8D0E22;">
                ${escapeHtml(SITE_CONFIG.tagline)}
              </p>
              <p style="margin:0 0 12px 0;font-family:${SANS_FONT};font-size:12px;line-height:1.6;color:#746A62;">
                ${escapeHtml(SITE_CONFIG.locations.trainingCenter.name)}<br />
                ${escapeHtml(SITE_CONFIG.locations.trainingCenter.address)}
              </p>
              <p style="margin:0;font-family:${SANS_FONT};font-size:11.5px;line-height:1.6;color:#8A8077;">
                <a href="${escapeHtml(opts.baseUrl)}" target="_blank" rel="noopener noreferrer" style="color:#0B3B66;text-decoration:none;font-weight:600;">Website Resmi</a>
                &nbsp;&bull;&nbsp;
                <a href="${escapeHtml(`${opts.baseUrl}/schedule`)}" target="_blank" rel="noopener noreferrer" style="color:#0B3B66;text-decoration:none;font-weight:600;">Jadwal &amp; Biaya</a>
                &nbsp;&bull;&nbsp;
                <a href="${escapeHtml(`${opts.baseUrl}/privacy`)}" target="_blank" rel="noopener noreferrer" style="color:#0B3B66;text-decoration:none;font-weight:600;">Kebijakan Privasi</a>
                &nbsp;&bull;&nbsp;
                <a href="${escapeHtml(SITE_CONFIG.socials.instagram)}" target="_blank" rel="noopener noreferrer" style="color:#8D0E22;text-decoration:none;font-weight:600;">${escapeHtml(SITE_CONFIG.socials.instagramHandle)}</a>
              </p>
            </td>
          </tr>
        </table>
      </td>
    </tr>
  </table>
</body>
</html>`;
}

/* ============================================================================
   1. APPLICANT AUTO-REPLY — TERIMA KASIH TELAH MENDAFTAR
   ============================================================================ */
export function buildApplicantConfirmationEmail(params: {
  readonly baseUrl: string;
  readonly registrationNo: string;
  readonly fullName: string;
  readonly programName: string;
  readonly createdAt: Date;
}): BuiltEmailMessage {
  const safeName = escapeHtml(params.fullName);
  const safeProgram = escapeHtml(params.programName);

  const detailRows: EmailDetailRow[] = [
    {
      label: "Nomor Pendaftaran",
      value: params.registrationNo,
      mono: true,
      emphasisColor: "#8D0E22"
    },
    { label: "Nama Calon Siswa", value: params.fullName },
    { label: "Kelas Pilihan", value: params.programName },
    { label: "Waktu Pendaftaran", value: formatWibDateTime(params.createdAt) },
    { label: "Jadwal Latihan", value: "Setiap Hari Sabtu, pukul 13.30 WIB – Selesai" },
    {
      label: "Lokasi Latihan",
      value: `${SITE_CONFIG.locations.trainingCenter.name} — Jl. Sambek No. 33, Wonosobo`,
      href: SITE_CONFIG.locations.trainingCenter.mapsUrl
    }
  ];

  const feeRows: EmailFeeRow[] = [
    {
      item: "Biaya Pendaftaran",
      amount: "Rp 50.000",
      note: "Dibayarkan sekali saat awal masuk sanggar"
    },
    {
      item: "SPP Bulanan",
      amount: "Rp 75.000 / bln",
      note: "Jatuh tempo maksimal tanggal 10 setiap bulan"
    },
    {
      item: "Seragam Latihan (Anak)",
      amount: "Rp 80.000",
      note: "Kaos resmi latihan kelas KB/TK & SD"
    },
    {
      item: "Seragam Latihan (Dewasa)",
      amount: "Rp 100.000",
      note: "Kaos resmi latihan kelas SMP/SMA/Umum & Ibu-Ibu"
    }
  ];

  const html = renderEditorialShell({
    baseUrl: params.baseUrl,
    preheader: `Data pendaftaran ${params.registrationNo} untuk ${params.programName} telah kami terima.`,
    heroImageFile: "hero-pendaftaran.jpg",
    heroAlt: "Nirwana Art Studio Wonosobo — Konfirmasi Pendaftaran Siswa Baru",
    eyebrow: "KONFIRMASI PENDAFTARAN",
    eyebrowColor: "#8D0E22",
    heading: `Terima kasih telah mendaftar, ${params.fullName}`,
    leadParagraphs: [
      `Halo <strong>${safeName}</strong>, data pendaftaran Anda untuk <strong>${safeProgram}</strong> di ${escapeHtml(SITE_CONFIG.name)} telah resmi kami terima dan masuk ke sistem administrasi pengurus.`,
      "Pengurus kami akan segera meninjau data Anda dan mengirimkan konfirmasi penerimaan resmi beserta jadwal latihan perdana. Berikut ringkasan pendaftaran dan panduan biaya resmi sanggar untuk Anda simpan."
    ],
    sectionsHtml:
      renderDetailTable("Rincian Pendaftaran Anda", detailRows) +
      renderFeeTable("Rincian Biaya Resmi Sanggar", feeRows) +
      renderPaymentAccountSection(
        `Halo Bendahara Nirwana Art Studio Wonosobo, saya ${params.fullName} (${params.registrationNo} — ${params.programName}) ingin mengirimkan bukti pembayaran.`
      ),
    noteBox:
      "Ingin langsung konfirmasi jadwal latihan hari Sabtu ini? Anda dapat menghubungi Admin 1 (Waket) atau Admin 2 (Dinta) melalui tautan WhatsApp di bawah atau langsung membalas email ini.",
    buttons: [
      {
        label: `WhatsApp ${SITE_CONFIG.contacts.admin1.shortName}`,
        href: SITE_CONFIG.contacts.admin1.waHref,
        variant: "primary"
      },
      {
        label: `WhatsApp ${SITE_CONFIG.contacts.admin2.shortName}`,
        href: SITE_CONFIG.contacts.admin2.waHref,
        variant: "secondary"
      }
    ]
  });

  const pay = SITE_CONFIG.paymentAccount;
  const text = [
    `Halo ${params.fullName},`,
    "",
    `Terima kasih telah mendaftar di ${SITE_CONFIG.name}! Data pendaftaran Anda telah kami terima dengan rincian:`,
    "",
    `• Nomor Pendaftaran : ${params.registrationNo}`,
    `• Kelas Pilihan     : ${params.programName}`,
    `• Waktu Pendaftaran : ${formatWibDateTime(params.createdAt)}`,
    "• Jadwal Latihan    : Setiap Hari Sabtu, pukul 13.30 WIB – Selesai",
    `• Lokasi Latihan    : ${SITE_CONFIG.locations.trainingCenter.name}`,
    `                      ${SITE_CONFIG.locations.trainingCenter.address}`,
    "",
    "Rincian Biaya Resmi Sanggar:",
    "• Biaya Pendaftaran : Rp 50.000 (sekali di awal)",
    "• SPP Bulanan       : Rp 75.000 / bulan (jatuh tempo tgl 10 tiap bulan)",
    "• Seragam Latihan   : Rp 80.000 (Anak) / Rp 100.000 (Dewasa)",
    "",
    "Rekening Resmi Pembayaran:",
    `• ${pay.bankName} ${pay.accountNumber}`,
    `• a.n. ${pay.accountHolder}`,
    `Kirimkan bukti pembayaran ke nomor WhatsApp Bendahara (${SITE_CONFIG.contacts.admin2.name}): ${pay.confirmationPhoneDisplay} (${pay.confirmationWaHref})`,
    "",
    "Pengurus kami akan segera menghubungi Anda. Untuk konfirmasi cepat jadwal latihan perdana:",
    `• ${SITE_CONFIG.contacts.admin1.shortName}: ${SITE_CONFIG.contacts.admin1.phoneDisplay} (${SITE_CONFIG.contacts.admin1.waHref})`,
    `• ${SITE_CONFIG.contacts.admin2.shortName}: ${SITE_CONFIG.contacts.admin2.phoneDisplay} (${SITE_CONFIG.contacts.admin2.waHref})`,
    "",
    `Salam budaya — ${SITE_CONFIG.tagline}.`,
    SITE_CONFIG.name
  ].join("\n");

  return {
    subject: `[${SITE_CONFIG.shortName}] Terima Kasih Telah Mendaftar (${params.registrationNo}) — ${params.programName}`,
    text,
    html
  };
}

/* ============================================================================
   2. APPLICANT ACCEPTED — SELAMAT! ANDA RESMI DITERIMA
   ============================================================================ */
export function buildApplicantAcceptedEmail(params: {
  readonly baseUrl: string;
  readonly registrationNo: string;
  readonly studentCode: string;
  readonly fullName: string;
  readonly programName: string;
}): BuiltEmailMessage {
  const safeName = escapeHtml(params.fullName);
  const safeProgram = escapeHtml(params.programName);

  const studentRows: EmailDetailRow[] = [
    {
      label: "Status Pendaftaran",
      value: "Resmi Diterima — Siswa Aktif",
      emphasisColor: "#047857"
    },
    {
      label: "Kode Siswa Resmi",
      value: params.studentCode,
      mono: true,
      emphasisColor: "#0B3B66"
    },
    { label: "Nomor Pendaftaran", value: params.registrationNo, mono: true },
    { label: "Nama Lengkap", value: params.fullName },
    { label: "Penempatan Kelas", value: params.programName },
    { label: "Jadwal Latihan", value: "Setiap Hari Sabtu, pukul 13.30 WIB – Selesai" },
    {
      label: "Training Center",
      value: `${SITE_CONFIG.locations.trainingCenter.name} — Lihat Google Maps`,
      href: SITE_CONFIG.locations.trainingCenter.mapsUrl
    }
  ];

  const onboardingRows: EmailDetailRow[] = [
    {
      label: "1. Kehadiran Perdana",
      value: "Datang 10–15 menit sebelum pukul 13.30 WIB memakai pakaian latihan yang nyaman."
    },
    {
      label: "2. Administrasi & Seragam",
      value: `Konfirmasi pembayaran awal & ukuran seragam melalui Bendahara (${SITE_CONFIG.contacts.admin2.name} — ${SITE_CONFIG.contacts.admin2.phoneDisplay}).`,
      href: SITE_CONFIG.contacts.admin2.waHref
    },
    {
      label: "3. Kebijakan Biaya & SPP",
      value: "Panduan jatuh tempo SPP tanggal 10, cuti, dan kuitansi resmi sanggar.",
      href: `${params.baseUrl}/kebijakan-pembayaran`
    }
  ];

  const html = renderEditorialShell({
    baseUrl: params.baseUrl,
    preheader: `Selamat ${params.fullName}! Anda resmi diterima sebagai siswa aktif ${SITE_CONFIG.shortName} (${params.studentCode}).`,
    heroImageFile: "hero-diterima.jpg",
    heroAlt: "Selamat Bergabung di Keluarga Besar Nirwana Art Studio Wonosobo",
    eyebrow: "SURAT PENERIMAAN RESMI",
    eyebrowColor: "#047857",
    heading: `Selamat bergabung di Nirwana, ${params.fullName}`,
    leadParagraphs: [
      `Dengan senang hati kami sampaikan bahwa pendaftaran <strong>${safeName}</strong> telah <strong>RESMI DITERIMA</strong> sebagai siswa aktif <strong>${safeProgram}</strong> di ${escapeHtml(SITE_CONFIG.name)}.`,
      "Data keanggotaan Anda telah aktif di buku induk sanggar. Simpan kode siswa resmi di bawah ini sebagai identitas administrasi selama mengikuti latihan dan kegiatan pementasan."
    ],
    sectionsHtml:
      renderDetailTable("Identitas & Penempatan Siswa", studentRows) +
      renderPaymentAccountSection(
        `Halo Bendahara Nirwana Art Studio Wonosobo, saya ${params.fullName} (${params.studentCode} — ${params.programName}) ingin mengirimkan bukti pembayaran.`
      ) +
      renderDetailTable("Langkah Persiapan Latihan Perdana", onboardingRows),
    noteBox:
      "Sampai jumpa di ruang latihan! Jika ada pertanyaan seputar jadwal, kostum, atau penyesuaian kelas, silakan balas email ini atau hubungi pengurus lewat WhatsApp.",
    buttons: [
      {
        label: `Kirim Bukti Pembayaran ke Bendahara (${SITE_CONFIG.contacts.admin2.name})`,
        href: `${SITE_CONFIG.paymentAccount.confirmationWaHref}?text=${encodeURIComponent(
          `Halo Bendahara Nirwana Art Studio Wonosobo, saya ${params.fullName} (${params.studentCode} — ${params.programName}) ingin mengirimkan bukti pembayaran.`
        )}`,
        variant: "primary"
      },
      {
        label: "Buka Peta Training Center",
        href: SITE_CONFIG.locations.trainingCenter.mapsUrl,
        variant: "secondary"
      }
    ]
  });

  const pay = SITE_CONFIG.paymentAccount;
  const text = [
    `Halo ${params.fullName},`,
    "",
    `Selamat bergabung di keluarga besar ${SITE_CONFIG.name}! Pendaftaran Anda telah resmi DITERIMA sebagai siswa aktif:`,
    "",
    `• Kode Siswa Resmi : ${params.studentCode}`,
    `• Nomor Pendaftaran: ${params.registrationNo}`,
    `• Kelas            : ${params.programName}`,
    "• Jadwal Latihan   : Setiap Hari Sabtu, 13.30 WIB – Selesai",
    `• Training Center  : ${SITE_CONFIG.locations.trainingCenter.name}`,
    "",
    "Rekening Resmi Pembayaran:",
    `• ${pay.bankName} ${pay.accountNumber}`,
    `• a.n. ${pay.accountHolder}`,
    `Kirimkan bukti pembayaran ke nomor WhatsApp Bendahara (${SITE_CONFIG.contacts.admin2.name}): ${pay.confirmationPhoneDisplay} (${pay.confirmationWaHref})`,
    "",
    `Sampai jumpa di ruang latihan! ${SITE_CONFIG.tagline}.`,
    SITE_CONFIG.name
  ].join("\n");

  return {
    subject: `[${SITE_CONFIG.shortName}] Selamat! Pendaftaran ${params.registrationNo} Diterima (${params.studentCode})`,
    text,
    html
  };
}

/* ============================================================================
   3. ADMIN NOTIFICATION — PENDAFTAR BARU MASUK
   ============================================================================ */
export function buildAdminNewRegistrationEmail(params: {
  readonly baseUrl: string;
  readonly registrationNo: string;
  readonly fullName: string;
  readonly email: string;
  readonly phone: string;
  readonly programName: string;
  readonly age?: number | null;
  readonly guardianName?: string | null;
  readonly message?: string | null;
  readonly createdAt: Date;
}): BuiltEmailMessage {
  const adminPortalUrl = `${params.baseUrl}/admin`;
  const waHref = toWhatsappHref(params.phone);

  const rows: EmailDetailRow[] = [
    {
      label: "Nomor Pendaftaran",
      value: params.registrationNo,
      mono: true,
      emphasisColor: "#8D0E22"
    },
    { label: "Nama Lengkap", value: params.fullName },
    { label: "Program / Kelas", value: params.programName },
    ...(params.age !== null && params.age !== undefined
      ? [{ label: "Usia", value: `${params.age} tahun` }]
      : []),
    ...(params.guardianName
      ? [{ label: "Orang Tua / Wali", value: params.guardianName }]
      : []),
    {
      label: "Nomor WhatsApp",
      value: params.phone,
      ...(waHref ? { href: waHref } : {})
    },
    {
      label: "Email Pendaftar",
      value: params.email,
      href: `mailto:${params.email}`
    },
    { label: "Waktu Masuk", value: formatWibDateTime(params.createdAt) },
    ...(params.message ? [{ label: "Catatan Pendaftar", value: params.message }] : [])
  ];

  const buttons: EmailCtaButton[] = [
    {
      label: "Buka Dashboard Admin & Terima Siswa",
      href: adminPortalUrl,
      variant: "primary"
    },
    ...(waHref
      ? [
          {
            label: "Hubungi Pendaftar via WhatsApp",
            href: waHref,
            variant: "secondary" as const
          }
        ]
      : [])
  ];

  const html = renderEditorialShell({
    baseUrl: params.baseUrl,
    preheader: `Pendaftar baru: ${params.fullName} (${params.programName}) — ${params.registrationNo}.`,
    heroImageFile: "hero-admin.jpg",
    heroAlt: "Notifikasi Admin Nirwana Art Studio Wonosobo",
    eyebrow: "NOTIFIKASI ADMIN • PENDAFTAR BARU",
    eyebrowColor: "#8D0E22",
    heading: "Pendaftaran siswa baru siap ditinjau",
    leadParagraphs: [
      `Formulir pendaftaran online baru telah masuk melalui website resmi ${escapeHtml(SITE_CONFIG.name)} atas nama <strong>${escapeHtml(params.fullName)}</strong> untuk <strong>${escapeHtml(params.programName)}</strong>.`,
      "Silakan tinjau kelengkapan data di tabel berikut, hubungi calon siswa/wali jika diperlukan, lalu terima langsung menjadi siswa aktif melalui Dashboard Admin."
    ],
    sectionsHtml: renderDetailTable("Data Lengkap Calon Siswa", rows),
    noteBox:
      "Tip cepat: Anda dapat langsung menekan Reply pada email ini untuk membalas ke alamat email pendaftar, atau klik tombol Dashboard Admin untuk memproses status penerimaan.",
    buttons
  });

  const text = [
    `Pendaftaran siswa baru telah diterima di website ${SITE_CONFIG.name}.`,
    "",
    `Nomor Pendaftaran : ${params.registrationNo}`,
    `Nama Lengkap      : ${params.fullName}`,
    `Program / Kelas   : ${params.programName}`,
    `Nomor WhatsApp    : ${params.phone}`,
    `Email Pendaftar   : ${params.email}`,
    ...(params.age !== null && params.age !== undefined ? [`Usia              : ${params.age} tahun`] : []),
    ...(params.guardianName ? [`Orang Tua / Wali  : ${params.guardianName}`] : []),
    ...(params.message ? [`Catatan           : ${params.message}`] : []),
    `Waktu Masuk       : ${formatWibDateTime(params.createdAt)}`,
    "",
    `Kelola & terima menjadi siswa aktif di Dashboard Admin: ${adminPortalUrl}`,
    "(Anda dapat langsung membalas email ini untuk menghubungi pendaftar.)"
  ].join("\n");

  return {
    subject: `[NASW] Pendaftaran Siswa Baru ${params.registrationNo} — ${params.programName}`,
    text,
    html
  };
}

/* ============================================================================
   4. ADMIN INTERNAL COPY — SISWA BARU RESMI DITERIMA
   ============================================================================ */
export function buildAdminEnrollmentAcceptedEmail(params: {
  readonly baseUrl: string;
  readonly registrationNo: string;
  readonly studentCode: string;
  readonly fullName: string;
  readonly email: string;
  readonly programName: string;
}): BuiltEmailMessage {
  const adminPortalUrl = `${params.baseUrl}/admin`;

  const rows: EmailDetailRow[] = [
    {
      label: "Status Konversi",
      value: "Masuk Daftar Semua Siswa & SPP",
      emphasisColor: "#047857"
    },
    {
      label: "Kode Siswa Resmi",
      value: params.studentCode,
      mono: true,
      emphasisColor: "#0B3B66"
    },
    { label: "Nomor Pendaftaran", value: params.registrationNo, mono: true },
    { label: "Nama Siswa", value: params.fullName },
    { label: "Kelas Penempatan", value: params.programName },
    { label: "Email Siswa", value: params.email, href: `mailto:${params.email}` },
    {
      label: "Tindak Lanjut Pengurus",
      value: "Verifikasi pembayaran biaya pendaftaran, pemesanan seragam, & pencatatan SPP bulanan."
    }
  ];

  const html = renderEditorialShell({
    baseUrl: params.baseUrl,
    preheader: `Siswa baru ${params.fullName} (${params.studentCode}) resmi masuk daftar aktif ${params.programName}.`,
    heroImageFile: "hero-diterima.jpg",
    heroAlt: "Laporan Internal Penerimaan Siswa Aktif Nirwana Art Studio Wonosobo",
    eyebrow: "LAPORAN INTERNAL PENGURUS",
    eyebrowColor: "#0B3B66",
    heading: `Siswa baru resmi aktif: ${params.fullName}`,
    leadParagraphs: [
      `Pendaftar <strong>${escapeHtml(params.fullName)}</strong> (${escapeHtml(params.registrationNo)}) telah resmi dikonversi menjadi siswa aktif pada <strong>${escapeHtml(params.programName)}</strong>. Email penerimaan resmi juga telah dikirimkan kepada siswa.`,
      "Data siswa otomatis muncul pada menu Semua Siswa dan Buku SPP Bulanan di Portal Admin untuk ditindaklanjuti oleh Bendahara dan pengurus terkait."
    ],
    sectionsHtml: renderDetailTable("Ringkasan Data Siswa Baru", rows),
    buttons: [
      {
        label: "Kelola Data & SPP di Dashboard Admin",
        href: adminPortalUrl,
        variant: "primary"
      }
    ]
  });

  const text = [
    `Pendaftar ${params.registrationNo} telah resmi dikonversi menjadi siswa aktif:`,
    "",
    `• Kode Siswa : ${params.studentCode}`,
    `• Nama Siswa : ${params.fullName}`,
    `• Kelas      : ${params.programName}`,
    `• Email      : ${params.email}`,
    "",
    `Silakan tindak lanjuti administrasi pembayaran awal & pemesanan seragam di Portal Admin: ${adminPortalUrl}`
  ].join("\n");

  return {
    subject: `[NASW] Siswa Baru Resmi Diterima: ${params.fullName} (${params.studentCode})`,
    text,
    html
  };
}

/* ============================================================================
   5. ADMIN SMTP TEST EMAIL — UJI COBA KONEKSI
   ============================================================================ */
export function buildAdminTestEmail(params: {
  readonly baseUrl: string;
  readonly senderEmail: string;
  readonly triggeredBy: string;
  readonly recipients: readonly string[];
  readonly sentAt: Date;
}): BuiltEmailMessage {
  const adminPortalUrl = `${params.baseUrl}/admin`;
  const sentAtText = formatWibDateTime(params.sentAt);

  const rows: EmailDetailRow[] = [
    {
      label: "Status Layanan",
      value: "Gmail SMTP Aktif & Terverifikasi",
      emphasisColor: "#047857"
    },
    { label: "Pengirim Sistem", value: params.senderEmail, mono: true },
    { label: "Dijalankan Oleh", value: params.triggeredBy },
    { label: "Waktu Pengiriman", value: sentAtText },
    { label: "Daftar Penerima Uji", value: params.recipients.join(", "), mono: true },
    {
      label: "Pengelolaan Penerima",
      value: "Dashboard Admin → Menu Notifikasi Email (dapat ditambah, diubah, atau diatur per tugas)."
    }
  ];

  const html = renderEditorialShell({
    baseUrl: params.baseUrl,
    preheader: `Uji coba pengiriman email otomatis ${SITE_CONFIG.shortName} berhasil melalui ${params.senderEmail}.`,
    heroImageFile: "hero-sistem.jpg",
    heroAlt: "Uji Coba Koneksi Email Otomatis Nirwana Art Studio Wonosobo",
    eyebrow: "DIAGNOSTIK SISTEM EMAIL",
    eyebrowColor: "#047857",
    heading: "Sistem email otomatis berjalan dengan baik",
    leadParagraphs: [
      `Halo Pengurus ${escapeHtml(SITE_CONFIG.name)}, email ini adalah pesan uji coba resmi dari Portal Admin untuk memastikan koneksi pengiriman email otomatis dan tata letak HTML berfungsi rapi di kotak masuk Anda.`,
      "Seluruh notifikasi pendaftaran siswa baru, balasan konfirmasi pendaftar, dan surat penerimaan siswa sekarang terkirim otomatis dengan format terstruktur ini."
    ],
    sectionsHtml: renderDetailTable("Ringkasan Pengiriman Uji Coba", rows),
    buttons: [
      {
        label: "Buka Pengaturan Notifikasi Email",
        href: adminPortalUrl,
        variant: "primary"
      }
    ]
  });

  const text = [
    `Halo Pengurus ${SITE_CONFIG.name},`,
    "",
    "Ini adalah email uji coba dari Portal Admin untuk memastikan sistem notifikasi otomatis bekerja normal.",
    "",
    `• Pengirim Sistem : ${params.senderEmail}`,
    `• Dijalankan Oleh : ${params.triggeredBy}`,
    `• Waktu Pengiriman: ${sentAtText}`,
    `• Daftar Penerima : ${params.recipients.join(", ")}`,
    `• Portal Admin    : ${adminPortalUrl}`,
    "",
    "Penerima email dapat diubah, ditambah, atau diatur sesuai pembagian tugas kapan saja melalui menu Notifikasi Email di Dashboard Admin.",
    "",
    SITE_CONFIG.name
  ].join("\n");

  return {
    subject: `[${SITE_CONFIG.shortName}] Uji Coba Koneksi Email Otomatis Berhasil`,
    text,
    html
  };
}
