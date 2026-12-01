'use strict';

// Tests for the mold matcher's separator-insensitive path (see CLAUDE.md's
// "Matcher-regler"). The traps below are not hypothetical — each one is a
// real false positive produced by the obvious-but-wrong implementation of
// this rule (strip all spaces from the title, then substring-test the
// catalog name against it).

const test = require('node:test');
const assert = require('node:assert');
const { matchDisc } = require('./stores.config.js');

const id = (name) => { const d = matchDisc(name); return d ? d.id : null; };

test('a two-word title matches a one-word catalog name', () => {
  // Discmania writes its own mold "Cloud Breaker"; our catalog says
  // "Cloudbreaker". 55 live listings across the store network hung on this.
  assert.strictEqual(id('Discmania Q-Line Premier Cloud Breaker - Gannon Buhr'), 'discmania-cloudbreaker');
  assert.strictEqual(id('Discmania Cloudbreaker'), 'discmania-cloudbreaker');
  assert.strictEqual(id('Discmania Neo CloudBreaker'), 'discmania-cloudbreaker');
});

test('an all-caps title matches a camelCase catalog name', () => {
  // norm() splits camelCase, so catalog "XCaliber" becomes "x caliber" while
  // an all-caps "XCALIBER" stays one word — the two could never meet before.
  assert.strictEqual(id('STAR XCALIBER'), 'innova-xcaliber');
  assert.strictEqual(id('Champion Xcaliber'), 'innova-xcaliber');
  assert.strictEqual(id('JEREMY KOLING SIGNATURE STAR AVIARX3'), 'innova-aviarx3');
});

test('joining adjacent words does not invent a match', () => {
  // Every one of these is what a space-stripped substring test returns.
  assert.notStrictEqual(id('Axiom Discs Eclipse Glow Aspect - Simon Lizotte'), 'discraft-wasp');   // "glow aspect" ⊅ wasp
  assert.notStrictEqual(id('DGA ProLine Hellfire'), 'latitude-fire');                              // "hellfire" ⊅ fire
  assert.notStrictEqual(id('Climo Disc Golf Victory Line Sparkle Streak'), 'latitude-spark');      // "sparkle" ⊅ spark
  assert.notStrictEqual(id('Discraft Z Line Colorshift Fossil'), 'mvp-shift');                     // "colorshift" ⊅ shift
  assert.notStrictEqual(id('Discraft Premium Midrange - Assorted Hot Stamp'), 'streamline-range'); // "midrange" ⊅ range
});

test('"Nova" does not match inside the word "Innova"', () => {
  // The brand name contains a mold name. A title with no mold at all must
  // not resolve to innova-nova on the strength of the brand alone.
  assert.strictEqual(id('Innova Stainless Steel Water Bottle'), null);
  // ...while a real Nova still matches.
  assert.strictEqual(id('Innova DX Nova'), 'innova-nova');
});

test('the catalog stores Bokeh as a mold, not a plastic-prefixed name', () => {
  // axiom-bokeh-lizotte used to carry name "Neutron Bokeh", which meant only
  // listings in that one plastic could match and the plastic was never
  // extracted as a variant.
  assert.strictEqual(id('Axiom Discs Axiom Bokeh - Premium Factory Misprint'), 'axiom-bokeh-lizotte');
  assert.strictEqual(id('Axiom Neutron Bokeh'), 'axiom-bokeh-lizotte');
  assert.strictEqual(id('Axiom Discs Cosmic Neutron Bokeh - Simon Lizotte'), 'axiom-bokeh-lizotte');
});

// ── Catalog expansion 2026-09-04 ─────────────────────────────────────────────

test('the newly catalogued molds match real store titles', () => {
  assert.strictEqual(id('DGA ProLine Sail'), 'dga-sail');
  assert.strictEqual(id('DGA Tour Series Swirl Aftershock - Cole Redalen 2026'), 'dga-aftershock');
  assert.strictEqual(id('DGA Signature Line Blunt Gumbputt'), 'dga-blunt');
  assert.strictEqual(id('Climo Disc Golf Victory Line Osprey'), 'climo-osprey');
  assert.strictEqual(id('Climo Disc Golf Trophy Line Soft Cliff'), 'climo-cliff');
  assert.strictEqual(id('Discmania Neo Enigma'), 'discmania-enigma');
  assert.strictEqual(id('Discmania Active Premium Tailor'), 'discmania-tailor');
  assert.strictEqual(id('Prodigy Disc 400 Plastic H1v2'), 'prodigy-h1v2');
  assert.strictEqual(id('Innova Halo Star Wombat'), 'innova-wombat');
  assert.strictEqual(id('Clash Discs Softy Mint'), 'clash-mint');
  assert.strictEqual(id('Axiom Discs Eclipse Glow Aspect - Simon Lizotte'), 'axiom-aspect');
  assert.strictEqual(id('Streamline Neutron Boost'), 'streamline-boost');
});

test('DGA Hellfire and Breaker do not swallow other brands\' molds', () => {
  // Both DGA names contain a shorter catalog name as a substring — "fire"
  // (latitude-fire) and "breaker" (inside discmania-cloudbreaker).
  assert.strictEqual(id('DGA ProLine Hellfire'), 'dga-hellfire');
  assert.strictEqual(id('Latitude 64 Opto Fire'), 'latitude-fire');
  assert.strictEqual(id('DGA D-Line Breaker'), 'dga-breaker');
  assert.strictEqual(id('Discmania Q-Line Premier Cloud Breaker'), 'discmania-cloudbreaker');
});

test('Innova Sync and Wombat keep clear of Nova and Wombat3', () => {
  assert.strictEqual(id('Innova Star Sync'), 'innova-sync');
  assert.strictEqual(id('Innova DX Nova'), 'innova-nova');
  assert.strictEqual(id('Innova Halo Star Wombat'), 'innova-wombat');
  assert.strictEqual(id('Innova Star Wombat3'), 'innova-wombat3');
});

test('XCaliber survives the Caliber name it contains', () => {
  // Guards the Discraft Caliber entry that is parked pending manufacturer
  // flight numbers. norm() splits camelCase, so catalog "XCaliber" becomes
  // "x caliber" — a bare "Caliber" entry sits one word away from it. These
  // must keep resolving to Innova when Caliber is eventually added.
  assert.strictEqual(id('STAR XCALIBER'), 'innova-xcaliber');
  assert.strictEqual(id('Champion Xcaliber'), 'innova-xcaliber');
  assert.strictEqual(id('Xcaliber - Nate Sexton'), 'innova-xcaliber');
});

test('Prodigy ACE Line stability suffixes are their own molds', () => {
  // Prodigy's ACE Line runs three stabilities per model — US (understable),
  // S (stable), OS (overstable). The catalog had stored the S and OS ones as
  // "F Model US S" and "F Model US OS", i.e. the US base name with a second
  // suffix bolted on, which no store writes and which reads as
  // "understable stable". They matched nothing.
  assert.strictEqual(id('Prodigy Disc BaseGrip F Model S'), 'discmania-f-model-s');
  assert.strictEqual(id('Prodigy Disc DuraFlex M Model S'), 'discmania-m-model-s');
  assert.strictEqual(id('Prodigy Disc DuraFlex D Model OS'), 'discmania-d-model-os');
  assert.strictEqual(id('DuraFlex GLOW P Model S'), 'discmania-p-model-s');
  // The US variants still resolve to their own entries.
  assert.strictEqual(id('Prodigy Disc ACE Line F Model US'), 'discmania-f-model');
  assert.strictEqual(id('ACE Line D Model US'), 'discmania-d-model');
});

// ── Foreign-plastic brand gate ───────────────────────────────────────────────

test('a title carrying another brand\'s plastic does not match that brand\'s mold', () => {
  // Every one of these was a real production mis-attribution. The molds exist
  // under both a Latitude 64 id (wrong) and the real brand's id, and the only
  // thing separating them in a store title is the plastic name.
  assert.strictEqual(id('Discmania Neo Mutant'), 'discmania-mutant');
  assert.strictEqual(id('Discmania Neo Soft Spore'), 'discmania-spore');
  assert.strictEqual(id('Discmania Neo Paradigm'), 'discmania-paradigm');
  assert.strictEqual(id('Discmania Neo Founder'), 'discmania-founder');
  assert.strictEqual(id('MVP Disc Sports Neutron Volt'), 'mvp-volt');
  assert.strictEqual(id('Westside Discs Tournament Northman'), 'westside-northman');
  assert.strictEqual(id('Westside Discs VIP Gatekeeper'), 'westside-gatekeeper');
  assert.strictEqual(id('DGA Atmos Hurricane'), 'dga-hurricane');
});

test('the gate fires on the plastic alone, with no brand word in the title', () => {
  // Stores routinely omit the brand: "NEO Mutant", "Neutron Volt".
  assert.strictEqual(id('NEO Mutant'), 'discmania-mutant');
  assert.strictEqual(id('Neutron Volt'), 'mvp-volt');
});

test('the gate does not fire on a plastic name two brands share', () => {
  // D-Line is both DGA's and Discmania's; Swirl, Glow and Ice are shared
  // several ways. A shared plastic proves nothing, so those must never be
  // treated as brand evidence — the fingerprint set drops them automatically.
  assert.strictEqual(id('Discmania D-Line P2'), 'discmania-p2');
  assert.strictEqual(id('Innova Star Destroyer'), 'innova-destroyer');
  assert.strictEqual(id('Latitude 64 Opto Explorer'), 'latitude-explorer');
});

test('MVP, Axiom and Streamline count as one plastic family', () => {
  // They are one manufacturer sharing one plastic range. Without the family
  // collapse, every Neutron/Proton title would read as foreign evidence
  // against the other two brands' molds.
  assert.strictEqual(id('Axiom Discs Neutron Soft Tempo'), 'axiom-tempo');
  assert.strictEqual(id('Streamline Neutron Boost'), 'streamline-boost');
  assert.strictEqual(id('MVP Disc Sports Plasma Watt'), 'mvp-watt');
});

test('a player or stamp name no longer beats the real mold', () => {
  // Fallout of the same gate, both confirmed in the live corpus: "Eagle
  // McMahon" matched innova-eagle, and "2x World Champion" matched
  // westside-world, because the stamp text outscored the mold name.
  assert.strictEqual(id('Axiom Discs Fission Pyro - Eagle McMahon Halloween Edition'), 'axiom-pyro');
  assert.strictEqual(id('Latitude 64 Zero Medium Orbit Peak - 2x World Champion Isaac Robinson'), 'latitude-peak');
  assert.strictEqual(id('Discraft ESP SuperColor Buzzz - Dark Star Ochestra Beetle'), 'discraft-buzzz');
});

test('every PLASTIC_TYPES key names a brand that exists in the catalog', () => {
  // plastic-types.js's own header requires this, and nothing enforced it.
  // 'EggShell Discs' was keyed for discs whose brand field says 'Dino Discs',
  // so brandPlasticPresent() never fired for them — and once the
  // foreign-plastic gate went in, their own "Egg Shell" plastic read as
  // another brand's evidence and rejected every Dino Discs listing.
  const { discs } = require('../data/discs.js');
  const { PLASTIC_TYPES } = require('./plastic-types.js');
  const brands = new Set(discs.map((d) => d.brand));
  const orphans = Object.keys(PLASTIC_TYPES).filter((k) => !brands.has(k));
  assert.deepStrictEqual(orphans, [], `PLASTIC_TYPES keys with no catalog brand: ${orphans.join(', ')}`);
});

test('the DGA weather family resolves to DGA, not Latitude 64', () => {
  assert.strictEqual(id('DGA Atmos Squall'), 'dga-squall');
  assert.strictEqual(id('DGA ProLine Pipeline'), 'dga-pipeline');
  assert.strictEqual(id('DGA Spark Avalanche'), 'dga-avalanche');
  assert.strictEqual(id('DGA Granite Blend Rogue - 2025 Eliezra Midtlyng Tour Series'), 'dga-rogue');
  assert.strictEqual(id('DGA Atmos Quake'), 'dga-quake');
  assert.strictEqual(id('DGA ProLine Vortex - Catrina Allen 2x World Champion'), 'dga-vortex');
  assert.strictEqual(id('DGA Stone Steady'), 'dga-steady');
});

test('a Dino Discs title is not rejected by its own plastic', () => {
  assert.strictEqual(id('Egg Shell Tyrannosaurus Rex'), 'eggshell-rex');
  assert.strictEqual(id('Egg Shell Glow Tyrannosaurus Rex'), 'eggshell-rex');
});

// ── Stamp names that collide with a real mold ───────────────────────────────
// Found 2026-11-12. "Coalesce Astronaut Stamp" (hyzershop) is a Thought Space
// Athletics Coalesce carrying an astronaut-themed stamp. Astronaut and
// Coalesce are both nine characters, so "longest match wins" tied and catalog
// order picked the wrong one.

test('a stamp name does not beat the real mold when both are in the catalog', () => {
  assert.strictEqual(matchDisc('Coalesce Astronaut Stamp')?.id, 'axiom-coalesce');
});

test('brand-checking astronaut keeps every real Astronaut listing', () => {
  // None of these name Discmania at all — "Active"/"Active Premium" is the
  // only brand evidence they carry, which is why that plastic line had to be
  // added to the Discmania plastic pattern alongside the C/S/D/P/Q lines.
  for (const name of [
    'Discmania Active Premium Astronaut',
    'Active Premium Astronaut',
    'Astronaut Premium Active',
    'Discmania Astronaut',
  ]) {
    assert.strictEqual(matchDisc(name)?.id, 'discmania-astronaut', name);
  }
});

test('shield is brand-checked, so a stray product cannot take the disc', () => {
  assert.strictEqual(matchDisc('Westside VIP Shield')?.id, 'westside-shield');
  assert.strictEqual(matchDisc('Westside Discs Shield')?.id, 'westside-shield');
  assert.strictEqual(matchDisc('Generic Shield Cover'), null);
});

// 2026-12-01 catalogue round: new molds whose names are ordinary words are
// brand-checked, and the shared "Premium" plastic no longer proves Clash.
test('new word-named molds need a brand or a brand plastic', () => {
  assert.strictEqual(id('Premium Ozone'), 'trash-panda-ozone');
  assert.strictEqual(id('Rubber Canyon'), 'trash-panda-canyon');
  assert.strictEqual(id('Supreme Burst Intent'), 'dynamic-intent');
  assert.strictEqual(id('Parallel Persona'), 'tsa-persona');
  assert.strictEqual(id('Crystal Line Snoopy'), 'alfa-snoopy');
  assert.strictEqual(id('Clash Discs Softy Butter'), 'clash-butter');
  // A bare word is not enough evidence.
  assert.strictEqual(id('Ozone'), null);
  assert.strictEqual(id('Peanut Butter'), null);
});

test('a Birdie Disc Golf Supply title is not an Innova Birdie', () => {
  assert.strictEqual(id('Birdie Premium Marvel'), 'clash-marvel');
  assert.strictEqual(id('DX Birdie'), 'innova-birdie');
  assert.strictEqual(id('Birdie Spray Natural Insect Repellent'), null);
});

test('a plastic name inside the title does not steal the mold', () => {
  // TSA's Vex Breaker plastic used to land on dga-breaker.
  assert.strictEqual(id('Vex Breaker Requiem'), 'tsa-requiem');
  assert.strictEqual(id('Dragon Line Putter Gui'), 'yikun-gui');
});
