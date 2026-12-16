// Globe geometry shared by the live stage (browser) and the posters (build time). No three.js here.
import {
  LAND_FINE,
  LAND_FINE_BASE64,
  LAND_MASK_BASE64,
  LAND_MASK_HEIGHT,
  LAND_MASK_WIDTH,
} from "./land-mask";

export type LatLon = { lat: number; lon: number };
export type Vec3 = [number, number, number];

const RAD = Math.PI / 180;

/**
 * Unit-sphere convention used everywhere: latitude 0 / longitude 0 faces +z (the camera), north is +y,
 * east is +x. Rotating the globe by (x: lat, y: −lon) brings that point to the front.
 */
export function toVec(lat: number, lon: number, radius = 1): Vec3 {
  const phi = lat * RAD;
  const lambda = lon * RAD;
  return [
    radius * Math.cos(phi) * Math.sin(lambda),
    radius * Math.sin(phi),
    radius * Math.cos(phi) * Math.cos(lambda),
  ];
}

function decode(base64: string): Uint8Array {
  const binary = atob(base64);
  const bits = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) bits[i] = binary.charCodeAt(i);
  return bits;
}
let worldBits: Uint8Array | null = null;
let fineBits: Uint8Array | null = null;
const bitAt = (bits: Uint8Array, i: number) =>
  ((bits[i >> 3] >> (i & 7)) & 1) === 1;

/** Inside the North America box that has a 0.25° mask (the story zooms in there). */
export function inFineRegion(lat: number, lon: number): boolean {
  return (
    lat < LAND_FINE.north &&
    lat >= LAND_FINE.south &&
    lon >= LAND_FINE.west &&
    lon < LAND_FINE.east
  );
}

export function isLand(lat: number, lon: number): boolean {
  if (inFineRegion(lat, lon)) {
    fineBits ??= decode(LAND_FINE_BASE64);
    const k = LAND_FINE.perDegree;
    const row = Math.floor((LAND_FINE.north - lat) * k);
    const col = Math.floor((lon - LAND_FINE.west) * k);
    return bitAt(fineBits, row * LAND_FINE.width + col);
  }
  worldBits ??= decode(LAND_MASK_BASE64);
  const row = Math.min(LAND_MASK_HEIGHT - 1, Math.max(0, Math.floor(90 - lat)));
  const col =
    ((Math.floor(lon + 180) % LAND_MASK_WIDTH) + LAND_MASK_WIDTH) %
      LAND_MASK_WIDTH |
    0;
  return bitAt(worldBits, row * LAND_MASK_WIDTH + col);
}

/**
 * Land dots on latitude rows `step` degrees apart, each row evenly filled; odd rows shift by half a
 * step, which gives the map a fine, even weave. With `fine`, only the North America box is filled.
 */
export function landDots(step: number, fine = false): LatLon[] {
  const dots: LatLon[] = [];
  let row = 0;
  // Antarctica and the far north add dots and no meaning.
  const south = fine ? LAND_FINE.south : -56;
  const north = fine ? LAND_FINE.north : 82;
  for (let lat = south; lat < north; lat += step, row++) {
    const count = Math.max(1, Math.round((360 * Math.cos(lat * RAD)) / step));
    const spacing = 360 / count;
    const shift = row % 2 ? spacing / 2 : 0;
    for (let i = 0; i < count; i++) {
      const lon = -180 + shift + i * spacing;
      if (fine && !inFineRegion(lat, lon)) continue;
      if (isLand(lat, lon)) dots.push({ lat, lon });
    }
  }
  return dots;
}

/** Great-circle angle between two places, in radians. */
export function angleBetween(a: LatLon, b: LatLon): number {
  const [ax, ay, az] = toVec(a.lat, a.lon);
  const [bx, by, bz] = toVec(b.lat, b.lon);
  return Math.acos(Math.min(1, Math.max(-1, ax * bx + ay * by + az * bz)));
}

/** Signed shortest longitude difference, in (−180, 180]. */
export function lonDelta(from: number, to: number): number {
  const d = (((to - from) % 360) + 540) % 360;
  return d - 180;
}

/** A stable 0–1 value per seed, so every route gets its own but repeatable shape. */
function hash(seed: number): number {
  const x = Math.sin(seed * 127.1 + 311.7) * 43758.5453;
  return x - Math.floor(x);
}

/** Height of the traces above the surface (globe radius = 1). */
export const TRACE_RADIUS = 1.003;

/**
 * A leg drawn like a circuit-board trace on the globe: east–west runs along parallels, joined by jogs
 * that run at 45° on screen (Δlat = Δlon·cos φ) and, when the longitude runs out, straight north–south.
 * Long latitude changes take two jogs. Corners stay sharp; points are at most `step` degrees apart.
 */
export function tracePoints(
  a: LatLon,
  b: LatLon,
  seed: number,
  step = 0.8,
): LatLon[] {
  const dLon = lonDelta(a.lon, b.lon);
  const dLat = b.lat - a.lat;
  const sLon = Math.sign(dLon) || 1;
  const cos = Math.max(0.3, Math.cos(((a.lat + b.lat) / 2) * RAD));
  const jogs = Math.abs(dLat) < 0.5 ? 0 : Math.abs(dLat) < 6 ? 1 : 2;
  const split = 0.35 + hash(seed) * 0.3;
  const latParts =
    jogs === 2 ? [dLat * split, dLat * (1 - split)] : jogs ? [dLat] : [];
  const budget = (Math.abs(dLon) * 0.7) / Math.max(1, latParts.length);
  const diagonals = latParts.map((part) => {
    const lon = Math.min(Math.abs(part) / cos, budget);
    return { part, lon: lon * sLon, lat: Math.sign(part) * lon * cos };
  });
  const rest =
    Math.abs(dLon) - diagonals.reduce((sum, d) => sum + Math.abs(d.lon), 0);
  const weights = Array.from(
    { length: jogs + 1 },
    (_, i) => 0.6 + hash(seed + i + 1),
  );
  const total = weights.reduce((sum, w) => sum + w, 0);

  const corners: LatLon[] = [a];
  let { lat, lon } = a;
  weights.forEach((weight, i) => {
    lon += sLon * rest * (weight / total);
    corners.push({ lat, lon });
    const jog = diagonals[i];
    if (!jog) return;
    lon += jog.lon;
    lat += jog.lat;
    corners.push({ lat, lon });
    lat += jog.part - jog.lat;
    corners.push({ lat, lon });
  });
  corners.push({ lat: b.lat, lon: a.lon + dLon });

  const points: LatLon[] = [corners[0]];
  for (let i = 1; i < corners.length; i++) {
    const from = points[points.length - 1];
    const to = corners[i];
    const span = Math.max(
      Math.abs(to.lat - from.lat),
      Math.abs(to.lon - from.lon),
    );
    // Zero-length pieces would repeat a point and break the line's direction.
    if (span < 1e-6) continue;
    const parts = Math.ceil(span / step);
    for (let k = 1; k <= parts; k++) {
      points.push({
        lat: from.lat + ((to.lat - from.lat) * k) / parts,
        lon: from.lon + ((to.lon - from.lon) * k) / parts,
      });
    }
  }
  return points;
}

/** A polyline with an arc-length parameter u in [0, 1]. */
export class Polyline {
  readonly points: Vec3[];
  readonly cumulative: number[];
  readonly length: number;

  constructor(points: Vec3[]) {
    this.points = points;
    this.cumulative = [0];
    for (let i = 1; i < points.length; i++) {
      const [ax, ay, az] = points[i - 1];
      const [bx, by, bz] = points[i];
      this.cumulative.push(
        this.cumulative[i - 1] + Math.hypot(bx - ax, by - ay, bz - az),
      );
    }
    this.length = this.cumulative[this.cumulative.length - 1] || 1;
  }

  uAt(index: number): number {
    return this.cumulative[index] / this.length;
  }

  pointAt(u: number, out: Vec3 = [0, 0, 0]): Vec3 {
    const target = Math.min(1, Math.max(0, u)) * this.length;
    let lo = 0;
    let hi = this.cumulative.length - 1;
    while (hi - lo > 1) {
      const mid = (lo + hi) >> 1;
      if (this.cumulative[mid] <= target) lo = mid;
      else hi = mid;
    }
    const span = this.cumulative[hi] - this.cumulative[lo] || 1;
    const t = (target - this.cumulative[lo]) / span;
    const a = this.points[lo];
    const b = this.points[hi];
    out[0] = a[0] + (b[0] - a[0]) * t;
    out[1] = a[1] + (b[1] - a[1]) * t;
    out[2] = a[2] + (b[2] - a[2]) * t;
    return out;
  }
}

/** A shipment's path through its stops, leg by leg, with u at every stop. */
export function lanePolyline(
  stops: LatLon[],
  seed: number,
): { line: Polyline; stopU: number[] } {
  const points: Vec3[] = [];
  const stopIndex: number[] = [0];
  for (let i = 0; i < stops.length - 1; i++) {
    const leg = tracePoints(stops[i], stops[i + 1], seed * 7 + i).map((p) =>
      toVec(p.lat, p.lon, TRACE_RADIUS),
    );
    points.push(...(i === 0 ? leg : leg.slice(1)));
    stopIndex.push(points.length - 1);
  }
  const line = new Polyline(points);
  return { line, stopU: stopIndex.map((i) => line.uAt(i)) };
}

/** Rotates a vector the way the stage rotates the globe to face (lat, lon). */
export function faceRotate(v: Vec3, lat: number, lon: number): Vec3 {
  const ry = -lon * RAD;
  const rx = lat * RAD;
  const x1 = v[0] * Math.cos(ry) + v[2] * Math.sin(ry);
  const z1 = -v[0] * Math.sin(ry) + v[2] * Math.cos(ry);
  const y2 = v[1] * Math.cos(rx) - z1 * Math.sin(rx);
  const z2 = v[1] * Math.sin(rx) + z1 * Math.cos(rx);
  return [x1, y2, z2];
}
