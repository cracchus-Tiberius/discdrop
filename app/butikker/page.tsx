import type { Metadata } from "next";
import { PickupBadge } from "@/components/PickupBadge";
import { SiteHeader } from "@/components/SiteHeader";
import { SiteFooter } from "@/components/SiteFooter";
import scrapedPrices from "@/data/scraped-prices.json";
import { STORE_PROFILES } from "@/data/store-profiles.js";

export const metadata: Metadata = {
  title: "Butikkene vi sammenligner | DiscDrop",
  description:
    "Se hvilke nettbutikker DiscDrop henter priser fra, og bli kjent med hver enkelt butikk i deres egne ord.",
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

function countDiscsForStore(storeKey: string): number {
  let count = 0;
  for (const entries of Object.values(scrapedPrices.prices)) {
    if ((entries as { store: string }[]).some((e) => e.store === storeKey)) count++;
  }
  return count;
}

export default function ButikkerPage() {
  const storeKeys = Object.keys(stores).sort(
    (a, b) => countDiscsForStore(b) - countDiscsForStore(a)
  );

  return (
    <div className="min-h-screen bg-dd-paper">
      <SiteHeader />

      <main className="mx-auto max-w-5xl px-6 py-14 sm:px-8">
        <h1 className="mb-2 text-4xl font-bold tracking-tight text-dd-ink">
          Butikkene vi sammenligner
        </h1>
        <p className="mb-12 max-w-2xl text-[#231C1699]">
          DiscDrop sammenligner priser fra {storeKeys.length} nettbutikker i Norge og
          Sverige, oppdatert daglig. Her er hver enkelt butikk i deres egne ord —
          hentet fra deres egne nettsider.
        </p>

        <div className="grid gap-6 sm:grid-cols-2">
          {storeKeys.map((key) => {
            const store = stores[key];
            const profile = STORE_PROFILES[key as keyof typeof STORE_PROFILES];
            const discCount = countDiscsForStore(key);
            const isSweden = store.country === "SE";

            return (
              <div
                key={key}
                className="flex flex-col rounded-3xl bg-white p-6"
              >
                <div className="mb-1 flex items-start justify-between gap-3">
                  <h2 className="text-xl font-bold text-dd-ink">{store.name}</h2>
                  <span className="shrink-0 rounded-full bg-dd-dune px-2.5 py-1 text-[11px] font-semibold text-[#231C1699]">
                    {isSweden ? "🇸🇪 Sverige" : "🇳🇴 Norge"}
                  </span>
                </div>

                {profile && (
                  <p className="mb-3 -rotate-1 self-start rounded-lg bg-dd-flame px-2.5 py-1 text-xs font-bold text-dd-ink">
                    {profile.tagline}
                  </p>
                )}

                {profile && (
                  <p className="mb-4 text-sm leading-relaxed text-[#231C16CC]">
                    {profile.blurb}
                  </p>
                )}

                <div className="mt-auto space-y-1 border-t border-[#231C1614] pt-4 text-[12px] text-[#231C1699]">
                  <p>{discCount} disker i vår prisdatabase</p>
                  <p>
                    {/* Leads with the floor, always. The rate is the cheapest
                        tier one disc qualifies for, so "fra" is doing real
                        work — a heavier order pays more. Putting the free
                        threshold first read as the headline number when it is
                        the exception. */}
                    {`Frakt fra kr ${store.shipping}`}
                    {store.freeShippingOver ? ` · fri over kr ${store.freeShippingOver}` : ""}
                    {isSweden && store.voec && " · MVA inkludert (VOEC)"}
                  </p>
                <div className="mt-2"><PickupBadge storeKey={key} /></div>
                </div>

                <a
                  href={store.url}
                  target="_blank"
                  rel="noopener"
                  className="mt-4 inline-flex w-fit items-center gap-1.5 rounded-full bg-dd-ink px-4 py-2 text-sm font-semibold text-dd-paper transition-transform"
                >
                  Besøk butikken ↗
                </a>
              </div>
            );
          })}
        </div>
      </main>

      <SiteFooter />
    </div>
  );
}
