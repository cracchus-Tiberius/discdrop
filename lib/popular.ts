// lib/popular.ts — which discs "Populære disker" shows.
//
// data/norsk-topp.json ("Mest solgt") is built daily from the bestseller
// orders the stores themselves publish (scripts/build-norsk-topp.js). Until
// it has a real list — the first daily run after it shipped, or a day too
// few stores answered — the homepage keeps the older US feed in
// data/top-sellers.json, so the section is never empty.
import norskTopp from "@/data/norsk-topp.json";
import topSellers from "@/data/top-sellers.json";

const MIN_FOR_NORWEGIAN = 10;

type NorskTopp = { top: { discId: string }[]; storesCounted: string[] };
const nt = norskTopp as unknown as NorskTopp;

export const popularSource: "norsk" | "fallback" = nt.top.length >= MIN_FOR_NORWEGIAN ? "norsk" : "fallback";

/** How many stores the Norwegian list rests on (0 when it is not in use). */
export const popularStoreCount: number = popularSource === "norsk" ? nt.storesCounted.length : 0;

export function popularDiscIds(n: number): string[] {
  if (popularSource === "norsk") return nt.top.slice(0, n).map((t) => t.discId);
  return topSellers.discs
    .filter((d) => d.catalogId !== null)
    .slice(0, n)
    .map((d) => d.catalogId as string);
}
