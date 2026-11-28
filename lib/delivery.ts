// lib/delivery.ts — turns a store's published delivery time
// (data/delivery-times.js) into the short line the site shows next to its
// price. Returns null when the store publishes nothing usable: the site then
// says nothing, rather than inventing an estimate.
import { DELIVERY_TIMES } from "@/data/delivery-times.js";

type Delivery = {
  days: [number, number] | null;
  cutoff: string | null;
  ships: string | null;
};

export function deliveryFor(storeKey: string): Delivery | null {
  return (DELIVERY_TIMES as unknown as Record<string, Delivery>)[storeKey] ?? null;
}

function capitalize(s: string): string {
  return s.charAt(0).toUpperCase() + s.slice(1);
}

/** "Fremme om 1–5 virkedager", "Sendes samme dag", or null. */
export function deliveryLabel(storeKey: string): string | null {
  const d = deliveryFor(storeKey);
  if (!d) return null;
  if (d.days) {
    const [min, max] = d.days;
    return min === max ? `Fremme om ${min} virkedag${min === 1 ? "" : "er"}` : `Fremme om ${min}–${max} virkedager`;
  }
  return d.ships ? capitalize(d.ships) : null;
}

/** "Bestill før kl. 14 på hverdager" or null. */
export function cutoffLabel(storeKey: string): string | null {
  const c = deliveryFor(storeKey)?.cutoff;
  if (!c) return null;
  const [h, m] = c.split(":");
  return `Bestill før kl. ${m === "00" ? h : `${h}:${m}`} på hverdager`;
}
