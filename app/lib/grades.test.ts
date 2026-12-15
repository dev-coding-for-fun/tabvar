import { describe, expect, it } from "vitest";
import { getClimbStyleKey, getGradeTier } from "./grades";

describe("getGradeTier", () => {
  it("maps YDS grades to semantic difficulty tiers", () => {
    expect(getGradeTier("5.7")).toBe("easy");
    expect(getGradeTier("5.10d")).toBe("easy");
    expect(getGradeTier("5.11a")).toBe("moderate");
    expect(getGradeTier("5.11+")).toBe("moderate");
    expect(getGradeTier("5.12b")).toBe("hard");
    expect(getGradeTier("5.13a")).toBe("elite");
    expect(getGradeTier("5.14-")).toBe("elite");
  });

  it("returns unknown for empty, question mark, or non-YDS grades", () => {
    expect(getGradeTier(null)).toBe("unknown");
    expect(getGradeTier("")).toBe("unknown");
    expect(getGradeTier("?")).toBe("unknown");
    expect(getGradeTier("WI4")).toBe("unknown");
    expect(getGradeTier("V5")).toBe("unknown");
  });
});

describe("getClimbStyleKey", () => {
  it("normalizes known climbing styles", () => {
    expect(getClimbStyleKey("Sport")).toBe("sport");
    expect(getClimbStyleKey("Trad")).toBe("trad");
    expect(getClimbStyleKey("Boulder")).toBe("boulder");
    expect(getClimbStyleKey("Ice/Mixed")).toBe("ice-mixed");
    expect(getClimbStyleKey("Aid")).toBe("aid");
    expect(getClimbStyleKey("Mixed Rock")).toBe("other");
    expect(getClimbStyleKey(null)).toBe("other");
  });
});
