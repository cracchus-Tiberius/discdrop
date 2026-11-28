'use strict';

// scripts/scrape-frisbeebutikken.js — Frisbeebutikken (frisbeebutikken.no).
//
// Mystore platform: all the scraping logic lives in scripts/lib/mystore.js,
// shared with Starframe and Krokhol. This file is only the store's config.
//
// History worth keeping: the site was rebuilt (confirmed 2026-08-04) and
// silently broke the scraper — no HTTP errors, it just quietly returned 0
// products every day once the old [data-price-including-tax] markup went away.
// Product data moved into each card's addToCart() Alpine.js handler, which is
// what the shared parser reads now.
//
// The category listing appears to only show in-stock items (no "utsolgt"
// markers found anywhere across 4 sample pages), so inStock is always true for
// this store — if that assumption turns out wrong, prices for genuinely
// out-of-stock discs would incorrectly show as available.
//
// Run with: pnpm scrape:frisbeebutikken

const { runAsScript } = require('./lib/mystore.js');

const CATEGORY_URL = 'https://frisbeebutikken.no/categories/golfdisker';
const SORTED_URL = `${CATEGORY_URL}/sort-by/1/`;

runAsScript({
  key: 'frisbeebutikken',
  name: 'Frisbeebutikken',
  baseUrl: 'https://frisbeebutikken.no',
  categoryUrl: CATEGORY_URL,
  shipping: 45,
  freeShippingOver: 699,
  // ~100 products per page, and every page — page 1 included — asks for an
  // explicit sort (/sort-by/1/, the same one Starframe's pagination uses).
  // The bare category URL's default order is not stable between requests:
  // fetched one page at a time, products slid across page boundaries, some
  // were seen twice and others never. From 2026-11-01 to 11-28 the store's
  // matched listings swung between 305 and 399 (Starframe, same platform
  // and same lib but sorted, sat at 696-698 every day); the ones that went
  // missing were in stock and came back the next day, and unmatched products
  // dropped in proportion, so whole stretches of the catalogue were skipped
  // at random rather than one category or one page failing.
  pageUrl: (page) => (page <= 1 ? SORTED_URL : `${SORTED_URL}?page=${page}`),
});
