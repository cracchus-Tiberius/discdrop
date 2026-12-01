'use strict';

// scripts/lib/norsk-topp.js — pure logic for "Mest solgt": a Norwegian top 20
// built from the bestseller orders the stores themselves publish. No network
// or filesystem here (that is scripts/build-norsk-topp.js), so it is testable.
//
// Why this exists: DiscDrop has too little traffic of its own to say which
// discs Norwegians want, and data/top-sellers.json comes from a US retailer.
// The stores we link to know what sells; most publish it as a sort order.
//
// The rules, and why:
//   - A store's list is tied to our catalogue through the product URLs we
//     already scrape daily, never re-matched by title. Gift cards, towels and
//     mystery boxes sit high on every list; they have no URL in
//     scraped-prices.json, so they fall out without a word list.
//   - Every store counts equally. A disc earns points by its position on each
//     store's list, rank 1 = 1.0 sliding to 0 at RANK_DEPTH, so one big shop
//     cannot decide the list and a short list cannot inflate its #1.
//   - A disc must be on at least MIN_STORES lists. One store's favourite is
//     that store's taste, not Norway's.
//   - Platform bestseller orders count sales over the product's life, not this
//     week. The daily prevRank is what shows movement.

const RANK_DEPTH = 60;
const MIN_STORES = 2;
const TOP_N = 20;

/**
 * Path a product is known by, independent of how a page linked to it:
 * no host, no query or fragment, no trailing slash, no Shopify
 * "/collections/<x>" prefix and no locale prefix ("/en-sv"), lower case.
 */
function productKey(url) {
  let p = String(url || '').trim();
  p = p.replace(/^https?:\/\/[^/]+/i, '');
  p = p.replace(/[?#].*$/, '');
  p = p.replace(/^\/[a-z]{2}(-[a-z]{2})?(?=\/)/i, '');
  p = p.replace(/^\/collections\/[^/]+(?=\/products\/)/i, '');
  p = p.replace(/\/+$/, '');
  try { p = decodeURIComponent(p); } catch { /* keep as is */ }
  return p.toLowerCase();
}

/** store -> (productKey -> discId), from today's scraped-prices.json. */
function buildUrlIndex(snapshot) {
  const index = new Map();
  for (const [discId, entries] of Object.entries((snapshot && snapshot.prices) || {})) {
    for (const e of entries || []) {
      if (!e.url || !e.store) continue;
      if (!index.has(e.store)) index.set(e.store, new Map());
      index.get(e.store).set(productKey(e.url), discId);
    }
  }
  return index;
}

/** One store's bestseller URLs, in order -> its discs, in order, each once. */
function discsForStore(urls, storeIndex) {
  const out = [];
  const seen = new Set();
  for (const url of urls || []) {
    const discId = storeIndex && storeIndex.get(productKey(url));
    if (!discId || seen.has(discId)) continue;
    seen.add(discId);
    out.push(discId);
  }
  return out;
}

/**
 * lists: { storeKey: [discId, ...] in bestseller order }.
 * previous: last published result (for prevRank), or null.
 */
function rankDiscs(lists, { previous = null, minStores = MIN_STORES, topN = TOP_N, depth = RANK_DEPTH } = {}) {
  const tally = new Map();
  for (const [store, ids] of Object.entries(lists)) {
    ids.forEach((discId, i) => {
      const points = Math.max(0, (depth - i) / depth);
      if (points <= 0) return;
      const t = tally.get(discId) || { discId, score: 0, stores: 0, ranks: {} };
      t.score += points;
      t.stores += 1;
      t.ranks[store] = i + 1;
      tally.set(discId, t);
    });
  }
  const prevRank = new Map(((previous && previous.top) || []).map((r) => [r.discId, r.rank]));
  return [...tally.values()]
    .filter((t) => t.stores >= minStores)
    .sort((a, b) => b.score - a.score || b.stores - a.stores || a.discId.localeCompare(b.discId))
    .slice(0, topN)
    .map((t, i) => ({
      rank: i + 1,
      discId: t.discId,
      score: Math.round(t.score * 1000) / 1000,
      stores: t.stores,
      prevRank: prevRank.get(t.discId) ?? null,
      ranks: t.ranks,
    }));
}

module.exports = { RANK_DEPTH, MIN_STORES, TOP_N, productKey, buildUrlIndex, discsForStore, rankDiscs };
