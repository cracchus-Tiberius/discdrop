import { test } from "node:test";
import assert from "node:assert/strict";
import { existsSync } from "node:fs";
import { HERO_WIDTHS, SEASONS, heroSrcSet, seasonFor } from "./season.ts";

test("seasonFor follows the meteorological seasons", () => {
  const at = (iso: string) => seasonFor(new Date(iso));
  assert.equal(at("2026-12-01T00:00:00Z"), "vinter");
  assert.equal(at("2026-12-09T23:59:59Z"), "vinter");
  assert.equal(at("2026-12-10T00:00:00Z"), "jul");
  assert.equal(at("2026-12-31T12:00:00Z"), "jul");
  assert.equal(at("2027-01-06T23:59:59Z"), "jul");
  assert.equal(at("2027-01-07T00:00:00Z"), "vinter");
  assert.equal(at("2027-01-15T12:00:00Z"), "vinter");
  assert.equal(at("2027-02-28T23:59:59Z"), "vinter");
  assert.equal(at("2027-03-01T00:00:00Z"), "var");
  assert.equal(at("2027-05-31T23:59:59Z"), "var");
  assert.equal(at("2027-06-01T00:00:00Z"), "sommer");
  assert.equal(at("2027-08-31T23:59:59Z"), "sommer");
  assert.equal(at("2026-09-01T00:00:00Z"), "host");
  assert.equal(at("2026-11-30T23:59:59Z"), "host");
});

test("every season has its hero photo at every width, and an og image", () => {
  for (const s of SEASONS) {
    for (const w of HERO_WIDTHS) {
      assert.ok(existsSync(`public/images/hero/kolle-${s}-${w}.webp`), `kolle-${s}-${w}.webp`);
    }
    assert.ok(existsSync(`public/og-${s}.jpg`), `og-${s}.jpg`);
    assert.equal(heroSrcSet(s).split(", ").length, HERO_WIDTHS.length);
  }
});
