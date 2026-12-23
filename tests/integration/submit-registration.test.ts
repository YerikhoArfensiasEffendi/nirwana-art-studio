import { describe, expect, it } from "vitest";
import type {
  RegistrationNotifier,
  RegistrationRepository
} from "@/modules/registration/domain/contracts/registration-repository";
import type {
  CreateRegistrationData,
  RegistrationRecord
} from "@/modules/registration/domain/entities/registration";
import { submitRegistrationUseCase } from "@/modules/registration/application/use-cases/submit-registration";
import { isActiveProgramSlug } from "@/modules/programs";

class InMemoryRegistrationRepository implements RegistrationRepository {
  readonly items: RegistrationRecord[] = [];
  shouldThrow = false;

  async findRecentDuplicate(params: {
    email: string;
    phone: string;
    programSlug: string;
    since: Date;
  }): Promise<RegistrationRecord | null> {
    if (this.shouldThrow) throw new Error("Simulated DB connection failure");
    return (
      this.items.find(
        (item) =>
          item.programSlug === params.programSlug &&
          (item.email === params.email || item.phone === params.phone) &&
          item.createdAt.getTime() >= params.since.getTime()
      ) ?? null
    );
  }

  async create(data: CreateRegistrationData): Promise<RegistrationRecord> {
    if (this.shouldThrow) throw new Error("Simulated DB write failure");
    const now = new Date();
    const record: RegistrationRecord = {
      id: `id-${this.items.length + 1}`,
      ...data,
      status: "PENDING",
      createdAt: now,
      updatedAt: now
    };
    this.items.push(record);
    return record;
  }

  async listAll(): Promise<RegistrationRecord[]> {
    return [...this.items];
  }

  async findById(id: string): Promise<RegistrationRecord | null> {
    return this.items.find((i) => i.id === id) ?? null;
  }

  async updateStatus(
    id: string,
    status: RegistrationRecord["status"]
  ): Promise<RegistrationRecord | null> {
    const idx = this.items.findIndex((i) => i.id === id);
    if (idx === -1) return null;
    const updated: RegistrationRecord = {
      ...this.items[idx]!,
      status,
      updatedAt: new Date()
    };
    this.items[idx] = updated;
    return updated;
  }

  async remove(id: string): Promise<boolean> {
    const idx = this.items.findIndex((i) => i.id === id);
    if (idx === -1) return false;
    this.items.splice(idx, 1);
    return true;
  }
}

describe("submitRegistrationUseCase", () => {
  const validAdultInput = {
    fullName: "Nadia Kartika",
    email: "Nadia@Example.com",
    phone: "0813-1817-8580",
    age: 20,
    guardianName: "",
    guardianConsent: false,
    programSlug: "kelas-nikelwarti",
    message: "Ingin bergabung latihan rutin Sabtu",
    consentAccepted: true as const,
    website: ""
  };

  const okNotifier: RegistrationNotifier = {
    async notifyNewRegistration() {}
  };

  it("creates a registration with unique server-generated registrationNo", async () => {
    const repo = new InMemoryRegistrationRepository();
    const result = await submitRegistrationUseCase(validAdultInput, {
      repository: repo,
      notifier: okNotifier,
      isActiveProgramSlug,
      consentVersion: "v1.0-2026-12",
      deduplicationWindowMs: 600_000
    });

    expect(result.ok).toBe(true);
    if (result.ok) {
      expect(result.registration.registrationNo).toMatch(/^NASW-\d{8}-[A-Z0-9]{6}$/);
      expect(result.registration.status).toBe("PENDING");
      expect(result.registration.email).toBe("nadia@example.com");
      expect(result.registration.phone).toBe("+6281318178580");
      expect(result.notificationQueued).toBe(true);
    }
    expect(repo.items).toHaveLength(1);
  });

  it("rejects inactive or unknown program slugs", async () => {
    const repo = new InMemoryRegistrationRepository();
    const result = await submitRegistrationUseCase(
      { ...validAdultInput, programSlug: "kelas-tidak-ada" },
      {
        repository: repo,
        notifier: okNotifier,
        isActiveProgramSlug,
        consentVersion: "v1.0-2026-12",
        deduplicationWindowMs: 600_000
      }
    );

    expect(result.ok).toBe(false);
    if (!result.ok) {
      expect(result.code).toBe("INVALID_PROGRAM");
    }
    expect(repo.items).toHaveLength(0);
  });

  it("requires guardian name and consent for applicants under 18", async () => {
    const repo = new InMemoryRegistrationRepository();
    const result = await submitRegistrationUseCase(
      {
        ...validAdultInput,
        age: 10,
        programSlug: "kelas-sindhet",
        guardianName: "",
        guardianConsent: false
      },
      {
        repository: repo,
        notifier: okNotifier,
        isActiveProgramSlug,
        consentVersion: "v1.0-2026-12",
        deduplicationWindowMs: 600_000
      }
    );

    expect(result.ok).toBe(false);
    if (!result.ok) {
      expect(result.code).toBe("VALIDATION_ERROR");
      expect(result.fieldErrors?.guardianName).toBeDefined();
      expect(result.fieldErrors?.guardianConsent).toBeDefined();
    }
  });

  it("blocks honeypot spam submissions without writing to storage", async () => {
    const repo = new InMemoryRegistrationRepository();
    const result = await submitRegistrationUseCase(
      { ...validAdultInput, website: "https://spam.example.com" },
      {
        repository: repo,
        notifier: okNotifier,
        isActiveProgramSlug,
        consentVersion: "v1.0-2026-12",
        deduplicationWindowMs: 600_000
      }
    );

    expect(result.ok).toBe(false);
    if (!result.ok) {
      expect(result.code).toBe("SPAM_DETECTED");
    }
    expect(repo.items).toHaveLength(0);
  });

  it("blocks duplicate submissions within the deduplication window", async () => {
    const repo = new InMemoryRegistrationRepository();
    const deps = {
      repository: repo,
      notifier: okNotifier,
      isActiveProgramSlug,
      consentVersion: "v1.0-2026-12",
      deduplicationWindowMs: 600_000
    };

    const first = await submitRegistrationUseCase(validAdultInput, deps);
    const second = await submitRegistrationUseCase(validAdultInput, deps);

    expect(first.ok).toBe(true);
    expect(second.ok).toBe(false);
    if (!second.ok) {
      expect(second.code).toBe("DUPLICATE_SUBMISSION");
    }
    expect(repo.items).toHaveLength(1);
  });

  it("keeps saved registration when email notification fails", async () => {
    const repo = new InMemoryRegistrationRepository();
    const failingNotifier: RegistrationNotifier = {
      async notifyNewRegistration() {
        throw new Error("SMTP timeout");
      }
    };

    const result = await submitRegistrationUseCase(validAdultInput, {
      repository: repo,
      notifier: failingNotifier,
      isActiveProgramSlug,
      consentVersion: "v1.0-2026-12",
      deduplicationWindowMs: 600_000
    });

    expect(result.ok).toBe(true);
    if (result.ok) {
      expect(result.notificationQueued).toBe(false);
    }
    expect(repo.items).toHaveLength(1);
  });

  it("returns safe STORAGE_ERROR without exposing internal error details", async () => {
    const repo = new InMemoryRegistrationRepository();
    repo.shouldThrow = true;

    const result = await submitRegistrationUseCase(validAdultInput, {
      repository: repo,
      notifier: okNotifier,
      isActiveProgramSlug,
      consentVersion: "v1.0-2026-12",
      deduplicationWindowMs: 600_000
    });

    expect(result.ok).toBe(false);
    if (!result.ok) {
      expect(result.code).toBe("STORAGE_ERROR");
      expect(result.message).not.toContain("Simulated DB");
    }
  });
});
