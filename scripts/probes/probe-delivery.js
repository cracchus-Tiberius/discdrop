'use strict';
/**
 * Probe what each store says about delivery time, from a GitHub runner (the
 * session sandbox cannot reach the stores). Feeds the hand-verified
 * `delivery` field in data/shipping-rates.js, the same way the shipping rates
 * there were checked: from the store's own pages, with a date.
 *
 * For every store in data/scraped-prices.json: the front page, the pages it
 * links to about shipping/delivery/terms, a few common policy paths, and one
 * of its product pages (many print "sendes innen 24 timer" there). Prints the
 * sentences that talk about dispatch or delivery time, with the URL they came
 * from. Read-only GETs, spaced out, identifying user agent. No writes.
 *
 * Run: node scripts/probes/probe-delivery.js [storeKey ...]
 */

const fs = require('fs');
const path = require('path');

const UA = 'DiscDrop/1.0 (+https://discdrop.net)';
const LINK_RE = /(frakt|levering|shipping|delivery|vilk[aå]r|terms|leverans|villkor|kj[oø]psbetingelser|faq|sp[oø]rsm[aå]l)/i;
const COMMON_PATHS = [
  '/policies/shipping-policy', '/pages/frakt', '/pages/levering', '/pages/frakt-og-levering', '/pages/shipping',
  '/frakt', '/levering', '/frakt-og-levering', '/kjopsvilkar', '/kjøpsvilkår', '/salgsbetingelser',
  '/kopvillkor', '/köpvillkor', '/leveransvillkor', '/frakt-och-leverans',
];
const SENTENCE_RE = /(sende[rs]?\b|sendes|levert|levering|leveringstid|virkedag|hverdag|arbeidsdag|samme dag|neste dag|innen \d|\d\s*[-–]\s*\d\s*(virke|hver|arbeids)?dag|skickas|leverans|leveranstid|vardag|arbetsdag|samma dag|ship(s|ped|ping)? (within|the same|next)|business days?|working days?|deliver(y|ed) (time|within)|lagerstatus|ikke p[aå] lager|forh[aå]ndsbestill|f[oø]r kl|innen kl|klokken \d|kl\.? ?\d{1,2})/i;
const MAX_PAGES = 8;
const MAX_SENTENCES = 30;

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

async function get(url) {
  try {
    const res = await fetch(url, { headers: { 'user-agent': UA, accept: 'text/html,*/*' }, redirect: 'follow', signal: AbortSignal.timeout(20000) });
    const text = await res.text();
    return { status: res.status, url: res.url, text };
  } catch (e) {
    return { status: 0, url, text: '', error: String(e.message || e) };
  }
}

function toText(html) {
  return html
    .replace(/<script[\s\S]*?<\/script>/gi, ' ')
    .replace(/<style[\s\S]*?<\/style>/gi, ' ')
    .replace(/<(br|p|li|div|h\d|tr|td)[^>]*>/gi, '\n')
    .replace(/<[^>]+>/g, ' ')
    .replace(/&nbsp;/g, ' ').replace(/&amp;/g, '&').replace(/&#\d+;/g, ' ')
    .replace(/[ \t]+/g, ' ');
}

function sentences(text) {
  const out = [];
  // Split on sentence ends, but not after "kl." / "ca." / "ev." — "innen kl. 14" was cut in half.
  for (const line of text.split(/\n|(?<![Kk]l\.|[Cc]a\.|[Ee]v\.|[Nn]r\.)(?<=[.!?])\s+/)) {
    const s = line.trim();
    if (s.length < 12 || s.length > 300) continue;
    if (SENTENCE_RE.test(s)) out.push(s);
  }
  return out;
}

function links(html, base) {
  const found = new Set();
  const re = /<a\b[^>]*href=["']([^"'#]+)["'][^>]*>([\s\S]*?)<\/a>/gi;
  let m;
  while ((m = re.exec(html))) {
    const label = m[2].replace(/<[^>]+>/g, ' ');
    if (!LINK_RE.test(m[1]) && !LINK_RE.test(label)) continue;
    try {
      const u = new URL(m[1], base);
      if (u.host === new URL(base).host) found.add(u.href.replace(/[?#].*$/, ''));
    } catch { /* ignore */ }
  }
  return [...found];
}

async function probeStore(key, meta, productUrl) {
  const base = meta.url;
  console.log(`\n=== ${key} (${meta.name}) ${base}`);
  const queue = [base, ...COMMON_PATHS.map((p) => new URL(p, base).href)];
  if (productUrl) queue.push(productUrl);
  const seen = new Set();
  const said = new Map(); // sentence -> url
  let fetched = 0;
  while (queue.length && fetched < MAX_PAGES + COMMON_PATHS.length + 1) {
    const url = queue.shift();
    if (seen.has(url)) continue;
    seen.add(url);
    const r = await get(url);
    fetched++;
    await sleep(700);
    if (r.status !== 200) {
      if (url === base || url === productUrl) console.log(`  ${r.status || 'ERR'} ${url} ${r.error || ''}`);
      continue;
    }
    console.log(`  200 ${r.url}`);
    if (url === base) for (const l of links(r.text, base).slice(0, MAX_PAGES)) queue.push(l);
    const text = toText(r.text);
    const found = sentences(text);
    for (const s of found) if (!said.has(s)) said.set(s, r.url);
    if (found.length === 0 && url !== base && url !== productUrl) {
      const flat = text.replace(/\s+/g, ' ');
      const at = flat.search(/(levering|leverans|sendes|skickas|virkedag|vardag|deliver|dispatch)/i);
      if (at >= 0) console.log(`  ~ ${flat.slice(Math.max(0, at - 200), at + 600)}\n      (${r.url})`);
    }
  }
  let n = 0;
  for (const [s, url] of said) {
    if (n++ >= MAX_SENTENCES) break;
    console.log(`  > ${s}\n      (${url})`);
  }
  if (said.size === 0) console.log('  (no delivery wording found)');
}

async function main() {
  const data = JSON.parse(fs.readFileSync(path.join(__dirname, '../../data/scraped-prices.json'), 'utf8'));
  const only = process.argv.slice(2);
  const productFor = {};
  for (const entries of Object.values(data.prices)) {
    for (const e of entries) if (e.inStock && e.url && !productFor[e.store]) productFor[e.store] = e.url;
  }
  for (const [key, meta] of Object.entries(data.stores)) {
    if (only.length && !only.includes(key)) continue;
    await probeStore(key, meta, productFor[key]);
  }
}

main();
