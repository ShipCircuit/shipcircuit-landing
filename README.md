# ShipCircuit landing page

The pre-launch ("coming soon") site for ShipCircuit: tracking, alerts and analytics for every carrier, in one place.

It is a scroll story over a live WebGL globe:

- the product's steps on a circuit board;
- carrier statuses folding into one timeline;
- shipments followed from New Jersey to Canada and to Mexico;
- alerts, analytics and warehouse clients;
- features, who it is for and the roadmap.

## Stack

- Next.js 15, exported as static files (`out/`).
- three.js for the globe, with no other 3D or scroll libraries.
- Tailwind CSS.
- next-intl. All text lives in `messages/en.json`.

The brand (name, logo files, colours) lives in `brand/`.

## Run

Needs Node 20 or later and pnpm 9.

```sh
pnpm install
pnpm dev     # http://localhost:3002
pnpm build   # static site in out/
```

Checks: `pnpm lint`, `pnpm type:check`, `pnpm test`, `pnpm format:check`.

## Deploy (Vercel)

Import the repository in Vercel. The framework preset is Next.js, with the default build command and no environment variables. Vercel detects the static export (`output: "export"`) and serves it.

## How it works

- **Scroll.** Sections pin with CSS `position: sticky`. A small runtime turns the scroll position into a timeline and writes each section's progress to `--p`. The HTML animates from `--p`; the globe (`src/stage/`) follows the same timeline.
- **Tiers.** A script in the page head picks a tier before first paint:
  - `full`: everything.
  - `lite`: phones and modest devices.
  - `static`: reduced motion, Save-Data, slow connections or no WebGL, and also no JavaScript. Sections are not pinned there, and each scene shows an SVG poster made at build time (`/posters/<scene>.svg`).
- **Globe data.**
  - Land is drawn from bitmaps in `src/globe/land-mask.ts`: 1° for the world and 0.25° for North America. `pnpm land-mask` regenerates them from `scripts/earth-water.jpg`, a NASA water mask (public domain).
  - Routes are drawn like circuit traces.

## License

© ShipCircuit, all rights reserved.

The repository is public for reference only. No open-source licence is granted.
