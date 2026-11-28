import Link from "next/link";

// The floating tab bar on phones: the four things people come for, one thumb
// away. Rendered by SiteHeader so every page gets it; globals.css pads the
// body under it (body:has(.dd-bottomnav)) so it never covers the footer.
const TABS = [
  {
    href: "/browse",
    label: "Søk",
    icon: (
      <>
        <circle cx="11" cy="11" r="7" />
        <path d="M20 20l-4-4" />
      </>
    ),
  },
  {
    href: "/nytt",
    label: "Nytt",
    icon: (
      <>
        <path d="M4 12h12M12 6l6 6-6 6" />
        <path d="M3 5v14" />
      </>
    ),
  },
  {
    href: "/prisfall",
    label: "Prisfall",
    icon: (
      <>
        <path d="M3 6l7 7 4-4 7 7" />
        <path d="M21 11v5h-5" />
      </>
    ),
  },
  {
    href: "/bag/build",
    label: "Min bag",
    icon: (
      <>
        <path d="M6 8h12l-1 12H7z" />
        <path d="M9 8V6a3 3 0 0 1 6 0v2" />
      </>
    ),
  },
];

function tabActive(pathname: string, href: string): boolean {
  if (href === "/bag/build") return pathname.startsWith("/bag");
  return pathname === href || pathname.startsWith(`${href}/`);
}

export function BottomNav({ pathname }: { pathname: string }) {
  return (
    <nav
      aria-label="Snarveier"
      className="dd-bottomnav font-body fixed inset-x-4 z-40 grid h-[66px] grid-cols-4 rounded-[22px] bg-dd-paper/95 shadow-[0_10px_30px_rgba(35,28,22,0.25)] backdrop-blur-md md:hidden"
      style={{ bottom: "calc(16px + env(safe-area-inset-bottom))" }}
    >
      {TABS.map((tab) => {
        const active = tabActive(pathname, tab.href);
        return (
          <Link
            key={tab.href}
            href={tab.href}
            aria-current={active ? "page" : undefined}
            className={`relative flex flex-col items-center justify-center gap-[3px] text-xs ${
              active ? "font-bold text-dd-ink" : "font-semibold text-dd-muted"
            }`}
          >
            <svg
              width="22"
              height="22"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth={active ? 2.2 : 2}
              strokeLinecap="round"
              strokeLinejoin="round"
              aria-hidden
            >
              {tab.icon}
            </svg>
            {tab.label}
            {active && <span className="absolute left-1/2 top-1.5 h-1 w-6 -translate-x-1/2 rounded-full bg-dd-flame" aria-hidden />}
          </Link>
        );
      })}
    </nav>
  );
}
