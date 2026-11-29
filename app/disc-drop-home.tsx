// The front page, rebuilt around the compass (CLAUDE.md): the hero is the
// search, and everything under it answers "which disc" first (Populære
// disker), then "where is it cheapest" (Prisfall), then what's new. Every
// price shown is landed — the disc plus the store's shipping.
//
// "Hot Drops" and "Siste drops" are gone (nobody could tell them apart); the
// week's new discs come from the same data as /nytt, so the front page and
// the feed never disagree.

import Link from "next/link";
import { DiscImage } from "@/components/DiscImage";
import { SeasonHero } from "@/components/SeasonHero";
import { PrisTicker } from "@/components/PrisTicker";
import { SiteFooter } from "@/components/SiteFooter";
import { popularDiscIds, popularSource, popularStoreCount } from "@/lib/popular";
import type { Season } from "@/lib/season";
import { discs } from "@/data/discs.js";
import { getScrapedPrice, getDiscImage, liveStoreCount } from "@/lib/disc-utils";
import { getPriceDropRows, capPerBrand, hasPriceDropsData, type PriceDropRow } from "@/lib/price-drops";
import { getLatestWeek, type SignalRow } from "@/lib/new-in-stores";
import { storesLabel } from "@/lib/pluralize";

type Disc = (typeof discs)[number];

const TYPE_LABEL: Record<string, string> = {
  putter: "Putter",
  midrange: "Midrange",
  fairway: "Fairway",
  distance: "Driver",
};

function SectionHead({ title, sub, href, linkLabel }: { title: string; sub?: string; href: string; linkLabel: string }) {
  return (
    <div className="mb-5 flex items-end justify-between gap-4">
      <div className="min-w-0">
        <h2 className="font-display text-[28px] font-bold leading-none tracking-[-0.04em] text-dd-ink md:text-[36px]">{title}</h2>
        {sub && <p className="mt-2 max-w-[60ch] text-sm leading-relaxed text-dd-muted md:text-[15px]">{sub}</p>}
      </div>
      <Link href={href} className="shrink-0 pb-0.5 text-sm font-semibold text-dd-rust hover:underline underline-offset-4">
        {linkLabel} →
      </Link>
    </div>
  );
}

// ── Populære disker ────────────────────────────────────────────────────────
const POPULAR = popularDiscIds(10)
  .map((id) => discs.find((d) => d.id === id))
  .filter(Boolean) as Disc[];

function PopularDiscs() {
  if (!POPULAR.length) return null;
  const ranked = popularSource === "norsk";
  return (
    <section className="px-4 pt-10 md:px-10 md:pt-16">
      <div className="mx-auto max-w-6xl">
        <SectionHead
          title="Populære disker"
          sub={
            ranked
              ? // "akkurat nå" would overpromise: the stores' bestseller orders
                // count sales over a product's life, and we see the order
                // only, never the numbers. See scripts/lib/norsk-topp.js.
                `De mest solgte diskene hos ${popularStoreCount} av butikkene vi sammenligner, ut fra butikkenes egne bestselgerlister.`
              : "Velkjente klassikere å starte søket med."
          }
          href="/browse"
          linkLabel={`Alle ${discs.length}`}
        />
        {/* A scrolling row on phones, a 5-wide grid from tablet up. */}
        <ol className="-mx-4 flex gap-3 overflow-x-auto px-4 pb-1 [scrollbar-width:none] md:mx-0 md:grid md:grid-cols-5 md:overflow-visible md:px-0">
          {POPULAR.map((d, i) => {
            const { price, inStockCount } = getScrapedPrice(d.id);
            return (
              <li key={d.id} className="w-[150px] shrink-0 md:w-auto">
                <Link href={`/disc/${d.id}`} className="flex h-full flex-col gap-2 rounded-3xl bg-dd-paper p-2.5 transition-colors hover:bg-white">
                  <div className="relative aspect-square overflow-hidden rounded-2xl bg-dd-dune p-2">
                    <DiscImage src={getDiscImage(d)} name={d.name} brand={d.brand} type={d.type} fit="contain" />
                    {ranked && (
                      <span className="absolute left-2 top-2 flex h-6 min-w-6 items-center justify-center rounded-full bg-dd-paper px-1.5 text-xs font-bold tabular-nums text-dd-ink">
                        {i + 1}
                      </span>
                    )}
                  </div>
                  <div className="flex flex-1 flex-col px-1 pb-1">
                    <span className="font-display text-[17px] font-bold leading-tight tracking-[-0.03em] text-dd-ink">{d.name}</span>
                    <span className="truncate text-xs text-dd-muted">
                      {d.brand} · {TYPE_LABEL[d.type] ?? d.type}
                    </span>
                    <span className="mt-auto pt-2 text-[15px] font-bold tabular-nums text-dd-ink">
                      {price != null ? `fra ${price} kr` : "Utsolgt"}
                    </span>
                    {price != null && (
                      <span className="text-[11px] text-dd-muted">
                        med frakt · {inStockCount} {storesLabel(inStockCount)}
                      </span>
                    )}
                  </div>
                </Link>
              </li>
            );
          })}
        </ol>
      </div>
    </section>
  );
}

// ── Prisfall ───────────────────────────────────────────────────────────────
const DROPS: PriceDropRow[] = hasPriceDropsData ? capPerBrand(getPriceDropRows("week")).slice(0, 6) : [];

function PriceDrops() {
  if (!DROPS.length) return null;
  return (
    <section className="px-4 pt-12 md:px-10 md:pt-16">
      <div className="mx-auto max-w-6xl">
        <SectionHead title="Prisfall" sub="Største kutt denne uka, med frakt." href="/prisfall" linkLabel="Alle prisfall" />
        <ul className="flex flex-col gap-2 md:grid md:grid-cols-2 md:gap-3">
          {DROPS.map((r) => (
            <li key={`${r.discId}-${r.storeName}-${r.plastic}`}>
              <Link href={`/disc/${r.discId}`} className="grid grid-cols-[56px_minmax(0,1fr)_auto] items-center gap-3 rounded-2xl bg-dd-paper p-2.5 pr-3.5 transition-colors hover:bg-white">
                <span className="h-14 w-14 overflow-hidden rounded-xl bg-dd-dune p-1">
                  <DiscImage src={r.image} name={r.name} brand={r.brand} type={r.type} fit="contain" />
                </span>
                <span className="min-w-0">
                  <span className="block truncate font-display text-[17px] font-bold tracking-[-0.03em] text-dd-ink">{r.name}</span>
                  <span className="block truncate text-xs text-dd-muted">
                    {[r.plastic, r.storeName].filter(Boolean).join(" · ")}
                  </span>
                </span>
                <span className="flex flex-col items-end gap-0.5">
                  <span className="text-[17px] font-bold tabular-nums text-dd-ink">{r.newPrice} kr</span>
                  <span className="flex items-center gap-1.5 text-xs tabular-nums">
                    <s className="text-dd-muted">{r.oldPrice}</s>
                    <span className="rounded-full bg-[#E3F3EC] px-1.5 py-px font-bold text-dd-drop">−{Math.abs(r.pct)} %</span>
                  </span>
                </span>
              </Link>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}

// ── Nytt i butikk ──────────────────────────────────────────────────────────
const WEEK = getLatestWeek();
const NEW: SignalRow[] = WEEK ? [...WEEK.newDiscSignals, ...WEEK.newReleaseSignals].slice(0, 6) : [];

function NewThisWeek() {
  if (!WEEK || !NEW.length) return null;
  return (
    <section className="px-4 pt-12 md:px-10 md:pt-16">
      <div className="mx-auto max-w-6xl">
        <SectionHead
          title="Nytt i butikk"
          sub={`Nye disker og nye utgaver vi har fanget opp i uke ${WEEK.weekNumber}.`}
          href="/nytt"
          linkLabel={`Hele uke ${WEEK.weekNumber}`}
        />
        <ul className="-mx-4 flex gap-3 overflow-x-auto px-4 pb-1 [scrollbar-width:none] md:mx-0 md:grid md:grid-cols-3 md:overflow-visible md:px-0">
          {NEW.map((s) => (
            <li key={`${s.discId}-${s.firstSeenMs}`} className="w-[260px] shrink-0 md:w-auto">
              <Link href={`/disc/${s.discId}`} className="flex h-full gap-3 rounded-3xl bg-dd-paper p-2.5 transition-colors hover:bg-white">
                <span className="h-[88px] w-[88px] shrink-0 overflow-hidden rounded-2xl bg-dd-dune p-1.5">
                  <DiscImage src={s.image} name={s.name} brand={s.brand} type={s.discType} fit="contain" />
                </span>
                <span className="flex min-w-0 flex-1 flex-col py-0.5">
                  <span className="self-start rounded-full bg-dd-dune px-2 py-0.5 text-[10px] font-bold uppercase tracking-[0.06em] text-dd-rust">
                    {s.type === "new-disc" ? "Ny disk" : "Ny utgave"}
                  </span>
                  <span className="mt-1 truncate font-display text-[17px] font-bold tracking-[-0.03em] text-dd-ink">{s.name}</span>
                  <span className="truncate text-xs text-dd-muted">
                    {[s.brand, s.edition ?? s.plastic].filter(Boolean).join(" · ")}
                  </span>
                  <span className="mt-auto text-[15px] font-bold tabular-nums text-dd-ink">
                    fra {s.price} kr
                    {s.hasShippingData && <span className="ml-1 text-[11px] font-normal text-dd-muted">med frakt</span>}
                  </span>
                </span>
              </Link>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}

// ── Slik fungerer det ──────────────────────────────────────────────────────
function HowItWorks() {
  const points = [
    { title: "Pris med frakt", text: "Vi legger butikkens frakt til diskprisen, så det billigste er det billigste hjem til deg." },
    { title: `${liveStoreCount} ${storesLabel(liveStoreCount)}, hver morgen`, text: "Prisene hentes fra butikkene selv hver morgen. Det vi ikke har sett den siste uka, viser vi ikke." },
    { title: "Du kjøper hos butikken", text: "DiscDrop selger ingenting. Vi viser hvor disken er billigst, og sender deg dit." },
  ];
  return (
    <section className="px-4 pb-14 pt-12 md:px-10 md:pb-20 md:pt-16">
      <div className="mx-auto grid max-w-6xl gap-2 md:grid-cols-3 md:gap-3">
        {points.map((p) => (
          <div key={p.title} className="rounded-3xl bg-dd-dune/70 p-5">
            <h3 className="font-display text-lg font-bold tracking-[-0.03em] text-dd-ink">{p.title}</h3>
            <p className="mt-1.5 text-sm leading-relaxed text-dd-ink-2">{p.text}</p>
          </div>
        ))}
      </div>
    </section>
  );
}

// ── Page ───────────────────────────────────────────────────────────────────
export function DiscDropHome({ season }: { season: Season }) {
  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "Organization",
    name: "DiscDrop",
    url: "https://discdrop.net",
    logo: {
      "@type": "ImageObject",
      // Square mark, not the 1200x630 share image: Google wants an
      // organization logo square and at least 112px.
      url: "https://discdrop.net/icon-512.png",
    },
    description: "Sammenlign diskgolfpriser fra norske butikker. Oppdatert daglig.",
  };

  return (
    <div className="min-h-screen bg-dd-sand">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }} />
      <main className="font-body">
        <SeasonHero season={season} storeCount={liveStoreCount} />
        <PrisTicker />
        <PopularDiscs />
        <PriceDrops />
        <NewThisWeek />
        <HowItWorks />
      </main>
      <SiteFooter />
    </div>
  );
}
