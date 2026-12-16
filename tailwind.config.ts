import type { Config } from "tailwindcss";
import { BRAND_COLORS } from "./brand/src/colors";

const [blue, cyan, teal] = BRAND_COLORS.gradient;

// The landing page theme, on the brand's navy and gradient.
export default {
  content: ["./src/**/*.{ts,tsx}"],
  theme: {
    extend: {
      colors: {
        ink: "#051222",
        navy: BRAND_COLORS.navy,
        fog: "#e8eef6",
        muted: "#8c9db3",
        line: "rgb(255 255 255 / 0.09)",
        panel: "rgb(10 29 50 / 0.78)",
        circuit: BRAND_COLORS.circuitOnDark,
        blue,
        cyan,
        teal,
        amber: "#ffb547",
        violet: "#8b9dff",
        pink: "#f39ac0",
      },
      backgroundImage: {
        "brand-gradient": `linear-gradient(120deg, ${blue}, ${cyan} 55%, ${teal})`,
      },
      fontFamily: {
        sans: ["var(--font-sans)", "system-ui", "sans-serif"],
        mono: ["var(--font-mono)", "ui-monospace", "monospace"],
      },
    },
  },
} satisfies Config;
