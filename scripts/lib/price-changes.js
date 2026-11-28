'use strict';

// scripts/lib/price-changes.js — pure computation functions for the Prisfall
// feature's daily diff. No filesystem/git access here on purpose (that lives
// in scripts/build-price-changes.js) so this module is trivially unit-testable.
//
// Design spec: Claude Design project "DiscDrop Redesign",
// design_handoff_prisfall/README.md (2026-08-04).

// Same floor as lib/disc-utils.ts's MIN_VALID_PRICE_NOK — defense against
// scraper currency bugs (e.g. the Discexpress USD-as-SEK incident). Kept in
// sync manually since this file runs under plain Node, not the Next.js
// TS pipeature; if that floor ever changes, change both.
const MIN_VALID_PRICE_NOK = 50;

// Same ceiling as lib/disc-utils.ts's MAX_VALID_PRICE_NOK / audit-price-
// caps.js — without it, a garbage price sitting in an OLD git snapshot
// (e.g. the pre-fix Discsport regex bug that once produced 64275 kr for
// Latitude 64 Bite) can still get picked as that disc's "best" price for
// that historical day if it was the only entry in stock, producing a fake
// ~-100% week-over-week "prisfall" long after the live data was fixed —
// confirmed in production 2026-08-16, caught by the daily Prisfall
// product-match routine. The live site itself was never wrong; only this
// script's read of old history was.
const MAX_VALID_PRICE_NOK = 600;

// A disc's price only counts as a genuine "drop" worth showing if the cut is
// at least this many percentage points — small day-to-day noise (rounding,
// a store nudging a price by a few kroner) shouldn't show up as a "prisfall".
const MIN_DROP_PCT = -5;

// Below these thresholds a price move doesn't even count as a "change" at
// all (not just "not a drop") — a live run found 201 "prisfall" that were
// almost entirely SEK/EUR->NOK exchange-rate drift on international stores'
// listed prices (fetched fresh every scrape), not real price cuts. A change
// must clear BOTH bounds — percentage alone falsely flags cheap discs where
// a single-krone rounding wobble is already >2%, and kr alone falsely flags
// expensive discs where 2% is a large absolute number but still just noise.
const NOISE_MIN_ABS_PCT = 2;
const NOISE_MIN_ABS_NOK = 5;

// Cap on how many drops from the same brand can appear in one period's list,
// applied greedily after sorting by pct — same pattern as
// buildHotDropRows()/buildLatestDropRows() in app/disc-drop-home.tsx, so one
// brand's blowout sale can't fill the whole grid.
const MAX_PER_BRAND = 2;

/**
 * Landed cost in NOK: disc price, plus shipping unless the store's
 * freeShippingOver threshold is met by the price alone. International stores
 * never define freeShippingOver (see scripts/stores.config.js's
 * STORE_CONFIGS), so they always get shipping added. Mirrors
 * lib/disc-utils.ts's entryLandedNOK() — keep both in sync if this changes.
 */
function entryLandedNOK(entry, storeMeta) {
  if (!storeMeta) return entry.price;
  if (storeMeta.freeShippingOver != null && entry.price >= storeMeta.freeShippingOver) {
    return entry.price;
  }
  return entry.price + (storeMeta.shipping || 0);
}

/**
 * Given the raw entries array for one disc (as stored in
 * scraped-prices.json's `prices[discId]`) and the file's `stores` metadata
 * object, return the cheapest valid in-stock landed offer, or null if the
 * disc has no valid in-stock price anywhere.
 */
function bestLandedEntry(entries, storesMeta) {
  if (!entries || entries.length === 0) return null;
  let best = null;
  for (const entry of entries) {
    if (!entry.inStock) continue;
    if (!entry.price || entry.price < MIN_VALID_PRICE_NOK || entry.price > MAX_VALID_PRICE_NOK) continue;
    const meta = storesMeta[entry.store];
    const landed = entryLandedNOK(entry, meta);
    if (!best || landed < best.landed) {
      best = {
        landed,
        store: entry.store,
        storeName: (meta && meta.name) || entry.store,
        plastic: entry.plastic || null,
        url: entry.url,
        lastScraped: entry.lastScraped || null,
      };
    }
  }
  return best;
}

/**
 * Lowest landed price for a disc across a set of snapshots, or null if the
 * disc has no valid in-stock price in any of them. Snapshot order doesn't
 * matter here — every snapshot is checked.
 */
function trailingMinLanded(discId, snapshots) {
  let min = null;
  for (const snap of snapshots) {
    const best = bestLandedEntry((snap && snap.prices || {})[discId], (snap && snap.stores) || {});
    if (best && (min == null || best.landed < min)) min = best.landed;
  }
  return min;
}

/**
 * Round a percentage change per the design spec's convention:
 * Math.round((newPrice / oldPrice - 1) * 100), always negative for a drop.
 */
function pctChange(oldPrice, newPrice) {
  return Math.round((newPrice / oldPrice - 1) * 100);
}

// ---------------------------------------------------------------------------
// Historical snapshots vs. today's understanding of the world
// ---------------------------------------------------------------------------
//
// build-price-changes.js reconstructs a 7-day history out of the last six
// COMMITTED scraped-prices.json snapshots. Those were written by whatever
// matcher, catalog and store metadata were current on the day — so every fix
// we ship retroactively rewrites history, and the page reports our own
// corrections as price movement.
//
// Seen in production on 2026-09-06: /prisfall showed "Discraft Crush, NyDisk,
// -6%" for 2026-09-02. The row was real in the snapshot and wrong in the
// world — the product was a Discmania C-Line CD1 that the pre-34a5282 matcher
// had claimed for Discraft's Crush. Re-running the build changed nothing,
// because the ghost lives in git, not in the code. Same family as the
// MAX_VALID_PRICE_NOK guard above: the live site was never wrong, only this
// script's reading of old history.
//
// So every snapshot is re-read against today's data before it is used. Today's
// snapshot is the authority on three things a fix can change:
//
//   1. Which discs exist. An id that is no longer in the catalog was renamed
//      or removed (latitude-volt -> mvp-volt, and fourteen more on 2026-09-05).
//   2. Which disc a product IS. If a URL appears in today's data under some
//      other id, the old pairing was a mis-match we have since corrected.
//      A product cannot have been a different disc in the past.
//   3. What shipping costs. data/shipping-rates.js is hand-verified, not
//      scraped, so a change there is us correcting our own data — never a
//      store changing its prices.
//
// A URL absent from today's data altogether is the ambiguous case: the product
// was delisted, or it is a mis-match that now matches nothing (the Crush ghost
// is exactly this). The snapshots cannot tell those apart — but roughly 200
// products a day drop out of the scrape through ordinary churn, so treating
// them all as untrustworthy would rewrite every disc's baseline and report
// sold-out stock as brand-new listings. That case is handled one level up
// instead, by isPublishableDrop(): such entries still count toward history and
// baselines, they just cannot BE the row we publish, because their link no
// longer resolves for the reader either way.

function snapshotAuthority(todaySnapshot) {
  const urlIds = new Map();
  for (const [discId, entries] of Object.entries((todaySnapshot && todaySnapshot.prices) || {})) {
    for (const entry of entries || []) {
      if (!entry.url) continue;
      const url = canonicalUrl(entry.url);
      if (!urlIds.has(url)) urlIds.set(url, new Set());
      urlIds.get(url).add(discId);
    }
  }
  // Today's in-stock landed price for each (disc, product) pair — what a
  // reader following the row's link would actually pay. Absent when the
  // product is out of stock today or its price fails the validity bounds.
  const stores = (todaySnapshot && todaySnapshot.stores) || {};
  const current = new Map();
  for (const [discId, entries] of Object.entries((todaySnapshot && todaySnapshot.prices) || {})) {
    for (const entry of entries || []) {
      if (!entry.url) continue;
      const best = bestLandedEntry([entry], stores);
      if (!best) continue;
      const key = productKey(discId, entry.url);
      if (!current.has(key) || best.landed < current.get(key)) current.set(key, best.landed);
    }
  }
  return { urlIds, current, stores };
}

function productKey(discId, url) {
  return `${discId}|${canonicalUrl(url)}`;
}

/** Strip query/fragment so ?variant=... and #tab don't split one product in two. */
function canonicalUrl(url) {
  return String(url).replace(/[?#].*$/, '');
}

/**
 * Re-reads one historical snapshot against today's catalog and today's data.
 * Returns a snapshot of the same shape, carrying only entries today still
 * vouches for, and today's store metadata.
 *
 * `catalogIds` is a Set of the ids in data/discs.js right now; `authority`
 * comes from snapshotAuthority(todaySnapshot).
 */
function sanitizeSnapshot(snapshot, catalogIds, authority) {
  const prices = {};
  const dropped = { deadId: 0, staleMatch: 0 };

  for (const [discId, entries] of Object.entries((snapshot && snapshot.prices) || {})) {
    if (!catalogIds.has(discId)) {
      dropped.deadId += (entries || []).length;
      continue;
    }
    const kept = [];
    for (const entry of entries || []) {
      const ids = entry.url ? authority.urlIds.get(canonicalUrl(entry.url)) : null;
      if (ids && !ids.has(discId)) { dropped.staleMatch++; continue; }
      kept.push(entry);
    }
    if (kept.length) prices[discId] = kept;
  }

  // Today's verified rates, but ONLY for the stores this snapshot actually
  // had. Which stores existed on a given day is a fact about that day, and
  // computeChanges needs it to tell a price cut from a store joining the
  // comparison. A store we have since stopped scraping keeps its own old
  // metadata rather than losing its shipping cost and looking cheap.
  const stores = {};
  for (const key of Object.keys((snapshot && snapshot.stores) || {})) {
    stores[key] = authority.stores[key] || snapshot.stores[key];
  }

  return { snapshot: { ...snapshot, prices, stores }, dropped };
}

/**
 * Whether a computed drop is fit to publish on /prisfall.
 *
 * The row exists to send a reader to a cheaper disc, so its link has to lead
 * somewhere. A winning entry whose product URL is gone from the current scrape
 * fails that on its own terms, and it is also where the last of the stale-match
 * ghosts hide: the NyDisk "Discraft Crush" was a Discmania CD1 whose URL no
 * longer resolves to any disc we carry, so nothing else could catch it.
 *
 * Costs us the occasional genuine drop at a store that has since sold out — on
 * 2026-09-06 exactly one, a Discexpress Captain's Raptor that dipped for a day
 * and was back at its old price the next. A dead link is not worth keeping for
 * that.
 */
function isPublishableDrop(drop, authority) {
  if (!drop.url) return true;
  return authority.urlIds.has(canonicalUrl(drop.url));
}

/**
 * The last gate before a drop is published: is it still true today?
 *
 * Every row on /prisfall and the homepage teaser reads as "this disc costs
 * newPrice at this store now". A drop computed for an earlier day-pair says
 * nothing about today, and a one-day sale makes that claim false the morning
 * after. Black Friday 2026-11-27 at Krokhol: 438 products cut 25-60% for the
 * day, every one back at its old price on 11-28, and 112 rows still
 * advertising the sale price (prodigy-a1 at 137 kr landed when it was 234
 * again). Same family as isPublishableDrop: the row was true in the snapshot
 * and is not true in the world.
 *
 * Today's landed price for the row's own product (same disc, same URL) decides:
 *
 *   - URL gone from today's scrape: not published (isPublishableDrop).
 *   - Product out of stock today: not published — there is no price to pay.
 *   - Back above newPrice by more than noise: not published. The drop it
 *     reported was undone; re-pricing it would tell a different story than
 *     the one its date and sparkline tell.
 *   - Within noise of newPrice (the SEK/EUR stores wobble a krone or two a
 *     day with the exchange rate): re-priced to today's price and pct
 *     recalculated, so the number on the page is today's real scraped price.
 *     It then has to clear the same bars as any drop — MIN_DROP_PCT and the
 *     trailing minimum it cleared when computed — or it is not published.
 *   - Cheaper than newPrice by more than noise: left as it is. The product
 *     dropped again later, and that later move is its own row if it
 *     qualifies; folding it into this one would double-count it.
 *
 * Returns { drop, reason }: `drop` is the row to publish (possibly re-priced)
 * or null, `reason` is null | 'gone' | 'soldOut' | 'rebounded' | 'repriced'.
 */
function reconcileWithToday(drop, authority) {
  if (!isPublishableDrop(drop, authority)) return { drop: null, reason: 'gone' };
  if (!drop.url) return { drop, reason: null };

  const current = authority.current.get(productKey(drop.discId, drop.url));
  if (current == null) return { drop: null, reason: 'soldOut' };
  if (current === drop.newPrice) return { drop, reason: null };

  const diff = current - drop.newPrice;
  const isNoise =
    Math.abs(diff) < NOISE_MIN_ABS_NOK || Math.abs(pctChange(drop.newPrice, current)) < NOISE_MIN_ABS_PCT;
  if (!isNoise) {
    return diff > 0 ? { drop: null, reason: 'rebounded' } : { drop, reason: null };
  }

  const pct = pctChange(drop.oldPrice, current);
  const clearsTrailing = drop.trailingMin == null || current < drop.trailingMin;
  if (pct > MIN_DROP_PCT || !clearsTrailing) return { drop: null, reason: 'rebounded' };
  return { drop: { ...drop, newPrice: current, pct }, reason: 'repriced' };
}

/**
 * Compare two full scraped-prices.json snapshots (`{prices, stores}` shape)
 * for one period (day or week). Returns:
 *   - changedDiscCount: discs whose best landed price differs by more than
 *     the noise thresholds (NOISE_MIN_ABS_PCT and NOISE_MIN_ABS_NOK, both
 *     required) between old and new (any direction) — this is the ticker's
 *     "N prisendringer" count. A disc is only counted once no matter how
 *     many of its stores' rows changed. A difference that doesn't clear
 *     both thresholds isn't counted as a change at all.
 *   - newDiscCount: discs with a valid price in `newSnapshot` that had none
 *     in `oldSnapshot` (newly in-stock/newly matched).
 *   - dropsRaw: every disc where pct <= MIN_DROP_PCT, sorted by pct ascending
 *     (biggest cut first), BEFORE the per-brand cap — this is what
 *     `totalDrops` should count, since that number promises "all the drops
 *     we found", not just the ones that fit the grid.
 *
 * `trailingSnapshots`, if given, gates dropsRaw further: a disc only
 * qualifies as a genuine drop if newBest.landed is strictly BELOW the
 * lowest price seen across every snapshot in trailingSnapshots — not just
 * below oldSnapshot. Confirmed in production: a disc whose price went
 * 284 -> 305 -> 284 (a temporary bump, then a return to the same price)
 * showed as a fake "-7%" prisfall comparing only yesterday(305) to
 * today(284), even though 284 was already that disc's price 2 days
 * earlier — not a new low, just noise reverting. Doesn't affect
 * changedDiscCount (that's still "did the price move at all", not "is
 * this a new low") — only whether the disc makes it into dropsRaw.
 *
 * A drop won by a store absent from `oldSnapshot.stores` is likewise excluded:
 * that store joined the comparison, it did not cut a price.
 */
function computeChanges({ oldSnapshot, newSnapshot, catalog, period, trailingSnapshots }) {
  const oldPrices = (oldSnapshot && oldSnapshot.prices) || {};
  const newPrices = (newSnapshot && newSnapshot.prices) || {};
  const storesMeta = (newSnapshot && newSnapshot.stores) || {};
  const oldStores = (oldSnapshot && oldSnapshot.stores) || {};
  const catalogById = new Map(catalog.map((d) => [d.id, d]));

  let changedDiscCount = 0;
  let newDiscCount = 0;
  const dropsRaw = [];

  const allDiscIds = new Set([...Object.keys(oldPrices), ...Object.keys(newPrices)]);

  for (const discId of allDiscIds) {
    const disc = catalogById.get(discId);
    if (!disc) continue; // catalog entry removed/renamed since this snapshot — skip, not our concern here

    const oldBest = bestLandedEntry(oldPrices[discId], storesMeta);
    const newBest = bestLandedEntry(newPrices[discId], storesMeta);

    if (!oldBest && newBest) {
      newDiscCount++;
      continue; // a brand-new price isn't a "change" from a prior price — no pct to compute
    }
    if (!newBest) continue; // no longer available anywhere — not shown as a drop

    if (oldBest.landed !== newBest.landed) {
      const pct = pctChange(oldBest.landed, newBest.landed);
      const absNok = Math.abs(newBest.landed - oldBest.landed);
      const isNoise = Math.abs(pct) < NOISE_MIN_ABS_PCT || absNok < NOISE_MIN_ABS_NOK;
      if (isNoise) continue; // exchange-rate/rounding wobble, not a real change

      changedDiscCount++;
      if (pct <= MIN_DROP_PCT) {
        const trailingMin = trailingSnapshots ? trailingMinLanded(discId, trailingSnapshots) : null;
        if (trailingMin != null && newBest.landed >= trailingMin) continue; // not a new low — a rebound, not news
        // A store that wasn't in the old snapshot didn't cut anything — it
        // joined. Onboarding Krokhol on 2026-09-04 put seventeen "drops" on
        // /prisfall in one day, none of which were price cuts. Same reasoning
        // as the mass-reset suppression in lib/new-in-stores.js: our coverage
        // widening is not the world getting cheaper.
        if (!oldStores[newBest.store]) continue;
        dropsRaw.push({
          discId,
          brand: disc.brand,
          store: newBest.store,
          storeName: newBest.storeName,
          plastic: newBest.plastic,
          oldPrice: oldBest.landed,
          newPrice: newBest.landed,
          pct,
          changedAt: newBest.lastScraped || (newSnapshot && newSnapshot.generated) || null,
          period,
          // Not shown in the UI — kept for the daily anomaly-review routine,
          // which has no way to fetch the store page itself and uses the
          // URL slug as its main clue for "does this look like the same
          // product as the catalog disc" (see README/CLAUDE.md).
          url: newBest.url,
          // Also not shown — reconcileWithToday() needs the bar this drop
          // cleared, so a re-priced row has to clear it as well.
          trailingMin,
        });
      }
    }
  }

  dropsRaw.sort((a, b) => a.pct - b.pct); // most negative (biggest cut) first
  return { changedDiscCount, newDiscCount, dropsRaw };
}

/**
 * Greedy per-brand cap, applied to an already-sorted (biggest cut first)
 * drops array. Keeps input order among kept items.
 */
function capPerBrand(sortedDrops, max = MAX_PER_BRAND) {
  const perBrandCount = new Map();
  const kept = [];
  for (const drop of sortedDrops) {
    const count = perBrandCount.get(drop.brand) || 0;
    if (count >= max) continue;
    perBrandCount.set(drop.brand, count + 1);
    kept.push(drop);
  }
  return kept;
}

/**
 * Build a chronological (oldest -> newest) price-history array for one disc
 * across a list of snapshots. `snapshots` must already be ordered oldest to
 * newest. Missing/out-of-stock points fall back to the nearest earlier known
 * price so the sparkline never has a gap; if the disc has no price in ANY
 * snapshot, returns null (caller should skip charting it).
 * Always returns exactly `targetLength` points — if fewer snapshots were
 * available (early days of the pipeline running), the earliest known price
 * is repeated at the front so the chart still renders sensibly instead of
 * looking like a crash.
 */
function buildHistory(discId, snapshots, targetLength = 7) {
  const points = [];
  let lastKnown = null;
  for (const snap of snapshots) {
    const best = bestLandedEntry((snap.prices || {})[discId], snap.stores || {});
    if (best) lastKnown = best.landed;
    points.push(lastKnown); // still null if we haven't seen a price yet
  }
  // Backfill any leading nulls (disc had no price in the earliest snapshots)
  // with the first real value we do have, so the array has no gaps.
  const firstReal = points.find((p) => p != null);
  if (firstReal == null) return null; // never priced in this whole window
  for (let i = 0; i < points.length; i++) {
    if (points[i] == null) points[i] = firstReal;
  }
  while (points.length < targetLength) points.unshift(points[0]);
  return points.slice(-targetLength);
}

const DAY_MS = 24 * 60 * 60 * 1000;

/**
 * Classifies a drop's calendar date ("YYYY-MM-DD") relative to today into
 * one of the /prisfall page's four groups. `mondayOfThisWeekMs` is the
 * epoch ms of 00:00 UTC on the Monday starting today's ISO week (see
 * scripts/lib/new-in-stores.js's getIsoWeekStart, same convention).
 */
function classifyDropBucket(dateStr, todayStr, mondayOfThisWeekMs) {
  if (dateStr === todayStr) return 'today';
  const dateMs = new Date(`${dateStr}T00:00:00Z`).getTime();
  const todayMs = new Date(`${todayStr}T00:00:00Z`).getTime();
  if (dateMs === todayMs - DAY_MS) return 'yesterday';
  if (dateMs >= mondayOfThisWeekMs) return 'earlier-this-week';
  return 'last-week';
}

module.exports = {
  MIN_VALID_PRICE_NOK,
  MAX_VALID_PRICE_NOK,
  MIN_DROP_PCT,
  MAX_PER_BRAND,
  NOISE_MIN_ABS_PCT,
  NOISE_MIN_ABS_NOK,
  entryLandedNOK,
  bestLandedEntry,
  trailingMinLanded,
  pctChange,
  computeChanges,
  capPerBrand,
  snapshotAuthority,
  sanitizeSnapshot,
  isPublishableDrop,
  reconcileWithToday,
  canonicalUrl,
  buildHistory,
  classifyDropBucket,
};
