// Scenes 0–2: hero, one status language, adding shipments.
import {
  STATUS_TONE,
  TIMELINE_STATUSES,
  type TimelineStatus,
} from "@/content/statuses";
import { Circuit } from "./circuit";
import {
  Body,
  ButtonLink,
  Card,
  ComingSoon,
  Kicker,
  Scene,
  Title,
  vars,
  type T,
} from "./ui";

// Two layers: the product as a circuit on top, the world of shipments as a horizon below (the stage).
export function Hero({ t }: { t: T }) {
  return (
    <Scene
      id="hero"
      layout="stack"
      copy={
        <>
          <Title id="hero-title" as="h1">
            {t("hero.title")}
          </Title>
          <Body>{t("hero.lead")}</Body>
          <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
            <ComingSoon t={t} />
            <ButtonLink href="#manifesto" variant="ghost">
              {t("hero.secondary")}
            </ButtonLink>
          </div>
          <div className="mt-[clamp(1rem,4svh,2.5rem)] w-full">
            <Circuit t={t} />
          </div>
        </>
      }
    />
  );
}

// The common statuses a parcel passes through.
const TIMELINE: readonly TimelineStatus[] = TIMELINE_STATUSES;
const ROW_Y = [20, 35, 50, 65, 80];

const TONE_COLOR: Record<string, string> = {
  info: "bg-fog/70",
  progress: "bg-circuit",
  success: "bg-teal",
};

// Carrier wording: [message key, common status, scattered x, y (% of the slot), tilt (deg)].
const RAW: [string, TimelineStatus, number, number, number][] = [
  ["r1", "info_received", 26, 12, -8],
  ["r2", "in_transit", 74, 18, 6],
  ["r3", "in_transit", 18, 40, 4],
  ["r4", "in_transit", 82, 44, -5],
  ["r5", "in_customs", 30, 62, 7],
  ["r6", "out_for_delivery", 72, 70, -7],
  ["r7", "delivered", 20, 86, -4],
  ["r8", "delivered", 54, 92, 5],
  ["r9", "delivered", 84, 88, 8],
];

export function Statuses({ t }: { t: T }) {
  return (
    <Scene
      id="statuses"
      copy={
        <>
          <Kicker>{t("statuses.kicker")}</Kicker>
          <Title id="statuses-title">{t("statuses.title")}</Title>
          <Body>{t("statuses.body")}</Body>
        </>
      }
    >
      <div aria-hidden className="absolute inset-0">
        {RAW.map(([key, status, x, y, r]) => (
          <span
            key={key}
            className="chip-raw rounded-md border border-line bg-panel px-2.5 py-1 font-mono text-[11px] text-muted md:text-xs"
            style={vars({
              "--x0": x,
              "--y0": y,
              "--r0": r,
              "--x1": 50,
              "--y1": ROW_Y[TIMELINE.indexOf(status)],
            })}
          >
            {t(`statuses.raw.${key}` as "statuses.raw.r1")}
          </span>
        ))}
      </div>
      <ol aria-label={t("statuses.timelineLabel")} className="absolute inset-0">
        {TIMELINE.map((status, i) => (
          <li
            key={status}
            className="reveal absolute left-1/2 flex -translate-x-1/2 -translate-y-1/2 items-center gap-2.5 whitespace-nowrap rounded-full border border-white/15 bg-ink/80 px-4 py-2 text-sm font-medium backdrop-blur"
            style={vars({ top: `${ROW_Y[i]}%`, "--at": 0.42 + i * 0.07 })}
          >
            <span
              className={`h-2 w-2 rounded-full ${TONE_COLOR[STATUS_TONE[status]] ?? "bg-fog"}`}
            />
            {t(`status.${status}` as "status.in_transit")}
          </li>
        ))}
      </ol>
    </Scene>
  );
}

const SOURCES = ["paste", "file", "api"] as const;

function SourceIcon({ kind }: { kind: (typeof SOURCES)[number] }) {
  const paths = {
    paste:
      "M9 5h6M9 3h6a1 1 0 0 1 1 1v1H8V4a1 1 0 0 1 1-1Zm-3 2h12v16H6zM9 11h6M9 15h4",
    file: "M7 3h7l4 4v14H7zM14 3v4h4M9.5 12l5 5M14.5 12l-5 5",
    api: "M8 8l-4 4 4 4M16 8l4 4-4 4M13.5 6l-3 12",
  };
  return (
    <svg
      viewBox="0 0 24 24"
      className="h-4 w-4"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.6"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden
    >
      <path d={paths[kind]} />
    </svg>
  );
}

export function Intake({ t }: { t: T }) {
  return (
    <Scene
      id="intake"
      copy={
        <>
          <Kicker>{t("intake.kicker")}</Kicker>
          <Title id="intake-title">{t("intake.title")}</Title>
          <Body>{t("intake.body")}</Body>
          <ul className="mt-8 flex flex-wrap gap-3">
            {SOURCES.map((kind) => (
              <li key={kind}>
                <Card className="flex items-center gap-2 !rounded-full !px-4 !py-2 text-sm">
                  <span data-source={kind} className="text-circuit">
                    <SourceIcon kind={kind} />
                  </span>
                  {t(`intake.sources.${kind}`)}
                </Card>
              </li>
            ))}
          </ul>
        </>
      }
    />
  );
}
