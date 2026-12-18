import os from "node:os";
import path from "node:path";
import { describe, expect, it } from "vitest";
import { resolveDefaultRegistrationFilePath } from "@/modules/registration/infrastructure/repositories/file-registration-repository";

describe("resolveDefaultRegistrationFilePath", () => {
  it("uses project data directory when running locally", () => {
    const resolved = resolveDefaultRegistrationFilePath({});
    expect(resolved).toBe(path.join(process.cwd(), "data", "registrations.json"));
  });

  it("falls back to writable os.tmpdir() on Vercel serverless runtime", () => {
    const resolved = resolveDefaultRegistrationFilePath({ VERCEL: "1" });
    expect(resolved).toBe(path.join(os.tmpdir(), "data", "registrations.json"));
  });
});
