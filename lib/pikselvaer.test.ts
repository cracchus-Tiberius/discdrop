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

test("the trail runs from the disc out to the upper left, shrinking and fading", () => {
  const t = trailPixels();
  assert.equal(t.length, 14);
  assert.equal(t[0].x, 59);
  for (let i = 1; i < t.length; i++) {
    assert.ok(t[i].x < t[i - 1].x);
    assert.ok(t[i].size <= t[i - 1].size);
    assert.ok(t[i].opacity <= t[i - 1].opacity);
  }
});

test("the trail lights from the disc outwards, inside one cycle", () => {
  const t = trailPixels();
  assert.equal(t[0].delay, 0);
  for (let i = 1; i < t.length; i++) {
    assert.ok(t[i].delay > t[i - 1].delay);
    assert.ok(t[i].delay < t[i].duration);
  }
});
