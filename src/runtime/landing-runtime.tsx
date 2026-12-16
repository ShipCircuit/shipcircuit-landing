"use client";

// Drives the scroll story on the lite and full tiers: writes each section's --p, loads the WebGL stage
// and feeds it the timeline every frame. On the static tier it does nothing (the CSS shows final
// states). Slow frames or a lost WebGL context drop the page to the static tier.
import { useEffect, useRef } from "react";
import type { GlobeData } from "@/content/globe-data";
import type { GlobeStage, Rect } from "@/stage/stage";
import { timelineAt, type SectionBox } from "./timeline";

const SLOW_FRAME_MS = 50; // under ~20 fps
const WARMUP_FRAMES = 60; // shader compilation and first uploads
const SAMPLE_FRAMES = 90;

function relativeTo(el: Element, frame: DOMRect): Rect {
  const r = el.getBoundingClientRect();
  return {
    x: r.left - frame.left,
    y: r.top - frame.top,
    width: r.width,
    height: r.height,
  };
}

/** HTML labels for the stops of the zoomed-in shipments (texts from the messages, via the page). */
export type PlaceLabel = {
  id: string;
  role: string;
  roleText: string;
  text: string;
};

export function LandingRuntime({
  data,
  labels,
}: {
  data: GlobeData;
  labels: PlaceLabel[];
}) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const placesRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const root = document.documentElement;
    let tier = root.dataset.tier;
    if (tier !== "full" && tier !== "lite") return;
    const canvas = canvasRef.current;
    if (!canvas) return;

    const sections = Array.from(
      document.querySelectorAll<HTMLElement>("[data-scene]"),
    );
    const placeEls = new Map(
      Array.from(
        placesRef.current?.querySelectorAll<HTMLElement>("[data-place]") ?? [],
      ).map((el) => [el.dataset.place!, el]),
    );
    const lastP = sections.map(() => -1);
    let boxes: SectionBox[] = [];
    let slots: Rect[] = [];
    let sources: Rect[] = [];
    let frameHeight = innerHeight;
    let stage: GlobeStage | null = null;
    let disposed = false;
    let raf = 0;

    const measure = () => {
      boxes = sections.map((s) => {
        const r = s.getBoundingClientRect();
        return { top: r.top + scrollY, height: r.height };
      });
      slots = sections.map((s) => {
        // Content sections scroll normally; the globe sits behind them, centred in the viewport.
        if (s.dataset.flow !== undefined) {
          return { x: 0, y: 0, width: innerWidth, height: innerHeight };
        }
        const frame = s.querySelector(".frame")!.getBoundingClientRect();
        return relativeTo(s.querySelector("[data-slot]")!, frame);
      });
      const intake = sections.find((s) => s.dataset.scene === "intake");
      if (intake) {
        const frame = intake.querySelector(".frame")!.getBoundingClientRect();
        sources = Array.from(intake.querySelectorAll("[data-source]")).map(
          (el) => relativeTo(el, frame),
        );
      }
      frameHeight =
        sections[0]?.querySelector<HTMLElement>(".frame")?.offsetHeight ??
        innerHeight;
      stage?.layout(innerWidth, innerHeight, slots, sources);
    };

    const toStatic = () => {
      if (disposed) return;
      const { index } = timelineAt(scrollY, frameHeight, boxes);
      stop();
      sections.forEach((s) => s.style.removeProperty("--p"));
      delete root.dataset.canvas;
      root.dataset.tier = "static";
      sections[index]?.scrollIntoView();
    };

    // Frame-time watchdog: full → sharper-but-slower is dropped first, then the canvas altogether.
    let frames = 0;
    let sampleStart = 0;
    const watch = (now: number) => {
      if (!stage) return;
      frames++;
      if (frames === WARMUP_FRAMES) sampleStart = now;
      if (frames === WARMUP_FRAMES + SAMPLE_FRAMES) {
        const average = (now - sampleStart) / SAMPLE_FRAMES;
        if (average > SLOW_FRAME_MS) {
          if (tier === "full") {
            tier = "lite";
            root.dataset.tier = "lite";
            stage.degrade();
            frames = 0;
          } else {
            toStatic();
          }
        }
      }
    };

    const tick = (now: number) => {
      raf = requestAnimationFrame(tick);
      const state = timelineAt(scrollY, frameHeight, boxes);
      state.progress.forEach((value, i) => {
        const p = Math.round(value * 1000) / 1000;
        if (p !== lastP[i]) {
          lastP[i] = p;
          sections[i].style.setProperty("--p", String(p));
        }
      });
      if (stage) {
        stage.render(state, now);
        for (const place of stage.places) {
          const el = placeEls.get(place.id);
          if (!el) continue;
          el.style.opacity = place.alpha.toFixed(3);
          if (place.alpha > 0) {
            el.style.transform = `translate3d(${place.x.toFixed(1)}px, ${place.y.toFixed(1)}px, 0)`;
          }
        }
        watch(now);
      }
    };

    // A hidden tab pauses requestAnimationFrame; restart the sample so the pause is not counted.
    const onVisibility = () => {
      if (document.visibilityState === "visible" && frames >= WARMUP_FRAMES)
        frames = 0;
    };

    let pending = 0;
    const onResize = () => {
      cancelAnimationFrame(pending);
      pending = requestAnimationFrame(measure);
    };
    const observer = new ResizeObserver(onResize);
    observer.observe(document.body);
    addEventListener("resize", onResize);
    document.addEventListener("visibilitychange", onVisibility);
    measure();
    void document.fonts?.ready.then(() => !disposed && measure());
    raf = requestAnimationFrame(tick);

    import("@/stage/stage")
      .then(({ GlobeStage }) => {
        if (disposed) return;
        stage = new GlobeStage(
          canvas,
          data,
          tier as "full" | "lite",
          () => {
            root.dataset.canvas = "ready";
          },
          toStatic,
        );
        measure();
      })
      .catch(toStatic);

    function stop() {
      disposed = true;
      cancelAnimationFrame(raf);
      cancelAnimationFrame(pending);
      observer.disconnect();
      removeEventListener("resize", onResize);
      document.removeEventListener("visibilitychange", onVisibility);
      stage?.dispose();
      stage = null;
    }
    return stop;
  }, [data]);

  return (
    <>
      <canvas ref={canvasRef} className="stage" aria-hidden />
      <div ref={placesRef} className="places" aria-hidden>
        {labels.map((label) => (
          <span
            key={label.id}
            data-place={label.id}
            data-role={label.role}
            className="place"
          >
            <span className="place-pill">
              <span className="place-role">{label.roleText}</span>
              {label.text}
            </span>
          </span>
        ))}
      </div>
    </>
  );
}
