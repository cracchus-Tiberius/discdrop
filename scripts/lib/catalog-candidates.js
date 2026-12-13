'use strict';

// Finding molds the stores sell that the catalogue does not know, and writing
// a researched one into the catalogue files. Used by scripts/catalog-scout.js,
// which runs after the daily scrape and opens a report PR for Tobba to approve.
//
// Why this exists: the catalogue sat at 702 discs from 2026-09-07 to
// 2026-12-01 while the stores filled up with new molds (Hallux, Fossil,
// Autopilot, Raketen, …). A product the matcher cannot place lands in
// data/unmatched-products.json and nowhere else, so a new release was simply
// invisible on the site until someone added it by hand.
//
// The pure parts live here so they can be tested without the network or the
// API: candidate extraction, ids, and the text edits to data/discs.js,
// lib/brands.ts, scripts/plastic-types.js and data/brand-checked-molds.json.

const { PLASTIC_TYPES, PLAYER_NAMES, EDITION_KEYWORDS } = require('../plastic-types.js');

const norm = (s) =>
  String(s || '')
    .normalize('NFKD')
    .replace(/[̀-ͯ]/g, '')
    .toLowerCase()
    .replace(/&#?\w+;/g, ' ')
    .replace(/[^a-z0-9]+/g, ' ')
    .trim();

// Words that say something about a listing but never name a mold. A token
// left over after these, brand words, plastics and player names are gone is
// what the scout counts across stores.
const GENERIC_WORDS = [
  'disc', 'discs', 'disk', 'disker', 'golf', 'discgolf', 'frisbee', 'putter', 'putt', 'approach',
  'driver', 'distance', 'fairway', 'midrange', 'mid', 'control', 'new', 'nyhet', 'ny',
  'first', 'run', 'firstrun', 'fr', 'prototype', 'proto', 'special', 'edition', 'limited', 'ltd',
  'le', 'se', 'tour', 'series', 'signature', 'team', 'stamp', 'stamped', 'bottom', 'top', 'mini',
  'v1', 'v2', 'v3', 'the', 'and', 'of', 'x', 'by', 'with', 'for', 'med', 'og', 'i', 'a',
  'retailer', 'exclusive', 'swirl', 'swirly', 'color', 'colour', 'colorshift', 'shift', 'glow',
  'dyed', 'dye', 'idye', 'custom', 'blank', 'misprint', 'factory', 'second', 'seconds', 'xout',
  'soft', 'medium', 'firm', 'hard', 'flex', 'stiff', 'gummy', 'light', 'lightweight', 'max',
  'weight', 'gram', 'g', 'pack', 'set', 'bundle', 'collab', 'collaboration', 'archetype',
  'pro', 'open', 'champion', 'championship', 'worlds', 'world', 'cup', 'major', 'european',
  'usdgc', 'ledgestone', 'jawbreaker', 'halloween', 'christmas', 'jul', 'holiday', 'pride',
  'anniversary', 'birthday', 'circuit', 'challenge', 'fundraiser', 'charity', 'benefit',
  'emblem', 'logo', 'artist', 'art', 'design', 'pink', 'black', 'white', 'blue', 'red', 'green',
  'yellow', 'orange', 'purple', 'clear', 'translucent', 'metal', 'flake', 'sparkle', 'shimmer',
  'burst', 'pearl', 'opal', 'galactic', 'midnight', 'chameleon', 'rubber', 'blend', 'line',
  'plastic', 'base', 'premium', 'baseline', 'crocs', 'ricky', 'paul', 'eagle',
];

const BRAND_ALIASES = {
  'Latitude 64': ['latitude', 'latitude64', 'lat64'],
  'Dynamic Discs': ['dynamic', 'dd'],
  'Westside Discs': ['westside'],
  'Thought Space Athletics': ['thought', 'space', 'athletics', 'tsa'],
  MVP: ['mvp'],
  'Clash Discs': ['clash'],
  'Lone Star Discs': ['lone', 'star'],
  'Infinite Discs': ['infinite'],
  'Legacy Discs': ['legacy'],
  'RPM Discs': ['rpm'],
  'Viking Discs': ['viking'],
  'Birdie Disc Golf Supply': ['birdie'],
  'Finish Line Discs': ['finish'],
  'Trash Panda': ['trash', 'panda'],
};

function stopTokens(discs, plasticTypes = PLASTIC_TYPES) {
  const stop = new Set(GENERIC_WORDS);
  const add = (s) => norm(s).split(' ').forEach((t) => t && stop.add(t));
  for (const d of discs) add(d.brand);
  for (const ws of Object.values(BRAND_ALIASES)) ws.forEach(add);
  for (const entry of Object.values(plasticTypes)) {
    for (const p of [...(entry.prefix || []), ...(entry.suffix || [])]) add(p);
  }
  for (const p of PLAYER_NAMES || []) add(p);
  for (const e of EDITION_KEYWORDS || []) add(e);
  return stop;
}

/**
 * Molds the stores sell that the catalogue does not know.
 *
 * Counts each leftover token (and each pair of adjacent leftover tokens) by
 * the number of distinct stores whose in-stock titles carry it. A candidate
 * needs `minStores` stores: one store's typo or private label is not a mold.
 * A pair wins over its single words when it reaches as many stores ("inner
 * core" over "inner" and "core").
 *
 * Titles the matcher can now place are skipped, so a mold added since the
 * snapshot was written does not come back as a candidate. Keys in `review`
 * are skipped too: they were researched already (see catalog-scout.js).
 */
// `plasticTypes` defaults to the live table. Tests pass their own: the scout
// runs the test suite after it has added plastics to the live one, and a test
// word that had just become a plastic ("Radiant", 2026-12-12) failed the run.
function findCandidates({ products, discs, matchDisc, isExcluded, review = {}, blockedStores = [], minStores = 2, plasticTypes }) {
  const stop = stopTokens(discs, plasticTypes);
  const catalogNames = new Set(discs.map((d) => norm(d.name).replace(/ /g, '')));
  const blocked = new Set(blockedStores);
  const groups = new Map(); // key -> { key, label, stores:Set, titles:[] }

  const bump = (key, label, p) => {
    let g = groups.get(key);
    if (!g) groups.set(key, (g = { key, label, stores: new Set(), titles: [] }));
    g.stores.add(p.store);
    if (g.titles.length < 14 && !g.titles.some((t) => t.rawName === p.rawName && t.store === p.store)) {
      g.titles.push({ store: p.store, rawName: p.rawName, url: p.url, price: p.price });
    }
  };

  for (const p of products) {
    if (!p || !p.rawName || blocked.has(p.store) || p.inStock === false) continue;
    if (isExcluded && isExcluded(p.rawName)) continue;
    if (matchDisc && matchDisc(p.rawName)) continue;
    const words = norm(p.rawName).split(' ');
    const keep = words.map((w) => (w.length >= 3 && !/^\d+$/.test(w) && !stop.has(w) ? w : null));
    const seen = new Set();
    for (let i = 0; i < keep.length; i++) {
      if (!keep[i]) continue;
      const one = keep[i];
      if (!seen.has(one)) { seen.add(one); bump(one, one, p); }
      if (keep[i + 1]) {
        const two = `${one} ${keep[i + 1]}`;
        if (!seen.has(two)) { seen.add(two); bump(two, two, p); }
      }
    }
  }

  let rows = [...groups.values()].filter((g) => g.stores.size >= minStores);
  // A word inside a pair that reaches as many stores is the pair's, not its own.
  const pairs = rows.filter((g) => g.key.includes(' '));
  rows = rows.filter((g) => {
    if (g.key.includes(' ')) return true;
    return !pairs.some((pr) => pr.key.split(' ').includes(g.key) && pr.stores.size >= g.stores.size);
  });
  // A pair whose words are a mold name already in the catalogue is a spelling
  // variant (a matcher problem), never a new mold. Same for a single word.
  rows = rows.filter((g) => !catalogNames.has(g.key.replace(/ /g, '')));
  rows = rows.filter((g) => !review[g.key]);
  // Two pairs that are each other's words in another order are one candidate.
  rows.sort((a, b) => b.stores.size - a.stores.size || b.titles.length - a.titles.length || a.key.localeCompare(b.key));
  const out = [];
  for (const g of rows) {
    const sig = g.key.split(' ').sort().join(' ');
    if (out.some((o) => o.key.split(' ').sort().join(' ') === sig)) continue;
    // A pair and its own word both surviving means the pair is the rarer form;
    // keep the single word (it reaches more stores) and fold the pair in.
    if (g.key.includes(' ') && out.some((o) => g.key.split(' ').includes(o.key))) continue;
    out.push({ key: g.key, label: g.label, storeCount: g.stores.size, stores: [...g.stores].sort(), titles: g.titles });
  }
  return out;
}

const slugify = (s) => norm(s).replace(/ /g, '-');

/** The id prefix the catalogue already uses most for this brand, else a slug of the brand. */
function idPrefixFor(brand, discs) {
  const counts = {};
  for (const d of discs) {
    if (d.brand !== brand) continue;
    const pre = d.id.slice(0, d.id.length - slugify(d.name).length - 1);
    if (pre && d.id.endsWith(slugify(d.name))) counts[pre] = (counts[pre] || 0) + 1;
  }
  const best = Object.entries(counts).sort((a, b) => b[1] - a[1])[0];
  return best ? best[0] : slugify(brand.replace(/\b(disc golf supply|disc golf|discs)\b/gi, '')) || slugify(brand);
}

function idFor(brand, name, discs) {
  const base = `${idPrefixFor(brand, discs)}-${slugify(name)}`;
  const ids = new Set(discs.map((d) => d.id));
  if (!ids.has(base)) return base;
  for (let i = 2; ; i++) if (!ids.has(`${base}-${i}`)) return `${base}-${i}`;
}

const TYPES = new Set(['putter', 'midrange', 'fairway', 'distance']);

/** Why a researched mold cannot go in as it stands, or null when it can. */
function researchProblem(r) {
  if (!r || r.verdict !== 'new_mold') return 'not a new mold';
  if (!r.mold_name || !r.brand) return 'missing name or brand';
  if (!TYPES.has(r.type)) return `unknown type "${r.type}"`;
  const f = r.flight || {};
  const inRange = (v, lo, hi) => typeof v === 'number' && Number.isFinite(v) && v >= lo && v <= hi;
  if (!inRange(f.speed, 1, 15) || !inRange(f.glide, 0, 7) || !inRange(f.turn, -5, 2) || !inRange(f.fade, 0, 6)) {
    return `flight numbers out of range (${f.speed}/${f.glide}/${f.turn}/${f.fade})`;
  }
  const urls = (r.sources || []).filter((u) => /^https?:\/\//.test(u));
  if (!urls.length) return 'no source';
  return null;
}

const num = (v) => String(Number(v));

function discLine(entry) {
  const f = entry.flight;
  return `  { id:"${entry.id}", name:${JSON.stringify(entry.name)}, brand:${JSON.stringify(entry.brand)}, type:"${entry.type}", flight:{speed:${num(f.speed)},glide:${num(f.glide)},turn:${num(f.turn)},fade:${num(f.fade)}}, image:"", tags:[], catalogAddedAt:"${entry.catalogAddedAt}" },`;
}

/** data/discs.js with `entries` appended to the end of the `discs` array. */
function insertDiscs(src, entries, comment) {
  const m = src.match(/\n  \]\n\n  \/\/ Hot Drops/);
  if (!m) throw new Error('data/discs.js: could not find the end of the discs array');
  const lines = [];
  if (comment) lines.push(`  // ${comment}`);
  lines.push(...entries.map(discLine));
  const head = src.slice(0, m.index).replace(/\s+$/, '');
  return `${head}\n\n${lines.join('\n')}\n${src.slice(m.index)}`;
}

/** lib/brands.ts with a slug for each brand in `brands` that has none. */
function insertBrandSlugs(src, brands) {
  const end = src.indexOf('\n};', src.indexOf('export const BRAND_TO_SLUG'));
  if (end < 0) throw new Error('lib/brands.ts: could not find BRAND_TO_SLUG');
  const add = brands
    .filter((b) => !src.includes(`  ${JSON.stringify(b)}:`) && !src.includes(`  ${b}:`))
    .map((b) => `  ${/^[A-Za-z]+$/.test(b) ? b : JSON.stringify(b)}: ${JSON.stringify(slugify(b))},`);
  if (!add.length) return src;
  return src.slice(0, end) + '\n' + add.join('\n') + src.slice(end);
}

/**
 * scripts/plastic-types.js with `plastics` added to `brand`'s PLASTIC_TYPES
 * entry, or a new entry when the brand has none. A plastic the brand already
 * lists is left alone. Longer names go first, as in the rest of the table, so
 * "Shimmer Parallel" is tried before "Parallel".
 */
function insertPlastics(src, brand, plastics) {
  const start = src.indexOf('const PLASTIC_TYPES = {');
  const end = src.indexOf('\n};', start);
  if (start < 0 || end < 0) throw new Error('scripts/plastic-types.js: could not find PLASTIC_TYPES');
  const have = new Set([...(PLASTIC_TYPES[brand]?.prefix || []), ...(PLASTIC_TYPES[brand]?.suffix || [])].map(norm));
  const add = [...new Set(plastics || [])].filter((p) => p && !have.has(norm(p))).sort((a, b) => b.length - a.length);
  if (!add.length) return src;
  const quoted = add.map((p) => `'${p.replace(/'/g, "\\'")}'`).join(', ');
  const key = /^[A-Za-z]+$/.test(brand) ? brand : `'${brand}'`;
  if (PLASTIC_TYPES[brand]) {
    const head = `\n  ${key}: {\n    prefix: [`;
    const at = src.indexOf(head, start);
    if (at < 0 || at > end) throw new Error(`scripts/plastic-types.js: could not find ${brand}'s entry`);
    const pos = at + head.length;
    const next = src[pos];
    // Inline list ("['A', 'B']"), empty list ("[]") or one name per line.
    const insert = next === '\n' ? `\n      ${quoted},` : next === ']' ? quoted : `${quoted}, `;
    return src.slice(0, pos) + insert + src.slice(pos);
  }
  return src.slice(0, end) + `\n  ${key}: {\n    prefix: [${quoted}],\n    suffix: [],\n  },` + src.slice(end);
}

module.exports = {
  GENERIC_WORDS,
  norm,
  slugify,
  stopTokens,
  findCandidates,
  idPrefixFor,
  idFor,
  researchProblem,
  discLine,
  insertDiscs,
  insertBrandSlugs,
  insertPlastics,
};
