import { describe, expect, it } from "vitest";
import { chooseTier, TIER_SCRIPT, type Capabilities } from "./tier";
import { sceneWeights, timelineAt } from "./timeline";

const desktop: Capabilities = {
  reducedMotion: false,
  saveData: false,
  effectiveType: "4g",
  webgl: true,
  deviceMemory: 8,
  cores: 10,
  coarsePointer: false,
  width: 1440,
};

describe("chooseTier", () => {
  it("gives a capable desktop the full page", () => {
    expect(chooseTier(desktop)).toBe("full");
  });

  it.each([
    ["reduced motion", { reducedMotion: true }],
    ["Save-Data", { saveData: true }],
    ["no WebGL", { webgl: false }],
    ["2G", { effectiveType: "2g" }],
    ["2 GB of memory", { deviceMemory: 2 }],
  ])("falls back to static on %s", (_, change) => {
    expect(chooseTier({ ...desktop, ...change })).toBe("static");
  });

  it.each([
    ["a touch screen", { coarsePointer: true }],
    ["a narrow window", { width: 390 }],
    ["four cores", { cores: 4 }],
  ])("uses the lite stage on %s", (_, change) => {
    expect(chooseTier({ ...desktop, ...change })).toBe("lite");
  });

  it("inlines a script that sets the tier on its own", () => {
    const root = { dataset: {} as Record<string, string> };
    const env = {
      document: {
        documentElement: root,
        createElement: () => ({
          getContext: () => ({ getExtension: () => null }),
        }),
      },
      navigator: { hardwareConcurrency: 8 },
      matchMedia: () => ({ matches: false }),
      innerWidth: 1280,
    };
    new Function(...Object.keys(env), TIER_SCRIPT)(...Object.values(env));
    expect(root.dataset.tier).toBe("full");
  });
});

describe("timelineAt", () => {
  // Two sections of 2 and 1 screen heights, 1000 px screen.
  const boxes = [
    { top: 0, height: 2000 },
    { top: 2000, height: 1000 },
  ];

  it("pins the first section, then blends into the next", () => {
    expect(timelineAt(0, 1000, boxes)).toMatchObject({ index: 0, blend: 0 });
    const pinned = timelineAt(500, 1000, boxes);
    expect(pinned.progress[0]).toBeCloseTo(0.5);
    expect(pinned.blend).toBe(0);
    const leaving = timelineAt(1500, 1000, boxes);
    expect(leaving.progress[0]).toBe(1);
    expect(leaving.blend).toBeCloseTo(0.5);
  });

  it("lands in the right state when opened halfway down", () => {
    const state = timelineAt(2000, 1000, boxes);
    expect(state.index).toBe(1);
    expect(state.blend).toBe(0);
    expect(state.progress).toEqual([1, 0]);
    expect(sceneWeights(state, 2)).toEqual([0, 1]);
  });
});
