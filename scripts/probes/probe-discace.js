'use strict';
/**
 * Probe discaceofsweden.com from a GitHub runner, where the daily scrape runs.
 *
 * Since 2026-11-26 the scraper's WooCommerce API call gets HTTP 403 and the
 * Playwright fallback finds 0 products. Before that the origin's failure mode
 * was 503 on uncached pages (CLAUDE.md, Scraper -> Discace). A 403 is a
 * refusal, not overload; the question is what it is refusing. Aceshop's WAF
 * 403'd the exact Windows Chrome/124 user agent Discace also sends, while
 * other UAs passed from the same IP, so this compares user agents on the
 * same URLs, in the same run, from the same runner.
 *
 * Read-only: a handful of GET requests, spaced out. No scraping, no writes.
 * Run: node scripts/probes/probe-discace.js
 */

const BASE = 'https://discaceofsweden.com';
const PATHS = [
  '/wp-json/wc/store/v1/products?per_page=100&page=1&orderby=id&order=asc',
  '/butik/',
  '/',
  '/robots.txt',
];
const AGENTS = {
  'scraper (Chrome/124 Win)':
    'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0.0.0 Safari/537.36',
  'Chrome/140 Win':
    'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/140.0.0.0 Safari/537.36',
  'identifying (Aceshop override)': 'DiscDrop/1.0 (+https://discdrop.net)',
};
const HEADERS_OF_INTEREST = [
  'server', 'content-type', 'cf-ray', 'cf-mitigated', 'x-sucuri-id', 'x-sucuri-block',
  'x-litespeed-cache', 'x-cache', 'x-wp-total', 'x-wp-totalpages', 'retry-after', 'location',
];

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

function summarizeBody(text) {
  const t = text.replace(/\s+/g, ' ').trim();
  const title = (t.match(/<title[^>]*>([^<]{0,120})/i) || [])[1];
  if (title) return `title="${title.trim()}"`;
  if (t.startsWith('[') || t.startsWith('{')) {
    try {
      const j = JSON.parse(text);
      if (Array.isArray(j)) return `JSON array, ${j.length} items`;
      return `JSON object: ${JSON.stringify(j).slice(0, 160)}`;
    } catch { /* fall through */ }
  }
  return `"${t.slice(0, 160)}"`;
}

async function probe(label, ua, path) {
  const url = BASE + path;
  const started = Date.now();
  try {
    const res = await fetch(url, {
      headers: { 'User-Agent': ua, Accept: path.startsWith('/wp-json') ? 'application/json' : 'text/html,*/*', 'Accept-Language': 'sv,en;q=0.8' },
      redirect: 'manual',
      signal: AbortSignal.timeout(20000),
    });
    const body = await res.text();
    const hdrs = HEADERS_OF_INTEREST.filter((h) => res.headers.get(h)).map((h) => `${h}=${res.headers.get(h)}`).join(' ');
    console.log(`  ${String(res.status).padEnd(4)} ${String(body.length).padStart(7)}B ${String(Date.now() - started).padStart(5)}ms  ${path}`);
    console.log(`       ${summarizeBody(body)}`);
    if (hdrs) console.log(`       ${hdrs}`);
  } catch (err) {
    console.log(`  ERR  ${String(Date.now() - started).padStart(13)}ms  ${path}  ${err.name}: ${err.message}`);
  }
}

(async () => {
  const ip = await fetch('https://api.ipify.org').then((r) => r.text()).catch(() => 'unknown');
  console.log(`Runner egress IP: ${ip}\n`);
  for (const [label, ua] of Object.entries(AGENTS)) {
    console.log(`── ${label}`);
    for (const path of PATHS) {
      await probe(label, ua, path);
      await sleep(3000);
    }
    console.log('');
  }
})();
