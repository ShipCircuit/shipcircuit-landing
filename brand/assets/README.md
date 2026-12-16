# Brand assets

Official logo files. This folder is the only copy in the repository; the site imports them from here (`@brand/assets/...`).

| File                                                | What                                                                            |
| --------------------------------------------------- | ------------------------------------------------------------------------------- |
| `svg/logo-dark.svg`                                 | Logo for dark backgrounds. The wordmark is outlined, so no font is needed.      |
| `svg/logo-light-live-text.svg`                      | Logo for light backgrounds. The wordmark is live text in Plus Jakarta Sans 700. |
| `svg/app-icon.svg`                                  | App icon: white symbol on navy, rounded square.                                 |
| `svg/favicon.svg`                                   | Favicon, optically adjusted for small sizes.                                    |
| `favicon.ico`                                       | 16 and 32 px favicon.                                                           |
| `png/app-icon-512.png`, `png/app-icon-180.png`      | App icon (180 px is the Apple touch icon).                                      |
| `png/favicon-16.png`, `-32`, `-48`                  | Favicon as PNG.                                                                 |
| `png/logo-dark.png`                                 | Logo for dark backgrounds, transparent.                                         |
| `png/logo-light.png`, `png/logo-light-alt.png`      | Logo for light backgrounds.                                                     |
| `png/logo-on-navy.png`                              | Logo on a navy background.                                                      |
| `png/logo-mono-navy.png`, `png/logo-mono-white.png` | One-colour logo.                                                                |
| `png/logo-vertical.png`                             | Stacked logo.                                                                   |
| `symbol/symbol-gradient.png`, `-navy`, `-white`     | The symbol alone.                                                               |
| `pattern/pattern-dark.webp`, `pattern-light.webp`   | Pattern backgrounds.                                                            |
| `pattern/tile-1.png`, `tile-2.png`                  | Pattern tiles.                                                                  |

Colours and type are in `src/colors.ts`. The colours are read from these SVGs.
