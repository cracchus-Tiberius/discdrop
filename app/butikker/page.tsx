import type { Metadata } from "next";
import { PickupBadge } from "@/components/PickupBadge";
import { SiteHeader } from "@/components/SiteHeader";
import { SiteFooter } from "@/components/SiteFooter";
import scrapedPrices from "@/data/scraped-prices.json";
import { STORE_PROFILES } from "@/data/store-profiles.js";
import { currentDiscCountForStore, liveStoreKeys } from "@/lib/disc-utils";
import { cutoffLabel, deliveryLabel } from "@/lib/delivery";
import { storesLabel } from "@/lib/pluralize";

export const metadata: Metadata = {
  title: "Butikkene vi sammenligner | DiscDrop",
  description:
    "Se hvilke nettbutikker DiscDrop henter priser fra, hva frakten koster og når disken er fremme, og bli kjent med hver butikk i deres egne ord.",
};

type StoreMeta = {
  name: string;
  url: string;
  freeShippingOver?: number;
  shipping: number;
  country?: string;
  voec?: boolean;
};

const stores = scrapedPrices.stores as Record<string, StoreMeta>;

/**
 * The stores, biggest selection first. What a visitor needs from this page is
 * the same as on a disc page — what does shipping cost, and when is it here —
 * so those lead each card; the store's own words come after. A store whose
 * prices we don't show right now (it blocks our collection, see CLAUDE.md
 * "Scraper") is listed last and says so, rather than being left out.
 */
export default function ButikkerPage() {
  const rows = Object.keys(stores)
    .map((key) => ({ key, store: stores[key], count: currentDiscCountForStore(key), live: liveStoreKeys.has(key) }))
    .sort((a, b) => Number(b.live) - Number(a.live) || b.count - a.count);
  const live = rows.filter((r) => r.live).length;

  return (
    <div className="min-h-screen bg-dd-sand font-body text-dd-ink">
      <SiteHeader />

      <main className="px-4 pb-14 pt-6 md:px-8 md:pt-10">
        <div className="mx-auto max-w-6xl">
          <h1 className="font-display text-[40px] font-bold leading-[0.98] tracking-[-0.045em] md:text-6xl">Butikkene</h1>
          <p className="mt-2 max-w-[62ch] text-[15px] leading-relaxed text-dd-ink-2 md:text-lg">
            Prisene hentes hver morgen fra {live} forskjellige {storesLabel(live)}. Her er informasjon om alle {live}: hva de tar
            for frakt, hvor fort de sender, og hvem de er, med deres egne ord.
          </p>

          <ul className="mt-8 grid gap-3 md:grid-cols-2">
            {rows.map(({ key, store, count, live: isLive }) => {
              const profile = STORE_PROFILES[key as keyof typeof STORE_PROFILES];
              const isSweden = store.country === "SE";
              const delivery = deliveryLabel(key);
              const cutoff = cutoffLabel(key);
              return (
                <li key={key} className={`flex flex-col rounded-3xl bg-dd-paper p-5 md:p-6 ${isLive ? "" : "opacity-75"}`}>
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <h2 className="font-display text-2xl font-bold tracking-[-0.035em]">{store.name}</h2>
                      {profile && profile.tagline !== store.name && <p className="mt-0.5 text-sm text-dd-muted">{profile.tagline}</p>}
                    </div>
                    <span className="shrink-0 rounded-full bg-dd-dune px-2.5 py-1 text-xs font-semibold text-dd-ink-2">
                      {isSweden ? "Sverige" : "Norge"}
                    </span>
                  </div>

                  <dl className="mt-4 grid grid-cols-2 gap-2 text-sm">
                    <div className="rounded-2xl bg-dd-dune/60 px-3.5 py-2.5">
                      <dt className="text-xs text-dd-muted">Frakt</dt>
                      <dd className="font-semibold tabular-nums">
                        fra {store.shipping} kr
                        {store.freeShippingOver ? <span className="block text-xs font-normal text-dd-ink-2">fri over {store.freeShippingOver} kr</span> : null}
                      </dd>
                    </div>
                    <div className="rounded-2xl bg-dd-dune/60 px-3.5 py-2.5">
                      <dt className="text-xs text-dd-muted">Levering</dt>
                      <dd className="font-semibold">
                        {delivery ?? "Ikke oppgitt av butikken"}
                        {cutoff && <span className="block text-xs font-normal text-dd-ink-2">{cutoff}</span>}
                      </dd>
                    </div>
                  </dl>

                  <div className="mt-3 flex flex-wrap items-center gap-1.5 text-xs">
                    <span className="rounded-full bg-dd-dune px-2.5 py-1 font-semibold text-dd-ink-2 tabular-nums">
                      {isLive ? `${count} disker med pris i dag` : "Priser vises ikke nå"}
                    </span>
                    {isSweden && store.voec && (
                      <span className="rounded-full bg-dd-dune px-2.5 py-1 font-semibold text-dd-ink-2">Sendes fra Sverige, mva inkludert</span>
                    )}
                    <PickupBadge storeKey={key} />
                  </div>

                  {!isLive && (
                    <p className="mt-3 text-sm leading-relaxed text-dd-ink-2">
                      Vi får ikke hentet priser herfra akkurat nå, så vi viser ingen priser fra denne butikken før det fungerer igjen.
                    </p>
                  )}

                  {profile && <p className="mt-4 text-sm leading-relaxed text-dd-ink-2">{profile.blurb}</p>}

                  <a
                    href={store.url}
                    target="_blank"
                    rel="noopener"
                    className="mt-5 inline-flex h-11 w-fit items-center gap-1.5 rounded-2xl bg-dd-ink px-4 text-sm font-bold text-dd-paper"
                  >
                    Besøk {store.name} ↗
                  </a>
                </li>
              );
            })}
          </ul>
        </div>
      </main>

      <SiteFooter />
    </div>
  );
}
