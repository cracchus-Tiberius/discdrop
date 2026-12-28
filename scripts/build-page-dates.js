#!/usr/bin/env node
'use strict';

// scripts/build-page-dates.js — writes data/page-dates.json, the source of
// <lastmod> for disc and brand pages in app/sitemap.ts. See
// scripts/lib/page-dates.js for what counts as a change.
//
// Runs daily after the scrape: compares today's data with the stored record
// and moves the date only for pages that changed. When the file is missing,
// or with --rebuild, the dates are reconstructed by replaying the committed
// daily snapshots, which needs full git history (fetch-depth: 0).

const fs = require('fs');
const path = require('path');
const { execFileSync } = require('child_process');
const { pageState, advance } = require('./lib/page-dates');
const { snapshotAuthority, sanitizeSnapshot } = require('./lib/price-changes');
const { discs } = require('../data/discs.js');

const ROOT = path.resolve(__dirname, '..');
const OUTPUT = path.join(ROOT, 'data', 'page-dates.json');
const PRICES = 'data/scraped-prices.json';
const DESCRIPTIONS = 'data/disc-descriptions.json';
const IMAGES = 'data/disc-images.json';
const CUTOUTS = 'data/disc-cutouts.json';

const git = (args) =>
  execFileSync('git', args, {
    cwd: ROOT, encoding: 'utf8', maxBuffer: 64 * 1024 * 1024, stdio: ['ignore', 'pipe', 'ignore'],
  });
const readDisk = (file) => JSON.parse(fs.readFileSync(path.join(ROOT, file), 'utf8'));
const readAt = (sha, file) => {
  try { return JSON.parse(git(['show', `${sha}:${file}`])); } catch { return null; }
};
const dayOf = (snapshot) => String(snapshot.lastUpdated).slice(0, 10);

function statesFor(snapshot, read) {
  const [descriptions, images, cutouts] = [DESCRIPTIONS, IMAGES, CUTOUTS].map(read);
  const referenceMs = new Date(snapshot.lastUpdated).getTime();
  const states = {};
  for (const disc of discs) {
    states[disc.id] = pageState((snapshot.prices || {})[disc.id], snapshot.stores, [
      disc, (descriptions || {})[disc.id] ?? null, (images || {})[disc.id] ?? null, (cutouts || {})[disc.id] ?? null,
    ], referenceMs);
  }
  return states;
}

function replayHistory(today) {
  const ids = new Set(discs.map((d) => d.id));
  const authority = snapshotAuthority(today);
  const byDay = new Map(); // newest commit per day wins; log is newest first
  for (const line of git(['log', '--format=%H %ad', '--date=short', '--', PRICES]).trim().split('\n')) {
    const [sha, day] = line.split(' ');
    if (sha && !byDay.has(day)) byDay.set(day, sha);
  }
  let record = {};
  let replayed = 0;
  for (const [day, sha] of [...byDay].reverse()) {
    if (day >= dayOf(today)) continue;
    const raw = readAt(sha, PRICES);
    if (!raw || !raw.prices) continue;
    const { snapshot } = sanitizeSnapshot(raw, ids, authority);
    record = advance(record, statesFor(snapshot, (file) => readAt(sha, file)), day);
    replayed++;
  }
  console.log(`  replayed ${replayed} daily snapshots from git`);
  return record;
}

function main() {
  const today = readDisk(PRICES);
  const date = dayOf(today);
  if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) throw new Error(`${PRICES} has no usable lastUpdated`);

  const rebuild = process.argv.includes('--rebuild') || !fs.existsSync(OUTPUT);
  const previous = rebuild ? replayHistory(today) : readDisk('data/page-dates.json');
  const next = advance(previous, statesFor(today, readDisk), date);

  // One disc per line, so the daily commit's diff shows which pages moved.
  const lines = Object.entries(next).map(([id, r]) => `  ${JSON.stringify(id)}: ${JSON.stringify(r)}`);
  fs.writeFileSync(OUTPUT, `{\n${lines.join(',\n')}\n}\n`);

  const moved = Object.values(next).filter((r) => r.date === date).length;
  console.log(`page-dates.json: ${lines.length} disc pages, ${moved} changed on ${date}.`);
}

main();
