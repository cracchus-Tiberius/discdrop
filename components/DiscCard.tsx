import Link from "next/link";
import { DiscImage } from "@/components/DiscImage";
import { getDiscImage, getScrapedPrice } from "@/lib/disc-utils";
import { storesLabel } from "@/lib/pluralize";
import type { discs } from "@/data/discs.js";

type Disc = (typeof discs)[number];

export const TYPE_LABEL: Record<string, string> = {
  distance: "Driver",
  fairway: "Fairway",
  midrange: "Midrange",
  putter: "Putter",
};

const fmt = (n: number) => String(n).replace("-", "−");

/**
 * The disc card of the new design (front page, Alle disker, merkesider):
 * cut-out photo on dune, name, brand · type, flight numbers on one line, and
 * the cheapest LANDED price with the number of stores that have it in stock.
 * At most one badge, decided by the caller.
 */
export function DiscCard({ disc, badge, hidden = false }: { disc: Disc; badge?: string | null; hidden?: boolean }) {
  const { price, inStockCount } = getScrapedPrice(disc.id);
  const { speed, glide, turn, fade } = disc.flight;
  return (
    <Link
      href={`/disc/${disc.id}`}
      className={`flex h-full flex-col gap-2 rounded-3xl bg-dd-paper p-2.5 transition-colors hover:bg-white ${price === null ? "opacity-70" : ""} ${hidden ? "hidden" : ""}`}
    >
      <div className="relative aspect-square overflow-hidden rounded-2xl bg-dd-dune p-2">
        <DiscImage src={getDiscImage(disc)} name={disc.name} brand={disc.brand} type={disc.type} fit="contain" />
        {badge && <span className="absolute left-2 top-2 rounded-full bg-dd-paper px-2 py-0.5 text-[11px] font-bold text-dd-rust">{badge}</span>}
      </div>
      <div className="flex flex-1 flex-col px-1 pb-1">
        <span className="truncate font-display text-[17px] font-bold leading-tight tracking-[-0.03em] text-dd-ink">{disc.name}</span>
        <span className="truncate text-xs text-dd-muted">
          {disc.brand} · {TYPE_LABEL[disc.type] ?? disc.type}
        </span>
        <span className="mt-1 text-xs font-semibold tabular-nums text-dd-ink-2" title="Speed / Glide / Turn / Fade">
          {fmt(speed)} / {fmt(glide)} / {fmt(turn)} / {fmt(fade)}
        </span>
        {price === null ? (
          <span className="mt-auto pt-2 text-sm font-semibold text-dd-muted">Ikke på lager nå</span>
        ) : (
          <>
            <span className="mt-auto pt-2 text-[15px] font-bold tabular-nums text-dd-ink">fra {price} kr</span>
            <span className="text-[11px] text-dd-muted">
              med frakt · {inStockCount} {storesLabel(inStockCount)}
            </span>
          </>
        )}
      </div>
    </Link>
  );
}
