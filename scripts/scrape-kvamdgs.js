'use strict';

// Kvam DGS — its own Next.js shop since ~2026-12-10. Until then it was Shopify
// and lived in scripts/scraper.js on /products.json, which now answers 404
// (scraped 0 products from 12-10, and its 316 prices sat frozen on 12-09).
//
// The new shop has no product API. What it publishes is a product sitemap
// (sitemap/products.xml: discs only, merch has its own) and a schema.org
// Product in the JSON-LD of every product page, with price, stock, brand and
// image. The listing pages carry names but no prices and no pagination, so
// the product pages are the only source. Probed from a GitHub runner
// 2026-12-13 (branch probe/kvamdgs).
//
// robots.txt allows it: "User-agent: *" is Allow: / with Content-Signal
// search=yes (a price comparison that links to the product is that use);
// only the cart, checkout and filtered query strings are disallowed, and we
// fetch none of them. It identifies itself, fetches two pages at a time with
// a pause between, and takes the gzip node-fetch asks for by default.

const fetch = require('node-fetch');
const { isUsedDisc, isMiniDisc, isNonDiscProduct, mergeStoreResults } = require('./stores.config.js');
const { productFromHtml, sitemapUrls } = require('./lib/jsonld-product.js');

const STORE = {
  key: 'kvamdgs',
  name: 'Kvam DGS',
  baseUrl: 'https://kvamdgs.no',
  freeShippingOver: 799,
  shipping: 45,
};
const SITEMAP = `${STORE.baseUrl}/sitemap/products.xml`;
const HEADERS = {
  'User-Agent': 'DiscDrop/1.0 (+https://discdrop.net)',
  'Accept-Language': 'nn,no,nb;q=0.9,en;q=0.8',
};
const CONCURRENCY = 2;
const PAUSE_MS = 400;

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

async function getText(url, attempts = 2) {
  for (let i = 1; i <= attempts; i++) {
    try {
      const res = await fetch(url, { headers: HEADERS, timeout: 20000 });
      if (res.status === 404) return null; // gone since the sitemap was written
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      return await res.text();
    } catch (err) {
      if (i === attempts) {
        console.warn(`    ⚠ ${url}: ${err.message}`);
        return undefined;
      }
      await sleep(3000);
    }
  }
}

async function main() {
  const now = new Date().toISOString();
  console.log(`Kvam DGS scraper — ${now}`);
  console.log('='.repeat(50));

  const xml = await getText(SITEMAP, 3);
  const urls = xml ? sitemapUrls(xml).filter((u) => u.startsWith(STORE.baseUrl)) : [];
  console.log(`  Sitemap: ${urls.length} product pages`);
  if (!urls.length) {
    console.error('  No product URLs in the sitemap — nothing scraped');
    process.exit(1);
  }

  const products = [];
  let failed = 0;
  let noProduct = 0;
  let next = 0;
  async function worker() {
    while (next < urls.length) {
      const url = urls[next++];
      const html = await getText(url);
      if (html === undefined) failed++;
      else if (html) {
        const p = productFromHtml(html);
        if (!p) noProduct++;
        else {
          // Same prefix rule as the Mystore JSON-LD path: never "Kastaplast Kastaplast K1 Berg".
          const rawName = p.brand && !p.name.toLowerCase().startsWith(p.brand.toLowerCase()) ? `${p.brand} ${p.name}` : p.name;
          if (p.price >= 50 && !isUsedDisc(rawName) && !isMiniDisc(rawName) && !isNonDiscProduct(rawName)) {
            products.push({ rawName, price: p.price, productUrl: url, inStock: p.inStock, image: p.image });
          }
        }
      }
      await sleep(PAUSE_MS);
    }
  }
  await Promise.all(Array.from({ length: CONCURRENCY }, worker));
  console.log(`  ${products.length} products, ${noProduct} pages without a priced Product, ${failed} failed`);

  // Most pages failing is the site refusing us, not a sold-out catalogue:
  // fail loudly rather than hand mergeStoreResults a fraction of the shop.
  if (failed > urls.length / 4) {
    console.error(`  ${failed} of ${urls.length} pages failed — not writing a partial catalogue`);
    process.exit(1);
  }

  const { matched, unmatched, total } = mergeStoreResults({
    products: products.map((p) => ({ ...p, store: STORE.key })),
    storeKeys: [STORE.key],
    storeMeta: {
      [STORE.key]: {
        name: STORE.name,
        url: STORE.baseUrl,
        freeShippingOver: STORE.freeShippingOver,
        shipping: STORE.shipping,
      },
    },
    now,
  });
  console.log(`  Matched ${matched} discs, ${unmatched} unmatched (${total} total)`);
}

main().catch((err) => {
  console.error('Fatal error:', err);
  process.exit(1);
});
