// A still SVG of the globe for one scene, made at build time. It is the hero's first paint on every tier
// and the only picture on the static tier (no WebGL, reduced motion, Save-Data, no JS).
import type { GlobeData, LaneDatum } from "@/content/globe-data";
import type { SceneDef } from "@/content/scenes";
import {
  faceRotate,
  landDots,
  lanePolyline,
  toVec,
  type LatLon,
  type Vec3,
} from "./geo";
import { PALETTE } from "./palette";

const STEP = 1.5;
const f = (n: number) => n.toFixed(3).replace(/^(-?)0\./, "$1.");

type Projected = { x: number; y: number; z: number; visible: boolean };

function project(v: Vec3, scene: SceneDef): Projected {
  const [x, y, z] = faceRotate(v, scene.key.lat, scene.key.lon);
  // Hidden only behind the unit sphere (orthographic view along −z).
  return { x, y: -y, z, visible: z > -0.04 };
}

/** Visible runs of a 3D polyline as SVG path data. */
function pathData(points: Vec3[], scene: SceneDef): string {
  let d = "";
  let drawing = false;
  for (const point of points) {
    const p = project(point, scene);
    if (p.visible) {
      d += `${drawing ? "L" : "M"}${f(p.x)} ${f(p.y)}`;
      drawing = true;
    } else {
      drawing = false;
    }
  }
  return d;
}

/** Same seeds as the stage (layers.ts), so posters and the live globe draw the same traces. */
function lanePoints(
  lane: LaneDatum,
  seed: number,
): { points: Vec3[]; stopU: number[] } {
  const { line, stopU } = lanePolyline(lane.stops, seed);
  return { points: line.points, stopU };
}

// Strokes keep their pixel width however far a scene zooms the poster (like the live lines).
const crisp = `vector-effect="non-scaling-stroke"`;

let dotCache: LatLon[] | null = null;

export function posterSvg(scene: SceneDef, data: GlobeData): string {
  dotCache ??= landDots(STEP);
  const { id } = scene;
  const dim = scene.key.dim;
  // Radii are in globe units: divide by the zoom so markers keep their size on screen.
  const k = 1 / scene.key.zoom;
  const marker = (p: LatLon, kind: "hub" | "stop", opacity: number): string => {
    const q = project(toVec(p.lat, p.lon, 1.003), scene);
    if (q.z < 0.05) return "";
    const at = `cx="${f(q.x)}" cy="${f(q.y)}"`;
    return kind === "hub"
      ? `<circle ${at} r="${f(0.013 * k)}" fill="${PALETTE.body}" stroke="${PALETTE.circuit}" stroke-width="2.4" ${crisp} opacity="${f(opacity)}"/>`
      : `<circle ${at} r="${f(0.0045 * k)}" fill="${PALETTE.stop}" opacity="${f(opacity * 0.85)}"/>`;
  };
  const focusIndex =
    id === "tracking"
      ? data.trackingLane
      : id === "alerts"
        ? data.alertLane
        : -1;
  const focused = focusIndex >= 0;

  // Dots in three depth bands, so the limb fades without a per-dot opacity.
  const bands = ["", "", ""];
  for (const dot of dotCache) {
    const p = project(toVec(dot.lat, dot.lon), scene);
    if (p.z <= 0.04) continue;
    const band = p.z > 0.55 ? 0 : p.z > 0.25 ? 1 : 2;
    bands[band] += `M${f(p.x)} ${f(p.y)}h0`;
  }
  const dots = bands
    .map(
      (d, i) =>
        `<path d="${d}" stroke="${PALETTE.dot}" stroke-width="2.2" ${crisp} stroke-linecap="round" opacity="${f([0.7, 0.45, 0.22][i] * dim)}"/>`,
    )
    .join("");

  const trace = (d: string, color: string, width: number, opacity: number) =>
    d
      ? `<path d="${d}" fill="none" stroke="${color}" stroke-width="${width}" ${crisp} stroke-linejoin="round" stroke-linecap="round" opacity="${f(opacity)}"/>`
      : "";

  const lanes = data.lanes
    .map((lane, i) => {
      const isFocus = i === focusIndex;
      const color =
        id === "clients"
          ? PALETTE.clients[lane.client]
          : isFocus
            ? PALETTE.hot
            : PALETTE.gradient[1];
      const opacity = focused ? (isFocus ? 0.95 : 0.18) : 0.7 * dim;
      const d = pathData(lanePoints(lane, i + 1).points, scene);
      return trace(d, color, isFocus ? 2.2 : 1.4, opacity);
    })
    .join("");

  const others = focused ? 0.2 : dim;
  let markers = "";
  for (const hub of data.hubs) markers += marker(hub, "hub", others);
  for (const lane of data.lanes) {
    markers += marker(lane.stops[0], "stop", others);
    markers += marker(lane.stops[lane.stops.length - 1], "stop", others);
  }

  let extras = "";
  if (focused) {
    const lane = data.lanes[focusIndex];
    lane.stops.forEach((stop, i) => {
      const inner = i > 0 && i < lane.stops.length - 1;
      extras += marker(stop, inner ? "hub" : "stop", 1);
    });
  }
  if (id === "alerts") {
    const lane = data.lanes[data.alertLane];
    const { points, stopU } = lanePoints(lane, data.alertLane + 1);
    const from = Math.round(stopU[data.alertStop] * (points.length - 1));
    extras += trace(pathData(points.slice(from), scene), PALETTE.amber, 2.2, 1);
    const stop = lane.stops[data.alertStop];
    const hub = project(toVec(stop.lat, stop.lon, 1.004), scene);
    extras += [0.035, 0.06]
      .map(
        (r, i) =>
          `<circle cx="${f(hub.x)}" cy="${f(hub.y)}" r="${f(r * k)}" fill="none" stroke="${PALETTE.amber}" stroke-width="1.5" ${crisp} opacity="${i ? 0.4 : 0.8}"/>`,
      )
      .join("");
  }
  if (id === "analytics") {
    for (const column of data.columns) {
      const base = project(toVec(column.lat, column.lon, 1.001), scene);
      if (base.z <= 0.15) continue;
      const top = project(
        toVec(column.lat, column.lon, 1.02 + column.volume * 0.1),
        scene,
      );
      const color = column.delayed ? PALETTE.amber : PALETTE.circuit;
      extras += trace(
        `M${f(base.x)} ${f(base.y)}L${f(top.x)} ${f(top.y)}`,
        color,
        3,
        0.9,
      );
    }
  }
  if (id === "clients") {
    data.race.forEach((lane, i) => {
      const color = i ? PALETTE.dot : PALETTE.gradient[2];
      const d = pathData(lanePoints(lane, 101 + i).points, scene);
      extras += trace(d, color, 2.2, i ? 0.6 : 1);
    });
  }

  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="-1.3 -1.3 2.6 2.6">
<defs><radialGradient id="a"><stop offset=".76" stop-color="${PALETTE.halo}" stop-opacity="0"/><stop offset=".775" stop-color="${PALETTE.halo}" stop-opacity="${f(0.16 * dim)}"/><stop offset=".84" stop-color="${PALETTE.halo}" stop-opacity="0"/></radialGradient>
<radialGradient id="b" cx=".36" cy=".3" r=".75"><stop offset="0" stop-color="${PALETTE.bodyLight}"/><stop offset="1" stop-color="${PALETTE.body}"/></radialGradient></defs>
<circle r="1.3" fill="url(#a)"/><circle r="1" fill="url(#b)"/><circle r=".998" fill="none" stroke="${PALETTE.rim}" stroke-width="1" ${crisp} opacity=".7"/>${dots}${lanes}${markers}${extras}</svg>`;
}
