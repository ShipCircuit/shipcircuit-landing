// Globe colours, shared by the live stage and the posters. They follow the brand (brand/): navy
// ground, the blue → cyan → teal gradient on routes and the dark-theme "Circuit" cyan for nodes. Page
// colours live in tailwind.config.ts.
import { BRAND_COLORS } from "@brand";

export const PALETTE = {
  body: "#081a2e",
  bodyLight: "#0f2c48",
  rim: "#1c5f86",
  halo: "#2aa7d6",
  dot: "#7fa6c4",
  stop: "#cfe6f5",
  circuit: BRAND_COLORS.circuitOnDark,
  hot: "#e9fbff",
  amber: "#ffb547",
  gradient: BRAND_COLORS.gradient,
  /** Example clients in the clients scene. */
  clients: [BRAND_COLORS.circuitOnDark, "#8b9dff", "#f39ac0"],
  /** Example carriers in the intake scene. */
  carriers: [BRAND_COLORS.circuitOnDark, "#4c8dff", "#00b79a", "#ffb547"],
} as const;
