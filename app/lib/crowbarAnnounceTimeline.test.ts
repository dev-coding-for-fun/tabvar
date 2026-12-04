import { describe, expect, it } from "vitest";
import {
  buildLoadingSchedule,
  buildMiddleCaptionPool,
  COMPLETE_CAPTION,
  CROWBAR_SPECS,
  DIP_CAPTION,
  getScheduleDurationMs,
  LIMBO_CAPTIONS,
  MIDDLE_CAPTIONS,
  OPENING_CAPTION,
  sampleProgress,
  selectStatusCaption,
} from "./crowbarAnnounceTimeline";

function seededRandom(seed: number) {
  let state = seed >>> 0;
  return () => {
    state = (1664525 * state + 1013904223) >>> 0;
    return state / 0x100000000;
  };
}

describe("crowbarAnnounceTimeline", () => {
  it("defines at least three technical specs including the real-world solid gold weight", () => {
    expect(CROWBAR_SPECS.length).toBeGreaterThanOrEqual(3);
    const weightSpec = CROWBAR_SPECS.find((spec) => spec.id === "weight");
    expect(weightSpec).toBeDefined();
    expect(weightSpec?.reality).toMatch(/9\.4 lbs|4\.25 kg/);
    expect(weightSpec?.reality).toMatch(/24K/i);

    const slots = new Set(CROWBAR_SPECS.map((spec) => spec.slot));
    expect(slots.size).toBe(CROWBAR_SPECS.length);
  });

  it("builds a ~1 minute fits-and-starts schedule that includes stalls, a dip, limbo, and finishes at 100%", () => {
    for (const seed of [1, 42, 2026, 99999]) {
      const schedule = buildLoadingSchedule(seededRandom(seed));
      const duration = getScheduleDurationMs(schedule);

      // Spans ~23s intro video + ~37s crowbar specs (~1 minute total)
      expect(duration).toBeGreaterThanOrEqual(52000);
      expect(duration).toBeLessThanOrEqual(68000);

      expect(schedule[0]).toMatchObject({ timeMs: 0, progress: 0 });
      expect(schedule[schedule.length - 1]).toMatchObject({ progress: 100, phase: "finish" });

      const phases = new Set(schedule.map((w) => w.phase));
      expect(phases.has("sprint")).toBe(true);
      expect(phases.has("stall")).toBe(true);
      expect(phases.has("dip")).toBe(true);
      expect(phases.has("burst")).toBe(true);
      expect(phases.has("limbo")).toBe(true);

      // Verify there is an actual brief dip where progress goes slightly backwards
      let sawDip = false;
      for (let i = 1; i < schedule.length; i++) {
        expect(schedule[i].timeMs).toBeGreaterThan(schedule[i - 1].timeMs);
        if (schedule[i].progress < schedule[i - 1].progress) sawDip = true;
      }
      expect(sawDip).toBe(true);
    }
  });

  it("samples progress smoothly within bounds and completes cleanly at the end", () => {
    const schedule = buildLoadingSchedule(seededRandom(2026));
    const duration = getScheduleDurationMs(schedule);

    expect(sampleProgress(schedule, -100)).toMatchObject({ progress: 0, done: false });
    expect(sampleProgress(schedule, 0)).toMatchObject({ progress: 0, done: false });

    const mid = sampleProgress(schedule, duration / 2);
    expect(mid.progress).toBeGreaterThan(25);
    expect(mid.progress).toBeLessThan(99);
    expect(mid.done).toBe(false);

    expect(sampleProgress(schedule, duration)).toEqual({ progress: 100, phase: "finish", done: true });
    expect(sampleProgress(schedule, duration + 5000)).toEqual({ progress: 100, phase: "finish", done: true });
  });

  it("selects appropriate SimCity-style captions across loading phases", () => {
    const pool = buildMiddleCaptionPool(seededRandom(7));
    expect(pool).toHaveLength(MIDDLE_CAPTIONS.length);
    expect(new Set(pool)).toEqual(new Set(MIDDLE_CAPTIONS));

    expect(selectStatusCaption({ progress: 5, phase: "sprint", done: false }, 500, pool)).toBe(OPENING_CAPTION);
    expect(selectStatusCaption({ progress: 33, phase: "dip", done: false }, 4000, pool)).toBe(DIP_CAPTION);
    expect(selectStatusCaption({ progress: 99.7, phase: "limbo", done: false }, 24000, pool)).toBe(LIMBO_CAPTIONS[0]);
    expect(selectStatusCaption({ progress: 98.5, phase: "limbo", done: false }, 21000, pool)).toBe(LIMBO_CAPTIONS[1]);
    expect(selectStatusCaption({ progress: 100, phase: "finish", done: true }, 29000, pool)).toBe(COMPLETE_CAPTION);

    const midCaption1 = selectStatusCaption({ progress: 55, phase: "burst", done: false }, 5000, pool);
    const midCaption2 = selectStatusCaption({ progress: 65, phase: "crawl", done: false }, 7500, pool);
    expect(MIDDLE_CAPTIONS).toContain(midCaption1);
    expect(MIDDLE_CAPTIONS).toContain(midCaption2);
    expect(midCaption1).not.toBe(midCaption2);
  });
});
