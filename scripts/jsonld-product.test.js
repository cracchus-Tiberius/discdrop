'use strict';

// Tests for scripts/lib/jsonld-product.js. The first fixture is the real
// JSON-LD of https://kvamdgs.no/rubber-canyon as a GitHub runner fetched it
// 2026-12-13 (shipping details trimmed).

const test = require('node:test');
const assert = require('node:assert');
const { productFromHtml, sitemapUrls } = require('./lib/jsonld-product.js');

const page = (...blocks) =>
  `<html><head>${blocks.map((b) => `<script type="application/ld+json">${JSON.stringify(b)}</script>`).join('')}</head></html>`;

const store = { '@context': 'https://schema.org', '@type': 'SportingGoodsStore', name: 'Kvam Disc Golf Shop' };
const canyon = {
  '@context': 'https://schema.org',
  '@type': 'Product',
  name: 'Rubber Canyon',
  image: 'https://media.kvamdgs.no/product-media/discs/trash-panda-canyon-rubber-svart-0c3cd493-1080.webp',
  sku: 'CANYON-RUBB-SVA-170',
  brand: { '@type': 'Brand', name: 'Trash Panda' },
  offers: {
    '@type': 'Offer',
    priceCurrency: 'NOK',
    price: '179',
    url: 'https://kvamdgs.no/rubber-canyon',
    availability: 'https://schema.org/InStock',
    itemCondition: 'https://schema.org/NewCondition',
  },
};

test('reads name, brand, image, price and stock from a Kvam product page', () => {
  assert.deepStrictEqual(productFromHtml(page(store, canyon)), {
    name: 'Rubber Canyon',
    brand: 'Trash Panda',
    image: canyon.image,
    price: 179,
    inStock: true,
  });
});

test('several offers: the cheapest in stock wins over a cheaper sold-out one', () => {
  const p = {
    ...canyon,
    offers: [
      { '@type': 'Offer', priceCurrency: 'NOK', price: '149', availability: 'https://schema.org/OutOfStock' },
      { '@type': 'Offer', priceCurrency: 'NOK', price: '189', availability: 'https://schema.org/InStock' },
      { '@type': 'Offer', priceCurrency: 'NOK', price: '179', availability: 'https://schema.org/InStock' },
    ],
  };
  assert.deepStrictEqual(productFromHtml(page(p)), { ...productFromHtml(page(canyon)), price: 179, inStock: true });
});

test('all sold out: cheapest price, not in stock', () => {
  const p = { ...canyon, offers: { ...canyon.offers, availability: 'https://schema.org/OutOfStock' } };
  assert.strictEqual(productFromHtml(page(p)).inStock, false);
});

test('another currency, a missing price or no Product gives nothing', () => {
  assert.strictEqual(productFromHtml(page({ ...canyon, offers: { ...canyon.offers, priceCurrency: 'SEK' } })), null);
  assert.strictEqual(productFromHtml(page({ ...canyon, offers: { ...canyon.offers, price: '' } })), null);
  assert.strictEqual(productFromHtml(page(store)), null);
  assert.strictEqual(productFromHtml('<script type="application/ld+json">{not json</script>'), null);
});

test('a Product inside @graph is found', () => {
  assert.strictEqual(productFromHtml(page({ '@graph': [store, canyon] })).price, 179);
});

test('sitemap locs are read in order', () => {
  const xml = '<urlset><url><loc>https://kvamdgs.no/a</loc></url><url><loc> https://kvamdgs.no/b </loc></url></urlset>';
  assert.deepStrictEqual(sitemapUrls(xml), ['https://kvamdgs.no/a', 'https://kvamdgs.no/b']);
});
