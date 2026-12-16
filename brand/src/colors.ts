// Brand colours, read from the official logo SVGs (assets/).
export const BRAND_COLORS = {
  /** The symbol's gradient, top-left to bottom-right. */
  gradient: ["#1764E8", "#00A8C6", "#00B79A"],
  navy: "#0A1D32",
  /** "Circuit" in the wordmark: on dark backgrounds and on light ones. */
  circuitOnDark: "#45D2DE",
  circuitOnLight: "#1764E8",
} as const;

/** The wordmark's typeface (Plus Jakarta Sans, weight 700; a free Google font). */
export const BRAND_FONT = { family: "Plus Jakarta Sans", weight: 700 } as const;
