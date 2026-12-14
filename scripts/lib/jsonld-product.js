'use strict';

// Reads a schema.org Product out of a product page's JSON-LD: the name, brand,
// image, and the price and stock of its offers. Used for stores whose only
// machine-readable data is what they publish for search engines (Kvam DGS
// since its move to its own Next.js shop, 2026-12-10).
//
// A NOK store publishing another currency is refused, not converted: the same
// lesson as Discexpress's USD-as-SEK incident.

const IN_STOCK = /schema\.org\/(InStock|LimitedAvailability|OnlineOnly|InStoreOnly)$/i;

function jsonLdBlocks(html) {
  const out = [];
  const re = /<script[^>]*type="application\/ld\+json"[^>]*>([\s\S]*?)<\/script>/gi;
  let m;
  while ((m = re.exec(html))) {
    try {
      out.push(JSON.parse(m[1]));
    } catch {
      /* a broken block says nothing; skip it */
    }
  }
  return out;
}

function findProduct(node) {
  if (!node || typeof node !== 'object') return null;
  if (Array.isArray(node)) {
    for (const n of node) {
      const p = findProduct(n);
      if (p) return p;
    }
    return null;
  }
  const t = node['@type'];
  if (t === 'Product' || (Array.isArray(t) && t.includes('Product'))) return node;
  if (node['@graph']) return findProduct(node['@graph']);
  return null;
}

/**
 * { name, brand, image, price, inStock } from a product page, or null when the
 * page carries no Product with a usable NOK price. The price is the cheapest
 * offer in stock, or the cheapest offer at all when none is.
 */
function productFromHtml(html) {
  let product = null;
  for (const block of jsonLdBlocks(html)) {
    product = findProduct(block);
    if (product) break;
  }
  if (!product) return null;

  const name = String(product.name || '').trim();
  if (!name) return null;
  const brand = String((product.brand && (product.brand.name || product.brand)) || '').trim();
  const image = Array.isArray(product.image) ? product.image[0] : product.image || null;

  const raw = Array.isArray(product.offers) ? product.offers : product.offers ? [product.offers] : [];
  const offers = [];
  for (const o of raw) {
    if (o.priceCurrency && o.priceCurrency !== 'NOK') continue;
    const price = Number(o.price != null ? o.price : o.lowPrice);
    if (!price || Number.isNaN(price)) continue;
    offers.push({ price, inStock: IN_STOCK.test(String(o.availability || '')) });
  }
  if (!offers.length) return null;
  const inStock = offers.some((o) => o.inStock);
  const pool = inStock ? offers.filter((o) => o.inStock) : offers;
  const price = Math.round(Math.min(...pool.map((o) => o.price)));

  return { name, brand, image: typeof image === 'string' ? image : null, price, inStock };
}

/** Every <loc> in a sitemap. */
function sitemapUrls(xml) {
  return [...String(xml).matchAll(/<loc>\s*([^<\s]+)\s*<\/loc>/g)].map((m) => m[1]);
}

module.exports = { productFromHtml, sitemapUrls, jsonLdBlocks };
