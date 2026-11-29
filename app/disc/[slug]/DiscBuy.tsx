"use client";

// The disc page, rebuilt around the compass (CLAUDE.md): someone looking for
// a disc wants, in this order, which disc, where it is cheapest with
// shipping, and when they can have it. Everything that answers those three
// sits above the fold on a phone; flight numbers, the description and the
// price alert are support and come after.
//
// Plastic is chosen in two steps (option A, Tobba 2026-11-29): first the
// family (K3, K1), then, if the family has more than one, the variant (Glow,
// Soft, Grind …) — two choices instead of eleven. The page opens on
// "Billigst", the cheapest in-stock listing whatever its plastic, as the
// compass asks; the best-price card and every row then NAME the plastic, so
// a DX at 125 kr is never read as the same purchase as a Star. Every price
// on a chip is LANDED (with shipping), the number the best-price card uses.

import { useCallback, useMemo, useState } from "react";
import Link from "next/link";
import { DiscImage } from "@/components/DiscImage";
import { RelativeTime } from "@/components/RelativeTime";
import { SHIPPING_RATES } from "@/data/shipping-rates.js";
import { BRAND_TO_SLUG as BRAND_SLUG } from "@/lib/brands";
import { entryLandedNOK, type RichStoreEntry } from "@/lib/disc-utils";
import { cutoffLabel, deliveryLabel } from "@/lib/delivery";
import { groupFamilies, groupPlastics, plasticKey } from "@/lib/plastic";
import { dedupeByStore, FlightPathSVG, PriceAlertSignup, TYPE_LABELS_CLIENT, type DiscInfo } from "./DiscDetailClient";

type Pickup = { available: boolean; location?: string; byArrangement?: boolean };

function pickupLabel(storeKey: string): string | null {
  const p = (SHIPPING_RATES as Record<string, { pickup?: Pickup }>)[storeKey]?.pickup;
  if (!p?.available) return null;
  const head = p.byArrangement ? "Henting etter avtale" : "Gratis henting";
  return p.location ? `${head} · ${p.location}` : head;
}

/** "Gratis henting · Oslo" -> "gratis henting · Oslo": mid-sentence, place names kept. */
const lowerFirst = (s: string) => s.charAt(0).toLowerCase() + s.slice(1);

type Row = RichStoreEntry & { total: number; ship: number; plasticLabel: string | null };

function toRows(entries: RichStoreEntry[], labelOf: (p: string | null) => string | null): Row[] {
  return dedupeByStore(entries)
    .map((e) => {
      const total = entryLandedNOK(e, e);
      return { ...e, total, ship: total - e.price, plasticLabel: labelOf(e.plastic) };
    })
    .sort((a, b) => Number(b.inStock) - Number(a.inStock) || a.total - b.total);
}

function Arrow() {
  return (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
      <path d="M5 12h14M13 6l6 6-6 6" />
    </svg>
  );
}

function TruckIcon() {
  return (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
      <path d="M3 7h11v9H3zM14 10h4l3 3v3h-7" />
      <circle cx="7" cy="18" r="1.6" />
      <circle cx="17" cy="18" r="1.6" />
    </svg>
  );
}

function PinIcon() {
  return (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
      <path d="M12 21s-6-5.3-6-11a6 6 0 0 1 12 0c0 5.7-6 11-6 11z" />
      <circle cx="12" cy="10" r="2.2" />
    </svg>
  );
}

/** The dark card: the single answer to "where is it cheapest, and when". */
function BestCard({ best, plasticName, storeCount, lastUpdated, pickupFallback }: {
  best: Row;
  plasticName: string;
  storeCount: number;
  lastUpdated?: string | null;
  pickupFallback: Row | null;
}) {
  const delivery = deliveryLabel(best.storeKey);
  const cutoff = cutoffLabel(best.storeKey);
  const pickup = pickupLabel(best.storeKey);
  return (
    <section aria-label="Beste pris" className="flex flex-col gap-3 rounded-3xl bg-dd-ink p-[18px] text-dd-sand">
      <div className="flex items-baseline justify-between gap-3">
        <span className="label-caps text-dd-flame">Billigst i dag{plasticName ? ` · ${plasticName}` : ""}</span>
        <span className="text-xs text-[#BFB2A6]">med frakt</span>
      </div>
      <div className="flex items-end justify-between gap-3">
        <div className="flex min-w-0 flex-col gap-1">
          <span className="font-display text-[56px] font-bold leading-[0.88] tracking-[-0.05em] tabular-nums">{best.total} kr</span>
          <span className="text-sm text-[#BFB2A6] tabular-nums">
            {best.price} kr + {best.ship > 0 ? `${best.ship} kr frakt` : "fri frakt"}
            {best.plasticLabel ? ` · ${best.plasticLabel}` : ""}
          </span>
        </div>
        <span className="text-right text-[15px] font-bold">{best.storeName}</span>
      </div>
      <ul className="flex flex-col gap-1.5 rounded-2xl bg-dd-ink-raised p-3 text-sm">
        <li className="flex items-center gap-2">
          <span className="h-2 w-2 shrink-0 rounded-full bg-dd-drop-bright" aria-hidden />
          På lager
        </li>
        {(delivery || best.country === "SE") && (
          <li className="flex items-start gap-2">
            <span className="mt-0.5 shrink-0"><TruckIcon /></span>
            <span>
              {delivery ?? "Leveringstid ikke oppgitt av butikken"}
              {cutoff ? ` · ${lowerFirst(cutoff)}` : ""}
              {best.country === "SE" ? ` · sendes fra Sverige${best.voec ? ", mva inkludert" : ""}` : ""}
            </span>
          </li>
        )}
        {pickup ? (
          <li className="flex items-center gap-2"><PinIcon />{pickup}</li>
        ) : pickupFallback ? (
          <li className="flex items-start gap-2 text-[#D8CCBF]">
            <span className="mt-0.5 shrink-0"><PinIcon /></span>
            <span>Vil du hente selv? {pickupFallback.storeName}: {pickupFallback.total} kr, {lowerFirst(pickupLabel(pickupFallback.storeKey) ?? "")}</span>
          </li>
        ) : null}
      </ul>
      <a
        href={best.url}
        target="_blank"
        rel="noopener"
        className="flex h-[54px] items-center justify-center gap-2 rounded-2xl bg-dd-flame text-base font-bold text-dd-ink transition-transform hover:-translate-y-px"
      >
        Kjøp hos {best.storeName} <Arrow />
      </a>
      <span className="text-center text-xs text-[#BFB2A6]">
        {storeCount} {storeCount === 1 ? "butikk har" : "butikker har"} den på lager
        {lastUpdated && <RelativeTime iso={lastUpdated} prefix=" · prisene sjekket " />}
      </span>
    </section>
  );
}

function StoreRow({ row, best, showPlastic }: { row: Row; best: boolean; showPlastic: boolean }) {
  const delivery = deliveryLabel(row.storeKey);
  const pickup = pickupLabel(row.storeKey);
  return (
    <a
      href={row.url}
      target="_blank"
      rel="noopener"
      className={`grid grid-cols-[minmax(0,1fr)_auto] items-center gap-x-3 gap-y-1.5 rounded-2xl px-3.5 py-3 transition-colors ${
        best ? "bg-[#F3DDC4]" : "bg-dd-paper hover:bg-white"
      } ${row.inStock ? "" : "opacity-60"}`}
    >
      <span className="flex min-w-0 flex-col gap-0.5">
        <strong className="flex items-center gap-1.5 text-base font-semibold">
          <span className="truncate">{row.storeName}</span>
          {row.country === "SE" && <span className="rounded bg-dd-dune px-1.5 text-[10px] font-semibold text-dd-muted" title="Svensk butikk">SE</span>}
        </strong>
        <span className="text-xs text-dd-muted tabular-nums">
          {showPlastic && row.plasticLabel ? `${row.plasticLabel} · ` : ""}
          {row.price} kr + {row.ship > 0 ? `${row.ship} kr frakt` : "fri frakt"}
        </span>
      </span>
      <span className="font-display text-[22px] font-bold tracking-[-0.03em] tabular-nums">{row.total} kr</span>
      <span className="col-span-2 flex flex-wrap gap-1.5 text-xs">
        <span className={`rounded-full px-2 py-0.5 font-semibold ${row.inStock ? "bg-[#E3F3EC] text-dd-drop" : "bg-dd-dune text-dd-muted"}`}>
          {row.inStock ? "På lager" : "Utsolgt"}
        </span>
        {delivery && <span className="rounded-full bg-dd-dune px-2 py-0.5 text-dd-ink-2">{delivery}</span>}
        {pickup && <span className="rounded-full bg-dd-dune px-2 py-0.5 text-dd-ink-2">{pickup}</span>}
      </span>
    </a>
  );
}

function Chip({ active, onClick, title, sub }: { active: boolean; onClick: () => void; title: string; sub?: string }) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-pressed={active}
      className={`flex h-[52px] shrink-0 flex-col items-start justify-center gap-px rounded-2xl px-3.5 text-left ${
        active ? "bg-dd-ink text-dd-paper" : "bg-dd-paper text-dd-ink hover:bg-white"
      }`}
    >
      <span className="text-sm font-bold">{title}</span>
      {sub && <span className="text-xs opacity-75 tabular-nums">{sub}</span>}
    </button>
  );
}

/** The second step: one variant of the chosen family, name and landed price on one line. */
function VariantChip({ active, onClick, title, price }: { active: boolean; onClick: () => void; title: string; price?: string }) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-pressed={active}
      className={`flex h-9 shrink-0 items-center gap-1.5 rounded-full px-3 text-sm ${
        active ? "bg-dd-ink text-dd-paper" : "bg-dd-dune text-dd-ink hover:bg-dd-dune-deep"
      }`}
    >
      <span className="font-semibold">{title}</span>
      {price && <span className="tabular-nums opacity-75">{price}</span>}
    </button>
  );
}

export function DiscBuy({
  disc,
  discId,
  allEntries,
  lastUpdated,
  description,
}: {
  disc: DiscInfo;
  discId: string;
  allEntries: RichStoreEntry[];
  lastUpdated?: string | null;
  description?: string | null;
}) {
  const groups = useMemo(() => groupPlastics(allEntries), [allEntries]);
  const labelByKey = useMemo(() => new Map(groups.map((g) => [g.key, g.label])), [groups]);
  const labelOf = useCallback((p: string | null) => (p ? labelByKey.get(plasticKey(p)) ?? p : null), [labelByKey]);
  const showPlasticChips = groups.length >= 2;

  // Landed "fra"-price per plastic, in stock only: what the chip promises is
  // what the best-price card will show when you tap it.
  const landedFrom = useMemo(() => {
    const m = new Map<string, number>();
    for (const e of allEntries) {
      if (!e.inStock || !e.plastic) continue;
      const k = plasticKey(e.plastic);
      const t = entryLandedNOK(e, e);
      if (!m.has(k) || t < m.get(k)!) m.set(k, t);
    }
    return m;
  }, [allEntries]);
  const landedAll = useMemo(() => {
    const totals = allEntries.filter((e) => e.inStock).map((e) => entryLandedNOK(e, e));
    return totals.length ? Math.min(...totals) : null;
  }, [allEntries]);

  // Families, cheapest first (sold-out ones last), and within the chosen
  // family its variants the same way.
  const priceOf = useCallback((key: string) => landedFrom.get(key) ?? Infinity, [landedFrom]);
  const families = useMemo(
    () =>
      groupFamilies(groups)
        .map((f) => ({
          ...f,
          from: Math.min(...f.members.map((m) => priceOf(m.key))),
          members: [...f.members].sort((a, b) => priceOf(a.key) - priceOf(b.key)),
        }))
        .sort((a, b) => a.from - b.from),
    [groups, priceOf],
  );
  const familyOf = useMemo(() => {
    const m = new Map<string, string>();
    for (const f of families) for (const g of f.members) m.set(g.key, f.key);
    return m;
  }, [families]);

  // null family = "Billigst": every plastic, cheapest first.
  const [family, setFamily] = useState<string | null>(null);
  const [plastic, setPlastic] = useState<string | null>(null);
  const [edition, setEdition] = useState<string | null>(null);
  const chosenFamily = families.find((f) => f.key === family) ?? null;
  const pick = (f: string | null, p: string | null) => {
    setFamily(f);
    setPlastic(p);
    setEdition(null);
  };

  const plasticEntries = useMemo(
    () =>
      allEntries.filter((e) => {
        if (family === null) return true;
        if (!e.plastic) return false;
        const k = plasticKey(e.plastic);
        return plastic !== null ? k === plastic : familyOf.get(k) === family;
      }),
    [allEntries, family, plastic, familyOf],
  );
  const editions = useMemo(() => [...new Set(plasticEntries.map((e) => e.edition).filter(Boolean) as string[])], [plasticEntries]);
  const entries = useMemo(
    () => (edition ? plasticEntries.filter((e) => e.edition === edition) : plasticEntries),
    [plasticEntries, edition],
  );

  // One row per store. Under "Alle plaster" each row names its plastic, so a
  // DX row is never read as the same purchase as a Star one.
  const rows = useMemo(() => toRows(entries, labelOf), [entries, labelOf]);
  const best = rows.find((r) => r.inStock) ?? null;
  const inStockStores = rows.filter((r) => r.inStock).length;
  const pickupFallback = best && !pickupLabel(best.storeKey) ? rows.find((r) => r.inStock && pickupLabel(r.storeKey)) ?? null : null;
  // Rows name their plastic whenever more than one plastic is in view.
  const showPlasticOnRows = plastic === null && (chosenFamily ? chosenFamily.members.length > 1 : showPlasticChips);

  // In a family, one line offers a cheaper family rather than hiding it.
  const cheaper = useMemo(() => {
    if (!chosenFamily || !Number.isFinite(chosenFamily.from)) return null;
    const alt = families.find((f) => f.from < chosenFamily.from);
    return alt ? { key: alt.key, label: alt.label, total: alt.from } : null;
  }, [families, chosenFamily]);

  // The card names the plastic it is actually showing, never "alle plaster".
  const plasticName = (best && labelOf(best.plastic)) ?? (plastic ? labelByKey.get(plastic) ?? plastic : chosenFamily?.label ?? "");
  const typeLabel = TYPE_LABELS_CLIENT[disc.type] ?? disc.type;
  const { speed, glide, turn, fade } = disc.flight;

  return (
    <div className="font-body text-dd-ink">
      {/* minmax(0,1fr) on phones too: an implicit grid column sizes to its
          widest child, and the scrolling plastic-chip row would widen the
          whole page past the screen. */}
      <div className="mx-auto grid max-w-6xl grid-cols-[minmax(0,1fr)] gap-6 px-4 pb-28 pt-4 md:grid-cols-[minmax(0,0.9fr)_minmax(0,1.1fr)] md:gap-10 md:px-8 md:pb-16">
        {/* ── Which disc ─────────────────────────────────────────────── */}
        <div className="flex flex-col gap-4 md:sticky md:top-24 md:self-start">
          <div className="flex items-center gap-4 md:flex-col md:items-stretch">
            <div className="flex h-[88px] w-[88px] shrink-0 items-center justify-center overflow-hidden rounded-[22px] bg-dd-dune md:h-auto md:w-full md:aspect-square md:rounded-3xl md:p-8">
              <DiscImage src={disc.image} name={disc.name} brand={disc.brand} type={disc.type} fit="contain" />
            </div>
            <div className="flex min-w-0 flex-col gap-0.5">
              <span className="text-sm text-dd-muted">
                <Link href={`/brand/${BRAND_SLUG[disc.brand]}/`} className="hover:text-dd-ink">{disc.brand}</Link>
                {" · "}
                {typeLabel}
                {disc.player ? ` · ${disc.player}` : ""}
              </span>
              <h1 className="font-display text-[44px] font-bold leading-[0.95] tracking-[-0.045em] md:text-6xl">{disc.name}</h1>
              <span className="text-sm font-semibold text-dd-muted tabular-nums" title="Speed / Glide / Turn / Fade">
                {speed} / {glide} / {turn} / {fade}
              </span>
            </div>
          </div>
        </div>

        <div className="flex flex-col gap-4">
          {/* ── Which plastic ────────────────────────────────────────── */}
          {showPlasticChips && (
            <div className="flex flex-col gap-2">
              <span className="text-[13px] font-semibold text-dd-muted">Hvilken plast?</span>
              <div role="group" aria-label="Velg plast" className="-mx-4 flex gap-2 overflow-x-auto px-4 pb-1 [scrollbar-width:none] md:mx-0 md:flex-wrap md:px-0">
                <Chip
                  active={family === null}
                  onClick={() => pick(null, null)}
                  title="Billigst"
                  sub={landedAll != null ? `${landedAll} kr` : undefined}
                />
                {families.map((f) => (
                  <Chip
                    key={f.key}
                    active={family === f.key}
                    onClick={() => pick(f.key, null)}
                    title={f.label}
                    sub={Number.isFinite(f.from) ? `fra ${f.from} kr` : "utsolgt"}
                  />
                ))}
              </div>
              {chosenFamily && chosenFamily.members.length > 1 && (
                <div role="group" aria-label={`Velg variant av ${chosenFamily.label}`} className="-mx-4 flex gap-1.5 overflow-x-auto px-4 pb-1 [scrollbar-width:none] md:mx-0 md:flex-wrap md:px-0">
                  <VariantChip active={plastic === null} onClick={() => pick(chosenFamily.key, null)} title={`Alle ${chosenFamily.label}`} />
                  {chosenFamily.members.map((m) => (
                    <VariantChip
                      key={m.key}
                      active={plastic === m.key}
                      onClick={() => pick(chosenFamily.key, m.key)}
                      title={m.variantLabel}
                      price={landedFrom.has(m.key) ? `${landedFrom.get(m.key)}` : "utsolgt"}
                    />
                  ))}
                </div>
              )}
              {cheaper && (
                <button
                  type="button"
                  onClick={() => pick(cheaper.key, null)}
                  className="self-start text-left text-sm text-dd-rust underline decoration-dotted underline-offset-2"
                >
                  Billigere i {cheaper.label}: fra {cheaper.total} kr
                </button>
              )}
              {/* Editions only once a family is chosen, on one scrolling line:
                  on "Billigst" they would push the price below the fold. */}
              {family !== null && editions.length > 0 && (
                <div className="-mx-4 flex gap-2 overflow-x-auto px-4 pb-1 pt-1 [scrollbar-width:none] md:mx-0 md:flex-wrap md:px-0" role="group" aria-label="Velg utgave">
                  <button type="button" aria-pressed={edition === null} onClick={() => setEdition(null)} className={`shrink-0 rounded-full px-3 py-1.5 text-sm font-semibold ${edition === null ? "bg-dd-ink text-dd-paper" : "bg-dd-paper"}`}>Alle utgaver</button>
                  {editions.map((ed) => (
                    <button key={ed} type="button" aria-pressed={edition === ed} onClick={() => setEdition(ed)} className={`shrink-0 rounded-full px-3 py-1.5 text-sm font-semibold ${edition === ed ? "bg-dd-ink text-dd-paper" : "bg-dd-paper"}`}>{ed}</button>
                  ))}
                </div>
              )}
            </div>
          )}

          {/* ── Where cheapest, and when ─────────────────────────────── */}
          {best ? (
            <BestCard best={best} plasticName={plasticName} storeCount={inStockStores} lastUpdated={lastUpdated} pickupFallback={pickupFallback} />
          ) : (
            <section className="rounded-3xl bg-dd-paper p-5">
              <span className="label-caps text-dd-rust">Ikke på lager nå</span>
              <p className="mt-2 text-[15px] leading-relaxed text-dd-ink-2">
                {rows.length > 0
                  ? `Ingen av butikkene har ${disc.name}${family && plasticName ? ` i ${plasticName}` : ""} på lager i dag. Legg inn et varsel under, så sier vi fra når den kommer inn.`
                  : `Vi har ikke funnet ${disc.name} hos noen av butikkene ennå. Legg inn et varsel, så sier vi fra.`}
              </p>
            </section>
          )}

          {rows.length > 0 && (
            <section aria-label="Alle butikker" className="flex flex-col gap-2 pt-2">
              <div className="flex items-baseline justify-between">
                <h2 className="font-display text-2xl font-bold tracking-[-0.03em]">Alle butikker</h2>
                <span className="text-[13px] text-dd-muted">billigst først, med frakt</span>
              </div>
              {rows.map((r) => (
                <StoreRow key={`${r.storeKey}-${r.url}`} row={r} best={best === r} showPlastic={showPlasticOnRows} />
              ))}
              <p className="pt-1 text-xs text-dd-muted">
                Prisene er med mva. Leveringstid står der butikken selv oppgir den.
              </p>
            </section>
          )}

          {/* ── Support ──────────────────────────────────────────────── */}
          <PriceAlertSignup discId={discId} discName={disc.name} inline />

          {description && (
            <section className="flex flex-col gap-2 pt-2">
              <h2 className="font-display text-[22px] font-bold tracking-[-0.03em]">Om {disc.name}</h2>
              <p className="text-[15px] leading-relaxed text-dd-ink-2">{description}</p>
            </section>
          )}

          <section className="flex flex-col gap-3 pt-2">
            <h2 className="font-display text-[22px] font-bold tracking-[-0.03em]">Slik flyr den</h2>
            <div className="grid grid-cols-4 gap-2">
              {[["Speed", speed], ["Glide", glide], ["Turn", turn], ["Fade", fade]].map(([k, v]) => (
                <div key={k} className="flex flex-col items-center gap-0.5 rounded-2xl bg-dd-paper py-2.5">
                  <span className="font-display text-[28px] font-bold tabular-nums">{v}</span>
                  <span className="text-xs text-dd-muted">{k}</span>
                </div>
              ))}
            </div>
            <div className="rounded-2xl bg-dd-paper p-3">
              <FlightPathSVG flight={disc.flight} />
            </div>
          </section>
        </div>
      </div>

      {/* Fixed buy line on phones: the answer stays one thumb away. */}
      {best && (
        <div
          className="fixed inset-x-0 bottom-0 z-40 flex items-center gap-3 border-t border-dd-line bg-dd-paper/95 px-4 pt-3 backdrop-blur-md md:hidden"
          style={{ paddingBottom: "calc(12px + env(safe-area-inset-bottom))" }}
        >
          <span className="flex min-w-0 flex-1 flex-col">
            <strong className="font-display text-[22px] tracking-[-0.03em] tabular-nums">{best.total} kr</strong>
            <span className="truncate text-xs text-dd-muted">{best.storeName} · {best.plasticLabel ?? plasticName}</span>
          </span>
          <a href={best.url} target="_blank" rel="noopener" className="flex h-[50px] shrink-0 items-center gap-2 rounded-[14px] bg-dd-flame px-[18px] font-bold text-dd-ink">
            Til butikken <Arrow />
          </a>
        </div>
      )}
    </div>
  );
}
