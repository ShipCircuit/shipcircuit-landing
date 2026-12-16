// Scroll position → where the story is. Pure: the same scroll position always gives the same state, so
// fast scrolling, scrolling back and deep links (#alerts) need no special handling.

export type SectionBox = {
  /** Document offset of the section's top edge, in CSS px. */
  top: number;
  height: number;
};

export type TimelineState = {
  /** The section whose top has passed the top of the viewport (0 above the first one). */
  index: number;
  /**
   * 0 while section `index` is pinned, rising to 1 as it scrolls away and the next section arrives.
   * Keyframes and visual slots blend from `index` to `index + 1` by this amount.
   */
  blend: number;
  /** Per section: 0 → 1 over its pinned part; 0 before it, 1 after it. */
  progress: number[];
};

export function clamp01(value: number): number {
  return value < 0 ? 0 : value > 1 ? 1 : value;
}

export function smoothstep(edge0: number, edge1: number, x: number): number {
  const t = clamp01((x - edge0) / (edge1 - edge0));
  return t * t * (3 - 2 * t);
}

export function timelineAt(
  scrollY: number,
  viewport: number,
  boxes: readonly SectionBox[],
): TimelineState {
  let index = 0;
  for (let i = 0; i < boxes.length; i++) {
    if (scrollY >= boxes[i].top) index = i;
  }
  const progress = boxes.map((box) => {
    const pinned = Math.max(box.height - viewport, 1);
    return clamp01((scrollY - box.top) / pinned);
  });
  const box = boxes[index];
  let blend = 0;
  if (box && index < boxes.length - 1) {
    const pinnedShare = Math.max(box.height - viewport, 0) / box.height;
    blend = smoothstep(pinnedShare, 1, (scrollY - box.top) / box.height);
  }
  return { index, blend, progress };
}

/** How much each scene is on screen: 1 for the current one, shared with the next during a blend. */
export function sceneWeights(state: TimelineState, count: number): number[] {
  const weights = new Array<number>(count).fill(0);
  weights[state.index] = 1 - state.blend;
  if (state.index + 1 < count) weights[state.index + 1] = state.blend;
  return weights;
}
