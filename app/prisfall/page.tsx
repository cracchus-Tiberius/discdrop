"use client";

import Link from "next/link";
import { useState } from "react";
import { SiteHeader } from "@/components/SiteHeader";
import { SiteFooter } from "@/components/SiteFooter";
import { DiscImage } from "@/components/DiscImage";
import { PriceAlertInline } from "@/components/PriceAlertInline";
import {
  getPriceDropGroups,
  getWeekStats,
  dropRowWeekdayLabel,
  hasPriceDropsData,
  type PriceDropRow,
} from "@/lib/price-drops";
import { storesLabel } from "@/lib/pluralize";

function BellButton({ open, onClick }: { open: boolean; onClick: () => void }) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-pressed={open}
      aria-label="Sett prisvarsel for denne disken"
      className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-full transition-colors ${
        open ? "bg-dd-ink" : "bg-dd-dune hover:bg-dd-dune-deep/60"
      }`}
    >
      <svg width={18} height={18} viewBox="0 0 24 24" fill="none" stroke={open ? "#F26A1B" : "#231C16"} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
        <path d="M18 8A6 6 0 0 0 6 8c0 7-3 9-3 9h18s-3-2-3-9" />
        <path d="M13.73 21a2 2 0 0 1-3.46 0" />
      </svg>
    </button>
  );
}

/**
 * One drop, the same row in every group: the photo, name and plastic · store
 * on the left, the new landed price over the old one and the cut on the
 * right. Today's rows also carry the price-alert bell, which opens the alert
 * form under the row. A weekday label leads the row in "Tidligere denne uka",
 * which spans several days.
 */
function DropRow({ row, weekday, alert }: { row: PriceDropRow; weekday?: string; alert: boolean }) {
  const [alertOpen, setAlertOpen] = useState(false);
  const alertDiscs = [{ discId: row.discId, name: row.name, brand: row.brand, newPrice: row.newPrice }];
  return (
    <li className="rounded-2xl bg-dd-paper">
      <div className="flex items-center gap-1 pr-2">
        <Link href={`/disc/${row.discId}`} className="grid min-w-0 flex-1 grid-cols-[56px_minmax(0,1fr)_auto] items-center gap-3 rounded-2xl p-2.5 pr-1 transition-colors hover:bg-white">
          <span className="h-14 w-14 overflow-hidden rounded-xl bg-dd-dune p-1">
            <DiscImage src={row.image ?? ""} name={row.name} brand={row.brand} type={row.type} fit="contain" />
          </span>
          <span className="min-w-0">
            {weekday && <span className="label-caps block text-[11px] text-dd-muted">{weekday}</span>}
            <span className="block truncate font-display text-[17px] font-bold tracking-[-0.03em] text-dd-ink">{row.name}</span>
            <span className="block truncate text-xs text-dd-muted">
              {[row.brand, row.plastic, row.storeName].filter(Boolean).join(" · ")}
            </span>
          </span>
          <span className="flex flex-col items-end gap-0.5">
            <span className="text-[17px] font-bold tabular-nums text-dd-ink">{row.newPrice} kr</span>
            <span className="flex items-center gap-1.5 text-xs tabular-nums">
              <s className="text-dd-muted">{row.oldPrice}</s>
              <span className="rounded-full bg-[#E3F3EC] px-1.5 py-px font-bold text-dd-drop">−{Math.abs(row.pct)} %</span>
            </span>
          </span>
        </Link>
        {alert && <BellButton open={alertOpen} onClick={() => setAlertOpen((v) => !v)} />}
      </div>
      {alertOpen && (
        <div className="px-3 pb-3">
          <PriceAlertInline discs={alertDiscs} />
        </div>
      )}
    </li>
  );
}

export default function PrisfallPage() {
  const groups = getPriceDropGroups();
  const weekStats = getWeekStats();

  return (
    <div className="min-h-screen bg-dd-sand font-body text-dd-ink">
      <SiteHeader />
      <main className="px-4 pb-14 pt-6 md:px-8 md:pt-10">
        <div className="mx-auto max-w-3xl">
          <h1 className="font-display text-[40px] font-bold leading-none tracking-[-0.045em] md:text-6xl">Prisfall</h1>
          <p className="mt-2 max-w-[60ch] text-sm leading-relaxed text-dd-muted md:text-base">
            De største priskuttene vi har fanget opp, størst først. Alle priser er med frakt.
          </p>
          {weekStats && (
            <div className="mt-4 flex flex-wrap gap-1.5 text-sm">
              <span className="rounded-full bg-dd-paper px-3 py-1.5 font-semibold tabular-nums">{weekStats.count} prisfall denne uka</span>
              <span className="rounded-full bg-[#E3F3EC] px-3 py-1.5 font-semibold tabular-nums text-dd-drop">Største −{Math.abs(weekStats.biggestPct)} %</span>
              <span className="rounded-full bg-dd-paper px-3 py-1.5 font-semibold tabular-nums">
                {weekStats.storeCount} {storesLabel(weekStats.storeCount)}
              </span>
            </div>
          )}

          {!hasPriceDropsData || groups.length === 0 ? (
            <p className="py-16 text-center text-sm text-dd-muted">Ingen store prisfall akkurat nå. Sjekk igjen i morgen.</p>
          ) : (
            <div className="mt-8 flex flex-col gap-8">
              {groups.map((group) => (
                <section key={group.bucket}>
                  <h2 className="label-caps mb-2.5 text-dd-rust">{group.label}</h2>
                  <ul className="flex flex-col gap-2">
                    {group.rows.map((row) => (
                      <DropRow
                        key={`${row.discId}-${row.storeName}-${row.plastic}`}
                        row={row}
                        weekday={group.bucket === "earlier-this-week" ? dropRowWeekdayLabel(row.date) : undefined}
                        alert={group.bucket === "today"}
                      />
                    ))}
                  </ul>
                </section>
              ))}
            </div>
          )}

          <p className="mt-10 max-w-[70ch] text-xs leading-relaxed text-dd-muted">
            Prisene er totalpris levert, basert på våre egne målinger, ikke butikkenes «førpris». Et prisfall telles bare når
            det er en ny bunnotering de siste 7 dagene, ikke bare lavere enn dagen før.
          </p>
        </div>
      </main>
      <SiteFooter />
    </div>
  );
}
