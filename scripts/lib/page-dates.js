'use strict';

// scripts/lib/page-dates.js — when did each disc page last really change?
//
// Feeds <lastmod> in app/sitemap.ts. Google only trusts lastmod when it is
// consistently accurate, so "today" on every URL after every scrape would be
// worse than nothing. A page counts as changed when something a reader would
// notice moved: the best price (beyond the same noise thresholds /prisfall
// uses, so SEK/NOK drift is not a change), which stores have it in stock, or
// the page's own content (catalog entry, description, image).
//
// Pure functions only; git and the filesystem live in build-page-dates.js.

const crypto = require('crypto');
const {
  MIN_VALID_PRICE_NOK,
  MAX_VALID_PRICE_NOK,
  NOISE_MIN_ABS_PCT,
  NOISE_MIN_ABS_NOK,
  bestLandedEntry,
} = require('./price-changes');

// Mirrors lib/price-freshness.ts: the site hides entries older than this,
// measured against the snapshot's own lastUpdated. Without it, a dead store's
// prices leaving the page would go unrecorded. page-dates.test.js asserts the
// two agree.
const MAX_PRICE_AGE_DAYS = 7;

function isCurrent(entry, referenceMs) {
  const scrapedMs = new Date(entry.lastScraped || NaN).getTime();
  if (Number.isNaN(scrapedMs) || Number.isNaN(referenceMs)) return true;
  return referenceMs - scrapedMs <= MAX_PRICE_AGE_DAYS * 86_400_000;
}

function contentHash(content) {
  return crypto.createHash('sha1').update(JSON.stringify(content)).digest('hex').slice(0, 10);
}

/** The parts of a disc page whose movement counts as a change. */
function pageState(allEntries, storesMeta, content, referenceMs = NaN) {
  const entries = (allEntries || []).filter((e) => isCurrent(e, referenceMs));
  const best = bestLandedEntry(entries, storesMeta || {});
  const stores = new Set();
  for (const e of entries) {
    if (e.inStock && e.price >= MIN_VALID_PRICE_NOK && e.price <= MAX_VALID_PRICE_NOK) stores.add(e.store);
  }
  return {
    price: best ? best.landed : null,
    stores: [...stores].sort().join(','),
    content: contentHash(content),
  };
}

function priceMoved(a, b) {
  if (a == null || b == null) return a !== b;
  const abs = Math.abs(b - a);
  return abs >= NOISE_MIN_ABS_NOK && (abs / a) * 100 >= NOISE_MIN_ABS_PCT;
}

function hasChanged(prev, next) {
  return prev.content !== next.content || prev.stores !== next.stores || priceMoved(prev.price, next.price);
}

/**
 * Carries dates forward. An unchanged page keeps its WHOLE previous record,
 * price included, so many small moves in one direction are measured against
 * the last recorded change and eventually count, instead of each being
 * waved through as noise.
 */
function advance(previous, states, date) {
  const out = {};
  for (const id of Object.keys(states).sort()) {
    const prev = previous[id];
    out[id] = prev && !hasChanged(prev, states[id]) ? prev : { date, ...states[id] };
  }
  return out;
}

module.exports = { MAX_PRICE_AGE_DAYS, contentHash, pageState, priceMoved, hasChanged, advance };
