import { describe, expect, it } from "vitest";
import { getStudioProfile } from "@/modules/profile";
import {
  buildSilkJourneyChapters,
  getScrollProgressForStop,
  mapScrollToSilkJourney,
  SILK_ENTRY_FRACTION,
  warpProgressWithMilestoneDwell
} from "@/modules/profile/silk-journey";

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

  it("starts with needle & silk completely off-screen at scroll 0 and slows down smoothly at every milestone", () => {
    const totalStops = 9;

    // At progress 0, silk & needle have not entered yet (empty edge)
    const start = mapScrollToSilkJourney(0, totalStops);
    expect(start.entryProgress).toBe(0);
    expect(start.stopFloat).toBe(0);
    expect(start.activeStopIndex).toBe(0);

    // At entry threshold, needle has smoothly arrived at Pos 01
    const arrived = mapScrollToSilkJourney(SILK_ENTRY_FRACTION, totalStops);
    expect(arrived.entryProgress).toBe(1);
    expect(arrived.stopFloat).toBe(0);

    // Strictly monotonic across the entire 0..1 scroll range
    let prev = -1;
    for (let i = 0; i <= 200; i++) {
      const w = warpProgressWithMilestoneDwell(i / 200, totalStops);
      expect(w).toBeGreaterThanOrEqual(prev);
      prev = w;
    }

    // Exact fixed points for every stop button target
    for (let stop = 0; stop < totalStops; stop++) {
      const p = getScrollProgressForStop(stop, totalStops);
      const sample = mapScrollToSilkJourney(p, totalStops);
      expect(sample.stopFloat).toBeCloseTo(stop, 6);
      expect(sample.activeStopIndex).toBe(stop);
    }

    // Speed at milestone stop (e.g., stop 3 = u=3) is markedly slower than mid-transit (u=3.5)
    const eps = 0.001;
    const stopP = 3 / (totalStops - 1);
    const midP = 3.5 / (totalStops - 1);
    const speedAtStop =
      (warpProgressWithMilestoneDwell(stopP + eps, totalStops) -
        warpProgressWithMilestoneDwell(stopP - eps, totalStops)) /
      (2 * eps);
    const speedMidway =
      (warpProgressWithMilestoneDwell(midP + eps, totalStops) -
        warpProgressWithMilestoneDwell(midP - eps, totalStops)) /
      (2 * eps);

    expect(speedAtStop).toBeLessThan(0.35);
    expect(speedMidway).toBeGreaterThan(1.5);
  });
});
