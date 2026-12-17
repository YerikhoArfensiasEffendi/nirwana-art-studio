import { describe, expect, it } from "vitest";
import {
  isValidIndonesianPhone,
  normalizeIndonesianPhone
} from "@/modules/registration/domain/value-objects/phone";

describe("Indonesian phone value object", () => {
  it("normalizes 08xx, 628xx, and +628xx formats consistently", () => {
    expect(normalizeIndonesianPhone("0813-1817-8580")).toBe("+6281318178580");
    expect(normalizeIndonesianPhone("62 895 6196 26333")).toBe("+62895619626333");
    expect(normalizeIndonesianPhone("+628123456789")).toBe("+628123456789");
  });

  it("validates normalized Indonesian mobile phone numbers", () => {
    expect(isValidIndonesianPhone("+6281318178580")).toBe(true);
    expect(isValidIndonesianPhone("+62895619626333")).toBe(true);
    expect(isValidIndonesianPhone("+62123")).toBe(false);
    expect(isValidIndonesianPhone("+14155551234")).toBe(false);
  });
});
