import { describe, expect, it } from "vitest";
import {
  buildAdminEnrollmentAcceptedEmail,
  buildAdminNewRegistrationEmail,
  buildAdminTestEmail,
  buildApplicantAcceptedEmail,
  buildApplicantConfirmationEmail,
  resolveEmailPublicBaseUrl
} from "@/infrastructure/email/email-templates";

describe("Editorial HTML Email Templates", () => {
  const baseUrl = "https://nirwana-art-studio.vercel.app";

  it("falls back to production HTTPS URL when APP_URL is localhost", () => {
    expect(resolveEmailPublicBaseUrl("http://127.0.0.1:3470")).toBe(
      "https://nirwana-art-studio.vercel.app"
    );
    expect(resolveEmailPublicBaseUrl("http://localhost:3000")).toBe(
      "https://nirwana-art-studio.vercel.app"
    );
    expect(resolveEmailPublicBaseUrl("https://custom.nirwana.id/")).toBe(
      "https://custom.nirwana.id"
    );
  });

  it("uses non-downloadable CSS background hero and pure typography without pill cards", () => {
    const email = buildApplicantConfirmationEmail({
      baseUrl,
      registrationNo: "NASW-20261225-ABC123",
      fullName: "Dewi <script>alert(1)</script>",
      programName: "Kelas Ngrayung",
      createdAt: new Date("2026-12-25T11:30:00Z")
    });

    expect(email.subject).toContain("NASW-20261225-ABC123");
    expect(email.html).toContain(
      "background-image:url('https://nirwana-art-studio.vercel.app/images/email/hero-pendaftaran.jpg?v=2')"
    );
    expect(email.html).toContain("'Playfair Display', Georgia");
    expect(email.html).toContain("'Plus Jakarta Sans'");
    expect(email.html).not.toContain("<img ");
    expect(email.html).not.toContain("border-radius:999px");
    expect(email.html).toContain("Rincian Pendaftaran Anda");
    expect(email.html).toContain("Rincian Biaya Resmi Sanggar");
    expect(email.html).toContain("Rp 50.000");
    expect(email.html).toContain("Rp 75.000 / bln");
    expect(email.html).toContain("Bank Mandiri");
    expect(email.html).toContain("1850011440010");
    expect(email.html).toContain("Dinta Candra Pri Ar");
    expect(email.html).toContain("0895-6196-26333");
    expect(email.html).not.toContain("<script>");
    expect(email.html).toContain("&lt;script&gt;");
    expect(email.text).toContain("NASW-20261225-ABC123");
    expect(email.text).toContain("1850011440010");
  });

  it("builds applicant acceptance email with pure-font student code, class placement, and onboarding table", () => {
    const email = buildApplicantAcceptedEmail({
      baseUrl,
      registrationNo: "NASW-20261225-ABC123",
      studentCode: "NASW-2026-001",
      fullName: "Raka Pradipta",
      programName: "Kelas Nikelwarti"
    });

    expect(email.subject).toContain("NASW-2026-001");
    expect(email.html).toContain("hero-diterima.jpg");
    expect(email.html).not.toContain("<img ");
    expect(email.html).not.toContain("border-radius:999px");
    expect(email.html).toContain("Identitas &amp; Penempatan Siswa");
    expect(email.html).toContain("Rekening Resmi Pembayaran Sanggar");
    expect(email.html).toContain("1850011440010");
    expect(email.html).toContain("Dinta Candra Pri Ar");
    expect(email.html).toContain("Langkah Persiapan Latihan Perdana");
    expect(email.html).toContain("NASW-2026-001");
  });

  it("builds admin registration, admin enrollment copy, and SMTP test emails cleanly", () => {
    const adminNew = buildAdminNewRegistrationEmail({
      baseUrl,
      registrationNo: "NASW-20261225-XYZ999",
      fullName: "Sinta Rahayu",
      email: "sinta@example.com",
      phone: "+6281234567890",
      programName: "Kelas Sindhet",
      age: 10,
      guardianName: "Ibu Ratna",
      message: "Siap latihan Sabtu",
      createdAt: new Date("2026-12-25T11:30:00Z")
    });
    expect(adminNew.html).toContain("hero-admin.jpg");
    expect(adminNew.html).not.toContain("<img ");
    expect(adminNew.html).toContain("Data Lengkap Calon Siswa");
    expect(adminNew.html).toContain("https://wa.me/6281234567890");

    const adminAccepted = buildAdminEnrollmentAcceptedEmail({
      baseUrl,
      registrationNo: "NASW-20261225-XYZ999",
      studentCode: "NASW-2026-002",
      fullName: "Sinta Rahayu",
      email: "sinta@example.com",
      programName: "Kelas Sindhet"
    });
    expect(adminAccepted.html).toContain("Ringkasan Data Siswa Baru");
    expect(adminAccepted.html).toContain("NASW-2026-002");

    const testMail = buildAdminTestEmail({
      baseUrl,
      senderEmail: "nirwanasistem@gmail.com",
      triggeredBy: "Damar (Media & Operasional)",
      recipients: ["nirwanasistem@gmail.com"],
      sentAt: new Date("2026-12-25T11:30:00Z")
    });
    expect(testMail.html).toContain("hero-sistem.jpg");
    expect(testMail.html).not.toContain("<img ");
    expect(testMail.html).toContain("Ringkasan Pengiriman Uji Coba");
    expect(testMail.html).toContain("nirwanasistem@gmail.com");
  });
});
