'use strict';

// scripts/build-norsk-topp.js — builds data/norsk-topp.json, "Mest solgt":
// a top 20 from the bestseller orders the stores publish themselves. Runs in
// the daily scrape after scrape:all (it needs today's scraped-prices.json to
// tie each store's products to our catalogue — see scripts/lib/norsk-topp.js
// for the rules). Network: a few read-only GETs per store, spaced out.
//
// Which stores, and how (probed from a runner 2026-11-28,
// scripts/probes/probe-bestsellers.js):
//   Shopify      /collections/all?sort_by=best-selling, pages of 24
//   WooCommerce  Store API orderby=popularity
//   Mystore      <category>/sort-by/2/ — 2 is the bestseller order on
//                Starframe and Krokhol. Frisbeebutikken returns the same
//                order for 1, 2 and 7, i.e. no sales order: left out.
//   Rocketdiscs  no sales order (newest, weight, price only): left out.
//   Discsport, Discace block runners; their prices are hidden anyway.
// 15 of the 17 stores whose prices the site shows.
//
// A failed store is skipped, not fatal. If fewer than MIN_STORES_TO_PUBLISH
// stores answer, yesterday's file is kept: a list built from three shops is
// not "Norway", and the page says how many stores it rests on.
//
// Run: node scripts/build-norsk-topp.js [--dry-run]

const fs = require('fs');
const path = require('path');
const { buildUrlIndex, discsForStore, rankDiscs, RANK_DEPTH } = require('./lib/norsk-topp');

const DATA = path.join(__dirname, '..', 'data');
const OUT = path.join(DATA, 'norsk-topp.json');
const UA = 'DiscDrop/1.0 (+https://discdrop.net)';
const MIN_STORES_TO_PUBLISH = 8;
const DRY = process.argv.includes('--dry-run');

const STORES = [
  { key: 'wearediscgolf', kind: 'woo', base: 'https://wearediscgolf.no' },
  { key: 'aceshop', kind: 'woo', base: 'https://aceshop.no' },
  { key: 'discsor', kind: 'woo', base: 'https://discsor.no' },
  { key: 'discshopen', kind: 'woo', base: 'https://discshopen.no' },
  { key: 'frisbeesor', kind: 'woo', base: 'https://www.frisbeesor.no' },
  // kvamdgs left Shopify ~2026-12-10. Its own shop sorts by query string,
  // and its robots.txt disallows /*?*sort= — so no bestseller order from it.
  { key: 'arcticdisc', kind: 'shopify', base: 'https://arcticdisc.no' },
  { key: 'golfdiscer', kind: 'shopify', base: 'https://golfdiscer.no' },
  { key: 'nydisk', kind: 'shopify', base: 'https://nydisk.no' },
  { key: 'hyzershop', kind: 'shopify', base: 'https://hyzershop.no' },
  { key: 'discgolfdynasty', kind: 'shopify', base: 'https://www.discgolfdynasty.no' },
  { key: 'discexpress', kind: 'shopify', base: 'https://www.discexpress.se' },
  { key: 'ugglans', kind: 'shopify', base: 'https://ugglansdiscgolf.se' },
  { key: 'starframe', kind: 'mystore', categories: ['https://www.starframe.no/categories/typer'] },
  {
    key: 'krokhol',
    kind: 'mystore',
    // No all-discs category: one bestseller order per disc type, interleaved
    // by rank below (each type's #1, then each #2, ...).
    categories: ['putter-disk', 'midrange-disk', 'fairwaydriver', 'driver-disk'].map(
      (c) => `https://www.krokholdgs.no/categories/${c}`,
    ),
  },
];

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

// Three tries, 5 s apart, 45 s each. The first preview run (2026-11-28) lost
// two stores to exactly what scripts/scraper.js already learned about them:
// wearediscgolf's WooCommerce takes 12-26 s for a sorted 100-item page, and
// Aceshop's WAF now and then answers with a challenge page (HTML where JSON
// was asked for, HTTP 200/202) that is gone on the next request.
async function get(url, accept = 'text/html,*/*', attempts = 3) {
  let last;
  for (let i = 1; i <= attempts; i++) {
    try {
      const res = await fetch(url, { headers: { 'user-agent': UA, accept }, redirect: 'follow', signal: AbortSignal.timeout(45000) });
      if (!res.ok) throw new Error(`HTTP ${res.status} ${url}`);
      const text = await res.text();
      if (accept === 'application/json' && !/^\s*[[{]/.test(text)) throw new Error(`not JSON (HTTP ${res.status}, a challenge page?) ${url}`);
      return text;
    } catch (e) {
      last = e;
      if (i < attempts) await sleep(5000);
    }
  }
  throw last;
}

function productHrefs(html) {
  const out = [];
  const seen = new Set();
  for (const m of html.matchAll(/href="([^"]*\/products\/[^"?#]+)/g)) {
    if (!seen.has(m[1])) { seen.add(m[1]); out.push(m[1]); }
  }
  return out;
}

async function shopifyBestsellers(s) {
  const urls = [];
  for (let page = 1; page <= 4 && urls.length < RANK_DEPTH * 2; page++) {
    const html = await get(`${s.base}/collections/all?sort_by=best-selling&page=${page}`);
    const found = productHrefs(html);
    if (found.length === 0) break;
    urls.push(...found);
    await sleep(700);
  }
  return urls;
}

async function wooBestsellers(s) {
  const json = await get(`${s.base}/wp-json/wc/store/v1/products?per_page=${RANK_DEPTH}&orderby=popularity&order=desc`, 'application/json');
  return JSON.parse(json).map((p) => p.permalink).filter(Boolean);
}

async function mystoreBestsellers(s) {
  const perCategory = [];
  for (const cat of s.categories) {
    perCategory.push(productHrefs(await get(`${cat}/sort-by/2/`)));
    await sleep(700);
  }
  if (perCategory.length === 1) return perCategory[0];
  const merged = [];
  for (let i = 0; i < Math.max(...perCategory.map((l) => l.length)); i++) {
    for (const list of perCategory) if (list[i]) merged.push(list[i]);
  }
  return merged;
}

async function main() {
  const snapshot = JSON.parse(fs.readFileSync(path.join(DATA, 'scraped-prices.json'), 'utf8'));
  const index = buildUrlIndex(snapshot);
  const previous = fs.existsSync(OUT) ? JSON.parse(fs.readFileSync(OUT, 'utf8')) : null;

  const lists = {};
  const perStore = {};
  for (const s of STORES) {
    try {
      const urls = s.kind === 'shopify' ? await shopifyBestsellers(s)
        : s.kind === 'woo' ? await wooBestsellers(s)
          : await mystoreBestsellers(s);
      const ids = discsForStore(urls, index.get(s.key));
      perStore[s.key] = { products: urls.length, discs: ids.length };
      if (ids.length >= 5) lists[s.key] = ids;
      console.log(`  ${s.key}: ${urls.length} products -> ${ids.length} catalogue discs${ids.length < 5 ? ' (too few, not counted)' : ''}: ${ids.slice(0, 6).join(', ')}`);
    } catch (e) {
      perStore[s.key] = { error: String(e.message || e) };
      console.log(`  ${s.key}: FAILED ${e.message || e}`);
    }
    await sleep(700);
  }

  const used = Object.keys(lists);
  const top = rankDiscs(lists, { previous });
  console.log(`\nnorsk-topp: ${used.length} of ${STORES.length} stores counted.`);
  top.forEach((t) => console.log(`  ${String(t.rank).padStart(2)}. ${t.discId}  score ${t.score}  in ${t.stores} stores${t.prevRank ? `  (was ${t.prevRank})` : ''}`));

  if (used.length < MIN_STORES_TO_PUBLISH) {
    console.log(`::warning::Only ${used.length} stores answered; keeping the previous data/norsk-topp.json.`);
    return;
  }
  const out = {
    generated: snapshot.lastUpdated || new Date().toISOString(),
    method: 'Bestseller orders published by the stores, tied to the catalogue through scraped product URLs; equal weight per store; on at least 2 stores. See scripts/lib/norsk-topp.js.',
    storesCounted: used,
    storesTried: STORES.length,
    perStore,
    top,
  };
  if (DRY) { console.log('\n(dry run: nothing written)'); return; }
  fs.writeFileSync(OUT, JSON.stringify(out, null, 2) + '\n');
  console.log(`Wrote ${path.relative(process.cwd(), OUT)}.`);
}

main().catch((e) => { console.error(e); process.exit(1); });
