"use client";

import Link from "next/link";
import { searchDiscs, suggestDiscNames } from "@/lib/search";
import { Suspense, useCallback, useEffect, useMemo, useState } from "react";
import { SiteHeader } from "@/components/SiteHeader";
import { useRouter, usePathname, useSearchParams } from "next/navigation";
import { DiscImage } from "@/components/DiscImage";
import { SearchInput } from "@/components/SearchInput";
import { getScrapedPrice, getDiscImage, getDiscLastScraped, getDiscPlastics, isNewDrop, isHotDisc, liveStoreCount } from "@/lib/disc-utils";
import { BADGE_STYLES } from "@/lib/badge-styles";
import { SiteFooter } from "@/components/SiteFooter";
import { discsLabel, storesLabel } from "@/lib/pluralize";
import { discs } from "@/data/discs.js";

type Disc = (typeof discs)[number];
type TypeFilter = "all" | "distance" | "fairway" | "midrange" | "putter";
type SortBy = "newest" | "price" | "stores" | "speed-asc" | "speed-desc" | "fade-desc" | "turn-asc" | "az";
type ChipId =
  | "available"
  | "beginner"
  | "distance"
  | "overstable"
  | "understable"
  | "budget"
  | "most-stores"
  | "hot"
  | "new-drop";

// ── Helpers ──────────────────────────────────────────────────────────────────

function bestPriceNOK(disc: Disc): number | null {
  return getScrapedPrice(disc.id).price;
}

function storeCount(disc: Disc): number {
  return getScrapedPrice(disc.id).inStockCount;
}

// ── Constants ─────────────────────────────────────────────────────────────────

const PAGE_SIZE = 60;

const SORT_OPTIONS: { id: SortBy; label: string }[] = [
  { id: "newest", label: "Nyeste" },
  { id: "price", label: "Beste pris" },
  { id: "stores", label: "Flest butikker" },
  { id: "speed-asc", label: "Hastighet ↑" },
  { id: "speed-desc", label: "Hastighet ↓" },
  { id: "az", label: "Navn A–Å" },
];

// Chip-implied sort overrides (active when user hasn't manually set sort)
const CHIP_IMPLIED_SORT: Partial<Record<ChipId, SortBy>> = {
  distance: "speed-desc",
  overstable: "fade-desc",
  understable: "turn-asc",
  "most-stores": "stores",
};

const CHIPS: {
  id: ChipId;
  label: string;
  fn?: (d: Disc) => boolean;
}[] = [
  {
    id: "available",
    label: "På lager",
    fn: (d) => bestPriceNOK(d) !== null,
  },
  {
    id: "hot",
    label: "Populære",
    // Driven by data/top-sellers.json (real, periodically-refreshed sales
    // data) instead of a hand-set tag — see lib/disc-utils.ts's isHotDisc.
    fn: (d) => isHotDisc(d.id),
  },
  {
    id: "new-drop",
    label: "Nye",
    // Driven by real scrape recency (firstSeen within 14 days) instead of a
    // hand-set tag — see lib/disc-utils.ts's isNewDrop.
    fn: (d) => isNewDrop(d.id),
  },
  {
    id: "beginner",
    label: "Nybegynner",
    fn: (d) => d.flight.speed <= 7 && d.flight.turn <= -1,
  },
  {
    id: "distance",
    label: "Lang rekkevidde",
    fn: (d) => d.flight.speed >= 11,
  },
  {
    id: "overstable",
    label: "Overstabil",
    fn: (d) => d.flight.fade >= 3,
  },
  {
    id: "understable",
    label: "Understabil",
    fn: (d) => d.flight.turn <= -2,
  },
  {
    id: "budget",
    label: "Under 200 kr",
    fn: (d) => {
      const p = bestPriceNOK(d);
      return p !== null && p < 200;
    },
  },
  // "most-stores" is no longer a chip (it was a sort, and "Flest butikker"
  // is in the sort menu); ?chip=most-stores still sorts by stores.
];

const BRANDS = [
  "Alle merker",
  ...Array.from(new Set(discs.map((d) => d.brand))).sort(),
];
const BRAND_COUNT = new Set(discs.map((d) => d.brand)).size;
// Stores whose prices we actually show (7-day rule), as the hero counts them.
const STORE_COUNT = liveStoreCount;

const TYPE_LABEL: Record<string, string> = {
  distance: "Driver",
  fairway: "Fairway",
  midrange: "Midrange",
  putter: "Putter",
};

// The type tabs: the first thing a disc search narrows by.
const TYPE_TABS: { id: TypeFilter; label: string }[] = [
  { id: "all", label: "Alle" },
  { id: "putter", label: "Putter" },
  { id: "midrange", label: "Midrange" },
  { id: "fairway", label: "Fairway" },
  { id: "distance", label: "Driver" },
];

const fmtFlight = (n: number) => String(n).replace("-", "−");

// ── Browse content (needs Suspense because of useSearchParams) ────────────────

function BrowseContent() {
  const searchParams = useSearchParams();
  const router = useRouter();
  const pathname = usePathname();

  // State — initialised from URL params
  const [query, setQuery] = useState(() => searchParams.get("q") ?? "");
  const [typeFilter, setTypeFilter] = useState<TypeFilter>(
    () => (searchParams.get("type") as TypeFilter) ?? "all"
  );
  const [brand, setBrand] = useState(
    () => searchParams.get("brand") ?? "Alle merker"
  );
  const [sort, setSort] = useState<SortBy>(
    () => (searchParams.get("sort") as SortBy) ?? "newest"
  );
  const [sortManuallySet, setSortManuallySet] = useState(() => searchParams.has("sort"));
  const [activeChip, setActiveChip] = useState<ChipId | null>(
    () => (searchParams.get("chip") as ChipId) ?? "available"
  );

  // Push filter changes to URL (replace so Back works naturally)
  const pushUrl = useCallback(
    (updates: Record<string, string | null>) => {
      const params = new URLSearchParams(searchParams.toString());
      for (const [k, v] of Object.entries(updates)) {
        if (!v || v === "all" || v === "Alle merker" || v === "newest" || v === "available") {
          params.delete(k);
        } else {
          params.set(k, v);
        }
      }
      const qs = params.toString();
      router.replace(pathname + (qs ? "?" + qs : ""), { scroll: false });
    },
    [searchParams, router, pathname]
  );

  function handleQuery(v: string) {
    setQuery(v);
    pushUrl({ q: v });
  }

  function handleType(v: TypeFilter) {
    setTypeFilter(v);
    pushUrl({ type: v });
  }

  function handleBrand(v: string) {
    setBrand(v);
    pushUrl({ brand: v });
  }

  function handleSort(v: SortBy) {
    setSort(v);
    setSortManuallySet(true);
    pushUrl({ sort: v });
  }

  function handleChip(id: ChipId) {
    const next = activeChip === id ? null : id;
    setActiveChip(next);
    pushUrl({ chip: next ?? "" });
  }

  function resetFilters() {
    setQuery("");
    setTypeFilter("all");
    setBrand("Alle merker");
    setSort("newest");
    setSortManuallySet(false);
    setActiveChip("available");
    router.replace(pathname, { scroll: false });
  }

  // Effective sort: chip-implied sort overrides default when user hasn't manually set sort
  const effectiveSort: SortBy =
    !sortManuallySet && activeChip && CHIP_IMPLIED_SORT[activeChip]
      ? CHIP_IMPLIED_SORT[activeChip]!
      : sort;

  const filtered = useMemo(() => {
    let list = discs as Disc[];

    // Text search — same core as the header dropdown (lib/search.ts). This
    // used to be its own flat includes() with no ranking, no field priority
    // and no minimum length, so "ec" matched every disc sold in Recycled ESP
    // here while the dropdown correctly ignored it. Used as a filter only:
    // the sort below is this page's own, and it has no relevance option.
    if (query.trim()) {
      const matched = new Set(
        searchDiscs(
          query,
          list.map((d) => ({
            id: d.id,
            name: d.name,
            brand: d.brand,
            type: d.type,
            plastics: getDiscPlastics(d.id),
            player: null,
          }))
        ).map((r) => r.disc.id)
      );
      list = list.filter((d) => matched.has(d.id));
    }

    // Type filter
    if (typeFilter === "distance") {
      list = list.filter((d) => d.type === "distance");
    } else if (typeFilter === "fairway") {
      list = list.filter((d) => d.type === "fairway");
    } else if (typeFilter === "midrange") {
      list = list.filter((d) => d.type === "midrange");
    } else if (typeFilter === "putter") {
      list = list.filter((d) => d.type === "putter");
    }

    // Brand filter
    if (brand !== "Alle merker") {
      list = list.filter((d) => d.brand === brand);
    }

    // Active chip filter (only chips that have fn)
    if (activeChip && activeChip !== "most-stores") {
      const chip = CHIPS.find((c) => c.id === activeChip);
      if (chip?.fn) list = list.filter(chip.fn);
    }

    // Sort
    list = [...list];
    if (effectiveSort === "newest") {
      list.sort((a, b) => {
        const da = getDiscLastScraped(a.id);
        const db = getDiscLastScraped(b.id);
        if (!da && !db) return 0;
        if (!da) return 1;
        if (!db) return -1;
        return db.localeCompare(da);
      });
    } else if (effectiveSort === "price") {
      list.sort((a, b) => {
        const pa = bestPriceNOK(a) ?? Infinity;
        const pb = bestPriceNOK(b) ?? Infinity;
        return pa - pb;
      });
    } else if (effectiveSort === "stores") {
      list.sort((a, b) => storeCount(b) - storeCount(a));
    } else if (effectiveSort === "speed-asc") {
      list.sort((a, b) => a.flight.speed - b.flight.speed);
    } else if (effectiveSort === "speed-desc") {
      list.sort((a, b) => b.flight.speed - a.flight.speed);
    } else if (effectiveSort === "fade-desc") {
      list.sort((a, b) => b.flight.fade - a.flight.fade);
    } else if (effectiveSort === "turn-asc") {
      list.sort((a, b) => a.flight.turn - b.flight.turn);
    } else if (effectiveSort === "az") {
      list.sort((a, b) => a.name.localeCompare(b.name));
    }

    return list;
  }, [query, typeFilter, brand, activeChip, effectiveSort]);

  /**
   * Same offer the header dropdown makes. Suggestions come from the shared
   * core, so a misspelling gets the same help wherever it is typed — which was
   * the whole point of unifying the two.
   */
  const querySuggestions = useMemo(() => {
    if (!query.trim() || filtered.length > 0) return [];
    return suggestDiscNames(
      query,
      (discs as Disc[]).map((d) => ({
        id: d.id, name: d.name, brand: d.brand, type: d.type,
        plastics: [] as string[], player: null,
      }))
    );
  }, [query, filtered.length]);

  // Rendering all ~700 discs at once (each with an eager <img>) blows past a 30s
  // page load — page results in instead, growing as the user asks for more.
  const [visibleCount, setVisibleCount] = useState(PAGE_SIZE);
  useEffect(() => {
    setVisibleCount(PAGE_SIZE);
  }, [query, typeFilter, brand, activeChip, effectiveSort]);
  const visible = filtered.slice(0, visibleCount);

  const hasActiveFilters =
    query !== "" ||
    typeFilter !== "all" ||
    brand !== "Alle merker" ||
    sort !== "newest" ||
    activeChip !== "available";

  const [showScrollTop, setShowScrollTop] = useState(false);
  useEffect(() => {
    function onScroll() { setShowScrollTop(window.scrollY > 400); }
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  return (
    <div className="min-h-screen bg-dd-sand font-body text-dd-ink">
      <SiteHeader />

      <section className="px-4 pb-2 pt-6 md:px-8 md:pt-10">
        <div className="mx-auto max-w-6xl">
          <h1 className="font-display text-[40px] font-bold leading-none tracking-[-0.045em] md:text-6xl">Alle disker</h1>
          <p className="mt-2 text-sm text-dd-muted md:text-base">
            {discs.length} disker fra {BRAND_COUNT} merker · priser med frakt fra {STORE_COUNT} {storesLabel(STORE_COUNT)}
          </p>
          <div className="mt-5 md:max-w-[640px]">
            <SearchInput value={query} onChange={handleQuery} placeholder="Søk etter disk, merke eller plast" variant="soft" />
          </div>
        </div>
      </section>

      <main className="px-4 pb-10 pt-4 md:px-8">
        <div className="mx-auto max-w-6xl">
        {/* Type: the tabs. */}
        <div role="tablist" aria-label="Type" className="-mx-4 flex gap-1.5 overflow-x-auto px-4 pb-1 [scrollbar-width:none] md:mx-0 md:px-0">
          {TYPE_TABS.map((t) => {
            const active = typeFilter === t.id;
            return (
              <button
                key={t.id}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => handleType(t.id)}
                className={`h-11 shrink-0 rounded-2xl px-4 text-[15px] font-bold transition-colors ${
                  active ? "bg-dd-ink text-dd-paper" : "bg-dd-paper text-dd-ink hover:bg-white"
                }`}
              >
                {t.label}
              </button>
            );
          })}
        </div>

        {/* Quick filters, single-select. */}
        <div className="-mx-4 mt-3 flex gap-1.5 overflow-x-auto px-4 pb-1 [scrollbar-width:none] md:mx-0 md:flex-wrap md:px-0">
          {CHIPS.map((chip) => {
            const active = activeChip === chip.id;
            return (
              <button
                key={chip.id}
                type="button"
                aria-pressed={active}
                onClick={() => handleChip(chip.id)}
                className={`h-9 shrink-0 rounded-full px-3.5 text-sm font-semibold transition-colors ${
                  active ? "bg-dd-ink text-dd-paper" : "bg-dd-dune text-dd-ink hover:bg-dd-dune-deep/60"
                }`}
              >
                {chip.label}
              </button>
            );
          })}
        </div>

        {/* Brand and sort, then the count. */}
        <div className="mt-3 flex flex-wrap items-center gap-2">
          <select
            value={brand}
            onChange={(e) => handleBrand(e.target.value)}
            aria-label="Merke"
            className="h-10 min-w-0 flex-1 rounded-full border border-dd-line bg-dd-paper px-4 text-sm font-semibold text-dd-ink outline-none md:max-w-[240px] md:flex-none"
          >
            {BRANDS.map((b) => (
              <option key={b}>{b}</option>
            ))}
          </select>
          <select
            value={sort}
            onChange={(e) => handleSort(e.target.value as SortBy)}
            aria-label="Sorter"
            className="h-10 min-w-0 flex-1 rounded-full border border-dd-line bg-dd-paper px-4 text-sm font-semibold text-dd-ink outline-none md:max-w-[200px] md:flex-none"
          >
            {SORT_OPTIONS.map((o) => (
              <option key={o.id} value={o.id}>
                {o.label}
              </option>
            ))}
          </select>
          <span className="w-full text-sm text-dd-muted md:ml-auto md:w-auto">
            {visibleCount < filtered.length
              ? `Viser ${visibleCount} av ${filtered.length} disker`
              : `${filtered.length} ${discsLabel(filtered.length)}`}
          </span>
        </div>

        {filtered.length === 0 ? (
          <div className="mt-16 flex flex-col items-center gap-4 text-center">
            <p className="font-display text-2xl font-bold tracking-[-0.03em]">Ingen disker funnet</p>
            {querySuggestions.length > 0 && (
              <p className="text-sm">
                Mente du:{" "}
                {querySuggestions.map((name, i) => (
                  <span key={name}>
                    {i > 0 && <span className="text-dd-muted"> · </span>}
                    <button type="button" onClick={() => setQuery(name)} className="font-semibold text-dd-rust hover:underline underline-offset-4">
                      {name}
                    </button>
                  </span>
                ))}
                ?
              </p>
            )}
            {hasActiveFilters && (
              <button type="button" onClick={resetFilters} className="h-11 rounded-2xl bg-dd-ink px-5 text-sm font-bold text-dd-paper">
                Nullstill filtrene
              </button>
            )}
          </div>
        ) : (
          <ul className="mt-5 grid grid-cols-2 gap-2.5 sm:grid-cols-3 md:gap-3 lg:grid-cols-4">
            {visible.map((d) => {
              const price = bestPriceNOK(d);
              const stores = storeCount(d);
              // One badge at most, from live data first (new, popular), then
              // the hand-set edition tags in discs.js.
              const tag = isNewDrop(d.id)
                ? "new-drop"
                : isHotDisc(d.id)
                  ? "hot"
                  : (d.tags as string[]).find((t) => t !== "hot" && t !== "new" && t !== "new-drop" && BADGE_STYLES[t]);
              const badge = tag === "new-drop" ? "Ny" : tag === "hot" ? "Populær" : tag ? BADGE_STYLES[tag].label : null;
              return (
                <li key={d.id}>
                  <Link
                    href={`/disc/${d.id}`}
                    className={`flex h-full flex-col gap-2 rounded-3xl bg-dd-paper p-2.5 transition-colors hover:bg-white ${price === null ? "opacity-70" : ""}`}
                  >
                    <div className="relative aspect-square overflow-hidden rounded-2xl bg-dd-dune p-2">
                      <DiscImage src={getDiscImage(d)} name={d.name} brand={d.brand} type={d.type} fit="contain" />
                      {badge && (
                        <span className="absolute left-2 top-2 rounded-full bg-dd-paper px-2 py-0.5 text-[11px] font-bold text-dd-rust">{badge}</span>
                      )}
                    </div>
                    <div className="flex flex-1 flex-col px-1 pb-1">
                      <span className="truncate font-display text-[17px] font-bold leading-tight tracking-[-0.03em]">{d.name}</span>
                      <span className="truncate text-xs text-dd-muted">
                        {d.brand} · {TYPE_LABEL[d.type] ?? d.type}
                      </span>
                      <span className="mt-1 text-xs font-semibold tabular-nums text-dd-ink-2" title="Speed / Glide / Turn / Fade">
                        {fmtFlight(d.flight.speed)} / {fmtFlight(d.flight.glide)} / {fmtFlight(d.flight.turn)} / {fmtFlight(d.flight.fade)}
                      </span>
                      {price === null ? (
                        <span className="mt-auto pt-2 text-sm font-semibold text-dd-muted">Ikke på lager nå</span>
                      ) : (
                        <>
                          <span className="mt-auto pt-2 text-[15px] font-bold tabular-nums">fra {price} kr</span>
                          <span className="text-[11px] text-dd-muted">
                            med frakt · {stores} {storesLabel(stores)}
                          </span>
                        </>
                      )}
                    </div>
                  </Link>
                </li>
              );
            })}
          </ul>
        )}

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

      <button
        type="button"
        onClick={() => window.scrollTo({ top: 0, behavior: "smooth" })}
        aria-label="Til toppen"
        className={`fixed bottom-28 right-5 flex h-12 w-12 items-center justify-center rounded-full bg-dd-ink text-dd-paper shadow-[0_10px_30px_rgba(35,28,22,0.25)] transition-all duration-200 md:bottom-6 ${
          showScrollTop ? "scale-100 opacity-100" : "pointer-events-none scale-90 opacity-0"
        }`}
      >
        <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" aria-hidden>
          <path d="M18 15l-6-6-6 6" />
        </svg>
      </button>
    </div>
  );
}

// ── Page ─────────────────────────────────────────────────────────────────────
// BrowseContent uses useSearchParams, which requires a Suspense boundary on
// static routes (Next.js 16 requirement — see docs/use-search-params.md).

export default function BrowsePage() {
  return (
    <Suspense fallback={<div className="min-h-screen bg-dd-sand" />}>
      <BrowseContent />
    </Suspense>
  );
}
