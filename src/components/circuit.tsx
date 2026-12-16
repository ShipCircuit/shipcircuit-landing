// The hero's top layer: the product's steps on a circuit board in the logo's language (thick rounded
// rails, ring nodes, the brand gradient). Rails route like PCB traces: straight runs, 45° jogs that
// step aside and straighten again. Sign-up fans out into three ways of adding numbers that merge again,
// the flow forks into analysis and AI and merges into reports, reports fan out into formats, and pins
// drop into the globe below. Light runs along the rails in step order; buses of thin parallel traces,
// chips and vias fill the board around the flow.
import { BRAND_COLORS } from "@brand";
import { cx, vars, type T } from "./ui";

const STEPS = ["signUp", "add", "analysis", "ai", "reports"] as const;
const PADS = ["paste", "file", "api", "pdf", "csv", "email"] as const;
type StepKey = (typeof STEPS)[number];
type PadKey = (typeof PADS)[number];
type Pt = [number, number];

type Layout = {
  viewBox: Pt;
  steps: Record<StepKey, [number, number, number]>; // x, y, arrival (s)
  pads: Partial<Record<PadKey, [number, number, number]>>;
  rails: { d: string; at: number }[];
  /** Junction and terminal rings. */
  rings: Pt[];
  /** Parallel thin traces that run and jog together: base route, number of traces, gap (+ = down/right). */
  buses: { route: Pt[]; count: number; gap: number }[];
  /** Chips: centre, size, pins per long side. */
  chips: { x: number; y: number; w: number; h: number; pins: number }[];
};

const WIDE: Layout = {
  viewBox: [1240, 300],
  steps: {
    signUp: [100, 150, 0],
    add: [520, 150, 1.7],
    analysis: [790, 82, 2.6],
    ai: [790, 218, 2.6],
    reports: [1030, 150, 3.4],
  },
  pads: {
    paste: [300, 70, 1],
    file: [300, 150, 1],
    api: [300, 230, 1],
    pdf: [1195, 95, 4],
    csv: [1195, 150, 4],
    email: [1195, 205, 4],
  },
  rails: [
    { d: "M100 150H138L150 138H178L190 150", at: 0.2 },
    { d: "M190 150H205L235 120V100L265 70H300", at: 0.5 },
    { d: "M190 150H220L232 162H258L270 150H300", at: 0.5 },
    { d: "M190 150H205L235 180V200L265 230H300", at: 0.5 },
    { d: "M300 70H340L362 92V128L384 150H410", at: 1.1 },
    { d: "M300 150H330L342 138H372L384 150H410", at: 1.1 },
    { d: "M300 230H340L362 208V172L384 150H410", at: 1.1 },
    { d: "M410 150H520", at: 1.5 },
    { d: "M520 150H630", at: 1.8 },
    { d: "M630 150H645L668 127H690L713 104V96L727 82H790", at: 2.1 },
    { d: "M630 150H645L668 173H690L713 196V204L727 218H790", at: 2.1 },
    { d: "M790 82H850L872 104V128L894 150H915", at: 2.8 },
    { d: "M790 218H850L872 196V172L894 150H915", at: 2.8 },
    { d: "M915 150H1030", at: 3.2 },
    { d: "M1030 150H1120", at: 3.5 },
    { d: "M1120 150H1130L1150 130V115L1170 95H1195", at: 3.7 },
    { d: "M1120 150H1195", at: 3.7 },
    { d: "M1120 150H1130L1150 170V185L1170 205H1195", at: 3.7 },
    { d: "M100 150V196L112 208V284", at: 0.4 },
    { d: "M520 150V196L508 208V284", at: 1.9 },
    { d: "M1030 150V196L1042 208V284", at: 3.5 },
  ],
  rings: [
    [190, 150],
    [410, 150],
    [630, 150],
    [915, 150],
    [1120, 150],
    [112, 288],
    [508, 288],
    [1042, 288],
  ],
  buses: [
    {
      route: [
        [16, 30],
        [118, 30],
        [140, 52],
        [176, 52],
      ],
      count: 3,
      gap: 7,
    },
    {
      route: [
        [16, 270],
        [64, 270],
        [86, 248],
        [150, 248],
        [166, 264],
        [190, 264],
      ],
      count: 3,
      gap: -7,
    },
    {
      route: [
        [404, 18],
        [462, 18],
        [484, 40],
        [600, 40],
        [622, 18],
        [700, 18],
      ],
      count: 3,
      gap: 7,
    },
    {
      route: [
        [560, 284],
        [604, 284],
        [626, 262],
        [700, 262],
        [720, 282],
        [760, 282],
      ],
      count: 3,
      gap: -7,
    },
    {
      route: [
        [870, 16],
        [952, 16],
        [974, 38],
        [1100, 38],
        [1118, 20],
        [1190, 20],
      ],
      count: 3,
      gap: 7,
    },
    {
      route: [
        [860, 286],
        [916, 286],
        [938, 264],
        [1000, 264],
      ],
      count: 3,
      gap: -7,
    },
    {
      route: [
        [412, 196],
        [430, 214],
        [430, 248],
        [452, 270],
        [490, 270],
      ],
      count: 2,
      gap: 7,
    },
    {
      route: [
        [612, 104],
        [612, 70],
        [634, 48],
        [700, 48],
      ],
      count: 2,
      gap: -7,
    },
  ],
  chips: [
    { x: 745, y: 150, w: 58, h: 26, pins: 5 },
    { x: 58, y: 92, w: 44, h: 22, pins: 3 },
    { x: 1078, y: 86, w: 52, h: 24, pins: 4 },
    { x: 466, y: 92, w: 40, h: 20, pins: 3 },
  ],
};

const NARROW: Layout = {
  viewBox: [360, 310],
  steps: {
    signUp: [180, 26, 0],
    add: [180, 94, 1],
    analysis: [92, 172, 2],
    ai: [268, 172, 2],
    reports: [180, 250, 3],
  },
  pads: {},
  rails: [
    { d: "M180 26V48L168 60V72L180 84V94", at: 0 },
    { d: "M180 94V108L152 136H122L96 162V172", at: 1 },
    { d: "M180 94V108L208 136H238L264 162V172", at: 1 },
    { d: "M96 172V186L122 212H146L180 246V250", at: 2 },
    { d: "M264 172V186L238 212H214L180 246V250", at: 2 },
    { d: "M180 250V266L190 276V294", at: 3 },
  ],
  rings: [
    [180, 108],
    [180, 246],
    [190, 298],
  ],
  buses: [
    {
      route: [
        [12, 40],
        [56, 40],
        [74, 58],
        [112, 58],
      ],
      count: 2,
      gap: 7,
    },
    {
      route: [
        [348, 40],
        [304, 40],
        [286, 58],
        [248, 58],
      ],
      count: 2,
      gap: -7,
    },
    {
      route: [
        [12, 284],
        [48, 284],
        [66, 266],
        [112, 266],
      ],
      count: 2,
      gap: -7,
    },
    {
      route: [
        [348, 284],
        [312, 284],
        [294, 266],
        [248, 266],
      ],
      count: 2,
      gap: 7,
    },
  ],
  chips: [{ x: 180, y: 172, w: 40, h: 20, pins: 3 }],
};

/** A polyline moved sideways by d (mitred corners), so bus traces stay evenly spaced through jogs. */
function offset(points: Pt[], d: number): Pt[] {
  const normal = (a: Pt, b: Pt): Pt => {
    const l = Math.hypot(b[0] - a[0], b[1] - a[1]);
    return [-(b[1] - a[1]) / l, (b[0] - a[0]) / l];
  };
  return points.map((p, i) => {
    const n1 = i > 0 ? normal(points[i - 1], p) : null;
    const n2 = i < points.length - 1 ? normal(p, points[i + 1]) : null;
    if (!n1 || !n2) {
      const n = (n1 ?? n2)!;
      return [p[0] + n[0] * d, p[1] + n[1] * d];
    }
    const mx = n1[0] + n2[0];
    const my = n1[1] + n2[1];
    const ml = Math.hypot(mx, my);
    const len = d / ((mx / ml) * n1[0] + (my / ml) * n1[1]);
    return [p[0] + (mx / ml) * len, p[1] + (my / ml) * len];
  });
}

const r1 = (n: number) => Math.round(n * 10) / 10;
const pathOf = (points: Pt[]) =>
  points.map(([x, y], i) => `${i ? "L" : "M"}${r1(x)} ${r1(y)}`).join("");

function Board({ layout, className }: { layout: Layout; className: string }) {
  const [w, h] = layout.viewBox;
  const id = `board-${w}`;
  const traces = layout.buses.flatMap((bus) =>
    Array.from({ length: bus.count }, (_, k) => offset(bus.route, k * bus.gap)),
  );
  const faint = "#1e4669";
  return (
    <svg
      viewBox={`0 0 ${w} ${h}`}
      className={cx(
        "absolute inset-0 h-full w-full overflow-visible",
        className,
      )}
      aria-hidden
    >
      <defs>
        <linearGradient
          id={id}
          gradientUnits="userSpaceOnUse"
          x1="0"
          y1="0"
          x2={w}
          y2={h}
        >
          {BRAND_COLORS.gradient.map((color, i) => (
            <stop key={color} offset={[0, 0.55, 1][i]} stopColor={color} />
          ))}
        </linearGradient>
        <filter id={`${id}-glow`} x="-20%" y="-50%" width="140%" height="200%">
          <feGaussianBlur stdDeviation="5" />
        </filter>
      </defs>
      <g fill="none" strokeLinecap="round" strokeLinejoin="round">
        {/* Buses: thin parallel traces with a via at each end, and a slow current of their own. */}
        <g stroke={faint} strokeWidth="1.6">
          {traces.map((points, i) => (
            <path key={i} d={pathOf(points)} />
          ))}
        </g>
        {traces.map((points, i) => (
          <path
            key={`bus-beam-${i}`}
            d={pathOf(points)}
            pathLength={100}
            className="bus-beam"
            stroke={BRAND_COLORS.circuitOnDark}
            strokeWidth="1.6"
            style={vars({ "--d": `${(i * 0.73) % 7}s` })}
          />
        ))}
        <g stroke={faint} strokeWidth="1.5" fill="#051222">
          {traces.flatMap((points, i) =>
            [points[0], points[points.length - 1]].map(([x, y], j) => (
              <circle key={`${i}-${j}`} cx={r1(x)} cy={r1(y)} r="3.2" />
            )),
          )}
        </g>
        {/* Chips: a body, pins on the long sides and a pin-1 mark. */}
        {layout.chips.map((chip) => {
          const left = chip.x - chip.w / 2;
          const top = chip.y - chip.h / 2;
          const step = chip.w / (chip.pins + 1);
          return (
            <g key={`${chip.x},${chip.y}`}>
              <g stroke="#2b5a82" strokeWidth="2">
                {Array.from({ length: chip.pins }, (_, i) => {
                  const x = left + step * (i + 1);
                  return (
                    <g key={i}>
                      <path d={`M${x} ${top}V${top - 6}`} />
                      <path d={`M${x} ${top + chip.h}V${top + chip.h + 6}`} />
                    </g>
                  );
                })}
              </g>
              <rect
                x={left}
                y={top}
                width={chip.w}
                height={chip.h}
                rx="3"
                fill="#0a1d32"
                stroke="#2b5a82"
                strokeWidth="1.5"
              />
              <circle cx={left + 5} cy={top + 5} r="1.6" fill="#2b5a82" />
            </g>
          );
        })}
        {/* Main rails: the brand gradient, light running along them in step order. */}
        {layout.rails.map((rail) => (
          <path
            key={rail.d}
            d={rail.d}
            stroke={`url(#${id})`}
            strokeWidth="6"
            opacity="0.32"
          />
        ))}
        {layout.rails.map((rail) => (
          <path
            key={`glow-${rail.d}`}
            d={rail.d}
            pathLength={100}
            className="rail-beam"
            stroke={BRAND_COLORS.circuitOnDark}
            strokeWidth="10"
            filter={`url(#${id}-glow)`}
            style={vars({ "--d": `${rail.at}s` })}
          />
        ))}
        {layout.rails.map((rail) => (
          <path
            key={`beam-${rail.d}`}
            d={rail.d}
            pathLength={100}
            className="rail-beam"
            stroke="#e9fbff"
            strokeWidth="3.5"
            style={vars({ "--d": `${rail.at}s` })}
          />
        ))}
        {layout.rings.map(([x, y]) => (
          <circle
            key={`${x},${y}`}
            cx={x}
            cy={y}
            r="7"
            fill="#051222"
            stroke={`url(#${id})`}
            strokeWidth="5"
          />
        ))}
      </g>
    </svg>
  );
}

function place(
  wide: [number, number, number] | undefined,
  narrow: [number, number, number] | undefined,
) {
  const [x, y, at] = wide ?? narrow!;
  const [mx, my] = narrow ?? wide!;
  return vars({
    "--x": `${(x / WIDE.viewBox[0]) * 100}%`,
    "--y": `${(y / WIDE.viewBox[1]) * 100}%`,
    "--mx": `${(mx / NARROW.viewBox[0]) * 100}%`,
    "--my": `${(my / NARROW.viewBox[1]) * 100}%`,
    "--d": `${at}s`,
  });
}

export function Circuit({ t }: { t: T }) {
  return (
    <div className="circuit relative mx-auto">
      <Board layout={WIDE} className="hidden md:block" />
      <Board layout={NARROW} className="md:hidden" />
      <ol aria-label={t("circuit.label")} className="absolute inset-0">
        {STEPS.map((key, i) => (
          <li
            key={key}
            className="circuit-node absolute flex -translate-x-1/2 -translate-y-1/2 items-center gap-2 whitespace-nowrap rounded-xl border border-white/10 bg-panel px-3 py-1.5 text-xs font-semibold text-fog backdrop-blur md:px-4 md:py-2 md:text-sm"
            style={place(WIDE.steps[key], NARROW.steps[key])}
          >
            <span className="bg-brand-gradient bg-clip-text font-mono text-[11px] text-transparent">
              {String(i + 1).padStart(2, "0")}
            </span>
            {t(`circuit.steps.${key}`)}
          </li>
        ))}
      </ol>
      <ul aria-hidden className="absolute inset-0 hidden md:block">
        {PADS.map((key) => (
          <li
            key={key}
            className="circuit-node absolute -translate-x-1/2 -translate-y-1/2 whitespace-nowrap rounded-md border border-white/10 bg-ink px-2 py-0.5 font-mono text-[10px] uppercase tracking-wider text-muted"
            style={place(WIDE.pads[key], undefined)}
          >
            {t(`circuit.pads.${key}`)}
          </li>
        ))}
      </ul>
    </div>
  );
}
