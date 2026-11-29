import Link from "next/link";
import { DiscImage } from "@/components/DiscImage";
import type { SignalRow } from "@/lib/new-in-stores";
import { dayDateLabel } from "@/lib/new-in-stores";
import { storesLabel } from "@/lib/pluralize";

function storeInitials(name: string): string {
  const words = name.trim().split(/\s+/);
  if (words.length >= 2) return (words[0][0] + words[1][0]).toUpperCase();
  return name.slice(0, 2).toUpperCase();
}

function ReleaseCard({ signal }: { signal: SignalRow }) {
  const [primaryStore, ...otherStores] = signal.stores;

  return (
    <Link
      href={`/disc/${signal.discId}/`}
      className="group flex flex-col overflow-hidden rounded-3xl bg-dd-paper transition-colors hover:bg-white"
    >
      <div className="relative m-2.5 mb-0 flex h-[170px] items-center justify-center rounded-2xl bg-dd-dune md:h-[200px]">
        <div className="flex h-full max-w-[82%] items-center justify-center">
          <DiscImage src={signal.image} name={signal.name} brand={signal.brand} containerStyle={{ height: 130 }} />
        </div>
        <span className="absolute left-3 top-3 rounded-full bg-dd-paper px-2.5 py-1 text-[11px] font-bold uppercase tracking-[0.06em] text-dd-rust">
          Ny utgave
        </span>
        <span className="label-caps absolute right-3 top-3.5 text-[11px] text-dd-muted">
          {dayDateLabel(signal.firstSeenMs)}
        </span>
      </div>

      <div className="flex flex-1 flex-col gap-3.5 px-5 pb-5 pt-[18px]">
        <div>
          <h3 className="font-display text-[24px] font-bold leading-[1.02] tracking-[-0.035em] text-dd-ink md:text-[28px]">
            {signal.name}
          </h3>
          <p className="text-[15px] text-dd-muted">
            {signal.brand}
            {signal.plastic ? ` · ${signal.plastic}` : ""}
            {signal.edition ? ` · ${signal.edition}` : ""}
          </p>
        </div>

        {primaryStore && (
          <div className="flex items-center gap-2">
            <span className="flex h-[26px] w-[26px] shrink-0 items-center justify-center rounded-full bg-dd-dune text-[10px] font-bold text-dd-ink">
              {storeInitials(primaryStore.storeName)}
            </span>
            <span className="text-sm font-bold text-dd-ink">{primaryStore.storeName}</span>
            {otherStores.length > 0 && (
              <span className="text-[13px] text-dd-muted">
                + {otherStores.length} {storesLabel(otherStores.length)}
              </span>
            )}
          </div>
        )}

        <div className="mt-auto flex items-end justify-between gap-3 border-t border-dd-line pt-3.5">
          <div>
            <p className="text-[11px] text-dd-muted">{signal.hasShippingData ? "fra, med frakt" : "fra"}</p>
            <p className="text-2xl font-bold tabular-nums text-dd-ink">{signal.price} kr</p>
          </div>
          <span className="flex h-10 items-center rounded-2xl bg-dd-ink px-4 text-sm font-bold text-dd-paper">Se disk →</span>
        </div>
      </div>
    </Link>
  );
}

/**
 * "Ny drop" — kjent form, ny plast eller et nytt stempel (Tour Series,
 * spillerstempel, turneringsutgave, årsmerket opplag). Auto-fit grid so
 * 1–10 cards all read as intentional: 2 cards widen instead of leaving a
 * gap, 3 fill the row, 4+ wrap. Do NOT switch this to a fixed lg:grid-cols-3.
 */
export function NewReleases({ signals }: { signals: SignalRow[] }) {
  if (signals.length === 0) return null;

  return (
    <section className="px-4 pt-10 md:px-8 md:pt-14">
      <div className="mx-auto max-w-6xl">
        <div className="flex flex-wrap items-baseline justify-between gap-x-3 gap-y-1">
          <div className="flex flex-wrap items-baseline gap-x-3 gap-y-1">
            <h2 className="font-display text-[28px] font-bold leading-none tracking-[-0.04em] text-dd-ink md:text-[36px]">Nye drops</h2>
            <p className="text-[15px] text-dd-muted md:hidden">{signals.length} denne uka</p>
            <p className="hidden text-[15px] text-dd-muted md:block">Kjent form, ny plast eller nytt stempel.</p>
          </div>
          <p className="hidden text-sm font-bold text-dd-muted md:block">{signals.length} denne uka</p>
        </div>

        <div className="mt-6 grid grid-cols-1 gap-5 md:[grid-template-columns:repeat(auto-fit,minmax(320px,1fr))]">
          {signals.map((s) => (
            <ReleaseCard key={s.discId} signal={s} />
          ))}
        </div>
      </div>
    </section>
  );
}
