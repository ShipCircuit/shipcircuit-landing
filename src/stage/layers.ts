// The globe's pieces. Each builder returns three.js objects plus the handles the stage updates per frame.
import {
  AdditiveBlending,
  BackSide,
  BufferGeometry,
  Color,
  Float32BufferAttribute,
  Matrix4,
  Mesh,
  Points,
  ShaderMaterial,
  SphereGeometry,
  Uint32BufferAttribute,
  Vector2,
  Vector3,
  Vector4,
  type IUniform,
} from "three";
import type { ColumnDatum, GlobeData } from "@/content/globe-data";
import { SCENES } from "@/content/scenes";
import {
  faceRotate,
  inFineRegion,
  landDots,
  lanePolyline,
  Polyline,
  toVec,
  type LatLon,
  type Vec3,
} from "@/globe/geo";
import { PALETTE } from "@/globe/palette";
import * as glsl from "./shaders";

const DEG = Math.PI / 180;

export function makeBody() {
  const bodyMaterial = new ShaderMaterial({
    uniforms: {
      uBase: { value: new Color(PALETTE.body) },
      uLight: { value: new Color(PALETTE.bodyLight) },
      uRim: { value: new Color(PALETTE.rim) },
      uDim: { value: 1 },
    },
    vertexShader: glsl.bodyVertex,
    fragmentShader: glsl.bodyFragment,
  });
  const body = new Mesh(new SphereGeometry(0.995, 96, 64), bodyMaterial);
  const atmosphereMaterial = new ShaderMaterial({
    uniforms: {
      uColor: { value: new Color(PALETTE.halo) },
      uDim: { value: 1 },
    },
    vertexShader: glsl.bodyVertex,
    fragmentShader: glsl.atmosphereFragment,
    side: BackSide,
    transparent: true,
    depthWrite: false,
    blending: AdditiveBlending,
  });
  const atmosphere = new Mesh(
    new SphereGeometry(1.08, 96, 64),
    atmosphereMaterial,
  );
  atmosphere.renderOrder = 1;
  return {
    objects: [body, atmosphere],
    setDim(dim: number) {
      bodyMaterial.uniforms.uDim.value = dim;
      atmosphereMaterial.uniforms.uDim.value = dim;
    },
  };
}

/**
 * A layer of land dots. The world layer marks dots inside the North America box (aRegion), where the
 * fine layer (`fine`) takes over when the camera closes in.
 */
export function makeDots(step: number, fine = false) {
  const dots = landDots(step, fine);
  const positions = new Float32Array(dots.length * 3);
  const region = new Float32Array(dots.length);
  dots.forEach((p, i) => {
    positions.set(toVec(p.lat, p.lon), i * 3);
    region[i] = inFineRegion(p.lat, p.lon) ? 1 : 0;
  });
  const geometry = new BufferGeometry();
  geometry.setAttribute("position", new Float32BufferAttribute(positions, 3));
  geometry.setAttribute("aRegion", new Float32BufferAttribute(region, 1));
  const material = new ShaderMaterial({
    uniforms: {
      uColor: { value: new Color(PALETTE.dot) },
      uDim: { value: 1 },
      uPointPx: { value: 2 },
      uDetail: { value: 0 },
      uFine: { value: fine ? 1 : 0 },
    },
    vertexShader: glsl.dotsVertex,
    fragmentShader: glsl.dotsFragment,
    transparent: true,
    depthWrite: false,
  });
  const object = new Points(geometry, material);
  object.renderOrder = 2;
  return { object, dots, uniforms: material.uniforms };
}

/** One line in the batch: its polyline and per-line uniforms (see shaders.ts). */
export type LineSlot = {
  line: Polyline;
  state: Vector4; // opacity, head, reveal, length
  color: Vector4; // rgb, gradient amount
  style: Vector4; // width scale, fade with facing, current pulses, light mode
};

/** Light modes of the line shader (uStyle.w). */
export const LIGHT = { pulses: 0, filled: 1, rising: 2 } as const;

export type Lane = {
  slot: LineSlot;
  stopU: number[];
  stops: LatLon[];
  client: number;
};

function lineGeometry(lines: Polyline[]): BufferGeometry {
  const position: number[] = [];
  const prev: number[] = [];
  const next: number[] = [];
  const side: number[] = [];
  const u: number[] = [];
  const id: number[] = [];
  const index: number[] = [];
  let base = 0;
  lines.forEach((polyline, lineId) => {
    const pts = polyline.points;
    const n = pts.length;
    const mirror = (a: Vec3, b: Vec3): Vec3 => [
      2 * a[0] - b[0],
      2 * a[1] - b[1],
      2 * a[2] - b[2],
    ];
    for (let i = 0; i < n; i++) {
      const p = pts[i];
      const before = i > 0 ? pts[i - 1] : mirror(pts[0], pts[1]);
      const after = i < n - 1 ? pts[i + 1] : mirror(pts[n - 1], pts[n - 2]);
      for (const s of [-1, 1]) {
        position.push(...p);
        prev.push(...before);
        next.push(...after);
        side.push(s);
        u.push(polyline.uAt(i));
        id.push(lineId);
      }
      if (i < n - 1) {
        const a = base + i * 2;
        index.push(a, a + 1, a + 2, a + 1, a + 3, a + 2);
      }
    }
    base += n * 2;
  });
  const geometry = new BufferGeometry();
  geometry.setAttribute("position", new Float32BufferAttribute(position, 3));
  geometry.setAttribute("aPrev", new Float32BufferAttribute(prev, 3));
  geometry.setAttribute("aNext", new Float32BufferAttribute(next, 3));
  geometry.setAttribute("aSide", new Float32BufferAttribute(side, 1));
  geometry.setAttribute("aU", new Float32BufferAttribute(u, 1));
  geometry.setAttribute("aLine", new Float32BufferAttribute(id, 1));
  geometry.setIndex(new Uint32BufferAttribute(index, 1));
  return geometry;
}

/**
 * Every lane, the two race lanes and the analytics columns, drawn as one batch of screen-space lines
 * (a crisp core and a soft glow pass over the same geometry).
 */
export function makeLines(data: GlobeData) {
  const slot = (line: Polyline): LineSlot => ({
    line,
    state: new Vector4(1, -1, 1, line.length),
    color: new Vector4(1, 1, 1, 1),
    style: new Vector4(1.15, 1, 1, LIGHT.pulses),
  });
  const lane = (l: GlobeData["lanes"][number], seed: number): Lane => {
    const { line, stopU } = lanePolyline(l.stops, seed);
    return { slot: slot(line), stopU, stops: l.stops, client: l.client };
  };
  const lanes = data.lanes.map((l, i) => lane(l, i + 1));
  const race = data.race.map((l, i) => {
    const r = lane(l, 101 + i);
    r.slot.style.set(1.4, 1, 0, LIGHT.filled);
    return r;
  });
  const columns = data.columns.map((c: ColumnDatum) => {
    const top = 0.02 + c.volume * 0.1;
    const s = slot(
      new Polyline([toVec(c.lat, c.lon, 1.001), toVec(c.lat, c.lon, 1 + top)]),
    );
    const color = new Color(c.delayed ? PALETTE.amber : PALETTE.circuit);
    s.color.set(color.r, color.g, color.b, 0);
    s.style.set(2.2, 1, 0, LIGHT.rising);
    s.state.set(0, -1, 0, s.line.length);
    return s;
  });
  const slots = [
    ...lanes.map((l) => l.slot),
    ...race.map((l) => l.slot),
    ...columns,
  ];
  if (slots.length > glsl.MAX_LINES) {
    throw new Error(
      `${slots.length} lines exceed MAX_LINES (${glsl.MAX_LINES})`,
    );
  }
  while (slots.length < glsl.MAX_LINES) {
    const pad = slot(
      new Polyline([
        [0, 0, 0],
        [0, 0, 0],
      ]),
    );
    pad.state.set(0, -1, 0, 1);
    slots.push(pad);
  }
  const geometry = lineGeometry(
    [...lanes.map((l) => l.slot), ...race.map((l) => l.slot), ...columns].map(
      (s) => s.line,
    ),
  );
  const grad = PALETTE.gradient.map((c) => new Color(c));
  const shared: Record<string, IUniform> = {
    uResolution: { value: new Vector2(1, 1) },
    uLine: { value: slots.map((s) => s.state) },
    uColor: { value: slots.map((s) => s.color) },
    uStyle: { value: slots.map((s) => s.style) },
    uGrad0: { value: grad[0] },
    uGrad1: { value: grad[1] },
    uGrad2: { value: grad[2] },
    uHot: { value: new Color(PALETTE.hot) },
    uAmber: { value: new Color(PALETTE.amber) },
    uAlertLine: { value: data.alertLane },
    uAlertAt: { value: 2 },
    uAlert: { value: 0 },
    uTime: { value: 0 },
    uDash: { value: 0.14 },
    uFlow: { value: 0 },
  };
  const core = new ShaderMaterial({
    uniforms: { ...shared, uWidth: { value: 1.5 }, uGlow: { value: 0 } },
    vertexShader: glsl.lineVertex,
    fragmentShader: glsl.lineFragment,
    transparent: true,
    depthWrite: false,
  });
  const glow = new ShaderMaterial({
    uniforms: { ...shared, uWidth: { value: 7 }, uGlow: { value: 1 } },
    vertexShader: glsl.lineVertex,
    fragmentShader: glsl.lineFragment,
    transparent: true,
    depthWrite: false,
    blending: AdditiveBlending,
  });
  const glowMesh = new Mesh(geometry, glow);
  const coreMesh = new Mesh(geometry, core);
  for (const mesh of [glowMesh, coreMesh]) mesh.frustumCulled = false;
  glowMesh.renderOrder = 3;
  coreMesh.renderOrder = 4;
  return {
    objects: [glowMesh, coreMesh],
    lanes,
    race,
    columns,
    uniforms: shared,
    setWidth(px: number) {
      core.uniforms.uWidth.value = px;
      glow.uniforms.uWidth.value = px * 4.5;
    },
  };
}

/** Kinds understood by the marker shader. */
export const MARKER = {
  stop: 0,
  hub: 1,
  parcel: 2,
  check: 3,
  passed: 4,
  origin: 5,
  destination: 6,
} as const;

/** Stops, hubs, parcels and checkpoints in one Points object; positions and kinds update per frame. */
export function makeMarkers(count: number, time: IUniform<number>) {
  const position = new Float32BufferAttribute(new Float32Array(count * 3), 3);
  const kind = new Float32BufferAttribute(new Float32Array(count), 1);
  const phase = new Float32BufferAttribute(
    Float32Array.from({ length: count }, () => Math.random()),
    1,
  );
  const alpha = new Float32BufferAttribute(new Float32Array(count), 1);
  const geometry = new BufferGeometry();
  geometry.setAttribute("position", position);
  geometry.setAttribute("aKind", kind);
  geometry.setAttribute("aPhase", phase);
  geometry.setAttribute("aAlpha", alpha);
  const material = new ShaderMaterial({
    uniforms: {
      uPx: { value: 14 },
      uTime: time,
      uOpacity: { value: 1 },
      uStop: { value: new Color(PALETTE.stop) },
      uHub: { value: new Color(PALETTE.circuit) },
      uHot: { value: new Color(PALETTE.hot) },
    },
    vertexShader: glsl.markerVertex,
    fragmentShader: glsl.markerFragment,
    transparent: true,
    depthWrite: false,
  });
  const object = new Points(geometry, material);
  object.frustumCulled = false;
  object.renderOrder = 6;
  let cursor = 0;
  return {
    object,
    uniforms: material.uniforms,
    begin() {
      cursor = 0;
    },
    add(p: Vec3, k: number, a: number) {
      if (cursor >= count) return;
      position.setXYZ(cursor, p[0], p[1], p[2]);
      kind.setX(cursor, k);
      alpha.setX(cursor, a);
      cursor++;
    },
    end() {
      for (let i = cursor; i < count; i++) alpha.setX(i, 0);
      position.needsUpdate = true;
      kind.needsUpdate = true;
      alpha.needsUpdate = true;
      geometry.setDrawRange(0, cursor);
    },
  };
}

export function makeAlertPulse(at: Vec3) {
  const geometry = new BufferGeometry();
  geometry.setAttribute(
    "position",
    new Float32BufferAttribute([...at, ...at], 3),
  );
  geometry.setAttribute("aPhase", new Float32BufferAttribute([0, 0.5], 1));
  const material = new ShaderMaterial({
    uniforms: {
      uPx: { value: 60 },
      uTime: { value: 0 },
      uOpacity: { value: 0 },
      uColor: { value: new Color(PALETTE.amber) },
    },
    vertexShader: glsl.pulseVertex,
    fragmentShader: glsl.pulseFragment,
    transparent: true,
    depthWrite: false,
  });
  const object = new Points(geometry, material);
  object.renderOrder = 7;
  return { object, uniforms: material.uniforms };
}

const INTAKE = SCENES.find((s) => s.id === "intake")!.key;

/** Particles land on dots that face the viewer in the intake scene. */
export function makeParticles(count: number, dots: LatLon[]) {
  const front = dots.filter(
    (d) => faceRotate(toVec(d.lat, d.lon), INTAKE.lat, INTAKE.lon)[2] > 0.25,
  );
  const target = new Float32Array(count * 3);
  const source = new Float32Array(count);
  const jitter = new Float32Array(count * 3);
  const delay = new Float32Array(count);
  const color = new Float32Array(count * 3);
  const carrierColors = PALETTE.carriers.map((c) => new Color(c));
  for (let i = 0; i < count; i++) {
    const d = front[Math.floor(Math.random() * front.length)];
    target.set(toVec(d.lat, d.lon, 1.004), i * 3);
    source[i] = i % 3;
    jitter.set(
      [0, 0, 0].map(() => (Math.random() - 0.5) * 0.06),
      i * 3,
    );
    delay[i] = Math.random() * 0.5;
    color.set(carrierColors[i % carrierColors.length].toArray(), i * 3);
  }
  const geometry = new BufferGeometry();
  // three.js needs a position attribute to size the draw call; the shader computes the real one.
  geometry.setAttribute(
    "position",
    new Float32BufferAttribute(new Float32Array(count * 3), 3),
  );
  geometry.setAttribute("aTarget", new Float32BufferAttribute(target, 3));
  geometry.setAttribute("aSource", new Float32BufferAttribute(source, 1));
  geometry.setAttribute("aJitter", new Float32BufferAttribute(jitter, 3));
  geometry.setAttribute("aDelay", new Float32BufferAttribute(delay, 1));
  geometry.setAttribute("aColor", new Float32BufferAttribute(color, 3));
  const material = new ShaderMaterial({
    uniforms: {
      uSource0: { value: new Vector3() },
      uSource1: { value: new Vector3() },
      uSource2: { value: new Vector3() },
      uGlobe: { value: new Matrix4() },
      uProgress: { value: 0 },
      uPointPx: { value: 3 },
      uOpacity: { value: 0 },
    },
    vertexShader: glsl.particlesVertex,
    fragmentShader: glsl.particlesFragment,
    transparent: true,
    depthWrite: false,
  });
  const object = new Points(geometry, material);
  object.frustumCulled = false;
  object.renderOrder = 8;
  return { object, uniforms: material.uniforms };
}

/** Degrees → radians, for the stage. */
export { DEG };
