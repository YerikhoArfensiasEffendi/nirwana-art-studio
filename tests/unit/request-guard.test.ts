import { describe, expect, it } from "vitest";
import {
  isOriginAllowed,
  isValidRecordId,
  readJsonBodyWithLimit
} from "@/infrastructure/security/request-guard";
import { buildCsvContent, escapeCsvCell } from "@/shared/utils/csv";
import { studentInputSchema } from "@/modules/students/presentation/schemas/student-schema";

describe("request-guard CSRF & payload security", () => {
  it("allows same-origin requests and blocks cross-site Origin / Sec-Fetch-Site", () => {
    const sameOriginReq = new Request("http://127.0.0.1:3470/api/students", {
      method: "POST",
      headers: {
        host: "127.0.0.1:3470",
        origin: "http://127.0.0.1:3470",
        "sec-fetch-site": "same-origin"
      }
    });
    expect(isOriginAllowed(sameOriginReq)).toBe(true);

    const evilOriginReq = new Request("http://127.0.0.1:3470/api/students", {
      method: "POST",
      headers: {
        host: "127.0.0.1:3470",
        origin: "https://evil.example.com"
      }
    });
    expect(isOriginAllowed(evilOriginReq)).toBe(false);

    const crossSiteFetchReq = new Request("http://127.0.0.1:3470/api/students", {
      method: "POST",
      headers: {
        host: "127.0.0.1:3470",
        "sec-fetch-site": "cross-site"
      }
    });
    expect(isOriginAllowed(crossSiteFetchReq)).toBe(false);

    const evilRefererReq = new Request("http://127.0.0.1:3470/api/students", {
      method: "POST",
      headers: {
        host: "127.0.0.1:3470",
        referer: "https://attacker.test/phish"
      }
    });
    expect(isOriginAllowed(evilRefererReq)).toBe(false);

    const vercelAliasReq = new Request("https://nirwana-art-studio-team.vercel.app/api/students", {
      method: "POST",
      headers: {
        "x-forwarded-host": "nirwana-art-studio-team.vercel.app",
        origin: "https://nirwana-art-studio-team.vercel.app",
        "sec-fetch-site": "same-origin"
      }
    });
    expect(isOriginAllowed(vercelAliasReq)).toBe(true);
  });

  it("enforces JSON body byte limit and rejects invalid JSON", async () => {
    const oversized = new Request("http://127.0.0.1:3470/api/students", {
      method: "POST",
      body: JSON.stringify({ data: "x".repeat(500) })
    });
    const res1 = await readJsonBodyWithLimit(oversized, 128);
    expect(res1.ok).toBe(false);
    if (!res1.ok) expect(res1.status).toBe(413);

    const badJson = new Request("http://127.0.0.1:3470/api/students", {
      method: "POST",
      body: "{bad json"
    });
    const res2 = await readJsonBodyWithLimit(badJson, 1024);
    expect(res2.ok).toBe(false);
    if (!res2.ok) expect(res2.status).toBe(400);
  });

  it("validates safe record IDs and rejects path traversal / weird chars", () => {
    expect(isValidRecordId("seed-nasw-001")).toBe(true);
    expect(isValidRecordId("550e8400-e29b-41d4-a716-446655440000")).toBe(true);
    expect(isValidRecordId("../etc/passwd")).toBe(false);
    expect(isValidRecordId("a")).toBe(false);
    expect(isValidRecordId("id with spaces")).toBe(false);
  });
});

describe("CSV export formula injection protection", () => {
  it("prefixes dangerous spreadsheet formula starters with apostrophe", () => {
    expect(escapeCsvCell("=CMD|' /C calc'!A0")).toBe("'=CMD|' /C calc'!A0");
    expect(escapeCsvCell("+6281234567890")).toBe("'+6281234567890");
    expect(escapeCsvCell("-100")).toBe("'-100");
    expect(escapeCsvCell("@SUM(A1:A2)")).toBe("'@SUM(A1:A2)");
    expect(escapeCsvCell('Alya, "Putri"')).toBe('"Alya, ""Putri"""');
  });

  it("builds UTF-8 BOM CSV content", () => {
    const csv = buildCsvContent(["Nama", "WA"], [["Alya", "+6281234567890"]]);
    expect(csv.startsWith("\uFEFFNama,WA\r\nAlya,'+6281234567890")).toBe(true);
  });
});

describe("studentInputSchema strict validation", () => {
  it("rejects invalid Indonesian phones and invalid calendar dates", () => {
    const base = {
      fullName: "Alya Kinanti",
      classSlug: "kelas-ngrayung",
      enrollmentDate: "2026-02-31",
      age: 6,
      schoolName: "TK Pertiwi",
      guardianName: "Ibu Rina",
      phone: "not-a-phone-number",
      address: "Wonosobo",
      includeRegistrationFee: true,
      includeMonthlySpp: true,
      uniformType: "child",
      extraFeeIDR: 0,
      hasScholarship: false,
      scholarshipType: "",
      scholarshipPercent: 0,
      customDiscountIDR: 0,
      paymentStatus: "UNPAID",
      paidAmountIDR: 0,
      notes: ""
    };

    const parsed = studentInputSchema.safeParse(base);
    expect(parsed.success).toBe(false);
    if (!parsed.success) {
      const fields = parsed.error.flatten().fieldErrors;
      expect(fields.enrollmentDate).toBeDefined();
      expect(fields.phone).toBeDefined();
    }
  });
});
