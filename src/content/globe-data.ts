// What the globe shows, resolved at build time; only these plain numbers reach the browser.
import { CITIES } from "./cities";
import type { LatLon } from "@/globe/geo";

/** One shipment's way: origin, transfer hubs, destination. */
export type LaneDatum = {
  stops: LatLon[];
  /** Which of the three example clients it belongs to (the clients scene). */
  client: 0 | 1 | 2;
};

export type ColumnDatum = LatLon & {
  /** Example shipment volume, 0–1. */
  volume: number;
  delayed: boolean;
};

export type GlobeData = {
  lanes: LaneDatum[];
  /** Lane followed in the tracking scene (Newark → Detroit → Toronto). */
  trackingLane: number;
  /** Lane held in customs in the alerts scene, and the stop where it is held. */
  alertLane: number;
  alertStop: number;
  /** Two carriers on one lane in the clients scene: direct, and through a hub. */
  race: [LaneDatum, LaneDatum];
  /** Transfer points: every stop that is not a lane's origin or destination. */
  hubs: LatLon[];
  columns: ColumnDatum[];
  /** Labelled stops of the zoomed-in shipments, shown while their scene is on screen. */
  places: PlaceDatum[];
};

export type PlaceRole = "from" | "via" | "hold" | "to";
export type PlaceDatum = {
  /** Unique per scene, e.g. "tracking-newark". */
  id: string;
  /** Message key under places.cities. */
  key: string;
  scene: "tracking" | "alerts" | "clients";
  role: PlaceRole;
  at: LatLon;
};

// [scene, message key, gazetteer name, role]: the stops of the three zoomed-in shipments.
const PLACES: [PlaceDatum["scene"], string, string, PlaceRole][] = [
  ["tracking", "newark", "Newark", "from"],
  ["tracking", "detroit", "Detroit", "via"],
  ["tracking", "toronto", "Toronto", "to"],
  ["alerts", "newark", "Newark", "from"],
  ["alerts", "dallas", "Dallas", "via"],
  ["alerts", "monterrey", "Monterrey", "hold"],
  ["alerts", "mexico", "Mexico City", "to"],
  ["clients", "newark", "Newark", "from"],
  ["clients", "boston", "Boston", "via"],
  ["clients", "montreal", "Montreal", "to"],
];

function city(name: string): LatLon {
  const found = CITIES.find((c) => c.name === name);
  if (!found) throw new Error(`"${name}" is not in the gazetteer`);
  return { lat: found.lat, lon: found.lng };
}

// [stops, client]. North America is dense: the story zooms in there. The first two are the shipments
// the tracking and alerts cards tell.
const LANES: [string[], 0 | 1 | 2][] = [
  [["Newark", "Detroit", "Toronto"], 0],
  [["Newark", "Dallas", "Monterrey", "Mexico City"], 1],
  [["Newark", "Montreal"], 2],
  [["Newark", "Chicago"], 0],
  [["Newark", "Atlanta", "Miami"], 1],
  [["Philadelphia", "Ottawa"], 2],
  [["Boston", "Toronto"], 0],
  [["Louisville", "Calgary", "Vancouver"], 1],
  [["Memphis", "Guadalajara"], 2],
  [["Los Angeles", "Mexico City"], 0],
  [["Seattle", "Vancouver"], 1],
  [["Chicago", "Winnipeg", "Edmonton"], 2],
  [["Dallas", "Houston"], 0],
  [["Denver", "Phoenix", "Monterrey"], 1],
  [["Indianapolis", "Montreal"], 2],
  [["Miami", "Bogotá"], 0],
  [["New York", "Liège", "Amsterdam"], 1],
  [["Shanghai", "Incheon", "Los Angeles"], 2],
  [["Shenzhen", "Hong Kong", "Anchorage", "Louisville"], 0],
  [["Istanbul", "Leipzig", "Berlin"], 1],
  [["Delhi", "Dubai", "London"], 2],
  [["São Paulo", "Miami"], 0],
  [["Madrid", "Paris"], 1],
  [["Singapore", "Sydney"], 2],
];

// [city, volume, delayed]: example numbers for the analytics scene.
const COLUMNS: [string, number, boolean][] = [
  ["New York", 0.95, false],
  ["Los Angeles", 0.85, false],
  ["Chicago", 0.7, false],
  ["Toronto", 0.65, false],
  ["Mexico City", 0.6, true],
  ["Houston", 0.5, false],
  ["Dallas", 0.55, false],
  ["Atlanta", 0.5, false],
  ["Miami", 0.45, false],
  ["Montreal", 0.4, false],
  ["Boston", 0.4, false],
  ["Vancouver", 0.35, false],
  ["Seattle", 0.35, false],
  ["Monterrey", 0.3, true],
  ["Guadalajara", 0.25, true],
  ["Denver", 0.3, false],
  ["Phoenix", 0.25, false],
  ["Calgary", 0.2, true],
];

function lane([names, client]: (typeof LANES)[number]): LaneDatum {
  return { stops: names.map(city), client };
}

export function globeData(): GlobeData {
  const hubNames = new Set(LANES.flatMap(([names]) => names.slice(1, -1)));
  return {
    lanes: LANES.map(lane),
    trackingLane: 0,
    alertLane: 1,
    alertStop: 2,
    race: [
      lane([["Newark", "Montreal"], 0]),
      lane([["Newark", "Boston", "Montreal"], 0]),
    ],
    hubs: [...hubNames].map(city),
    columns: COLUMNS.map(([name, volume, delayed]) => ({
      ...city(name),
      volume,
      delayed,
    })),
    places: PLACES.map(([scene, key, name, role]) => ({
      id: `${scene}-${key}`,
      key,
      scene,
      role,
      at: city(name),
    })),
  };
}
