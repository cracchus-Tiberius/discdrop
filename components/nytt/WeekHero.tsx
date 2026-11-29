import type { Week } from "@/lib/new-in-stores";
import { formatWeekDateRange, weekHeroHeadline } from "@/lib/new-in-stores";
import { scrapedLastUpdated } from "@/lib/disc-utils";
import { dropsLabel, storesLabel, stockingsLabel } from "@/lib/pluralize";
import { CheckedAtLabel } from "@/components/CheckedAtLabel";

/** "Uka som event" — calendar block, headline, and a dark stats strip glued to the section's bottom edge. */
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
    <section className="w-full border-b-2 border-dd-line bg-dd-paper px-5 pt-7 md:px-10 md:pt-12">
      <div className="mx-auto max-w-6xl">
        <div className="flex items-end gap-3.5 md:grid md:grid-cols-[auto_1fr] md:items-end md:gap-9">
          <div className="shrink-0 rounded-3xl bg-dd-flame px-4 pb-3 pt-2.5 text-center md:rounded-[20px] md:px-[26px] md:pb-[18px] md:pt-4">
            <div className="text-[10px] font-bold tracking-[0.16em] text-dd-ink md:text-[12px]">UKE</div>
            <div className="text-[40px] font-bold leading-[0.86] tracking-[-0.05em] text-dd-ink md:text-[76px]">
              {week.weekNumber}
            </div>
            <div className="mt-1.5 hidden text-[13px] font-bold text-dd-ink md:block">{week.year}</div>
          </div>

          <div>
            <p className="text-[13px] font-bold tracking-[0.14em] text-[#231C1699] md:text-sm">{kicker}</p>
            <h1 className="mt-1 text-[40px] font-bold leading-[0.96] tracking-[-0.035em] text-dd-ink md:mt-2 md:text-[64px]">
              {firstLine} {rest.join(" ")}{" "}
              <span style={{ backgroundImage: "linear-gradient(transparent 62%, #F26A1B 62%)" }}>{lastWord}</span>
            </h1>
          </div>
        </div>

        <p className="mt-4 max-w-[62ch] text-base leading-[1.55] text-dd-ink/70 md:mt-3 md:text-lg">
          Nye disker, nye drops og nye lagerføringer vi har fanget opp hos butikkene vi følger — samlet uke for uke.
        </p>

        {/* Stats strip — glued to the section's bottom edge (no bottom padding on the section itself). */}
        <div className="mt-9 overflow-hidden rounded-t-[18px] border-b-0 bg-dd-ink text-dd-paper">
          <div className="flex md:hidden">
            <StatCellMobile value={week.newReleaseSignals.length} label={dropsLabel(week.newReleaseSignals.length)} />
            <StatCellMobile value={week.totalStoreArrivals} label={stockingsLabel(week.totalStoreArrivals)} border />
            <StatCellMobile value={week.storeCount} label={storesLabel(week.storeCount)} border />
          </div>
          {showCheckedAt && (
            <div className="border-t border-dd-paper/[0.16] px-[18px] pb-[11px] pt-[11px] text-[13px] font-semibold text-[#FFFAF377] md:hidden">
              Sist sjekket <CheckedAtLabel iso={scrapedLastUpdated!} />
            </div>
          )}

          <div className="hidden md:flex">
            <StatCellDesktop value={week.newReleaseSignals.length} label={dropsLabel(week.newReleaseSignals.length)} accent />
            <StatCellDesktop value={week.totalStoreArrivals} label={stockingsLabel(week.totalStoreArrivals)} border />
            <StatCellDesktop value={week.storeCount} label={storesLabel(week.storeCount)} border />
            {showCheckedAt && (
              <div className="ml-auto flex shrink-0 items-center gap-2.5 border-l border-dd-paper/[0.16] px-[26px] py-5">
                <span className="h-2 w-2 shrink-0 rounded-full bg-dd-flame" aria-hidden />
                <span className="text-[13px] font-semibold text-[#FFFAF377]">
                  Sist sjekket <CheckedAtLabel iso={scrapedLastUpdated!} />
                </span>
              </div>
            )}
          </div>
        </div>
      </div>
    </section>
  );
}

function StatCellDesktop({ value, label, accent, border }: { value: number; label: string; accent?: boolean; border?: boolean }) {
  return (
    <div className={`flex items-baseline gap-2.5 px-[26px] py-5 ${border ? "border-l border-dd-paper/[0.16]" : ""}`}>
      <span className={`text-[34px] font-bold tracking-[-0.03em] ${accent ? "text-dd-flame" : "text-dd-paper"}`}>
        {value}
      </span>
      <span className="text-[15px] font-semibold text-[#FFFAF3cc]">{label}</span>
    </div>
  );
}

function StatCellMobile({ value, label, border }: { value: number; label: string; border?: boolean }) {
  return (
    <div className={`flex-1 px-[14px] py-4 ${border ? "border-l border-dd-paper/[0.16]" : ""}`}>
      <div className="text-[26px] font-bold text-dd-paper">{value}</div>
      <div className="text-[11px] font-semibold text-[#FFFAF399]">{label}</div>
    </div>
  );
}
