import { test } from "node:test";
import assert from "node:assert/strict";
import { createRequire } from "node:module";

const require = createRequire(import.meta.url);
const { DELIVERY_TIMES } = require("../data/delivery-times.js");

test("every delivery row carries its provenance and a sane range", () => {
  for (const [key, d] of Object.entries(DELIVERY_TIMES) as [string, Record<string, unknown>][]) {
    assert.match(String(d.source), /^https:\/\//, `${key}: source`);
    assert.ok(String(d.quote).length > 10, `${key}: quote`);
    assert.match(String(d.verifiedAt), /^\d{4}-\d{2}-\d{2}$/, `${key}: verifiedAt`);
    assert.ok(d.days || d.ships, `${key}: says something`);
    if (d.days) {
      const [min, max] = d.days as [number, number];
      assert.ok(Number.isInteger(min) && Number.isInteger(max) && min >= 0 && min <= max && max <= 21, `${key}: days`);
    }
    if (d.cutoff) assert.match(String(d.cutoff), /^\d{2}:\d{2}$/, `${key}: cutoff`);
  }
});

test("a store with no published figure gets no entry, not a guess", () => {
  for (const key of ["nydisk", "wearediscgolf", "krokhol", "frisbeebutikken"]) {
    assert.equal(DELIVERY_TIMES[key], undefined, key);
  }
});
