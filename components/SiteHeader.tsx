"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import { SearchInput } from "@/components/SearchInput";
import { CheckedAtLabel } from "@/components/CheckedAtLabel";
import { SporLogo } from "@/components/brand/SporLogo";
import { BottomNav } from "@/components/BottomNav";
import { discs } from "@/data/discs.js";
import { scrapedLastUpdated } from "@/lib/disc-utils";

// "Hjem" is the logo; "Hot Drops" is gone with the redesign (nobody could
// tell it from "Siste drops").
const NAV_LINKS = [
  { href: "/browse", label: "Alle disker" },
  { href: "/nytt", label: "Nytt i butikk" },
  { href: "/prisfall", label: "Prisfall" },
  { href: "/bag/build", label: "Bygg min bag" },
];

const SECONDARY_LINKS = [
  { href: "/butikker", label: "Butikker" },
  { href: "/kontakt", label: "Kontakt" },
  { href: "/personvern", label: "Personvern" },
];

export function isActive(pathname: string, href: string): boolean {
  return pathname === href || pathname.startsWith(`${href}/`) || (href === "/bag/build" && pathname.startsWith("/bag"));
}

function MenuIcon() {
  return (
    <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden>
      <path d="M4 8h16M4 16h10" />
    </svg>
  );
}

/**
 * Site header.
 *
 * `overPhoto` — the header floats over a hero photo (homepage): no bar of its
 * own, the logo, nav and menu button each sit on frosted glass with dark
 * text, so they read on any sky. Otherwise a sticky sand bar.
 *
 * `bottomNav` — the floating tab bar on phones. Off on pages that already
 * own the bottom edge (the disc page's buy bar).
 */
export function SiteHeader({ overPhoto = false, bottomNav = true }: { overPhoto?: boolean; bottomNav?: boolean }) {
  const pathname = usePathname();
  const [menuOpen, setMenuOpen] = useState(false);
  const [query, setQuery] = useState("");

  useEffect(() => {
    if (!menuOpen) return;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = "";
    };
  }, [menuOpen]);

  const pill = overPhoto ? "glass" : "";

  return (
    <>
      <nav
        aria-label="Hovedmeny"
        className={
          overPhoto
            ? "absolute inset-x-0 top-0 z-30 px-4 pt-3 md:px-10 md:pt-5"
            : "sticky top-0 z-50 w-full border-b border-dd-line bg-dd-sand/90 px-4 py-2.5 backdrop-blur-md md:px-10"
        }
      >
        {/* The page's centred column (max-w-6xl), so logo and menu line up
            with the content under them on a wide screen. */}
        <div className="mx-auto flex w-full max-w-6xl items-center justify-between">
        <Link
          href="/"
          aria-label="DiscDrop – til forsiden"
          className={`flex h-11 shrink-0 items-center rounded-[14px] text-dd-ink md:h-[52px] md:rounded-2xl ${overPhoto ? `${pill} pl-2.5 pr-3.5 md:pl-3.5 md:pr-4` : ""}`}
        >
          <SporLogo size={23} />
        </Link>

        <div className={`hidden h-[52px] items-center gap-1 rounded-2xl px-2 md:flex ${pill}`}>
          {NAV_LINKS.map((link) => {
            const active = isActive(pathname, link.href);
            return (
              <Link
                key={link.href}
                href={link.href}
                aria-current={active ? "page" : undefined}
                className={`font-body rounded-xl px-3.5 py-2 text-[15px] font-semibold transition-colors duration-150 ${
                  active ? "bg-dd-ink text-dd-paper" : "text-dd-ink hover:bg-dd-ink/[0.07]"
                }`}
              >
                {link.label}
              </Link>
            );
          })}
        </div>

        <button
          type="button"
          onClick={() => setMenuOpen(true)}
          aria-label="Åpne meny"
          aria-expanded={menuOpen}
          className={`flex h-11 w-11 items-center justify-center rounded-[14px] text-dd-ink md:hidden ${overPhoto ? pill : "bg-dd-paper"}`}
        >
          <MenuIcon />
        </button>
        </div>
      </nav>

      {menuOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Meny"
          className="font-body fixed inset-0 z-[60] flex flex-col bg-dd-ink text-dd-sand md:hidden"
        >
          <div className="flex items-center justify-between px-4 pt-3">
            <Link href="/" onClick={() => setMenuOpen(false)} className="flex h-11 items-center" aria-label="DiscDrop – til forsiden">
              <SporLogo size={22} onDark />
            </Link>
            <button
              type="button"
              onClick={() => setMenuOpen(false)}
              aria-label="Lukk meny"
              className="flex h-11 w-11 items-center justify-center rounded-[14px] bg-dd-ink-raised"
            >
              <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden>
                <path d="M6 6l12 12M18 6L6 18" />
              </svg>
            </button>
          </div>

          <div className="flex flex-1 flex-col overflow-y-auto px-5 pb-8 pt-6">
            <div className="mb-6">
              <SearchInput
                value={query}
                onChange={setQuery}
                placeholder={`Søk blant ${discs.length} disker …`}
                inputId="mobile-menu-search"
                variant="soft"
              />
            </div>

            {NAV_LINKS.map((link, i) => (
              <Link
                key={link.href}
                href={link.href}
                onClick={() => setMenuOpen(false)}
                className="font-display flex items-baseline gap-3.5 border-b border-white/10 py-4 text-[32px] font-bold tracking-[-0.04em] text-dd-sand transition-colors hover:text-dd-flame"
              >
                <span className="font-body text-sm font-semibold tracking-normal text-dd-flame tabular-nums">
                  {String(i + 1).padStart(2, "0")}
                </span>
                {link.label}
              </Link>
            ))}

            {scrapedLastUpdated && (
              <p className="label-caps mt-7 text-dd-drop-bright">
                Oppdatert <CheckedAtLabel iso={scrapedLastUpdated} />
              </p>
            )}
            <p className="mt-5 flex gap-4 text-sm text-dd-sand/60">
              {SECONDARY_LINKS.map((link) => (
                <Link key={link.href} href={link.href} onClick={() => setMenuOpen(false)} className="hover:text-dd-sand">
                  {link.label}
                </Link>
              ))}
            </p>
          </div>
        </div>
      )}

      {bottomNav && <BottomNav pathname={pathname} />}
    </>
  );
}
