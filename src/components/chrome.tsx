import { brand } from "@brand";
// The official logo, imported from brand/assets.
import logo from "@brand/assets/svg/logo-dark.svg";
import { LINKS } from "@/content/links";
import { ComingSoon, type T } from "./ui";

function Logo({ className }: { className: string }) {
  return (
    // A static export has no image optimiser; the SVG is already final.
    // eslint-disable-next-line @next/next/no-img-element
    <img
      src={logo.src}
      width={logo.width}
      height={logo.height}
      alt={brand.name}
      className={className}
    />
  );
}

export function Header({ t }: { t: T }) {
  return (
    <>
      <a
        href="#main"
        className="sr-only z-50 rounded bg-fog px-3 py-2 text-ink focus:not-sr-only focus:fixed focus:left-4 focus:top-4"
      >
        {t("nav.skip")}
      </a>
      <header className="fixed inset-x-0 top-0 z-40 h-16 border-b border-white/5 bg-ink/60 backdrop-blur-xl">
        <nav
          aria-label={t("nav.label")}
          className="mx-auto flex h-full max-w-7xl items-center justify-between gap-4 px-[clamp(1.25rem,5vw,4rem)]"
        >
          <a
            href="#hero"
            className="rounded focus-visible:outline focus-visible:outline-2 focus-visible:outline-circuit"
          >
            <Logo className="h-8 w-auto" />
          </a>
          <ComingSoon t={t} size="sm" />
        </nav>
      </header>
    </>
  );
}

export function Footer({ t }: { t: T }) {
  const legal = [
    [LINKS.privacy, t("footer.privacy")],
    [LINKS.terms, t("footer.terms")],
    [LINKS.cookies, t("footer.cookies")],
    [LINKS.notice, t("footer.notice")],
  ];
  return (
    <footer className="relative z-10 border-t border-line bg-ink">
      <div className="mx-auto flex max-w-7xl flex-col gap-6 px-[clamp(1.25rem,5vw,4rem)] py-10 text-sm text-muted md:flex-row md:items-center md:justify-between">
        <Logo className="h-7 w-auto" />
        <nav aria-label={t("footer.label")}>
          <ul className="flex flex-wrap gap-x-6 gap-y-2">
            {legal.map(([href, label]) => (
              <li key={href}>
                <a href={href} className="hover:text-fog">
                  {label}
                </a>
              </li>
            ))}
          </ul>
        </nav>
        <p>{t("footer.copyright", { year: new Date().getFullYear() })}</p>
      </div>
    </footer>
  );
}
