// The storyboard: the page renders one section per
// scene in this order; the stage blends the globe between their keyframes as the page scrolls. Going
// down, the globe closes in on North America: New Jersey to Canada (tracking), to Mexico (alerts).

export const SCENE_IDS = [
  "hero",
  "manifesto",
  "statuses",
  "intake",
  "tracking",
  "alerts",
  "analytics",
  "clients",
  "features",
  "audience",
  "developers",
  "roadmap",
  "finale",
] as const;
export type SceneId = (typeof SCENE_IDS)[number];

/** Where the globe looks and how big it is while a scene is on screen. */
export type Keyframe = {
  /** Latitude and longitude at the centre of the globe's face, in degrees. */
  lat: number;
  lon: number;
  /** Globe diameter as a share of the smaller side of the scene's visual slot. */
  zoom: number;
  /** Brightness of dots and routes, 0–1. */
  dim: number;
  /** Moves the globe centre down by this share of the slot height (the hero globe rises from below). */
  dy?: number;
};

export type SceneDef = {
  id: SceneId;
  /** Pinned scenes: section height in screen heights (×0.7 on narrow screens). */
  len: number;
  /**
   * A content section that scrolls normally (no pinning, no poster); the globe sits dimmed behind it,
   * centred in the viewport.
   */
  flow?: boolean;
  key: Keyframe;
};

// Longitudes are written so that neighbours differ by less than 180°: the stage interpolates them as is.
export const SCENES: readonly SceneDef[] = [
  // The hero's globe is a horizon under the product circuit: large, mostly below the screen.
  {
    id: "hero",
    len: 1.5,
    key: { lat: 6, lon: -40, zoom: 3.2, dim: 1, dy: 1.25 },
  },
  {
    id: "manifesto",
    len: 1,
    flow: true,
    key: { lat: 22, lon: -55, zoom: 1.15, dim: 0.35 },
  },
  { id: "statuses", len: 2, key: { lat: 30, lon: -35, zoom: 0.9, dim: 0.4 } },
  { id: "intake", len: 1.5, key: { lat: 28, lon: -60, zoom: 1, dim: 1 } },
  // Newark, NJ → Detroit (border) → Toronto.
  { id: "tracking", len: 2, key: { lat: 42.4, lon: -78.6, zoom: 6, dim: 1 } },
  // Newark → Dallas → Monterrey (customs) → Mexico City.
  { id: "alerts", len: 2, key: { lat: 31, lon: -88, zoom: 2.8, dim: 1 } },
  { id: "analytics", len: 2, key: { lat: 38, lon: -95, zoom: 2, dim: 0.9 } },
  // Newark → Montréal, two carriers.
  { id: "clients", len: 2, key: { lat: 43, lon: -73.5, zoom: 5, dim: 1 } },
  {
    id: "features",
    len: 1,
    flow: true,
    key: { lat: 30, lon: -80, zoom: 1.25, dim: 0.22 },
  },
  {
    id: "audience",
    len: 1,
    flow: true,
    key: { lat: 35, lon: -30, zoom: 1.15, dim: 0.22 },
  },
  {
    id: "developers",
    len: 1,
    key: { lat: 20, lon: -40, zoom: 0.9, dim: 0.3 },
  },
  {
    id: "roadmap",
    len: 1,
    flow: true,
    key: { lat: 25, lon: 15, zoom: 1.2, dim: 0.22 },
  },
  { id: "finale", len: 1.2, key: { lat: 22, lon: -30, zoom: 1, dim: 1 } },
];

export function sceneIndex(id: SceneId): number {
  return SCENE_IDS.indexOf(id);
}
