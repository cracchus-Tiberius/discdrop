'use strict';
/**
 * Probe which stores expose a "best selling" ordering we could read, from a
 * GitHub runner (the session sandbox cannot reach the stores).
 *
 * The question behind it (Tobba, 2026-11-28): DiscDrop has too little traffic
 * of its own to say which discs Norwegians want, but the stores we link to
 * do. If enough of them publish a bestseller order, a daily read of it gives
 * a Norwegian top 20 — something the US Infinite Discs feed behind
 * data/top-sellers.json cannot.
 *
 * Per store, tries the platform's own bestseller order and compares it with
 * a "newest first" order of the same listing. Identical orders mean the
 * parameter was ignored, so the store has no usable bestseller sort there.
 *   - Shopify:      /collections/all?sort_by=best-selling vs created-descending
 *   - WooCommerce:  Store API orderby=popularity vs orderby=date
 *   - Mystore:      the category page's sort menu, printed as found
 * Prints the first 12 products of the bestseller order. Read-only GETs,
 * spaced out, identifying user agent. No writes.
 *
 * Run: node scripts/probes/probe-bestsellers.js [storeKey ...]
 */

const UA = 'DiscDrop/1.0 (+https://discdrop.net)';
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

const STORES = [
  { key: 'wearediscgolf', base: 'https://wearediscgolf.no', kind: 'woo' },
  { key: 'aceshop', base: 'https://aceshop.no', kind: 'woo' },
  { key: 'discsor', base: 'https://discsor.no', kind: 'woo' },
  { key: 'discshopen', base: 'https://discshopen.no', kind: 'woo' },
  { key: 'frisbeesor', base: 'https://www.frisbeesor.no', kind: 'woo' },
  { key: 'kvamdgs', base: 'https://kvamdgs.no', kind: 'shopify' },
  { key: 'arcticdisc', base: 'https://arcticdisc.no', kind: 'shopify' },
  { key: 'golfdiscer', base: 'https://golfdiscer.no', kind: 'shopify' },
  { key: 'nydisk', base: 'https://nydisk.no', kind: 'shopify' },
  { key: 'hyzershop', base: 'https://hyzershop.no', kind: 'shopify' },
  { key: 'discgolfdynasty', base: 'https://www.discgolfdynasty.no', kind: 'shopify' },
  { key: 'discexpress', base: 'https://www.discexpress.se', kind: 'shopify' },
  { key: 'ugglans', base: 'https://ugglansdiscgolf.se', kind: 'shopify' },
  { key: 'frisbeebutikken', base: 'https://frisbeebutikken.no', kind: 'mystore', category: '/categories/golfdisker' },
  { key: 'starframe', base: 'https://www.starframe.no', kind: 'mystore', category: '/categories/typer' },
  { key: 'krokhol', base: 'https://www.krokholdgs.no', kind: 'mystore', category: '/categories/putter-disk' },
  { key: 'rocketdiscs', base: 'https://rocketdiscs.com', kind: 'html' },
];

async function get(url, accept = 'text/html,*/*') {
  try {
    const res = await fetch(url, { headers: { 'user-agent': UA, accept }, redirect: 'follow', signal: AbortSignal.timeout(20000) });
    return { status: res.status, url: res.url, text: await res.text() };
  } catch (e) {
    return { status: 0, url, text: '', error: String(e.message || e) };
  }
}

function shopifyHandles(html) {
  const seen = new Set();
  const out = [];
  for (const m of html.matchAll(/href="(?:\/[a-z-]{2,5})?\/(?:collections\/[^/"]+\/)?products\/([^"?#/]+)/g)) {
    if (!seen.has(m[1])) { seen.add(m[1]); out.push(m[1]); }
  }
  return out;
}

function sameOrder(a, b) {
  const n = Math.min(a.length, b.length, 20);
  if (n === 0) return null;
  for (let i = 0; i < n; i++) if (a[i] !== b[i]) return false;
  return true;
}

async function probeShopify(s) {
  const best = await get(`${s.base}/collections/all?sort_by=best-selling`);
  await sleep(800);
  const fresh = await get(`${s.base}/collections/all?sort_by=created-descending`);
  const a = shopifyHandles(best.text);
  const b = shopifyHandles(fresh.text);
  console.log(`  best-selling ${best.status} (${a.length} products) | newest ${fresh.status} (${b.length} products)`);
  const same = sameOrder(a, b);
  console.log(`  orders identical: ${same === null ? 'n/a' : same}  -> bestseller sort ${same === false ? 'WORKS' : 'NOT USABLE'}`);
  if (a.length) console.log(`  top: ${a.slice(0, 12).join(', ')}`);
}

async function probeWoo(s) {
  const api = (orderby) => `${s.base}/wp-json/wc/store/v1/products?per_page=20&orderby=${orderby}&order=desc`;
  const best = await get(api('popularity'), 'application/json');
  await sleep(800);
  const fresh = await get(api('date'), 'application/json');
  const names = (r) => { try { return JSON.parse(r.text).map((p) => p.name); } catch { return []; } };
  const a = names(best);
  const b = names(fresh);
  console.log(`  popularity ${best.status} (${a.length}) | date ${fresh.status} (${b.length})`);
  const same = sameOrder(a, b);
  console.log(`  orders identical: ${same === null ? 'n/a' : same}  -> bestseller sort ${same === false ? 'WORKS' : 'NOT USABLE'}`);
  if (a.length) console.log(`  top: ${a.slice(0, 12).join(' | ')}`);
}

// Mystore picks the order with a number in the path (/sort-by/<n>/). The
// scraper uses 1 (see CLAUDE.md, the Frisbeebutikken pagination fix); which
// number is "best selling" is not documented, so try each and print the
// first products, plus every sort link and <option> the page offers.
function productKeys(html) {
  const seen = new Set();
  const out = [];
  for (const m of html.matchAll(/href="([^"]*\/products\/[^"?#]+)/g)) {
    const k = m[1].replace(/^https?:\/\/[^/]+/, '');
    if (!seen.has(k)) { seen.add(k); out.push(k.replace(/^.*\/products\//, '')); }
  }
  return out;
}

async function probeMystore(s) {
  const base = `${s.base}${s.category}`.replace(/\/$/, '');
  const first = await get(base);
  const options = new Set();
  for (const m of first.text.matchAll(/<option[^>]*value="([^"]*)"[^>]*>([^<]{1,60})</gi)) options.add(`${m[1]} = ${m[2].trim()}`);
  for (const m of first.text.matchAll(/href="([^"]*sort-by\/\d+[^"]*)"[^>]*>([^<]{0,60})</gi)) options.add(`${m[1]} = ${m[2].trim()}`);
  console.log(`  ${first.status} ${first.url}`);
  console.log(`  sort options on page: ${[...options].slice(0, 20).join(' | ') || '(none)'}`);
  const orders = {};
  for (let n = 1; n <= 10; n++) {
    await sleep(800);
    const r = await get(`${base}/sort-by/${n}/`);
    const keys = productKeys(r.text);
    orders[n] = keys;
    console.log(`  sort-by/${n}: ${r.status} ${keys.length} products: ${keys.slice(0, 8).join(', ')}`);
  }
  const sigs = Object.entries(orders).map(([n, k]) => [n, k.slice(0, 12).join('|')]);
  const distinct = new Map();
  for (const [n, sig] of sigs) { if (!distinct.has(sig)) distinct.set(sig, []); distinct.get(sig).push(n); }
  console.log(`  distinct orders: ${[...distinct.values()].map((ns) => '[' + ns.join(',') + ']').join(' ')}`);
}

async function probeRocket(s) {
  const r = await get(`${s.base}/discs`);
  console.log(`  ${r.status} ${r.url}`);
  const found = new Set();
  for (const m of r.text.matchAll(/(?:sort|order)[a-z_]*=["']?[a-z0-9_-]+/gi)) found.add(m[0]);
  for (const m of r.text.matchAll(/<option[^>]*value="([^"]*)"[^>]*>([^<]{1,60})</gi)) found.add(`${m[1]} = ${m[2].trim()}`);
  console.log(`  sort hints: ${[...found].slice(0, 25).join(' | ') || '(none)'}`);
  const flat = r.text.replace(/\s+/g, ' ');
  const at = flat.search(/Sort By/i);
  if (at >= 0) console.log(`  around "Sort By": ${flat.slice(at, at + 700)}`);
}

async function probeHtmlSortMenu(s, path) {
  const r = await get(`${s.base}${path || '/'}`);
  console.log(`  ${r.status} ${r.url}`);
  const opts = new Set();
  for (const m of r.text.matchAll(/(sort-by\/\d+[^"' ]*|orderby=[a-z_-]+|sort_by=[a-z_-]+|sort=[a-z_-]+)/gi)) opts.add(m[1]);
  const labels = new Set();
  for (const m of r.text.matchAll(/>\s*([^<]{0,40}(?:solgt|bestselg|popul|best sell|mest k[jø]pt)[^<]{0,40})</gi)) labels.add(m[1].trim());
  console.log(`  sort params on page: ${[...opts].slice(0, 15).join(', ') || '(none)'}`);
  console.log(`  bestseller-ish labels: ${[...labels].slice(0, 10).join(' | ') || '(none)'}`);
}

async function main() {
  const only = process.argv.slice(2);
  for (const s of STORES) {
    if (only.length && !only.includes(s.key)) continue;
    console.log(`\n=== ${s.key} (${s.kind}) ${s.base}`);
    if (s.kind === 'shopify') await probeShopify(s);
    else if (s.kind === 'woo') await probeWoo(s);
    else if (s.kind === 'mystore') await probeMystore(s);
    else if (s.key === 'rocketdiscs') await probeRocket(s);
    else await probeHtmlSortMenu(s, s.category);
    await sleep(800);
  }
}

main();
