import Link from "next/link";
import { capPerBrand, getPriceDropRows, hasPriceDropsData, type PriceDropRow } from "@/lib/price-drops";

const MAX_ITEMS = 12;

/**
 * Still at the dropped price today. price-changes.json can carry a drop
 * whose price has since bounced back (history ends above newPrice) — an open
 * bug on /prisfall itself. A ticker that says "159" for a disc that costs
 * 234 again is worse than one item fewer, so those are left out here.
 */
function stillDown(row: PriceDropRow): boolean {
  const last = row.history[row.history.length - 1];
  return last === undefined || last <= row.newPrice;
}

export function tickerRows(): PriceDropRow[] {
  return capPerBrand(getPriceDropRows("week").filter(stillDown))
    .sort((a, b) => a.pct - b.pct)
    .slice(0, MAX_ITEMS);
}

function Item({ row, hidden }: { row: PriceDropRow; hidden?: boolean }) {
  return (
    <Link
      href={`/disc/${row.discId}`}
      tabIndex={hidden ? -1 : undefined}
      className="flex shrink-0 items-baseline gap-2 hover:text-white"
    >
      <span className="uppercase">{row.name}</span>
      <span>{row.newPrice}</span>
      <span className="text-dd-drop-bright">↓{Math.abs(row.pct)}%</span>
    </Link>
  );
}

/**
 * The dark band under the hero: this week's biggest price drops scrolling
 * past. Pauses on hover/focus and stands still under
 * prefers-reduced-motion. Renders nothing on a day with no drops.
 */
export function PrisTicker() {
  const rows = tickerRows();
  if (!hasPriceDropsData || rows.length === 0) return null;
  const seconds = Math.max(24, rows.length * 5);

  return (
    <div className="font-body flex h-11 items-center overflow-hidden bg-dd-ink text-[15px] font-semibold text-dd-sand tabular-nums md:h-12 md:text-base">
      <Link
        href="/prisfall"
        className="label-caps relative z-10 flex h-full shrink-0 items-center gap-2 bg-dd-ink pl-4 pr-4 text-dd-flame shadow-[12px_0_12px_-4px_var(--color-dd-ink)] hover:text-white md:pl-8"
      >
        PRISFALL
        <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
          <path d="M5 12h14M13 6l6 6-6 6" />
        </svg>
      </Link>
      <div className="min-w-0 flex-1 overflow-hidden">
        <div
          className="dd-marquee flex w-max gap-7 pr-7"
          style={{ "--dd-marquee-s": `${seconds}s` } as React.CSSProperties}
        >
          {rows.map((r) => (
            <Item key={`a-${r.discId}-${r.storeName}`} row={r} />
          ))}
          <span aria-hidden className="contents">
            {rows.map((r) => (
              <Item key={`b-${r.discId}-${r.storeName}`} row={r} hidden />
            ))}
          </span>
        </div>
      </div>
    </div>
  );
}
