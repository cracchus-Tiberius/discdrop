"use client";

import { useState, useMemo, useEffect } from "react";
import Link from "next/link";
import { DiscImage } from "@/components/DiscImage";
import { SiteHeader } from "@/components/SiteHeader";
import { getScrapedPrice, getDiscImage } from "@/lib/disc-utils";
import { BADGE_STYLES } from "@/lib/badge-styles";
import { FlightBoxes } from "@/components/FlightBoxes";
import { SiteFooter } from "@/components/SiteFooter";
import { storesLabel } from "@/lib/pluralize";
import { discs } from "@/data/discs.js";
import topSellers from "@/data/top-sellers.json";

type Disc = (typeof discs)[number];

type TypeFilter = "all" | "distance" | "fairway" | "midrange" | "putter";

const TYPE_PILLS: { id: TypeFilter; label: string }[] = [
  { id: "all", label: "Alle" },
  { id: "distance", label: "Distance Driver" },
  { id: "fairway", label: "Fairway Driver" },
  { id: "midrange", label: "Midrange" },
  { id: "putter", label: "Putter" },
];

const TYPE_LABEL: Record<string, string> = {
  distance: "Distance Driver",
  fairway: "Fairway Driver",
  midrange: "Mid-range",
  putter: "Putter",
};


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
  const height = BRAND_LOGO_LARGE.has(slug) ? 56 : 40;
  const maxWidth = BRAND_LOGO_LARGE.has(slug) ? 180 : 140;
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

  return (
    <div className="min-h-screen bg-dd-paper">
      <SiteHeader />

      {/* Hero */}
      <section className="w-full border-b-2 border-dd-line bg-dd-ink px-4 pb-8 pt-6 sm:px-8 sm:pt-10">
        <div className="mx-auto max-w-6xl">
          <div className="mb-1 text-xs font-semibold text-dd-paper/70">
            <Link href="/browse" className="transition-colors hover:text-dd-paper">Alle disker</Link>
            <span className="mx-1.5 opacity-40">/</span>
            <span className="text-dd-paper/70">{brand}</span>
          </div>
          <div className="mt-4 flex items-center gap-4">
            <BrandHeroLogo slug={slug} brand={brand} />
            <div>
              <h1 className="text-3xl font-bold tracking-tight text-dd-paper sm:text-4xl">
                {brand}
              </h1>
              <p className="mt-1 text-sm text-dd-paper/70">
                {discs.length} disk{discs.length !== 1 ? "er" : ""}
              </p>
            </div>
          </div>
        </div>
      </section>

      <main className="mx-auto max-w-6xl px-4 py-8 sm:px-8">
        {/* Type filter pills */}
        <div className="-mx-4 flex overflow-x-auto px-4 pb-5 sm:mx-0 sm:overflow-visible sm:px-0">
          <div className="flex gap-2">
            {TYPE_PILLS.map((pill) => (
              <button
                key={pill.id}
                type="button"
                onClick={() => setTypeFilter(pill.id)}
                className={`dd-selectable shrink-0 rounded-full bg-dd-dune px-4 py-2 text-sm font-semibold text-dd-ink min-h-[40px] ${
                  typeFilter === pill.id ? "dd-active" : ""
                }`}
              >
                {pill.label}
              </button>
            ))}
          </div>
        </div>

        <p className="mb-4 text-sm font-semibold text-[#231C1699]">
          {visibleCount < filtered.length
            ? `Viser ${visibleCount} av ${filtered.length} disker`
            : `Viser ${filtered.length} disk${filtered.length !== 1 ? "er" : ""}`}
          {typeFilter !== "all" && ` · ${TYPE_PILLS.find((p) => p.id === typeFilter)?.label}`}
        </p>

        {/* Grid */}
        <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-4">
          {/* EVERY disc is rendered, and the ones past visibleCount are hidden
              with a class rather than left out of the markup. "Vis flere"
              behaves exactly as before, but the links now exist in the
              prerendered HTML.

              This page is built at export time with visibleCount still at its
              initial 60, so slicing the list here meant brands with more than
              60 discs shipped static HTML that linked to only the first 60.
              Across the catalogue that left 115 of 702 discs with no internal
              link from anywhere — reachable only from sitemap.xml, which is
              how a page ends up "crawled, currently not indexed". */}
          {filtered.map((d, i) => {
            const price = getScrapedPrice(d.id).price;
            const unavailable = price === null;
            return (
              <Link
                key={d.id}
                href={`/disc/${d.id}`}
                className={`rounded-3xl bg-white p-4 transition-transform duration-150 ${
                  unavailable ? "opacity-60" : ""
                } ${i >= visibleCount ? "hidden" : ""}`}
              >
                <div
                  className="relative mb-3 flex items-center justify-center rounded-xl bg-dd-dune"
                  style={{ height: 100 }}
                >
                  <DiscImage
                    src={getDiscImage(d)}
                    name={d.name}
                    brand={d.brand}
                    type={d.type}
                    containerStyle={{ height: 100 }}
                  />
                  {(d.tags as string[]).some((t) => BADGE_STYLES[t]) && (
                    <div className="absolute left-2 top-2 flex flex-col gap-1">
                      {(d.tags as string[])
                        .filter((t) => BADGE_STYLES[t])
                        .slice(0, 2)
                        .map((tag) => {
                          const s = BADGE_STYLES[tag];
                          return (
                            <span
                              key={tag}
                              className="dd-sticker text-[9px]"
                              style={{ background: s.bg, color: s.text, boxShadow: "1.5px 1.5px 0 #231C16" }}
                            >
                              {s.label}
                            </span>
                          );
                        })}
                    </div>
                  )}
                </div>
                <div className="flex items-start justify-between gap-1">
                  <div className="min-w-0">
                    <h3 className="truncate text-base font-bold text-dd-ink">{d.name}</h3>
                    <p className="truncate text-xs text-[#231C1699]">{d.brand}</p>
                  </div>
                  <span className="ml-1 shrink-0 rounded bg-dd-dune px-1.5 py-0.5 text-[10px] font-semibold text-[#231C1699]">
                    {TYPE_LABEL[d.type] ?? d.type}
                  </span>
                </div>
                <FlightBoxes flight={d.flight} />
                <div className="mt-3 border-t-2 border-dd-dune pt-3">
                  {unavailable ? (
                    <span className="inline-flex items-center rounded-full bg-dd-dune px-2.5 py-1 text-xs font-semibold text-[#231C1677]">
                      Ikke i butikk
                    </span>
                  ) : (
                    <>
                      <p className="text-lg font-bold text-dd-ink">fra kr {price}</p>
                      {getScrapedPrice(d.id).inStockCount > 0 && (
                        <p className="text-xs text-[#231C1699]">
                          {getScrapedPrice(d.id).inStockCount} {storesLabel(getScrapedPrice(d.id).inStockCount)}
                        </p>
                      )}
                    </>
                  )}
                </div>
              </Link>
            );
          })}
        </div>

        {visibleCount < filtered.length && (
          <div className="mt-8 flex justify-center">
            <button
              type="button"
              onClick={() => setVisibleCount((c) => c + PAGE_SIZE)}
              className="dd-cta px-6 py-3 text-sm"
            >
              Vis flere ({filtered.length - visibleCount} igjen)
            </button>
          </div>
        )}
      </main>

      <SiteFooter className="mt-16" />
    </div>
  );
}
