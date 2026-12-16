// Content sections between the scroll scenes: a manifesto line, Phase 1 features, who it is for and the
// roadmap (Phases 1–3). The site is pre-launch, so later phases are labelled "Next" and "Later" and
// never presented as available.
import { BRAND_COLORS } from "@brand";
import { Body, Card, FlowSection, Kicker, Title, cx, type T } from "./ui";

/** Messages stored as { key: text } maps, in their written order. */
function list(t: T, key: string): string[] {
  return Object.values(t.raw(key as "features") as Record<string, string>);
}

export function Manifesto({ t }: { t: T }) {
  return (
    <FlowSection id="manifesto">
      <div className="mx-auto max-w-4xl text-center">
        <h2
          id="manifesto-title"
          className="text-balance text-[clamp(2.2rem,5.5vw,4.75rem)] font-bold leading-[1.04] tracking-tight"
        >
          {t("manifesto.title")}
        </h2>
        <p className="mx-auto mt-6 max-w-[52ch] text-pretty text-[clamp(1.05rem,1.5vw,1.3rem)] leading-relaxed text-muted">
          {t("manifesto.body")}
        </p>
        <ul className="mt-10 flex flex-wrap justify-center gap-x-10 gap-y-3">
          {list(t, "manifesto.taglines").map((line) => (
            <li
              key={line}
              className="bg-brand-gradient bg-clip-text text-xl font-bold text-transparent md:text-2xl"
            >
              {line}
            </li>
          ))}
        </ul>
      </div>
    </FlowSection>
  );
}

const FEATURE_ICONS: Record<string, string> = {
  statuses: "M4 6h2M4 12h2M4 18h2M9 6h11M9 12h11M9 18h11",
  polling: "M12 7v5l3 2M20.5 13a8.5 8.5 0 1 1-2.6-7.1M20 4v4h-4",
  alerts: "M6 16v-5a6 6 0 1 1 12 0v5l2 2H4l2-2ZM10 21h4",
  analytics: "M4 20V11M10 20V5M16 20v-6M3 20h18",
  map: "M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18ZM3.5 9h17M3.5 15h17M12 3c-3 3-3 15 0 18M12 3c3 3 3 15 0 18",
  clients: "M3 21V9l9-5 9 5v12M8 21v-6h8v6M3 21h18",
  carriers: "M4 8h13l-3-3M20 16H7l3 3",
  security: "M12 3l8 3v6c0 5-3.5 8-8 9-4.5-1-8-4-8-9V6l8-3ZM9 12l2 2 4-4",
};

function Icon({ d }: { d: string }) {
  return (
    <svg
      viewBox="0 0 24 24"
      className="h-5 w-5"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.7"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden
    >
      <path d={d} />
    </svg>
  );
}

export function Features({ t }: { t: T }) {
  return (
    <FlowSection id="features">
      <Kicker>{t("features.kicker")}</Kicker>
      <Title id="features-title">{t("features.title")}</Title>
      <ul className="mt-12 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {Object.keys(FEATURE_ICONS).map((key) => (
          <li key={key}>
            <Card className="h-full !p-5">
              <span className="mb-4 inline-flex h-10 w-10 items-center justify-center rounded-xl border border-circuit/25 bg-circuit/10 text-circuit">
                <Icon d={FEATURE_ICONS[key]} />
              </span>
              <h3 className="font-semibold">
                {t(`features.items.${key}.title` as "features.items.map.title")}
              </h3>
              <p className="mt-2 text-sm leading-relaxed text-muted">
                {t(`features.items.${key}.body` as "features.items.map.body")}
              </p>
            </Card>
          </li>
        ))}
      </ul>
    </FlowSection>
  );
}

const AUDIENCE = ["sellers", "teams", "enterprise", "warehouses", "developers"];

export function Audience({ t }: { t: T }) {
  return (
    <FlowSection id="audience">
      <div className="grid gap-10 lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)] lg:items-center">
        <div>
          <Kicker>{t("audience.kicker")}</Kicker>
          <Title id="audience-title">{t("audience.title")}</Title>
        </div>
        <ul className="divide-y divide-line overflow-hidden rounded-2xl border border-line bg-panel backdrop-blur-md">
          {AUDIENCE.map((key, i) => (
            <li key={key} className="flex items-baseline gap-4 px-5 py-4">
              <span className="w-6 shrink-0 font-mono text-xs text-circuit">
                {String(i + 1).padStart(2, "0")}
              </span>
              <span className="min-w-0">
                <span className="block font-semibold">
                  {t(
                    `audience.items.${key}.title` as "audience.items.sellers.title",
                  )}
                </span>
                <span className="mt-0.5 block text-sm text-muted">
                  {t(
                    `audience.items.${key}.body` as "audience.items.sellers.body",
                  )}
                </span>
              </span>
            </li>
          ))}
        </ul>
      </div>
    </FlowSection>
  );
}

const PHASES = ["launch", "next", "later"] as const;

export function Roadmap({ t }: { t: T }) {
  return (
    <FlowSection id="roadmap">
      <Kicker>{t("roadmap.kicker")}</Kicker>
      <Title id="roadmap-title">{t("roadmap.title")}</Title>
      <Body>{t("roadmap.body")}</Body>
      <div className="relative mt-12">
        {/* A rail joining the three phases, in the logo's language. */}
        <svg
          aria-hidden
          className="absolute left-0 top-5 hidden h-3 w-full lg:block"
          preserveAspectRatio="none"
          viewBox="0 0 100 2"
        >
          <defs>
            <linearGradient id="roadmap-rail" x1="0" x2="1">
              {BRAND_COLORS.gradient.map((color, i) => (
                <stop key={color} offset={[0, 0.55, 1][i]} stopColor={color} />
              ))}
            </linearGradient>
          </defs>
          <line
            x1="2"
            y1="1"
            x2="98"
            y2="1"
            stroke="url(#roadmap-rail)"
            strokeWidth="2"
            strokeLinecap="round"
            opacity="0.5"
            vectorEffect="non-scaling-stroke"
          />
        </svg>
        <ol className="grid gap-6 lg:grid-cols-3">
          {PHASES.map((phase, i) => (
            <li key={phase} className="relative">
              <span
                className={cx(
                  "relative z-10 mb-5 flex h-10 w-10 items-center justify-center rounded-full border-[5px] bg-ink",
                  i === 0 ? "border-circuit" : "border-white/20",
                )}
                aria-hidden
              />
              <Card className="!p-6">
                <div className="mb-4 flex items-center justify-between gap-3">
                  <h3 className="text-lg font-bold">
                    {t(`roadmap.phases.${phase}.label`)}
                  </h3>
                  <span
                    className={cx(
                      "rounded-full border px-2.5 py-0.5 font-mono text-[11px] uppercase tracking-wider",
                      i === 0
                        ? "border-circuit/40 text-circuit"
                        : "border-line text-muted",
                    )}
                  >
                    {t(`roadmap.phases.${phase}.tag`)}
                  </span>
                </div>
                <ul className="space-y-2.5 text-sm">
                  {list(t, `roadmap.phases.${phase}.items`).map((item) => (
                    <li key={item} className="flex gap-2.5">
                      <span
                        className={cx(
                          "mt-[0.45rem] h-1.5 w-1.5 shrink-0 rounded-full",
                          i === 0 ? "bg-circuit" : "bg-white/30",
                        )}
                      />
                      <span className={i === 0 ? "text-fog" : "text-muted"}>
                        {item}
                      </span>
                    </li>
                  ))}
                </ul>
              </Card>
            </li>
          ))}
        </ol>
      </div>
    </FlowSection>
  );
}
