"use client";

import { useState, useMemo, useEffect } from "react";
import Link from "next/link";
import { SiteHeader } from "@/components/SiteHeader";
import { DiscCard } from "@/components/DiscCard";
import { getScrapedPrice, isHotDisc, isNewDrop } from "@/lib/disc-utils";
import { BADGE_STYLES } from "@/lib/badge-styles";
import { SiteFooter } from "@/components/SiteFooter";
import { discsLabel } from "@/lib/pluralize";
import { discs } from "@/data/discs.js";
import topSellers from "@/data/top-sellers.json";

type Disc = (typeof discs)[number];

type TypeFilter = "all" | "distance" | "fairway" | "midrange" | "putter";

const TYPE_PILLS: { id: TypeFilter; label: string }[] = [
  { id: "all", label: "Alle" },
  { id: "putter", label: "Putter" },
  { id: "midrange", label: "Midrange" },
  { id: "fairway", label: "Fairway" },
  { id: "distance", label: "Driver" },
];

function badgeFor(d: Disc): string | null {
  if (isNewDrop(d.id)) return "Ny";
  if (isHotDisc(d.id)) return "Populær";
  const tag = (d.tags as string[]).find((t) => t !== "hot" && t !== "new" && t !== "new-drop" && BADGE_STYLES[t]);
  return tag ? BADGE_STYLES[tag].label : null;
}


// Logo extension map — must match public/images/brands/ files
const BRAND_LOGO_EXT: Record<string, string> = {
  "mvp": "svg",
  "axiom": "svg",
  "streamline": "svg",
  "westside-discs": "avif",
  "dynamic-discs": "svg",
  "discmania": "jpg",
  "latitude-64": "jpg",
};
const BRAND_LOGO_LARGE = new Set(["mvp", "axiom", "streamline"]);

const PAGE_SIZE = 60;

// Score map from top-sellers.json
const scoreMap = new Map<string, number>(
  (topSellers.discs as { catalogId: string; score: number }[]).map((d) => [
    d.catalogId,
    d.score,
  ])
);

function sortDiscs(list: Disc[]): Disc[] {
  return [...list].sort((a, b) => {
    const sa = scoreMap.get(a.id) ?? -1;
    const sb = scoreMap.get(b.id) ?? -1;
    if (sa !== sb) return sb - sa; // higher score first
    if (sa === -1 && sb === -1) return a.name.localeCompare(b.name, "nb"); // alphabetical fallback
    return 0;
  });
}

function BrandHeroLogo({ slug, brand }: { slug: string; brand: string }) {
  const [failed, setFailed] = useState(false);
  if (failed) return null;
  const ext = BRAND_LOGO_EXT[slug] ?? "png";
  const height = BRAND_LOGO_LARGE.has(slug) ? 48 : 36;
  const maxWidth = BRAND_LOGO_LARGE.has(slug) ? 150 : 120;
  return (
    // eslint-disable-next-line @next/next/no-img-element
    <img
      src={`/images/brands/${slug}.${ext}`}
      alt={brand}
      onError={() => setFailed(true)}
      style={{ height, width: "auto", maxWidth, objectFit: "contain" }}
    />
  );
}

export default function BrandPageClient({
  brand,
  slug,
  discs,
}: {
  brand: string;
  slug: string;
  discs: Disc[];
}) {
  const [typeFilter, setTypeFilter] = useState<TypeFilter>("all");

  const filtered = useMemo(() => {
    let list = discs;
    if (typeFilter === "distance") list = list.filter((d) => d.type === "distance");
    else if (typeFilter === "fairway") list = list.filter((d) => d.type === "fairway");
    else if (typeFilter === "midrange") list = list.filter((d) => d.type === "midrange");
    else if (typeFilter === "putter") list = list.filter((d) => d.type === "putter");
    return sortDiscs(list);
  }, [discs, typeFilter]);

  const [visibleCount, setVisibleCount] = useState(PAGE_SIZE);
  useEffect(() => {
    setVisibleCount(PAGE_SIZE);
  }, [typeFilter]);

  const inStock = discs.filter((d) => getScrapedPrice(d.id).price !== null).length;
  const typeCounts = (t: TypeFilter) => (t === "all" ? discs.length : discs.filter((d) => d.type === t).length);

  return (
    <div className="min-h-screen bg-dd-sand font-body text-dd-ink">
      <SiteHeader />

      <section className="px-4 pb-2 pt-4 md:px-8 md:pt-8">
        <div className="mx-auto max-w-6xl">
          <nav aria-label="Brødsmuler" className="text-[13px] text-dd-muted">
            <Link href="/browse" className="hover:text-dd-ink">Alle disker</Link>
            {" / "}
            <span className="text-dd-ink">{brand}</span>
          </nav>
          <div className="mt-4 flex items-center gap-4">
            <div className="flex h-[72px] min-w-[72px] items-center justify-center rounded-2xl bg-dd-paper px-3 md:h-20 md:min-w-20">
              <BrandHeroLogo slug={slug} brand={brand} />
            </div>
            <div className="min-w-0">
              <h1 className="font-display text-[40px] font-bold leading-none tracking-[-0.045em] md:text-6xl">{brand}</h1>
              <p className="mt-1.5 text-sm text-dd-muted md:text-base">
                {discs.length} {discsLabel(discs.length)} · {inStock} på lager i dag
              </p>
            </div>
          </div>
        </div>
      </section>

      <main className="px-4 pb-14 pt-4 md:px-8">
        <div className="mx-auto max-w-6xl">
          <div role="tablist" aria-label="Type" className="-mx-4 flex gap-1.5 overflow-x-auto px-4 pb-1 [scrollbar-width:none] md:mx-0 md:px-0">
            {TYPE_PILLS.filter((p) => typeCounts(p.id) > 0).map((pill) => {
              const active = typeFilter === pill.id;
              return (
                <button
                  key={pill.id}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  onClick={() => setTypeFilter(pill.id)}
                  className={`flex h-11 shrink-0 items-center gap-1.5 rounded-2xl px-4 text-[15px] font-bold transition-colors ${
                    active ? "bg-dd-ink text-dd-paper" : "bg-dd-paper text-dd-ink hover:bg-white"
                  }`}
                >
                  {pill.label}
                  <span className={`text-xs font-semibold tabular-nums ${active ? "text-dd-paper/70" : "text-dd-muted"}`}>{typeCounts(pill.id)}</span>
                </button>
              );
            })}
          </div>

          <p className="mt-3 text-sm text-dd-muted">
            {visibleCount < filtered.length ? `Viser ${visibleCount} av ${filtered.length} disker` : `${filtered.length} ${discsLabel(filtered.length)}`}
            {" · populære først"}
          </p>

          {/* EVERY disc is rendered, and the ones past visibleCount are hidden
              with a class rather than left out of the markup, so the links
              exist in the prerendered HTML. Slicing here once left 115 of 702
              discs with no internal link from anywhere — reachable only from
              sitemap.xml, which is how a page ends up "crawled, currently not
              indexed". */}
          <ul className="mt-4 grid grid-cols-2 gap-2.5 sm:grid-cols-3 md:gap-3 lg:grid-cols-4">
            {filtered.map((d, i) => (
              <li key={d.id} className={i >= visibleCount ? "hidden" : ""}>
                <DiscCard disc={d} badge={badgeFor(d)} />
              </li>
            ))}
          </ul>

          {visibleCount < filtered.length && (
            <div className="mt-8 flex justify-center">
              <button
                type="button"
                onClick={() => setVisibleCount((c) => c + PAGE_SIZE)}
                className="h-12 rounded-2xl bg-dd-ink px-6 text-sm font-bold text-dd-paper"
              >
                Vis flere ({filtered.length - visibleCount} igjen)
              </button>
            </div>
          )}
        </div>
      </main>

      <SiteFooter />
    </div>
  );
}
