'use strict';

// Tests for scripts/lib/catalog-candidates.js, the pure half of the catalogue
// scout (scripts/catalog-scout.js).

const test = require('node:test');
const assert = require('node:assert');
const cc = require('./lib/catalog-candidates.js');

const discs = [
  { id: 'discraft-buzzz', name: 'Buzzz', brand: 'Discraft' },
  { id: 'trash-panda-ozone', name: 'Ozone', brand: 'Trash Panda' },
  { id: 'trash-panda-inner-core', name: 'Inner Core', brand: 'Trash Panda' },
  { id: 'dynamic-escape', name: 'Escape', brand: 'Dynamic Discs' },
  { id: 'latitude-escape', name: 'Escape', brand: 'Latitude 64' },
];
// A fixed plastic table, so these tests do not depend on the live one, which
// the scout edits before it runs the suite.
const plasticTypes = { Discraft: { prefix: ['ESP', 'Z'], suffix: [] }, 'Latitude 64': { prefix: ['Opto'], suffix: [] } };
const find = (opts) => cc.findCandidates({ plasticTypes, ...opts });
const p = (store, rawName, inStock = true) => ({ store, rawName, inStock, url: `https://${store}.no/${rawName}`, price: 199 });

test('a mold sold by two stores is a candidate; one store is not', () => {
  const out = find({
    discs,
    products: [p('a', 'Discraft ESP Hallux'), p('b', 'ESP Hallux First Run'), p('a', 'Discraft Z Lonely')],
  });
  assert.deepStrictEqual(out.map((c) => c.key), ['hallux']);
  assert.deepStrictEqual(out[0].stores, ['a', 'b']);
});

test('brand, plastic, edition and generic words are never the mold', () => {
  const out = find({
    discs,
    products: [p('a', 'Discraft ESP Swirl First Run Tour Series 2026'), p('b', 'Discraft ESP Swirl First Run Tour Series 2026')],
  });
  assert.deepStrictEqual(out, []);
});

test('blocked stores, sold-out products, excluded and matched titles do not count', () => {
  const out = find({
    discs,
    blockedStores: ['c'],
    isExcluded: (t) => /bottle/i.test(t),
    matchDisc: (t) => (/ozone/i.test(t) ? discs[1] : null),
    products: [
      p('a', 'Premium Ozone'), p('b', 'Premium Ozone'),
      p('a', 'Water Bottle Glacier'), p('b', 'Water Bottle Glacier'),
      p('a', 'Opto Raketen'), p('c', 'Opto Raketen'), p('b', 'Opto Raketen', false),
    ],
  });
  assert.deepStrictEqual(out, []);
});

test('a two-word mold wins over its own words, and a known name is a variant', () => {
  const out = find({
    discs,
    products: [p('a', 'Radiant Interval Drew'), p('b', 'Radiant Interval'), p('a', 'Buzz Z'), p('b', 'Buzzz Z')],
  });
  assert.deepStrictEqual(out.map((c) => c.key), ['radiant interval']);
});

test('reviewed keys are skipped', () => {
  const out = find({ discs, review: { hallux: { verdict: 'proposed' } }, products: [p('a', 'ESP Hallux'), p('b', 'ESP Hallux')] });
  assert.deepStrictEqual(out, []);
});

test('ids use the prefix the brand already has, or a slug of a new brand', () => {
  assert.strictEqual(cc.idFor('Trash Panda', 'Dune', discs), 'trash-panda-dune');
  assert.strictEqual(cc.idFor('Discraft', 'Hallux', discs), 'discraft-hallux');
  assert.strictEqual(cc.idFor('Finish Line Discs', 'Daytona', discs), 'finish-line-daytona');
  assert.strictEqual(cc.idFor('Discraft', 'Buzzz', discs), 'discraft-buzzz-2');
});

test('research needs a type, flight numbers in range and a source', () => {
  const ok = { verdict: 'new_mold', mold_name: 'Hallux', brand: 'Discraft', type: 'distance', flight: { speed: 10, glide: 5, turn: 0, fade: 3 }, sources: ['https://discraft.com'] };
  assert.strictEqual(cc.researchProblem(ok), null);
  assert.match(cc.researchProblem({ ...ok, sources: [] }), /source/);
  assert.match(cc.researchProblem({ ...ok, type: 'driver' }), /type/);
  assert.match(cc.researchProblem({ ...ok, flight: { speed: 20, glide: 5, turn: 0, fade: 3 } }), /range/);
  assert.match(cc.researchProblem({ verdict: 'reject' }), /not a new mold/);
});

test('catalogue edits land inside the right blocks', () => {
  const discsSrc = 'export const discs = [\n  { id:"a" },\n\n  ]\n\n  // Hot Drops\n';
  const entry = { id: 'x-y', name: 'Y', brand: 'X', type: 'putter', flight: { speed: 2, glide: 3, turn: -0.5, fade: 1 }, catalogAddedAt: '2026-12-01T00:00:00.000Z' };
  const out = cc.insertDiscs(discsSrc, [entry], 'note');
  assert.match(out, /\{ id:"a" \},\n\n  \/\/ note\n  \{ id:"x-y", name:"Y", brand:"X", type:"putter", flight:\{speed:2,glide:3,turn:-0.5,fade:1\}.*\},\n\n  \]\n\n  \/\/ Hot Drops/);

  const brandsSrc = 'export const BRAND_TO_SLUG: Record<string, string> = {\n  Alfa: "alfa",\n};\n';
  assert.match(cc.insertBrandSlugs(brandsSrc, ['Tefat', 'Finish Line Discs', 'Alfa']), /Alfa: "alfa",\n  Tefat: "tefat",\n  "Finish Line Discs": "finish-line-discs",\n\};/);

  const ptSrc = 'const PLASTIC_TYPES = {\n  Alfa: {\n    prefix: [],\n    suffix: [],\n  },\n};\n';
  assert.match(cc.insertPlastics(ptSrc, 'Tefat Discs', ['M1', 'Premium Glow']), /\n  'Tefat Discs': \{\n    prefix: \['Premium Glow', 'M1'\],\n    suffix: \[\],\n  \},\n\};/);
  // An existing brand gets the plastics it lacks, in front of its own. The
  // plastic is made up: the scout runs these tests after it has edited the
  // real table, so a real one ("Planty", 2026-12-05) may already be there.
  const clash = "const PLASTIC_TYPES = {\n  'Clash Discs': {\n    prefix: ['Steady'],\n    suffix: [],\n  },\n};\n";
  assert.match(cc.insertPlastics(clash, 'Clash Discs', ['Zz Testblend', 'Premium']), /prefix: \['Zz Testblend', 'Steady'\],/);
  assert.strictEqual(cc.insertPlastics(clash, 'Clash Discs', ['Premium']), clash);
});
