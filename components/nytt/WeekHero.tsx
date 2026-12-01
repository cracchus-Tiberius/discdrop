import type { Week } from "@/lib/new-in-stores";
import { formatWeekDateRange, weekHeroHeadline } from "@/lib/new-in-stores";
import { scrapedLastUpdated } from "@/lib/disc-utils";
import { dropsLabel, storesLabel, stockingsLabel } from "@/lib/pluralize";
import { CheckedAtLabel } from "@/components/CheckedAtLabel";

/** The week's header: the week number on a paper tile, the headline, and the week's counts as pills. */
export function WeekHero({
  week,
  isArchive,
}: {
  week: Week;
  isArchive: boolean;
}) {
  const dateRange = formatWeekDateRange(week.startDate, week.endDate);
  const kicker = isArchive ? `${dateRange} ${week.year}` : `${dateRange} · DENNE UKA`;
  const isQuietWeek =
    week.newDiscSignals.length === 0 && week.newReleaseSignals.length === 0 && week.storeArrivals.length === 0;
  const headline = isQuietWeek ? "Rolig uke. Ingen nye drops fanget opp." : weekHeroHeadline();
  const [firstLine, ...rest] = headline.split(" ");
  const lastWord = rest.pop();
  const showCheckedAt = !isArchive && scrapedLastUpdated != null;

  return (
    <section className="px-4 pt-6 md:px-8 md:pt-10">
      <div className="mx-auto max-w-6xl">
        <div className="flex items-end gap-4 md:gap-6">
          <div className="flex shrink-0 flex-col items-center justify-center rounded-3xl bg-dd-paper px-4 py-2.5 md:px-6 md:py-4">
            <span className="label-caps text-[11px] text-dd-rust">Uke</span>
            <span className="font-display text-[44px] font-bold leading-[0.9] tracking-[-0.05em] md:text-[72px]">{week.weekNumber}</span>
            <span className="hidden text-xs font-semibold text-dd-muted md:block">{week.year}</span>
          </div>
          <div className="min-w-0">
            <p className="label-caps text-[12px] text-dd-muted md:text-[13px]">{kicker}</p>
            <h1 className="mt-1 font-display text-[36px] font-bold leading-[0.98] tracking-[-0.045em] md:text-6xl">
              {firstLine} {rest.join(" ")} {lastWord}
            </h1>
          </div>
        </div>

        <p className="mt-4 max-w-[62ch] text-[15px] leading-relaxed text-dd-ink-2 md:text-lg">
          Nye disker, nye utgaver og disker som har kommet inn hos nye butikker, samlet uke for uke.
        </p>

        <div className="mt-4 flex flex-wrap items-center gap-1.5 text-sm">
          <span className="rounded-full bg-dd-paper px-3 py-1.5 font-semibold tabular-nums">
            {week.newReleaseSignals.length} {dropsLabel(week.newReleaseSignals.length)}
          </span>
          <span className="rounded-full bg-dd-paper px-3 py-1.5 font-semibold tabular-nums">
            {week.totalStoreArrivals} {stockingsLabel(week.totalStoreArrivals)}
          </span>
          <span className="rounded-full bg-dd-paper px-3 py-1.5 font-semibold tabular-nums">
            {week.storeCount} {storesLabel(week.storeCount)}
          </span>
          {showCheckedAt && (
            <span className="px-1 text-[13px] text-dd-muted">
              Sist sjekket <CheckedAtLabel iso={scrapedLastUpdated!} />
            </span>
          )}
        </div>
      </div>
    </section>
  );
}
