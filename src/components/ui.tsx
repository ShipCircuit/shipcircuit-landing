import type { CSSProperties, ReactNode } from "react";
import type { getTranslations } from "next-intl/server";
import { SCENES, type SceneDef, type SceneId } from "@/content/scenes";

/** The translator handed from the page to its (synchronous) sections. */
export type T = Awaited<ReturnType<typeof getTranslations>>;

export function cx(...names: (string | false | null | undefined)[]): string {
  return names.filter(Boolean).join(" ");
}

export function sceneDef(id: SceneId): SceneDef {
  const def = SCENES.find((s) => s.id === id);
  if (!def) throw new Error(`Unknown scene ${id}`);
  return def;
}

/** Inline custom properties (--p helpers read them). */
export function vars(values: Record<string, string | number>): CSSProperties {
  return values as CSSProperties;
}

export function Scene({
  id,
  layout = "split",
  copy,
  children,
}: {
  id: SceneId;
  layout?: "split" | "stack";
  copy: ReactNode;
  children?: ReactNode;
}) {
  const def = sceneDef(id);
  const hero = id === "hero";
  return (
    <section
      id={id}
      data-scene={id}
      className="scene"
      aria-labelledby={`${id}-title`}
      style={vars({
        "--len": def.len,
        "--zoom": def.key.zoom,
        "--dy": def.key.dy ?? 0,
      })}
    >
      <div className="frame" data-layout={layout}>
        <div
          className={cx(
            "relative z-10 flex flex-col",
            layout === "stack" ? "w-full items-center" : "items-start",
          )}
        >
          {copy}
        </div>
        <div className="slot" data-slot>
          {/* A static export has no image optimiser; these SVGs are already final. */}
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            className="poster"
            src={`/posters/${id}.svg`}
            alt=""
            data-hero={hero || undefined}
            loading={hero ? "eager" : "lazy"}
            fetchPriority={hero ? "high" : "auto"}
            decoding="async"
          />
          {children}
        </div>
      </div>
    </section>
  );
}

export function Kicker({ children }: { children: ReactNode }) {
  return (
    <p className="mb-4 font-mono text-xs uppercase tracking-[0.18em] text-circuit">
      {children}
    </p>
  );
}

export function Title({
  id,
  as: Tag = "h2",
  children,
}: {
  id: string;
  as?: "h1" | "h2";
  children: ReactNode;
}) {
  return (
    <Tag
      id={id}
      className={cx(
        "max-w-[18ch] text-balance font-semibold leading-[1.05] tracking-tight",
        Tag === "h1"
          ? "text-[clamp(2.1rem,4.8vw,4.25rem)]"
          : "text-[clamp(2rem,4.2vw,3.75rem)]",
      )}
    >
      {children}
    </Tag>
  );
}

export function Body({ children }: { children: ReactNode }) {
  return (
    <p className="mt-5 max-w-[46ch] text-pretty text-[clamp(1rem,1.3vw,1.2rem)] leading-relaxed text-muted">
      {children}
    </p>
  );
}

/** A content section that scrolls normally over the dimmed globe (SceneDef.flow). */
export function FlowSection({
  id,
  children,
}: {
  id: SceneId;
  children: ReactNode;
}) {
  return (
    <section
      id={id}
      data-scene={id}
      data-flow=""
      className="scene"
      aria-labelledby={`${id}-title`}
    >
      <div className="relative z-10 mx-auto max-w-6xl px-[clamp(1.25rem,5vw,4rem)] py-[clamp(5rem,14svh,9rem)]">
        {children}
      </div>
    </section>
  );
}

export function Card({
  className,
  style,
  children,
}: {
  className?: string;
  style?: CSSProperties;
  children: ReactNode;
}) {
  return (
    <div
      className={cx(
        "rounded-2xl border border-line bg-panel p-4 text-left shadow-2xl shadow-black/40 backdrop-blur-md",
        className,
      )}
      style={style}
    >
      {children}
    </div>
  );
}

export function ExampleTag({ t }: { t: T }) {
  return (
    <span className="rounded-full border border-line px-2 py-0.5 font-mono text-[10px] uppercase tracking-wider text-muted">
      {t("example")}
    </span>
  );
}

/** The site is pre-launch: this badge stands where a sign-up button would. */
export function ComingSoon({ t, size = "md" }: { t: T; size?: "sm" | "md" }) {
  return (
    <span
      className={cx(
        "inline-flex items-center gap-2 whitespace-nowrap rounded-full border border-circuit/30 bg-circuit/10 font-semibold text-circuit",
        size === "md" ? "min-h-11 px-5 text-sm" : "min-h-9 px-4 text-xs",
      )}
    >
      <span className="relative flex h-2 w-2">
        <span className="absolute inset-0 animate-ping rounded-full bg-circuit opacity-60 motion-reduce:animate-none" />
        <span className="relative h-2 w-2 rounded-full bg-circuit" />
      </span>
      {t("comingSoon")}
    </span>
  );
}

export function ButtonLink({
  href,
  variant = "primary",
  children,
}: {
  href: string;
  variant?: "primary" | "ghost";
  children: ReactNode;
}) {
  return (
    <a
      href={href}
      className={cx(
        "inline-flex min-h-11 items-center justify-center whitespace-nowrap rounded-full px-6 text-sm font-medium transition-colors focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-circuit",
        variant === "primary"
          ? "bg-fog text-ink hover:bg-white"
          : "border border-line text-fog hover:border-fog/40",
      )}
    >
      {children}
    </a>
  );
}
