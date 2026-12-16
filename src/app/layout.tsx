import type { Metadata, Viewport } from "next";
import type { ReactNode } from "react";
import { getTranslations } from "next-intl/server";
// Icons come from brand/assets, the only copy of the logo files.
import faviconIco from "@brand/assets/favicon.ico";
import appleIcon from "@brand/assets/png/app-icon-180.png";
import faviconSvg from "@brand/assets/svg/favicon.svg";
import { LOCALE } from "@/i18n/request";
import { TIER_SCRIPT } from "@/runtime/tier";
import { mono, sans } from "./fonts";
import "./globals.css";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("meta");
  return {
    title: t("title"),
    description: t("description"),
    icons: {
      icon: [
        { url: faviconIco.src, sizes: "32x32" },
        { url: faviconSvg.src, type: "image/svg+xml" },
      ],
      apple: appleIcon.src,
    },
  };
}

export const viewport: Viewport = {
  themeColor: "#051222",
  colorScheme: "dark",
};

// data-tier="static" is the no-JS page; the head script upgrades it before first paint, so the
// attribute differs from the server HTML on purpose (suppressHydrationWarning).
export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html
      lang={LOCALE}
      data-tier="static"
      className={`${sans.variable} ${mono.variable}`}
      suppressHydrationWarning
    >
      <head>
        <script dangerouslySetInnerHTML={{ __html: TIER_SCRIPT }} />
      </head>
      <body>{children}</body>
    </html>
  );
}
