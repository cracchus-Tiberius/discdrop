import Link from "next/link";
import { getWeekIndex } from "@/lib/new-in-stores";
import { bareDropsLabel, bareStockingsLabel } from "@/lib/pluralize";

const SHORT_MONTHS = [
  "jan", "feb", "mar", "apr", "mai", "jun",
  "jul", "aug", "sep", "okt", "nov", "des",
];

function shortDateRange(startDate: string, endDate: string): string {
  const [, , startDay] = startDate.split("-");
  const [, endMonth, endDay] = endDate.split("-");
  return `${Number(startDay)}.–${Number(endDay)}. ${SHORT_MONTHS[Number(endMonth) - 1]}`;
}

/** "Bla i tidligere uker" — a real section (with week cards), not filter pills stuffed into the footer. */
export function WeekArchive({ currentSlug }: { currentSlug: string }) {
  const otherWeeks = getWeekIndex().filter((w) => w.slug !== currentSlug);
  if (otherWeeks.length === 0) return null;

  const shown = otherWeeks.slice(0, 4);
  const hasMore = otherWeeks.length > shown.length;

  return (
    <section className="px-4 pb-14 pt-10 md:px-8 md:pt-14">
      <div className="mx-auto max-w-6xl">
        <div className="flex flex-wrap items-baseline justify-between gap-x-3 gap-y-1">
          <div>
            <h2 className="font-display text-[28px] font-bold leading-none tracking-[-0.04em] text-dd-ink md:text-[36px]">Bla i tidligere uker</h2>
            <p className="text-[15px] text-dd-muted">Hver uke siden vi startet å følge butikkene.</p>
          </div>
          {hasMore && (
            <Link
              href={`/nytt/${otherWeeks[otherWeeks.length - 1].slug}/`}
              className="text-sm font-bold text-dd-rust hover:underline underline-offset-4"
            >
              Hele arkivet →
            </Link>
          )}
        </div>

        {/* Desktop: card grid */}
        <div className="mt-6 hidden gap-4 md:grid md:grid-cols-4">
          {shown.map((w) => (
            <Link
              key={w.slug}
              href={`/nytt/${w.slug}/`}
              className="flex flex-col gap-3 rounded-3xl bg-dd-paper p-4 transition-colors hover:bg-white"
            >
              <div>
                <p className="font-display text-[24px] font-bold tracking-[-0.04em] text-dd-ink">Uke {w.weekNumber}</p>
                <p className="text-xs font-bold text-dd-muted">{shortDateRange(w.startDate, w.endDate)}</p>
              </div>
              <div className="flex flex-wrap gap-1.5">
                {w.newReleases > 0 && (
                  <span className="rounded-full bg-dd-dune px-2.5 py-1 text-xs font-bold text-dd-rust">
                    {w.newReleases} {bareDropsLabel(w.newReleases)}
                  </span>
                )}
                {w.newAtStore > 0 && (
                  <span className="rounded-full bg-dd-dune px-2.5 py-1 text-xs font-bold text-dd-ink">
                    {w.newAtStore} {bareStockingsLabel(w.newAtStore)}
                  </span>
                )}
              </div>
              {w.highlight && <p className="truncate text-[13px] font-bold text-dd-muted">{w.highlight}</p>}
            </Link>
          ))}
        </div>

        {/* Mobile: row list */}
        <div className="mt-6 flex flex-col gap-2 md:hidden">
          {shown.map((w) => (
            <Link
              key={w.slug}
              href={`/nytt/${w.slug}/`}
              className="flex min-h-[56px] items-center justify-between gap-3 rounded-2xl bg-dd-paper px-4 py-3"
            >
              <div className="min-w-0">
                <p className="font-display text-[20px] font-bold tracking-[-0.03em] text-dd-ink">Uke {w.weekNumber}</p>
                <p className="truncate text-xs text-dd-muted">
                  {shortDateRange(w.startDate, w.endDate)} ·{" "}
                  {w.newReleases > 0 ? `${w.newReleases} ${bareDropsLabel(w.newReleases)}` : null}
                  {w.newReleases > 0 && w.newAtStore > 0 ? " · " : ""}
                  {w.newAtStore > 0 ? `${w.newAtStore} ${bareStockingsLabel(w.newAtStore)}` : null}
                </p>
              </div>
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="#231C1666" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" className="shrink-0" aria-hidden>
                <path d="M9 6l6 6-6 6" />
              </svg>
            </Link>
          ))}
          {hasMore && (
            <Link
              href={`/nytt/${otherWeeks[otherWeeks.length - 1].slug}/`}
              className="flex min-h-[56px] items-center text-sm font-bold text-dd-rust hover:underline underline-offset-4"
            >
              Hele arkivet →
            </Link>
          )}
        </div>
      </div>
    </section>
  );
}
