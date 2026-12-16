import { describe, expect, it } from "vitest";
import { TRACKING_STEPS } from "@/stage/motion";
import {
  faceRotate,
  inFineRegion,
  isLand,
  landDots,
  lanePolyline,
  lonDelta,
  toVec,
  tracePoints,
} from "./geo";

const newark = { lat: 40.74, lon: -74.17 };
const detroit = { lat: 42.33, lon: -83.05 };
const toronto = { lat: 43.65, lon: -79.38 };

describe("land mask", () => {
  it.each([
    ["Berlin", 52.5, 13.4, true],
    ["Istanbul", 41, 29, true],
    ["São Paulo", -23.5, -46.6, true],
    ["mid-Atlantic", 0, -30, false],
    ["Pacific", 10, -150, false],
    // North America uses the 0.25° mask.
    ["north of Toronto", 43.85, -79.4, true],
    ["Lake Ontario", 43.6, -77.8, false],
    ["Long Island Sound", 41.1, -72.9, false],
  ])("%s", (_, lat, lon, land) => {
    expect(isLand(lat, lon)).toBe(land);
  });

  it("places dots on land only; the fine layer stays in its box", () => {
    expect(landDots(2).every((d) => isLand(d.lat, d.lon))).toBe(true);
    const fine = landDots(1, true);
    expect(fine.length).toBeGreaterThan(500);
    expect(fine.every((d) => inFineRegion(d.lat, d.lon))).toBe(true);
  });
});

describe("tracePoints", () => {
  it("runs from a to b in straight runs and 45° jogs", () => {
    const points = tracePoints(newark, detroit, 3);
    expect(points[0]).toEqual(newark);
    const end = points[points.length - 1];
    expect(end.lat).toBeCloseTo(detroit.lat);
    expect(lonDelta(end.lon, detroit.lon)).toBeCloseTo(0);
    // Every step is east–west, north–south or a 45° jog (Δlat = Δlon·cos φ): no arbitrary angles.
    const cos = Math.cos((((newark.lat + detroit.lat) / 2) * Math.PI) / 180);
    for (let i = 1; i < points.length; i++) {
      const dLat = Math.abs(points[i].lat - points[i - 1].lat);
      const dLon = Math.abs(points[i].lon - points[i - 1].lon);
      const straight = dLat < 1e-9 || dLon < 1e-9;
      expect(straight || Math.abs(dLat - dLon * cos) < 1e-6).toBe(true);
    }
  });

  it("crosses the date line the short way", () => {
    const tokyo = { lat: 35.68, lon: 139.69 };
    const seattle = { lat: 47.61, lon: -122.33 };
    const lons = tracePoints(tokyo, seattle, 1).map((p) => p.lon);
    expect(Math.min(...lons)).toBeGreaterThan(139);
    expect(Math.max(...lons)).toBeLessThan(240);
  });
});

describe("the followed shipment", () => {
  const { stopU } = lanePolyline([newark, detroit, toronto], 1);

  it("follows the tracking card: at the border through customs, delivered at the end", () => {
    expect(TRACKING_STEPS.headAt(0.1, stopU)).toBe(0);
    expect(TRACKING_STEPS.headAt(0.6, stopU)).toBeCloseTo(stopU[1]);
    expect(TRACKING_STEPS.headAt(0.95, stopU)).toBeCloseTo(1);
  });
});

describe("faceRotate", () => {
  it("brings the keyframe centre to the front", () => {
    const [x, y, z] = faceRotate(toVec(46, 21), 46, 21);
    expect(x).toBeCloseTo(0);
    expect(y).toBeCloseTo(0);
    expect(z).toBeCloseTo(1);
  });
});
