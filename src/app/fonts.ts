// Downloaded at build time and served from the site itself: no request to a font service at run time.
// Plus Jakarta Sans is the wordmark's typeface (brand/src/colors.ts BRAND_FONT).
import { Geist_Mono, Plus_Jakarta_Sans } from "next/font/google";

export const sans = Plus_Jakarta_Sans({
  subsets: ["latin", "latin-ext"],
  variable: "--font-sans",
});
export const mono = Geist_Mono({ subsets: ["latin"], variable: "--font-mono" });
