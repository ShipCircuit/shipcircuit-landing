// Scenes 3–5: smart tracking, alerts, analytics.
import {
  Body,
  Card,
  ExampleTag,
  Kicker,
  Scene,
  Title,
  cx,
  vars,
  type T,
} from "./ui";

const cardPlacement =
  "absolute bottom-0 left-0 w-[min(22rem,100cqw)] lg:bottom-[6cqh] lg:left-[2cqw]";

// [message key, --p at which the event happens, dot colour]. The globe moves the parcel on the same
// thresholds (src/stage/motion.ts TRACKING_STEPS).
const EVENTS: [string, number, string][] = [
  ["e1", 0.04, "bg-fog"],
  ["e2", 0.15, "bg-circuit"],
  ["e3", 0.5, "bg-circuit"],
  ["e4", 0.62, "bg-circuit"],
  ["e5", 0.72, "bg-circuit"],
  ["e6", 0.92, "bg-teal"],
];

// [message key, shown from, shown until]: check cadence tightens as the parcel nears.
const CADENCE: [string, number, number][] = [
  ["daily", -1, 0.5],
  ["twiceDaily", 0.5, 0.72],
  ["often", 0.72, 2],
];

export function Tracking({ t }: { t: T }) {
  return (
    <Scene
      id="tracking"
      copy={
        <>
          <Kicker>{t("tracking.kicker")}</Kicker>
          <Title id="tracking-title">{t("tracking.title")}</Title>
          <Body>{t("tracking.body")}</Body>
        </>
      }
    >
      <Card className={cardPlacement}>
        <div className="mb-3 flex items-center justify-between gap-3">
          <span className="font-medium">{t("tracking.card.route")}</span>
          <ExampleTag t={t} />
        </div>
        <ol className="space-y-2 text-sm">
          {EVENTS.map(([key, at, dot]) => (
            <li
              key={key}
              className="step flex items-center gap-2.5"
              style={vars({ "--at": at })}
            >
              <span className="relative h-2 w-2 shrink-0 rounded-full border border-white/25">
                <span
                  className={cx(
                    "step-dot absolute -inset-px rounded-full",
                    dot,
                  )}
                />
              </span>
              {t(`tracking.card.${key}` as "tracking.card.e1")}
            </li>
          ))}
        </ol>
        <div className="mt-3 flex items-center justify-between gap-3 border-t border-line pt-3 text-xs">
          <span className="text-muted">{t("tracking.card.cadenceLabel")}</span>
          <span className="relative grid font-mono text-circuit">
            {CADENCE.map(([key, from, to]) => (
              <span
                key={key}
                className="window col-start-1 row-start-1 text-right"
                style={vars({ "--from": from, "--to": to })}
              >
                {t(`tracking.card.${key}` as "tracking.card.daily")}
              </span>
            ))}
          </span>
        </div>
      </Card>
    </Scene>
  );
}

export function Alerts({ t }: { t: T }) {
  const steps: [string, string, number][] = [
    ["alerts.rule.when", "alerts.rule.subject", 0.12],
    ["alerts.rule.verb", "alerts.rule.event", 0.3],
    ["alerts.rule.then", "alerts.rule.channel", 0.48],
  ];
  return (
    <Scene
      id="alerts"
      copy={
        <>
          <Kicker>{t("alerts.kicker")}</Kicker>
          <Title id="alerts-title">{t("alerts.title")}</Title>
          <Body>{t("alerts.body")}</Body>
        </>
      }
    >
      <div className={cx(cardPlacement, "space-y-3")}>
        <Card>
          <p className="mb-3 font-mono text-[11px] uppercase tracking-wider text-muted">
            {t("alerts.rule.label")}
          </p>
          <div className="space-y-2.5 text-sm">
            {steps.map(([label, value, at], i) => (
              <div
                key={label}
                className="reveal flex flex-wrap items-center gap-2"
                style={vars({ "--at": at })}
              >
                <span className="w-12 text-muted">
                  {t(label as "alerts.rule.when")}
                </span>
                <span
                  className={cx(
                    "rounded-lg border px-2.5 py-1",
                    i === 1
                      ? "border-amber/40 bg-amber/10 text-amber"
                      : "border-line bg-white/5",
                  )}
                >
                  {t(value as "alerts.rule.subject")}
                </span>
              </div>
            ))}
          </div>
        </Card>
        <Card
          className="reveal flex items-center gap-3 !py-3 text-sm"
          style={vars({ "--at": 0.7 })}
        >
          <span className="h-2 w-2 shrink-0 rounded-full bg-amber shadow-[0_0_12px_theme(colors.amber)]" />
          {t("alerts.sent")}
        </Card>
      </div>
    </Scene>
  );
}

// [carrier letter, average days]: example data.
const TRANSIT: [string, number][] = [
  ["A", 3.1],
  ["B", 4.4],
  ["C", 5.2],
  ["D", 6.8],
];
const KPIS: [string, string][] = [
  ["onTime", "92%"],
  ["transit", "4.3 d"],
  ["delayed", "6%"],
];

export function Analytics({ t }: { t: T }) {
  return (
    <Scene
      id="analytics"
      copy={
        <>
          <Kicker>{t("analytics.kicker")}</Kicker>
          <Title id="analytics-title">{t("analytics.title")}</Title>
          <Body>{t("analytics.body")}</Body>
        </>
      }
    >
      <div className="absolute bottom-0 right-0 w-[min(24rem,100cqw)] space-y-3 lg:bottom-[6cqh]">
        <div className="grid grid-cols-3 gap-2">
          {KPIS.map(([key, value], i) => (
            <Card
              key={key}
              className="reveal !p-3"
              style={vars({ "--at": 0.45 + i * 0.06 })}
            >
              <p className="text-[11px] text-muted">
                {t(`analytics.kpi.${key}` as "analytics.kpi.onTime")}
              </p>
              <p className="mt-1 text-lg font-semibold tabular-nums">{value}</p>
            </Card>
          ))}
        </div>
        <Card className="reveal" style={vars({ "--at": 0.3 })}>
          <div className="mb-3 flex items-center justify-between gap-3 text-sm">
            <span className="font-medium">{t("analytics.chartTitle")}</span>
            <ExampleTag t={t} />
          </div>
          <ul className="space-y-2">
            {TRANSIT.map(([letter, days]) => (
              <li
                key={letter}
                className="grid grid-cols-[5.5rem_1fr_auto] items-center gap-2 text-xs"
              >
                <span className="text-muted">
                  {t("analytics.carrier", { letter })}
                </span>
                <span className="h-2 overflow-hidden rounded-full bg-white/5">
                  <span
                    className={cx(
                      "bar-grow block h-full rounded-full",
                      days > 6 ? "bg-amber" : "bg-circuit",
                    )}
                    style={vars({
                      "--w": `${(days / 7) * 100}%`,
                      "--at": 0.35,
                    })}
                  />
                </span>
                <span className="tabular-nums">
                  {t("analytics.days", { value: days })}
                </span>
              </li>
            ))}
          </ul>
        </Card>
      </div>
    </Scene>
  );
}
