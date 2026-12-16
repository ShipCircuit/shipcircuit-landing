// Scenes 6–8: warehouses and clients, developers, the closing "coming soon".
import {
  Body,
  Card,
  ComingSoon,
  ExampleTag,
  Kicker,
  Scene,
  Title,
  cx,
  vars,
  type T,
} from "./ui";

const CLIENTS: [string, string][] = [
  ["c1", "bg-circuit"],
  ["c2", "bg-violet"],
  ["c3", "bg-pink"],
];

// The race runs over --p 0.35 → 0.95; carrier B covers 72% of the lane in that time (see the stage).
const RACE: [string, number, string, string][] = [
  ["A", 1, "3.2", "bg-teal"],
  ["B", 0.72, "4.6", "bg-fog/40"],
];

export function Clients({ t }: { t: T }) {
  return (
    <Scene
      id="clients"
      copy={
        <>
          <Kicker>{t("clients.kicker")}</Kicker>
          <Title id="clients-title">{t("clients.title")}</Title>
          <Body>{t("clients.body")}</Body>
        </>
      }
    >
      <ul className="absolute left-0 top-0 flex flex-wrap gap-2 lg:left-[2cqw] lg:top-[4cqh]">
        {CLIENTS.map(([key, dot], i) => (
          <li
            key={key}
            className="reveal flex items-center gap-2 rounded-full border border-line bg-panel px-3 py-1.5 text-xs backdrop-blur"
            style={vars({ "--at": 0.05 + i * 0.06 })}
          >
            <span className={cx("h-2 w-2 rounded-full", dot)} />
            {t(`clients.clientNames.${key}` as "clients.clientNames.c1")}
          </li>
        ))}
      </ul>
      <Card
        className="reveal absolute bottom-0 left-0 w-[min(22rem,100cqw)] lg:bottom-[6cqh] lg:left-[2cqw]"
        style={vars({ "--at": 0.3 })}
      >
        <div className="mb-3 flex items-center justify-between gap-3 text-sm">
          <span className="font-medium">{t("clients.lane")}</span>
          <ExampleTag t={t} />
        </div>
        <ul className="space-y-2.5">
          {RACE.map(([letter, share, days, bar]) => (
            <li
              key={letter}
              className="grid grid-cols-[5.5rem_1fr_auto] items-center gap-2 text-xs"
            >
              <span className="text-muted">
                {t("analytics.carrier", { letter })}
              </span>
              <span className="h-2 overflow-hidden rounded-full bg-white/5">
                <span
                  className={cx("bar-grow block h-full rounded-full", bar)}
                  style={vars({
                    "--w": `${share * 100}%`,
                    "--at": 0.35,
                    "--span": 0.6,
                  })}
                />
              </span>
              <span
                className="reveal tabular-nums"
                style={vars({ "--at": 0.9, "--span": 0.05 })}
              >
                {t("analytics.days", { value: days })}
              </span>
            </li>
          ))}
        </ul>
        <p
          className="reveal mt-3 flex items-center gap-2 text-xs text-teal"
          style={vars({ "--at": 0.92, "--span": 0.05 })}
        >
          <span className="h-1.5 w-1.5 rounded-full bg-teal" />
          {t("clients.faster")}
        </p>
      </Card>
    </Scene>
  );
}

const CODE = `POST /v1/shipments
{ "items": [{ "trackingNumber": "1Z999AA10123456784" }] }

GET /v1/shipments/{id}
{ "status": "in_transit",
  "carrier": "ups",
  "expectedDelivery": "2027-01-14" }`;

export function Developers({ t }: { t: T }) {
  return (
    <Scene
      id="developers"
      copy={
        <>
          <Kicker>{t("developers.kicker")}</Kicker>
          <Title id="developers-title">{t("developers.title")}</Title>
          <Body>{t("developers.body")}</Body>
        </>
      }
    >
      <Card className="absolute left-1/2 top-1/2 w-[min(32rem,100cqw)] -translate-x-1/2 -translate-y-1/2 !p-0">
        <div className="flex items-center justify-between gap-3 border-b border-line px-4 py-2.5 text-xs text-muted">
          <span>{t("developers.codeLabel")}</span>
          <span className="flex gap-1.5" aria-hidden>
            <span className="h-2 w-2 rounded-full bg-white/15" />
            <span className="h-2 w-2 rounded-full bg-white/15" />
            <span className="h-2 w-2 rounded-full bg-white/15" />
          </span>
        </div>
        <pre className="overflow-x-auto p-4 font-mono text-[12px] leading-relaxed text-fog/90">
          <code>{CODE}</code>
        </pre>
      </Card>
    </Scene>
  );
}

export function Finale({ t }: { t: T }) {
  return (
    <Scene
      id="finale"
      layout="stack"
      copy={
        <>
          <Title id="finale-title">{t("finale.title")}</Title>
          <Body>{t("finale.body")}</Body>
          <div className="mt-8">
            <ComingSoon t={t} />
          </div>
        </>
      }
    />
  );
}
