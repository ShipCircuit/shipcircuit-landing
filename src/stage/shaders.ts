// GLSL for the stage. ShaderMaterial adds three.js's prelude (matrices, attributes position/normal/uv).
// Lines and points are sized in screen pixels, so they stay fine and crisp at any zoom.

/** Upper bound of lines in the batched line geometry (uniform arrays below). */
export const MAX_LINES = 48;

export const bodyVertex = /* glsl */ `
varying vec3 vN;
varying vec3 vV;
void main() {
  vec4 mv = modelViewMatrix * vec4(position, 1.0);
  vN = normalize(normalMatrix * normal);
  vV = normalize(-mv.xyz);
  gl_Position = projectionMatrix * mv;
}`;

// The dark sphere under the dots; it also hides the far side through the depth buffer. A soft light
// from the upper left gives it volume, and a thin rim separates it from the page.
export const bodyFragment = /* glsl */ `
uniform vec3 uBase;
uniform vec3 uLight;
uniform vec3 uRim;
uniform float uDim;
varying vec3 vN;
varying vec3 vV;
void main() {
  vec3 n = normalize(vN);
  float facing = max(dot(n, normalize(vV)), 0.0);
  float lit = max(dot(n, normalize(vec3(-0.45, 0.6, 0.65))), 0.0);
  vec3 c = uBase + uLight * pow(lit, 2.0) * 0.6 + uRim * pow(1.0 - facing, 4.0) * (0.4 + 0.6 * uDim);
  gl_FragColor = vec4(c, 1.0);
}`;

// A back-faced shell just outside the globe: a thin, quiet halo at the limb.
export const atmosphereFragment = /* glsl */ `
uniform vec3 uColor;
uniform float uDim;
varying vec3 vN;
varying vec3 vV;
void main() {
  float d = -dot(normalize(vN), normalize(vV));
  float i = pow(clamp(d / 0.32, 0.0, 1.0), 5.0);
  gl_FragColor = vec4(uColor, i * 0.22 * (0.4 + 0.6 * uDim));
}`;

// Two layers share this: the world (aRegion = 1 inside the North America box) and the fine North
// America layer (uFine = 1). As the camera closes in (uDetail → 1) the fine layer takes over the box.
export const dotsVertex = /* glsl */ `
attribute float aRegion;
uniform float uPointPx;
uniform float uDetail;
uniform float uFine;
varying float vAlpha;
varying float vLight;
void main() {
  vec4 mv = modelViewMatrix * vec4(position, 1.0);
  vec3 n = normalize(normalMatrix * position);
  float facing = dot(n, normalize(-mv.xyz));
  float layer = uFine > 0.5 ? uDetail : 1.0 - uDetail * aRegion;
  vAlpha = smoothstep(0.02, 0.35, facing) * layer;
  vLight = 0.55 + 0.45 * max(dot(n, normalize(vec3(-0.45, 0.6, 0.65))), 0.0);
  gl_PointSize = uPointPx * (0.6 + 0.4 * clamp(facing, 0.0, 1.0));
  gl_Position = projectionMatrix * mv;
}`;

export const dotsFragment = /* glsl */ `
uniform vec3 uColor;
uniform float uDim;
varying float vAlpha;
varying float vLight;
void main() {
  float d = length(gl_PointCoord - 0.5) * 2.0;
  float a = 1.0 - smoothstep(0.55, 1.0, d);
  if (a <= 0.0) discard;
  gl_FragColor = vec4(uColor * vLight, a * vAlpha * uDim * 0.85);
}`;

/*
 * Batched screen-space lines: every lane, both race lanes and the analytics columns in one draw call.
 * Each line has a slot in the uniform arrays:
 *   uLine[i]  = (opacity, head u or -1, reveal u, length in world units)
 *   uColor[i] = (rgb, brand gradient amount)
 *   uStyle[i] = (width scale, fade with facing, current pulses 0–1, light mode)
 * Light modes: 0 pulses only; 1 lit up to the head (a followed shipment); 2 brighter upwards (columns).
 */
export const lineVertex = /* glsl */ `
attribute vec3 aPrev;
attribute vec3 aNext;
attribute float aSide;
attribute float aU;
attribute float aLine;
uniform vec2 uResolution;
uniform float uWidth;
uniform vec4 uLine[${MAX_LINES}];
uniform vec4 uColor[${MAX_LINES}];
uniform vec4 uStyle[${MAX_LINES}];
varying float vU;
varying float vSide;
varying vec4 vLine;
varying vec4 vColor;
varying float vId;
varying float vFacing;
varying vec4 vStyle;
void main() {
  int i = int(aLine + 0.5);
  vLine = uLine[i];
  vColor = uColor[i];
  vec4 style = uStyle[i];
  vStyle = style;
  vU = aU;
  vSide = aSide;
  vId = aLine;
  vec4 mv = modelViewMatrix * vec4(position, 1.0);
  float facing = dot(normalize(normalMatrix * position), normalize(-mv.xyz));
  vFacing = mix(1.0, smoothstep(-0.12, 0.3, facing), style.y);
  mat4 mvp = projectionMatrix * modelViewMatrix;
  vec4 c = projectionMatrix * mv;
  vec4 p = mvp * vec4(aPrev, 1.0);
  vec4 n = mvp * vec4(aNext, 1.0);
  vec2 aspect = vec2(uResolution.x / uResolution.y, 1.0);
  vec2 dir = n.xy / n.w * aspect - p.xy / p.w * aspect;
  float len = length(dir);
  dir = len > 1e-6 ? dir / len : vec2(1.0, 0.0);
  vec2 normal = vec2(-dir.y, dir.x);
  normal.x /= aspect.x;
  c.xy += normal * aSide * (uWidth * style.x) / uResolution.y * c.w;
  gl_Position = c;
}`;

export const lineFragment = /* glsl */ `
uniform vec3 uGrad0;
uniform vec3 uGrad1;
uniform vec3 uGrad2;
uniform vec3 uHot;
uniform vec3 uAmber;
uniform float uGlow;
uniform float uAlertLine;
uniform float uAlertAt;
uniform float uAlert;
uniform float uTime;
uniform float uDash;
uniform float uFlow;
varying float vU;
varying float vSide;
varying vec4 vLine;
varying vec4 vColor;
varying float vId;
varying float vFacing;
varying vec4 vStyle;
void main() {
  float opacity = vLine.x * vFacing;
  float head = vLine.y;
  float reveal = vLine.z;
  float len = vLine.w;
  if (vU > reveal || opacity < 0.002) discard;
  float edge = 1.0 - smoothstep(uGlow > 0.5 ? 0.0 : 0.45, 1.0, abs(vSide));

  // Current: short dashes (a fixed length on screen, uDash) running along the trace, one every 0.3 units.
  float q = fract((vU * len - uFlow) / 0.3 + vId * 0.137);
  float pulse = vStyle.z * (q > 1.0 - uDash ? (q - 1.0 + uDash) / uDash : 0.0);
  // A followed shipment: lit up to where it is, with a bright point there.
  float d = (vU - head) * len / 0.012;
  float atHead = head >= 0.0 ? exp(-d * d) : 0.0;
  float filled = vStyle.w > 0.5 && vStyle.w < 1.5 && head >= vU ? 0.75 : 0.0;
  // Columns: brighter towards the top.
  float rising = vStyle.w > 1.5 ? vU : 0.0;
  float tip = smoothstep(reveal - 0.04, reveal, vU) * step(reveal, 0.999);
  float light = max(max(pulse, filled), max(max(atHead, tip), rising));

  vec3 gradient = vU < 0.55 ? mix(uGrad0, uGrad1, vU / 0.55) : mix(uGrad1, uGrad2, (vU - 0.55) / 0.45);
  vec3 base = mix(vColor.rgb, gradient, vColor.a);
  float late = uAlert * step(abs(vId - uAlertLine), 0.5) * step(uAlertAt, vU);
  base = mix(base, uAmber, late);
  vec3 hot = mix(uHot, uAmber, late);
  if (uGlow > 0.5) {
    gl_FragColor = vec4(mix(base, hot, 0.4), opacity * edge * max(light, late * 0.5) * 0.22);
  } else {
    gl_FragColor = vec4(mix(base, hot, light * 0.7), opacity * edge * (0.62 + 0.38 * max(light, late)));
  }
}`;

// Points that mark places: transfer hubs as rings (the logo's node), stops as small dots, parcels as
// bright heads, checkpoints as rings that fill when passed.
export const markerVertex = /* glsl */ `
attribute float aKind;
attribute float aPhase;
attribute float aAlpha;
uniform float uPx;
uniform float uTime;
varying float vKind;
varying float vAlpha;
varying float vPulse;
varying float vWave;
void main() {
  vec4 mv = modelViewMatrix * vec4(position, 1.0);
  float facing = dot(normalize(normalMatrix * position), normalize(-mv.xyz));
  vKind = aKind;
  vAlpha = aAlpha * smoothstep(-0.05, 0.25, facing);
  vPulse = 0.5 + 0.5 * sin(uTime * 1.6 + aPhase * 6.2832);
  vWave = fract(uTime / 2.2);
  float size = aKind < 0.5 ? 0.45 : (aKind < 1.5 ? 1.0 : (aKind < 2.5 ? 0.75 : (aKind < 4.5 ? 0.8 : (aKind < 5.5 ? 1.15 : 2.2))));
  gl_PointSize = uPx * size;
  gl_Position = projectionMatrix * mv;
}`;

// Kinds: 0 stop, 1 hub, 2 parcel, 3 checkpoint (unlit), 4 checkpoint (passed), 5 origin (a filled
// ring), 6 destination (a ring with a target dot and a slow pulse around it).
export const markerFragment = /* glsl */ `
uniform vec3 uStop;
uniform vec3 uHub;
uniform vec3 uHot;
uniform float uOpacity;
varying float vKind;
varying float vAlpha;
varying float vPulse;
varying float vWave;
void main() {
  float d = length(gl_PointCoord - 0.5) * 2.0;
  float aa = 0.12;
  float a;
  vec3 c;
  if (vKind < 0.5) {
    a = 1.0 - smoothstep(0.6, 1.0, d);
    c = uStop;
  } else if (vKind < 1.5) {
    float ring = 1.0 - smoothstep(0.0, aa, abs(d - 0.62) - 0.16);
    float core = 1.0 - smoothstep(0.18, 0.18 + aa, d);
    float halo = (1.0 - smoothstep(0.75, 1.0, d)) * 0.18 * vPulse;
    a = max(max(ring, core * 0.9), halo);
    c = uHub;
  } else if (vKind < 2.5) {
    float core = 1.0 - smoothstep(0.15, 0.35, d);
    float halo = (1.0 - smoothstep(0.3, 1.0, d)) * 0.45;
    a = max(core, halo);
    c = mix(uHub, uHot, core);
  } else if (vKind < 4.5) {
    float lit = step(3.5, vKind);
    float ring = 1.0 - smoothstep(0.0, aa, abs(d - 0.6) - 0.14);
    float core = lit * (1.0 - smoothstep(0.3, 0.3 + aa, d));
    a = max(ring * (0.5 + 0.5 * lit), core);
    c = mix(uStop, uHot, lit);
  } else if (vKind < 5.5) {
    float ring = 1.0 - smoothstep(0.0, aa, abs(d - 0.66) - 0.16);
    float core = 1.0 - smoothstep(0.34, 0.34 + aa, d);
    a = max(ring, core);
    c = mix(uHub, uHot, core);
  } else {
    // Drawn twice as large: the ring and dot sit in the inner half, the pulse spreads outwards.
    float ring = 1.0 - smoothstep(0.0, 0.06, abs(d - 0.3) - 0.075);
    float core = 1.0 - smoothstep(0.1, 0.16, d);
    float wave = (1.0 - smoothstep(0.0, 0.05, abs(d - (0.3 + 0.65 * vWave)) - 0.02)) * (1.0 - vWave) * 0.7;
    a = max(max(ring, core), wave);
    c = mix(uHub, uHot, core);
  }
  a *= vAlpha * uOpacity;
  if (a <= 0.003) discard;
  gl_FragColor = vec4(c, a);
}`;

// An expanding ring where the followed shipment is late.
export const pulseVertex = /* glsl */ `
attribute float aPhase;
uniform float uPx;
uniform float uTime;
varying float vT;
void main() {
  vT = fract(uTime / 1.8 + aPhase);
  gl_PointSize = uPx * (0.25 + 0.75 * vT);
  gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
}`;

export const pulseFragment = /* glsl */ `
uniform vec3 uColor;
uniform float uOpacity;
varying float vT;
void main() {
  float d = length(gl_PointCoord - 0.5) * 2.0;
  float ring = 1.0 - smoothstep(0.0, 0.08, abs(d - 0.9) - 0.04);
  float a = ring * (1.0 - vT) * uOpacity;
  if (a <= 0.003) discard;
  gl_FragColor = vec4(uColor, a);
}`;

// Shipments flying from the intake sources (screen-anchored, world space) onto the turning globe.
export const particlesVertex = /* glsl */ `
attribute vec3 aTarget;
attribute float aSource;
attribute vec3 aJitter;
attribute float aDelay;
attribute vec3 aColor;
uniform vec3 uSource0;
uniform vec3 uSource1;
uniform vec3 uSource2;
uniform mat4 uGlobe;
uniform float uProgress;
uniform float uPointPx;
varying vec3 vColor;
varying float vAlpha;
void main() {
  vec3 src = (aSource < 0.5 ? uSource0 : (aSource < 1.5 ? uSource1 : uSource2)) + aJitter;
  vec3 dst = (uGlobe * vec4(aTarget, 1.0)).xyz;
  float k = clamp((uProgress - aDelay) / 0.4, 0.0, 1.0);
  float e = k * k * (3.0 - 2.0 * k);
  vec3 mid = mix(src, dst, 0.5) + vec3(0.0, 0.2, 0.45);
  vec3 p = mix(mix(src, mid, e), mix(mid, dst, e), e);
  gl_Position = projectionMatrix * viewMatrix * vec4(p, 1.0);
  gl_PointSize = uPointPx * (1.0 + 0.8 * (1.0 - e));
  vColor = mix(vec3(1.0), aColor, e);
  vAlpha = step(0.0001, k);
}`;

export const particlesFragment = /* glsl */ `
uniform float uOpacity;
varying vec3 vColor;
varying float vAlpha;
void main() {
  float d = length(gl_PointCoord - 0.5) * 2.0;
  float a = (1.0 - smoothstep(0.4, 1.0, d)) * vAlpha * uOpacity;
  if (a <= 0.003) discard;
  gl_FragColor = vec4(vColor, a);
}`;
