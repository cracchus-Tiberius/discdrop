import { test } from "node:test";
import assert from "node:assert/strict";
import { SEASON_LOOK, trailPixels, weatherFor } from "./pikselvaer.ts";
import { SEASONS } from "./season.ts";

test("the sky is deterministic, so the static build and hydration agree", () => {
  for (const s of SEASONS) assert.deepEqual(weatherFor(s), weatherFor(s));
  assert.deepEqual(trailPixels(), trailPixels());
});

test("each season gets its configured weather, inside the frame", () => {
  for (const s of SEASONS) {
    const sky = weatherFor(s);
    const w = SEASON_LOOK[s].weather;
    assert.equal(sky.length, w.count);
    for (const p of sky) {
      assert.ok(p.x >= 0 && p.x <= 100);
      assert.ok(p.size >= w.size[0] && p.size <= w.size[1]);
      assert.ok(p.delay <= 0, "negative delay: the sky starts already full");
      assert.equal(p.motion, w.motion);
    }
  }
});

// The trail since 2026-11-29 (#48/#50): a dense band of square pixels like the
// one Higgsfield first painted into the photos, always lit, with a shimmer
// that runs outward from the disc. Pixels are scattered, not one per step, so
// these tests check the band as a whole: near the disc versus out in the tail.
const avg = (xs: number[]) => xs.reduce((a, b) => a + b, 0) / xs.length;

test("the trail is a dense band from the disc's rim out to the upper left", () => {
  const t = trailPixels();
  assert.ok(t.length >= 100, `a dense band, got ${t.length} pixels`);
  for (const p of t) {
    assert.ok(p.x >= 29 && p.x <= 61, `x ${p.x} inside the band`);
    assert.ok(p.y >= 19 && p.y <= 38, `y ${p.y} inside the band`);
  }
  const near = t.filter((p) => p.x > 52);
  const tail = t.filter((p) => p.x < 40);
  assert.ok(near.length > tail.length, "denser at the disc than in the tail");
  assert.ok(avg(near.map((p) => p.y)) > avg(tail.map((p) => p.y)), "the tail rises to the upper left");
  assert.ok(avg(near.map((p) => p.size)) > avg(tail.map((p) => p.size)), "bigger at the disc");
  assert.ok(avg(near.map((p) => p.opacity)) > avg(tail.map((p) => p.opacity)), "brighter at the disc");
});

test("the trail is lit from the first frame and shimmers outward from the disc", () => {
  const t = trailPixels();
  for (const p of t) {
    assert.ok(p.delay <= 0, "negative delay: already lit on first paint");
    assert.ok(-p.delay < p.duration, "inside one cycle");
    assert.ok(p.opacity > 0);
  }
  const near = t.filter((p) => p.x > 52);
  const tail = t.filter((p) => p.x < 40);
  // Less negative delay = further into the cycle = the wave reached it first.
  assert.ok(avg(near.map((p) => p.delay)) > avg(tail.map((p) => p.delay)), "the shimmer starts at the disc");
});
