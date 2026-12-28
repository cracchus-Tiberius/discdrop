'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const { pageState, advance, MAX_PRICE_AGE_DAYS } = require('./page-dates');

const STORES = { a: { shipping: 0 }, b: { shipping: 0 } };
const entry = (store, price, extra = {}) => ({ store, price, inStock: true, ...extra });
const state = (entries, content = 'x') => ({ d: pageState(entries, STORES, content) });
const run = (from, to) => advance(advance({}, from, '2026-01-01'), to, '2026-01-02').d.date;

test('a new disc gets the date it appeared', () => {
  assert.equal(advance({}, state([entry('a', 200)]), '2026-01-01').d.date, '2026-01-01');
});

test('a rescrape that changes nothing visible keeps the old date', () => {
  assert.equal(
    run(state([entry('a', 200, { lastScraped: '1' })]), state([entry('a', 200, { lastScraped: '2' })])),
    '2026-01-01'
  );
});

test('currency-sized drift is not a change, a real price move is', () => {
  assert.equal(run(state([entry('a', 200)]), state([entry('a', 203)])), '2026-01-01');
  assert.equal(run(state([entry('a', 200)]), state([entry('a', 180)])), '2026-01-02');
});

test('small moves in one direction add up instead of each being ignored', () => {
  let s = advance({}, state([entry('a', 200)]), '2026-01-01');
  s = advance(s, state([entry('a', 203)]), '2026-01-02');
  assert.equal(s.d.date, '2026-01-01');
  s = advance(s, state([entry('a', 206)]), '2026-01-03');
  assert.equal(s.d.date, '2026-01-03');
});

test('stock and content changes count', () => {
  assert.equal(run(state([entry('a', 200)]), state([entry('a', 200), entry('b', 220)])), '2026-01-02');
  assert.equal(run(state([entry('a', 200)]), state([entry('a', 200, { inStock: false })])), '2026-01-02');
  assert.equal(run(state([entry('a', 200)], 'old'), state([entry('a', 200)], 'new')), '2026-01-02');
});

test('store order and out-of-range prices do not matter', () => {
  assert.equal(
    run(state([entry('a', 200), entry('b', 220)]), state([entry('b', 220), entry('a', 200), entry('c', 9)])),
    '2026-01-01'
  );
});

test('a disc removed from the catalog is dropped', () => {
  assert.deepEqual(advance(advance({}, state([]), '2026-01-01'), {}, '2026-01-02'), {});
});

test('a store whose prices aged off the site counts as a change', () => {
  const e = [entry('a', 200, { lastScraped: '2026-01-01T00:00:00Z' })];
  const at = (day) => ({ d: pageState(e, STORES, 'x', Date.parse(day)) });
  assert.equal(run(at('2026-01-02'), at('2026-01-08')), '2026-01-01');
  assert.equal(run(at('2026-01-02'), at('2026-01-09')), '2026-01-02');
});

test('the freshness limit matches the one the site uses', async () => {
  const site = await import('../../lib/price-freshness.ts');
  assert.equal(MAX_PRICE_AGE_DAYS, site.MAX_PRICE_AGE_DAYS);
});
