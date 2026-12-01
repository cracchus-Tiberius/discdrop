#!/usr/bin/env node
'use strict';

// Runs in its own process so it sees data/discs.js as it is on disk now:
// catalog-scout.js edits the catalogue and then asks this what the matcher
// makes of it. (data/discs.js is an ES module, and a require() cache entry
// for one cannot be trusted to reload.)
//
//   node scripts/lib/catalog-verify.js <input.json>
// input:  { entries: [{ id, titles: [{ store, rawName }] }], checkStolen: bool }
// output: { caught: { id: [store] }, titles: { id: [title] }, slugs: { 'store|url': id } }

const fs = require('fs');
const path = require('path');

const input = JSON.parse(fs.readFileSync(process.argv[2], 'utf8'));
const log = console.log;
console.log = () => {}; // matchDisc logs low-confidence matches
const { matchDisc } = require('../stores.config.js');

const caught = {};
const titles = {};
for (const e of input.entries) {
  const stores = new Set();
  titles[e.id] = [];
  for (const t of e.titles) {
    const m = matchDisc(t.rawName);
    if (m && m.id === e.id) {
      stores.add(t.store);
      titles[e.id].push(t);
    }
  }
  caught[e.id] = [...stores].sort();
}

// Every price entry's URL slug read through the matcher, so the scout can
// compare the catalogue before and after its change.
const slugs = {};
if (input.checkStolen) {
  const file = path.join(__dirname, '..', '..', 'data', 'scraped-prices.json');
  const prices = JSON.parse(fs.readFileSync(file, 'utf8')).prices || {};
  for (const list of Object.values(prices)) {
    for (const e of list) {
      const slug = decodeURIComponent((e.url || '').split('?')[0].replace(/\/+$/, '').split('/').pop() || '').replace(/[-_]+/g, ' ');
      if (!slug) continue;
      const m = matchDisc(slug);
      slugs[`${e.store}|${e.url}`] = m ? m.id : null;
    }
  }
}

console.log = log;
process.stdout.write(JSON.stringify({ caught, titles, slugs }));
