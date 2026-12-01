"use client";

import { useState } from "react";
import Link from "next/link";
import { DiscImage } from "@/components/DiscImage";
import type { StoreArrivalGroup } from "@/lib/new-in-stores";
import { knownDiscsLabel, storesLabel } from "@/lib/pluralize";

function storeInitials(name: string): string {
  const words = name.trim().split(/\s+/);
  if (words.length >= 2) return (words[0][0] + words[1][0]).toUpperCase();
  return name.slice(0, 2).toUpperCase();
}

const THUMB_LIMIT_DESKTOP = 4;
const THUMB_LIMIT_MOBILE = 2;

function Chevron({ open }: { open: boolean }) {
  return (
    <svg
      width="14"
      height="14"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2.5"
      strokeLinecap="round"
      strokeLinejoin="round"
      className={`shrink-0 transition-transform duration-150 ${open ? "rotate-180" : ""}`}
      aria-hidden
    >
      <path d="M6 9l6 6 6-6" />
    </svg>
  );
}

function Cluster({ group, defaultOpen }: { group: StoreArrivalGroup; defaultOpen: boolean }) {
  const [open, setOpen] = useState(defaultOpen);
  const count = group.discs.length;
  const panelId = `cluster-${group.store}`;
  const overflowDesktop = Math.max(0, count - THUMB_LIMIT_DESKTOP);
  const overflowMobile = Math.max(0, count - THUMB_LIMIT_MOBILE);

  return (
    <div className="mb-3 break-inside-avoid overflow-hidden rounded-3xl bg-dd-paper">
      <button
        type="button"
        onClick={() => setOpen((o) => !o)}
        aria-expanded={open}
        aria-controls={panelId}
        className="flex min-h-[56px] w-full items-center gap-3.5 px-[18px] py-4 text-left"
      >
        <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl bg-dd-dune text-[14px] font-bold text-dd-ink md:h-11 md:w-11 md:text-[15px]">
          {storeInitials(group.storeName)}
        </span>

        <span className="min-w-0 flex-1">
          <span className="block truncate font-display text-[18px] font-bold tracking-[-0.03em] text-dd-ink">{group.storeName}</span>
          <span className="block text-[13px] text-dd-muted">
            {count} {knownDiscsLabel(count)} inn denne uka
          </span>
        </span>

        <span className="hidden shrink-0 items-center sm:flex">
          {group.discs.slice(0, THUMB_LIMIT_DESKTOP).map((d, i) => (
            <span
              key={d.discId}
              className="h-[34px] w-[34px] overflow-hidden rounded-full bg-dd-dune"
              style={{ marginLeft: i === 0 ? 0 : -8 }}
            >
              <DiscImage src={d.image} name={d.name} brand={d.brand} fit="cover" />
            </span>
          ))}
          {overflowDesktop > 0 && (
            <span
              className="flex h-[34px] w-[34px] items-center justify-center rounded-full bg-dd-dune text-[10px] font-bold text-dd-ink"
              style={{ marginLeft: -8 }}
            >
              +{overflowDesktop}
            </span>
          )}
        </span>
        <span className="flex shrink-0 items-center sm:hidden">
          {group.discs.slice(0, THUMB_LIMIT_MOBILE).map((d, i) => (
            <span
              key={d.discId}
              className="h-[30px] w-[30px] overflow-hidden rounded-full bg-dd-dune"
              style={{ marginLeft: i === 0 ? 0 : -8 }}
            >
              <DiscImage src={d.image} name={d.name} brand={d.brand} fit="cover" />
            </span>
          ))}
          {overflowMobile > 0 && (
            <span
              className="flex h-[30px] w-[30px] items-center justify-center rounded-full bg-dd-dune text-[9px] font-bold text-dd-ink"
              style={{ marginLeft: -8 }}
            >
              +{overflowMobile}
            </span>
          )}
        </span>

        <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-dd-dune text-dd-ink">
          <Chevron open={open} />
        </span>
      </button>

      {open && (
        <div id={panelId} className="border-t border-dd-line">
          {group.discs.map((d) => (
            <Link
              key={d.discId}
              href={`/disc/${d.discId}/`}
              className="flex min-h-[56px] items-center gap-3 border-b border-dd-line/60 px-[18px] py-[11px] last:border-b-0 hover:bg-dd-dune/60 sm:min-h-[56px]"
            >
              <span className="h-10 w-10 shrink-0 overflow-hidden rounded-[10px] bg-dd-dune">
                <DiscImage src={d.image} name={d.name} brand={d.brand} fit="cover" />
              </span>
              <span className="min-w-0 flex-1">
                <span className="block truncate text-[15px] font-bold text-dd-ink">{d.name}</span>
                <span className="block text-[12px] text-dd-muted">
                  {d.brand}
                  {d.plastic ? ` · ${d.plastic}` : ""}
                </span>
              </span>
              <span className="shrink-0 text-[16px] font-bold tabular-nums text-dd-ink">{d.price} kr</span>
              <span className="hidden shrink-0 text-dd-muted sm:block">
                <Chevron open={false} />
              </span>
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}

/**
 * "Nytt i butikkutvalget" — store clusters instead of a flat accordion of
 * text rows. Uses CSS columns (not grid) so an expanded cluster doesn't
 * force a tall row height onto its neighbor in the other column — columns
 * balance themselves, grid rows don't.
 */
export function StoreClusters({ groups }: { groups: StoreArrivalGroup[] }) {
  if (groups.length === 0) return null;

  const totalDiscs = groups.reduce((sum, g) => sum + g.discs.length, 0);

  return (
    <section className="px-4 pt-10 md:px-8 md:pt-14">
      <div className="mx-auto max-w-6xl">
        <div className="flex flex-wrap items-baseline justify-between gap-x-3 gap-y-1">
          <div>
            <h2 className="font-display text-[28px] font-bold leading-none tracking-[-0.04em] text-dd-ink md:text-[36px]">Nytt i butikkutvalget</h2>
            <p className="text-[15px] text-dd-muted">Kjente disker som dukket opp hos en ny butikk.</p>
          </div>
          <p className="text-sm font-bold text-dd-muted">
            {totalDiscs} hos {groups.length} {storesLabel(groups.length)}
          </p>
        </div>

        <div className="mt-6 md:[column-gap:16px] md:[columns:2]">
          {groups.map((g, i) => (
            <Cluster key={g.store} group={g} defaultOpen={i === 0} />
          ))}
        </div>
      </div>
    </section>
  );
}
