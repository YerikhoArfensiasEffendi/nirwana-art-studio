import { describe, expect, it } from "vitest";
import { getStudioProfile } from "@/modules/profile";
import { buildSilkJourneyChapters } from "@/modules/profile/silk-journey";

describe("SilkJourneyScrollytelling milestone grouping (2016–2025)", () => {
  it("preserves all 22 verified founder credentials across 8 chronological bends without omissions", () => {
    const profile = getStudioProfile();
    const chapters = buildSilkJourneyChapters(profile.founder.credentials);

    expect(chapters).toHaveLength(8);
    const totalMapped = chapters.reduce((acc, ch) => acc + ch.items.length, 0);
    expect(totalMapped).toBe(profile.founder.credentials.length);
    expect(totalMapped).toBe(22);

    expect(chapters[0]?.yearLabel).toBe("2016");
    expect(chapters[chapters.length - 1]?.yearLabel).toBe("2024–2025");

    const climax = chapters.find((ch) => ch.isClimax);
    expect(climax?.yearLabel).toBe("2021");
    expect(climax?.scope).toBe("Internasional");
    expect(climax?.items.some((item) => item.includes("Grand Eurofest 2021"))).toBe(true);
  });
});
