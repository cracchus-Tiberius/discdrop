import Link from "next/link";
import { SporLogo } from "@/components/brand/SporLogo";

type FooterLink = "personvern" | "kontakt" | "butikker";

/**
 * The footer: the mark and one line on what DiscDrop is, the site's pages in
 * two short columns, and the small print. Ink, like the phone menu, so the
 * page ends clearly. `hideLink` drops the link to the page it sits on.
 */
export function SiteFooter({
  className = "",
  hideLink,
}: {
  className?: string;
  /** Omit the link to the page the footer is currently rendered on. */
  hideLink?: FooterLink;
}) {
  const disker = [
    { href: "/browse", label: "Alle disker" },
    { href: "/nytt", label: "Nytt i butikk" },
    { href: "/prisfall", label: "Prisfall" },
    { href: "/bag/build", label: "Bygg min bag" },
  ];
  const om: { href: string; label: string; key: FooterLink }[] = [
    { href: "/butikker", label: "Butikkene", key: "butikker" },
    { href: "/kontakt", label: "Kontakt", key: "kontakt" },
    { href: "/personvern", label: "Personvern", key: "personvern" },
  ];

  return (
    <footer className={`bg-dd-ink px-4 pb-8 pt-10 font-body text-dd-sand md:px-8 md:pt-14 ${className}`}>
      <div className="mx-auto max-w-6xl">
        <div className="grid grid-cols-2 gap-8 md:grid-cols-[1.4fr_1fr_1fr]">
          <div className="col-span-2 md:col-span-1">
            <Link href="/" aria-label="DiscDrop – til forsiden" className="inline-flex">
              <SporLogo size={24} onDark />
            </Link>
            <p className="mt-3 max-w-[38ch] text-sm leading-relaxed text-dd-sand/70">
              Priser på disker fra norske og svenske butikker, med frakt. Oppdatert hver morgen.
            </p>
          </div>
          <nav aria-label="Disker" className="flex flex-col gap-2 text-sm">
            <span className="label-caps text-[11px] text-dd-sand/50">Disker</span>
            {disker.map((l) => (
              <Link key={l.href} href={l.href} className="text-dd-sand/85 transition-colors hover:text-dd-sand">
                {l.label}
              </Link>
            ))}
          </nav>
          <nav aria-label="Om DiscDrop" className="flex flex-col gap-2 text-sm">
            <span className="label-caps text-[11px] text-dd-sand/50">Om DiscDrop</span>
            {om
              .filter((l) => l.key !== hideLink)
              .map((l) => (
                <Link key={l.href} href={l.href} className="text-dd-sand/85 transition-colors hover:text-dd-sand">
                  {l.label}
                </Link>
              ))}
            <a href="mailto:kontakt@discdrop.net" className="text-dd-sand/85 transition-colors hover:text-dd-sand">
              kontakt@discdrop.net
            </a>
          </nav>
        </div>

        <div className="mt-10 flex flex-wrap items-center justify-between gap-x-6 gap-y-2 border-t border-dd-sand/10 pt-5 text-xs text-dd-sand/55">
          <span>
            © 2026 discdrop · Laget av{" "}
            {/* No noreferrer: kviist.no should see discdrop as the referrer. */}
            <a href="https://kviist.no/" target="_blank" rel="noopener" className="text-dd-flame hover:underline">
              Kviist Studio
            </a>
          </span>
          <span>Prisene inkluderer 25 % mva. Fraktgrenser varierer.</span>
        </div>
      </div>
    </footer>
  );
}
