'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const { productKey, buildUrlIndex, discsForStore, rankDiscs } = require('./norsk-topp');

test('productKey sees one product however a page links to it', () => {
  const k = '/products/k1-berg';
  assert.equal(productKey('https://golfdiscer.no/products/k1-berg?variant=4#x'), k);
  assert.equal(productKey('/collections/all/products/k1-berg'), k);
  assert.equal(productKey('https://ugglansdiscgolf.se/en-sv/products/K1-Berg/'), k);
  assert.equal(productKey('https://wearediscgolf.no/produkt/esp-zone-ss/'), '/produkt/esp-zone-ss');
});

test('a bestseller list maps to discs through our own scraped URLs only', () => {
  const index = buildUrlIndex({
    prices: {
      'kastaplast-berg': [
        { store: 'golfdiscer', url: 'https://golfdiscer.no/products/k1-berg' },
        { store: 'golfdiscer', url: 'https://golfdiscer.no/products/k3-berg' },
      ],
      'innova-aviar': [{ store: 'golfdiscer', url: 'https://golfdiscer.no/products/dx-aviar' }],
    },
  });
  const ids = discsForStore(
    ['/products/gavekort-1', '/products/k1-berg', '/products/overraskelsesboks', '/products/k3-berg', '/products/dx-aviar'],
    index.get('golfdiscer'),
  );
  // Gift card and mystery box have no scraped URL: gone. Berg counts once.
  assert.deepEqual(ids, ['kastaplast-berg', 'innova-aviar']);
});

test('every store counts equally and one store alone is not enough', () => {
  const top = rankDiscs({
    a: ['berg', 'aviar', 'only-a'],
    b: ['aviar', 'berg'],
    c: ['berg'],
  });
  assert.deepEqual(top.map((t) => t.discId), ['berg', 'aviar']);
  assert.equal(top[0].stores, 3);
  assert.deepEqual(top[0].ranks, { a: 1, b: 2, c: 1 });
  assert.ok(!top.some((t) => t.discId === 'only-a'));
});

test('a short list cannot inflate its #1 past a disc that is high everywhere', () => {
  const top = rankDiscs({
    big1: ['x', 'y'],
    big2: ['x', 'y'],
    tiny: ['y'],
    tiny2: ['z'],
    tiny3: ['z'],
  });
  assert.equal(top[0].discId, 'y'); // 3 stores
  assert.equal(top[1].discId, 'x'); // 2 stores, both #1
});

test('prevRank carries yesterday\'s place for movement', () => {
  const top = rankDiscs({ a: ['berg', 'aviar'], b: ['berg', 'aviar'] }, { previous: { top: [{ discId: 'aviar', rank: 1 }] } });
  assert.equal(top[0].prevRank, null);
  assert.equal(top[1].prevRank, 1);
});
