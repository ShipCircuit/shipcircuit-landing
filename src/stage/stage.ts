// The live globe: one WebGL canvas behind the page. Loaded with a dynamic import on the lite and full
// tiers only. Everything it shows is a function of the scroll timeline (plus time, for the current that
// runs along the traces).
import {
  Color,
  Group,
  type Matrix4,
  PerspectiveCamera,
  Scene,
  Vector2,
  Vector3,
  WebGLRenderer,
  type IUniform,
} from "three";
import type { GlobeData } from "@/content/globe-data";
import { SCENES, SCENE_IDS, type SceneId } from "@/content/scenes";
import { toVec, type Vec3 } from "@/globe/geo";
import { PALETTE } from "@/globe/palette";
import {
  sceneWeights,
  smoothstep,
  type TimelineState,
} from "@/runtime/timeline";
import {
  DEG,
  LIGHT,
  MARKER,
  makeAlertPulse,
  makeBody,
  makeDots,
  makeLines,
  makeMarkers,
  makeParticles,
  type Lane,
} from "./layers";
import { TRACKING_STEPS } from "./motion";

export type Rect = { x: number; y: number; width: number; height: number };

const FOV = 30;
const QUALITY = {
  full: { step: 0.75, fine: 0.22, particles: 600, dpr: 2, antialias: true },
  lite: { step: 1.15, fine: 0.35, particles: 260, dpr: 1.5, antialias: false },
} as const;

type Pose = {
  lat: number;
  lon: number;
  zoom: number;
  dim: number;
  cx: number;
  cy: number;
  size: number;
};

const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
const dotPx = (spacingPx: number) =>
  Math.min(2.4, Math.max(1.1, spacingPx * 0.42));

export class GlobeStage {
  private renderer: WebGLRenderer;
  private scene = new Scene();
  private camera = new PerspectiveCamera(FOV, 1, 0.005, 50);
  private globe = new Group();
  private time: IUniform<number> = { value: 0 };
  private body = makeBody();
  private dots;
  private fineDots;
  private lines;
  private markers;
  private pulse;
  private particles;
  private stops: Vec3[];
  private hubs: Vec3[];
  private tracking: Lane;
  private alerting: Lane;
  private trackingStops: Vec3[];
  private alertingStops: Vec3[];
  private alertStop: number;
  private slots: Rect[] = [];
  private sources: Rect[] = [];
  private width = 1;
  private height = 1;
  private dprCap: number;
  private quality: (typeof QUALITY)["full" | "lite"];
  private pose: Pose | null = null;
  private lastNow = 0;
  private startedAt = -1;
  private readyCalled = false;
  private clientColors = PALETTE.clients.map((c) => new Color(c));
  private raceColors = [new Color(PALETTE.gradient[2]), new Color(PALETTE.dot)];
  private scratch = new Vector3();
  private point: Vec3 = [0, 0, 0];
  private flow = 0;
  private raceStops: Vec3[];
  private placeWorld: { scene: SceneId; at: Vec3 }[];

  constructor(
    canvas: HTMLCanvasElement,
    data: GlobeData,
    tier: "full" | "lite",
    private onReady: () => void,
    onContextLost: () => void,
  ) {
    this.quality = QUALITY[tier];
    this.dprCap = this.quality.dpr;
    this.renderer = new WebGLRenderer({
      canvas,
      alpha: true,
      antialias: this.quality.antialias,
      powerPreference: "high-performance",
    });
    this.renderer.setClearColor(0x000000, 0);
    canvas.addEventListener("webglcontextlost", (event) => {
      event.preventDefault();
      onContextLost();
    });

    this.dots = makeDots(this.quality.step);
    this.fineDots = makeDots(this.quality.fine, true);
    this.lines = makeLines(data);
    this.tracking = this.lines.lanes[data.trackingLane];
    this.alerting = this.lines.lanes[data.alertLane];
    this.alertStop = data.alertStop;
    const at = (p: { lat: number; lon: number }) => toVec(p.lat, p.lon, 1.004);
    const key = (p: { lat: number; lon: number }) => `${p.lat},${p.lon}`;
    const hubKeys = new Set(data.hubs.map(key));
    const ends = new Map<string, Vec3>();
    for (const lane of data.lanes) {
      for (const p of [lane.stops[0], lane.stops[lane.stops.length - 1]]) {
        if (!hubKeys.has(key(p))) ends.set(key(p), at(p));
      }
    }
    this.stops = [...ends.values()];
    this.hubs = data.hubs.map(at);
    this.trackingStops = this.tracking.stops.map(at);
    this.alertingStops = this.alerting.stops.map(at);
    this.raceStops = data.race[1].stops.map(at);
    this.placeWorld = data.places.map((place) => ({
      scene: place.scene,
      at: at(place.at),
    }));
    for (const place of data.places) {
      this.places.push({ id: place.id, x: 0, y: 0, alpha: 0 });
    }
    this.markers = makeMarkers(160, this.time);
    this.pulse = makeAlertPulse(at(this.alerting.stops[data.alertStop]));
    this.particles = makeParticles(this.quality.particles, this.dots.dots);

    this.globe.add(
      ...this.body.objects,
      this.dots.object,
      this.fineDots.object,
      ...this.lines.objects,
      this.markers.object,
      this.pulse.object,
    );
    this.scene.add(this.globe, this.particles.object);
  }

  /** Viewport size and, per scene, the visual slot and (intake) the source chips, in CSS px. */
  layout(width: number, height: number, slots: Rect[], sources: Rect[]) {
    this.width = width;
    this.height = height;
    this.slots = slots;
    this.sources = sources;
    this.applySize();
    this.pose = null; // snap to the new layout instead of easing across it
  }

  /** Called when frames are slow: trade sharpness for speed. */
  degrade() {
    this.dprCap = 1;
    this.applySize();
  }

  private applySize() {
    this.renderer.setPixelRatio(Math.min(devicePixelRatio, this.dprCap));
    this.renderer.setSize(this.width, this.height, false);
    const dpr = this.renderer.getPixelRatio();
    (this.lines.uniforms.uResolution.value as Vector2).set(
      this.width * dpr,
      this.height * dpr,
    );
    this.lines.setWidth(1.4 * dpr);
  }

  render(state: TimelineState, now: number) {
    if (!this.slots.length) return;
    if (this.startedAt < 0) this.startedAt = now;
    const dt = Math.min(0.1, (now - (this.lastNow || now)) / 1000);
    this.lastNow = now;
    const seconds = now / 1000;
    this.time.value = seconds;
    this.lines.uniforms.uTime.value = seconds;

    const weights = sceneWeights(state, SCENES.length);
    const w = (id: SceneId) => weights[SCENE_IDS.indexOf(id)];
    const p = (id: SceneId) => state.progress[SCENE_IDS.indexOf(id)];

    // Pose: keyframes and slots of the current and next scene, blended, then eased.
    const target = this.targetPose(state);
    target.lon +=
      5 * Math.sin(seconds * ((2 * Math.PI) / 50)) * (w("hero") + w("finale"));
    if (!this.pose) {
      this.pose = target;
    } else {
      const k = 1 - Math.exp(-dt * 6);
      for (const key of Object.keys(target) as (keyof Pose)[]) {
        this.pose[key] = lerp(this.pose[key], target[key], k);
      }
    }
    const pose = this.pose;
    const radiusPx = this.fitCamera(pose);
    this.globe.rotation.set(pose.lat * DEG, -pose.lon * DEG, 0);
    this.globe.updateMatrixWorld();

    // Dots: the fine North America layer takes over as the globe grows on screen.
    const dpr = this.renderer.getPixelRatio();
    const detail = smoothstep(900, 1600, radiusPx);
    for (const [layer, step] of [
      [this.dots, this.quality.step],
      [this.fineDots, this.quality.fine],
    ] as const) {
      layer.uniforms.uDim.value = pose.dim;
      layer.uniforms.uDetail.value = detail;
      layer.uniforms.uPointPx.value = dotPx(radiusPx * step * DEG) * dpr;
    }
    this.fineDots.object.visible = detail > 0.001;
    this.body.setDim(pose.dim);

    // Lanes: current runs along every trace; the followed shipments light up as far as they got.
    const trackW = w("tracking");
    const alertW = w("alerts");
    const raceW = w("clients");
    const clientMix = raceW * smoothstep(0, 0.3, p("clients"));
    const intro = Math.min(1, (now - this.startedAt) / 2400);
    // Current pulses keep a fixed size and pace on screen, however close the camera is.
    this.flow += dt * Math.min(0.07, Math.max(0.012, 55 / radiusPx));
    this.lines.uniforms.uFlow.value = this.flow;
    this.lines.uniforms.uDash.value = Math.min(
      0.14,
      Math.max(0.02, 22 / radiusPx / 0.3),
    );
    const trackHead = TRACKING_STEPS.headAt(p("tracking"), this.tracking.stopU);
    const holdU = this.alerting.stopU[this.alertStop];
    this.lines.lanes.forEach((lane, i) => {
      const s = lane.slot;
      const isTrack = lane === this.tracking;
      const isAlert = lane === this.alerting;
      let opacity = pose.dim;
      if (!isTrack) opacity *= 1 - 0.75 * trackW;
      if (!isAlert) opacity *= 1 - 0.75 * alertW;
      opacity *= 1 - 0.55 * raceW;
      let head = -1;
      let light: number = LIGHT.pulses;
      if (isTrack && trackW > 0.5) {
        head = trackHead;
        light = LIGHT.filled;
      } else if (isAlert && alertW > 0.5) {
        head = holdU;
        light = LIGHT.filled;
      }
      const reveal = Math.min(1, Math.max(0, intro * 1.8 - (i % 8) * 0.07));
      s.state.set(opacity, head, reveal, s.line.length);
      // A followed shipment's whole way stays drawn (lit as far as it got), with no running current.
      const followed = light === LIGHT.filled;
      s.style.set(followed ? 1.9 : 1.15, 1, followed ? 0 : 1, light);
      const client = this.clientColors[lane.client];
      s.color.set(client.r, client.g, client.b, 1 - clientMix);
    });

    // Alerts: the shipment is held at customs and the rest of its way turns amber.
    const alert = alertW * smoothstep(0.05, 0.25, p("alerts"));
    this.lines.uniforms.uAlertAt.value = holdU;
    this.lines.uniforms.uAlert.value = alert;
    this.pulse.uniforms.uOpacity.value = alert;
    this.pulse.uniforms.uTime.value = seconds;
    this.pulse.uniforms.uPx.value = 70 * dpr;
    this.pulse.object.visible = alert > 0.001;

    // Two carriers on one lane in the clients scene; carrier B covers 72% in the same time.
    const race = Math.min(1, Math.max(0, (p("clients") - 0.35) / 0.6));
    this.lines.race.forEach((lane, i) => {
      const head = race * (i === 0 ? 1 : 0.72);
      const color = this.raceColors[i];
      lane.slot.color.set(color.r, color.g, color.b, 0);
      // Both ways stay drawn from the start; each lights up as its carrier advances.
      lane.slot.state.set(raceW, head, 1, lane.slot.line.length);
    });

    // Analytics: thin columns rise at destinations.
    const grow = smoothstep(0.05, 0.6, p("analytics"));
    for (const column of this.lines.columns) {
      column.state.x = w("analytics");
      column.state.z = grow;
    }

    this.placeMarkers(pose.dim, trackW, alertW, raceW, trackHead, holdU, dpr);
    this.placeLabels(w);

    const intakeW = w("intake");
    this.particles.object.visible = intakeW > 0.001;
    if (this.particles.object.visible) {
      const u = this.particles.uniforms;
      u.uProgress.value = p("intake") * 1.1;
      u.uOpacity.value = intakeW;
      u.uPointPx.value = 3 * dpr;
      (u.uGlobe.value as Matrix4).copy(this.globe.matrixWorld);
      this.sources.forEach((rect, i) => {
        this.unproject(
          rect.x + rect.width / 2,
          rect.y + rect.height / 2,
          u[`uSource${i}`].value as Vector3,
        );
      });
    }

    this.renderer.render(this.scene, this.camera);
    if (!this.readyCalled) {
      this.readyCalled = true;
      this.onReady();
    }
  }

  private placeMarkers(
    dim: number,
    trackW: number,
    alertW: number,
    raceW: number,
    trackHead: number,
    holdU: number,
    dpr: number,
  ) {
    const m = this.markers;
    m.uniforms.uPx.value = 15 * dpr;
    m.begin();
    const others =
      dim * (1 - 0.75 * Math.max(trackW, alertW)) * (1 - 0.5 * raceW);
    for (const stop of this.stops) m.add(stop, MARKER.stop, others * 0.9);
    for (const hub of this.hubs) m.add(hub, MARKER.hub, others);
    const at = (lane: Lane, u: number) =>
      lane.slot.line.pointAt(u, this.point).slice() as Vec3;
    // Ends of a followed way: where it leaves from and where it is delivered.
    const ends = (stops: Vec3[], alpha: number) =>
      stops.forEach((stop, i) =>
        m.add(
          stop,
          i === 0
            ? MARKER.origin
            : i === stops.length - 1
              ? MARKER.destination
              : MARKER.hub,
          alpha,
        ),
      );
    if (trackW > 0.01) {
      ends(this.trackingStops, trackW);
      for (const u of TRACKING_STEPS.checks(this.tracking.stopU)) {
        m.add(
          at(this.tracking, u),
          trackHead >= u - 1e-4 ? MARKER.passed : MARKER.check,
          trackW,
        );
      }
      m.add(at(this.tracking, trackHead), MARKER.parcel, trackW);
    }
    if (alertW > 0.01) {
      ends(this.alertingStops, alertW);
      m.add(at(this.alerting, holdU), MARKER.parcel, alertW);
    }
    if (raceW > 0.01) {
      ends(this.raceStops, raceW);
      for (const lane of this.lines.race) {
        const head = lane.slot.state.y;
        if (head > 0) m.add(at(lane, head), MARKER.parcel, raceW);
      }
    }
    m.end();
  }

  /** Screen positions (CSS px) and visibility of the labelled stops, for the HTML labels. */
  readonly places: { id: string; x: number; y: number; alpha: number }[] = [];

  private placeLabels(weights: (id: SceneId) => number) {
    const camera = this.camera.position;
    this.placeWorld.forEach((place, i) => {
      const view = this.places[i];
      const p = this.scratch
        .set(...place.at)
        .applyMatrix4(this.globe.matrixWorld);
      // On the near side of the globe: p · (camera − p) > 0.
      const front = p.dot(camera) - p.lengthSq() > 0.02;
      p.project(this.camera);
      view.x = ((p.x + 1) / 2) * this.width;
      view.y = ((1 - p.y) / 2) * this.height;
      view.alpha = front ? smoothstep(0.6, 1, weights(place.scene)) : 0;
    });
  }

  dispose() {
    this.scene.traverse((object) => {
      const mesh = object as {
        geometry?: { dispose(): void };
        material?: { dispose(): void };
      };
      mesh.geometry?.dispose();
      mesh.material?.dispose();
    });
    this.renderer.dispose();
  }

  private targetPose(state: TimelineState): Pose {
    const last = SCENES.length - 1;
    const a = Math.min(state.index, last);
    const b = Math.min(state.index + 1, last);
    const t = state.blend;
    const ka = SCENES[a].key;
    const kb = SCENES[b].key;
    const sa = this.slots[a];
    const sb = this.slots[b] ?? sa;
    return {
      lat: lerp(ka.lat, kb.lat, t),
      lon: lerp(ka.lon, kb.lon, t),
      // Zoom blends in log space, so closing in feels even.
      zoom: Math.exp(lerp(Math.log(ka.zoom), Math.log(kb.zoom), t)),
      dim: lerp(ka.dim, kb.dim, t),
      cx: lerp(sa.x + sa.width / 2, sb.x + sb.width / 2, t),
      cy: lerp(
        sa.y + sa.height * (0.5 + (ka.dy ?? 0)),
        sb.y + sb.height * (0.5 + (kb.dy ?? 0)),
        t,
      ),
      size: lerp(
        Math.min(sa.width, sa.height),
        Math.min(sb.width, sb.height),
        t,
      ),
    };
  }

  /** Puts the globe centre on (cx, cy) with the asked diameter; returns its radius in CSS px. */
  private fitCamera(pose: Pose): number {
    const radiusPx = Math.max(20, (pose.zoom * pose.size) / 2);
    const tanHalf = Math.tan((FOV / 2) * DEG);
    const tanAngle = (radiusPx / (this.height / 2)) * tanHalf;
    const distance = Math.max(1.005, 1 / Math.sin(Math.atan(tanAngle)));
    this.camera.aspect = this.width / this.height;
    this.camera.near = Math.max(0.002, (distance - 1) * 0.5);
    this.camera.position.set(0, 0, distance);
    this.camera.setViewOffset(
      this.width,
      this.height,
      this.width / 2 - pose.cx,
      this.height / 2 - pose.cy,
      this.width,
      this.height,
    );
    this.camera.updateProjectionMatrix();
    this.camera.updateMatrixWorld();
    return radiusPx;
  }

  /** Screen point (CSS px) → world point on the plane through the globe centre facing the camera. */
  private unproject(x: number, y: number, out: Vector3) {
    const ndc = this.scratch.set(
      (x / this.width) * 2 - 1,
      -(y / this.height) * 2 + 1,
      0.5,
    );
    ndc.unproject(this.camera);
    const origin = this.camera.position;
    const dir = ndc.sub(origin).normalize();
    const t = -origin.z / dir.z;
    out.copy(origin).addScaledVector(dir, t);
  }
}
