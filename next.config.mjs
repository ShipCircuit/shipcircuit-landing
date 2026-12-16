import createNextIntlPlugin from "next-intl/plugin";

const withNextIntl = createNextIntlPlugin("./src/i18n/request.ts");

/** @type {import('next').NextConfig} */
export default withNextIntl({
  reactStrictMode: true,
  // A running `next dev` survives a `next build` next to it: they do not share .next.
  distDir: process.env.NODE_ENV === "development" ? ".next-dev" : ".next",
  // Plain HTML, CSS and JS in out/: any static host serves it, and the text is in the page source
  // without JavaScript.
  output: "export",
  trailingSlash: true,
  images: { unoptimized: true },
});
