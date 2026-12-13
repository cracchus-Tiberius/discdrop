#!/usr/bin/env node
'use strict';

// Katalog-speideren: finds molds the stores sell that data/discs.js does not
// know, researches them, and writes them into the catalogue for Tobba to
// approve. Run by .github/workflows/catalog-scout.yml after the daily scrape;
// the workflow opens the result as a pull request whose body is the report
// this script writes, and .github/workflows/catalog-approve.yml merges it
// when Tobba approves it in the GitHub app.
//
//   node scripts/catalog-scout.js --report <file> [--max-research N] [--dry-run]
//
// Three steps, cheapest first:
//   1. find   — scripts/lib/catalog-candidates.js counts leftover words in
//               today's unmatched titles across stores. No API.
//   2. triage — one Claude call sorts every candidate: new mold, a disc we
//               already have under another spelling, or not a disc at all
//               (bags, bottles, a player's name). No web access.
//   3. research — one Claude call with web search per likely new mold: brand,
//               type and flight numbers, with the sources it read. Nothing
//               without a source goes in.
//
// What goes in is then proven against the matcher: the new disc must catch the
// store titles it was found in, from at least two stores, or it is left out.
//
// Every triaged candidate is remembered in data/catalog-review.json so the
// same bottle is not asked about every day. "unsure" and failed research are
// retried after RETRY_DAYS.
//
// Flight numbers and brand are the research's, with sources in the report;
// the description is written by scripts/generate-descriptions.js, which has
// the site's own guards. Prices are never touched: they come from the next
// scrape.

const fs = require('fs');
const path = require('path');
const { execFileSync } = require('child_process');
const Anthropic = require('@anthropic-ai/sdk');
const cc = require('./lib/catalog-candidates.js');

const ROOT = path.join(__dirname, '..');
const P = (f) => path.join(ROOT, f);
const MODEL = 'claude-opus-5-5';
const RETRY_DAYS = 14;
const MIN_STORES = 2;

const args = process.argv.slice(2);
const arg = (name, dflt) => {
  const i = args.indexOf(name);
  return i >= 0 ? args[i + 1] : dflt;
};
const REPORT = arg('--report', null);
const MAX_RESEARCH = Number(arg('--max-research', 8));
const DRY_RUN = args.includes('--dry-run');
const TODAY = new Date().toISOString().slice(0, 10);

const readJson = (f, dflt) => (fs.existsSync(P(f)) ? JSON.parse(fs.readFileSync(P(f), 'utf8')) : dflt);
const writeJson = (f, v) => fs.writeFileSync(P(f), JSON.stringify(v, null, 2) + '\n');
const daysSince = (iso) => (Date.now() - Date.parse(iso)) / 86400000;

// matchDisc logs low-confidence matches; the scout runs it over hundreds of titles.
function quietly(fn) {
  const log = console.log;
  console.log = () => {};
  try { return fn(); } finally { console.log = log; }
}

function textOf(message) {
  return message.content.filter((b) => b.type === 'text').map((b) => b.text).join('\n');
}

function lastJson(text) {
  const fenced = [...text.matchAll(/```(?:json)?\s*([\s\S]*?)```/g)].map((m) => m[1]);
  const tries = fenced.length ? fenced.reverse() : [text.slice(text.indexOf('{'), text.lastIndexOf('}') + 1)];
  for (const t of tries) {
    try { return JSON.parse(t); } catch { /* next */ }
  }
  return null;
}

async function ask(client, params) {
  const messages = [...params.messages];
  for (let turn = 0; turn < 6; turn++) {
    const res = await client.messages.create({ ...params, messages });
    if (res.stop_reason === 'pause_turn') {
      messages.push({ role: 'assistant', content: res.content });
      continue;
    }
    if (res.stop_reason === 'refusal') throw new Error('refused');
    return res;
  }
  throw new Error('server tool loop did not finish');
}

// ── 2. Triage ────────────────────────────────────────────────────────────────

const TRIAGE_SCHEMA = {
  type: 'object',
  additionalProperties: false,
  required: ['items'],
  properties: {
    items: {
      type: 'array',
      items: {
        type: 'object',
        additionalProperties: false,
        required: ['key', 'verdict', 'mold_name', 'brand', 'existing_id', 'reason'],
        properties: {
          key: { type: 'string' },
          verdict: { type: 'string', enum: ['new_mold', 'existing_disc', 'not_a_disc', 'unsure'] },
          mold_name: { type: 'string' },
          brand: { type: 'string' },
          existing_id: { type: 'string' },
          reason: { type: 'string' },
        },
      },
    },
  },
};

async function triage(client, candidates, discs) {
  const catalogue = discs.map((d) => `${d.id}: ${d.brand} ${d.name}`).join('\n');
  const list = candidates
    .map((c) => `key "${c.key}" (${c.storeCount} stores): ${c.titles.slice(0, 5).map((t) => JSON.stringify(t.rawName)).join(', ')}`)
    .join('\n');
  const prompt = `You maintain the disc catalogue of a Norwegian disc golf price comparison site. Below are words that show up in product titles at several stores where our matcher could not place the product on any catalogue disc. For each key, decide:

- new_mold: the key (or the words around it in the titles) names a disc golf disc MOLD that is not in our catalogue. Give its proper mold_name as the manufacturer writes it and the brand (manufacturer).
- existing_disc: the titles are a disc we already have, written differently (a typo, a missing accent, an edition word glued on). Give existing_id from the catalogue.
- not_a_disc: not a flying disc for disc golf (bags, bottles, clothes, baskets, dye kits, gift cards, ultimate/NERF/dog discs, starter sets), or the key is a player's name, an edition, a stamp or a plastic rather than a mold.
- unsure: you cannot tell from the titles alone.

Be strict: only call something new_mold when you are confident it is a real disc golf mold. A key that is part of a player's name or a tour series is never a mold by itself.

Our catalogue (id: brand name):
${catalogue}

Candidates:
${list}

Return one item per key, using the key exactly as given. Leave mold_name, brand and existing_id as empty strings where they do not apply. Keep reason to one short sentence.`;
  const res = await ask(client, {
    model: MODEL,
    max_tokens: 16000,
    output_config: { format: { type: 'json_schema', schema: TRIAGE_SCHEMA } },
    messages: [{ role: 'user', content: prompt }],
  });
  const parsed = lastJson(textOf(res)) || JSON.parse(textOf(res));
  return parsed.items || [];
}

// ── 3. Research ──────────────────────────────────────────────────────────────

async function research(client, cand, guess, brands, discs) {
  const sameBrand = discs.filter((d) => d.brand === guess.brand).map((d) => d.name);
  const titles = cand.titles.map((t) => `- ${t.store}: ${JSON.stringify(t.rawName)} ${t.url}`).join('\n');
  const prompt = `Research a disc golf mold so it can be added to a price comparison catalogue. A first pass guessed: ${JSON.stringify(guess.mold_name)} by ${JSON.stringify(guess.brand)}.

The stores list it as:
${titles}

Use web search. Prefer the manufacturer's own website; a large retailer (Infinite Discs, Marshall Street, OTB Discs, Discgolfcenter) is acceptable when the manufacturer publishes nothing. Confirm:
1. The brand (manufacturer). If it is one of these catalogue brands, spell it exactly like this: ${brands.join(', ')}.
2. The mold name as the manufacturer writes it.
3. The type: putter, midrange, fairway or distance (speed 1-3 is a putter, 4-6 a midrange, 7-9 a fairway, 10+ distance, unless the manufacturer says otherwise).
4. The four flight numbers (speed, glide, turn, fade) as the manufacturer publishes them.
5. The plastic names that appear in the store titles above (e.g. "Premium", "Forged") — only names that really are this brand's plastics.
6. Whether the mold name is an ordinary word that could appear in an unrelated product or stamp title (e.g. "Ozone", "Butter", "Intent").
7. Whether it is really one of the brand's molds we already list under another name — a rename, a relaunch or a regional name (Discmania renamed Tactic to P4). ${sameBrand.length ? `We list these for ${guess.brand}: ${sameBrand.join(', ')}.` : 'We list nothing for this brand yet.'} If it is one of them, put that exact name in "same_as"; otherwise leave it empty.

If you cannot confirm the flight numbers from a source, or it is not a disc golf mold, say so with verdict "reject".

End your answer with one JSON object in a \`\`\`json block:
{"verdict": "new_mold" | "reject", "mold_name": "", "brand": "", "type": "", "flight": {"speed": 0, "glide": 0, "turn": 0, "fade": 0}, "plastics": [], "generic_word": false, "same_as": "", "sources": ["https://..."], "note": "one sentence in Norwegian Bokmål on what the disc is, or why rejected"}`;
  const res = await ask(client, {
    model: MODEL,
    max_tokens: 16000,
    tools: [{ type: 'web_search_20260209', name: 'web_search', max_uses: 6 }],
    messages: [{ role: 'user', content: prompt }],
  });
  return lastJson(textOf(res));
}

// ── Apply + verify ───────────────────────────────────────────────────────────

const FILES = ['data/discs.js', 'lib/brands.ts', 'scripts/plastic-types.js', 'data/brand-checked-molds.json'];
const snapshot = () => Object.fromEntries(FILES.map((f) => [f, fs.existsSync(P(f)) ? fs.readFileSync(P(f), 'utf8') : null]));
const restore = (snap) => {
  for (const [f, s] of Object.entries(snap)) if (s !== null) fs.writeFileSync(P(f), s);
};

function apply(entries, discs) {
  let src = fs.readFileSync(P('data/discs.js'), 'utf8');
  src = cc.insertDiscs(src, entries, `Added ${TODAY} by scripts/catalog-scout.js (approved in a report PR).`);
  fs.writeFileSync(P('data/discs.js'), src);

  const known = new Set(discs.map((d) => d.brand));
  const brands = [...new Set(entries.map((e) => e.brand))];
  const newBrands = brands.filter((b) => !known.has(b));
  if (newBrands.length) {
    fs.writeFileSync(P('lib/brands.ts'), cc.insertBrandSlugs(fs.readFileSync(P('lib/brands.ts'), 'utf8'), newBrands));
  }
  // A plastic the titles carry and the brand's list lacks goes in for old
  // brands too: Finish Line's "Radiant Interval" names no brand, and the
  // plastic is the only thing that can prove one.
  let pt = fs.readFileSync(P('scripts/plastic-types.js'), 'utf8');
  for (const b of brands) {
    pt = cc.insertPlastics(pt, b, entries.filter((e) => e.brand === b).flatMap((e) => e.plastics || []));
  }
  fs.writeFileSync(P('scripts/plastic-types.js'), pt);
  const generic = entries.filter((e) => e.generic_word).map((e) => cc.norm(e.name));
  if (generic.length) {
    const list = readJson('data/brand-checked-molds.json', []);
    writeJson('data/brand-checked-molds.json', [...new Set([...list, ...generic])].sort());
  }
}

/** What the matcher makes of the catalogue as it is on disk now (own process). */
function verify(entries, checkStolen = false) {
  const tmp = path.join(require('os').tmpdir(), `catalog-verify-${process.pid}.json`);
  fs.writeFileSync(tmp, JSON.stringify({ entries: entries.map((e) => ({ id: e.id, titles: e.titles })), checkStolen }));
  try {
    const out = execFileSync(process.execPath, [P('scripts/lib/catalog-verify.js'), tmp], { cwd: ROOT, maxBuffer: 64 << 20, stdio: ['ignore', 'pipe', 'ignore'] });
    return JSON.parse(String(out));
  } finally {
    fs.rmSync(tmp, { force: true });
  }
}

// ── Report ───────────────────────────────────────────────────────────────────

const STORE_NAMES = {};
try {
  const stores = readJson('data/scraped-prices.json', {}).stores || {};
  for (const [k, v] of Object.entries(stores)) STORE_NAMES[k] = (v && v.name) || k;
} catch { /* names are cosmetic */ }
const storeName = (k) => STORE_NAMES[k] || k;
const TYPE_NO = { putter: 'Putter', midrange: 'Midrange', fairway: 'Fairwaydriver', distance: 'Distansedriver' };

function report({ added, rejected, variants, stolen, notDiscs, unsure }) {
  const L = [];
  if (added.length) {
    L.push(`Butikkene har fått inn **${added.length} ${added.length === 1 ? 'disk' : 'disker'}** som ikke finnes i katalogen. Trykk **Approve** for å legge ${added.length === 1 ? 'den' : 'dem'} ut. Prisene kommer etter neste scrape, rundt en halvtime etter godkjenning. Lukk PR-en for å avvise; da spørres det ikke om ${added.length === 1 ? 'den' : 'dem'} igjen.`);
    L.push('');
    for (const e of added) {
      const f = e.flight;
      L.push(`### ${e.name} — ${e.brand}`);
      L.push(`${TYPE_NO[e.type]} · **${f.speed} / ${f.glide} / ${f.turn} / ${f.fade}**${e.newBrand ? ' · nytt merke' : ''}`);
      L.push(`Hos ${e.matchedStores.length} butikker: ${e.matchedStores.map(storeName).join(', ')}`);
      const ex = (e.matchedTitles || e.titles).slice(0, 3).map((t) => `«${t.rawName}» (${storeName(t.store)})`).join(', ');
      L.push(`Eksempler: ${ex}`);
      if (e.note) L.push(`> ${e.note}`);
      L.push(`Kilder: ${e.sources.slice(0, 3).map((u) => `[${u.replace(/^https?:\/\/(www\.)?/, '').split('/')[0]}](${u})`).join(' · ')}`);
      L.push('');
    }
  } else {
    L.push('Ingen nye disker å legge inn i dag.');
    L.push('');
  }
  if (stolen.length) {
    L.push('### Sjekk: eksisterende oppføringer som flytter');
    L.push('Disse prisene ligger i dag på en annen disk (eller ingen) og vil flytte. Ofte er det en rettelse, men se over:');
    for (const s of stolen.slice(0, 15)) L.push(`- ${storeName(s.store)}: \`${s.from}\` → \`${s.to}\` (${s.url})`);
    L.push('');
  }
  if (rejected.length) {
    L.push('<details><summary>Undersøkt, men ikke lagt inn (' + rejected.length + ')</summary>\n');
    for (const r of rejected) L.push(`- **${r.label}**: ${r.why}`);
    L.push('\n</details>\n');
  }
  if (variants.length) {
    L.push('<details><summary>Disker vi har, men som matcheren bommer på (' + variants.length + ')</summary>\n');
    L.push('Ingen endring her. Dette er skrivemåter matcheren ikke kjenner igjen, og som må rettes for hånd.\n');
    for (const v of variants) L.push(`- «${v.title}» (${v.storeCount} butikker) → \`${v.existing_id}\``);
    L.push('\n</details>\n');
  }
  if (notDiscs + unsure) L.push(`_${notDiscs} ikke-disker og ${unsure} usikre er notert og hoppes over i ${RETRY_DAYS} dager (usikre) eller for godt (ikke-disker)._`);
  return L.join('\n');
}

// ── Main ─────────────────────────────────────────────────────────────────────

async function main() {
  const { discs } = require('../data/discs.js');
  const cfg = require('./stores.config.js');
  const { KNOWN_BLOCKED } = require('./check-store-freshness.js');
  const products = readJson('data/unmatched-products.json', { products: [] }).products || [];
  const review = readJson('data/catalog-review.json', {});

  // Retry "unsure" and failed research after a while; everything else is settled.
  const settled = {};
  for (const [k, v] of Object.entries(review)) {
    if ((v.verdict === 'unsure' || v.verdict === 'research_failed') && daysSince(v.date) > RETRY_DAYS) continue;
    settled[k] = v;
  }

  const candidates = quietly(() =>
    cc.findCandidates({
      products,
      discs,
      matchDisc: cfg.matchDisc,
      isExcluded: (t) => !cfg.isDiscProduct(t),
      review: settled,
      blockedStores: Object.keys(KNOWN_BLOCKED),
      minStores: MIN_STORES,
    }),
  );
  console.log(`Candidates not yet reviewed: ${candidates.length}`);
  for (const c of candidates.slice(0, 40)) console.log(`  ${String(c.storeCount).padStart(2)}  ${c.key}  | ${c.titles[0].rawName}`);
  if (DRY_RUN && !process.env.ANTHROPIC_API_KEY && !process.env.CATALOG_SCOUT_FAKE) return;
  if (!candidates.length) return finish({ added: [], rejected: [], variants: [], stolen: [], notDiscs: 0, unsure: 0 }, review);

  // CATALOG_SCOUT_FAKE=<file.json> stands in for both Claude calls, so the
  // apply-and-verify path can be exercised without the API:
  // { "triage": [ {key, verdict, mold_name, brand, existing_id, reason} ], "research": { "<key>": {...} } }
  const fake = process.env.CATALOG_SCOUT_FAKE ? JSON.parse(fs.readFileSync(process.env.CATALOG_SCOUT_FAKE, 'utf8')) : null;
  const client = fake ? null : new Anthropic();
  const verdicts = fake ? fake.triage : await triage(client, candidates.slice(0, 150), discs);
  const byKey = Object.fromEntries(candidates.map((c) => [c.key, c]));
  const variants = [];
  let notDiscs = 0;
  let unsure = 0;
  const toResearch = [];
  for (const v of verdicts) {
    const c = byKey[v.key];
    if (!c) continue;
    if (v.verdict === 'new_mold') toResearch.push({ c, v });
    else {
      review[v.key] = { verdict: v.verdict, date: TODAY, ...(v.existing_id ? { existing_id: v.existing_id } : {}), reason: v.reason };
      if (v.verdict === 'existing_disc') variants.push({ title: c.titles[0].rawName, storeCount: c.storeCount, existing_id: v.existing_id });
      if (v.verdict === 'not_a_disc') notDiscs++;
      if (v.verdict === 'unsure') unsure++;
    }
  }
  // One mold can surface under two keys ("radiant interval", "interval drew").
  const seenMold = new Set();
  const queue = [];
  for (const t of toResearch.sort((a, b) => b.c.storeCount - a.c.storeCount)) {
    const id = cc.norm(`${t.v.brand} ${t.v.mold_name}`);
    if (seenMold.has(id)) { review[t.c.key] = { verdict: 'duplicate', date: TODAY, of: id }; continue; }
    seenMold.add(id);
    queue.push(t);
  }
  const brands = [...new Set(discs.map((d) => d.brand))].sort();
  const proposed = [];
  const rejected = [];
  for (const { c, v } of queue.slice(0, MAX_RESEARCH)) {
    let r = null;
    try {
      r = fake ? fake.research[c.key] || null : await research(client, c, v, brands, discs);
    } catch (err) {
      console.warn(`research failed for ${c.key}: ${err.message}`);
    }
    const why = r ? cc.researchProblem(r) : 'no answer';
    if (why) {
      const verdict = r && r.verdict === 'reject' ? 'rejected_by_research' : 'research_failed';
      review[c.key] = { verdict, date: TODAY, reason: (r && r.note) || why };
      rejected.push({ label: v.mold_name || c.key, why: (r && r.note) || why });
      continue;
    }
    const allIds = [...discs, ...proposed];
    // The same mold under its own name, or under the name we list it by
    // (2026-12-05: Discmania's P4 is the Tactic we already had).
    const squash = (x) => cc.norm(x).replace(/ /g, '');
    const dupe = discs.find(
      // Spaces and punctuation ignored: "Captain's Caliber" is our "Captains Caliber".
      (d) => d.brand === r.brand && [r.mold_name, r.same_as].some((n) => n && squash(d.name) === squash(n)),
    );
    if (dupe) {
      review[c.key] = { verdict: 'existing_disc', date: TODAY, existing_id: dupe.id, reason: 'research named a disc we have' };
      variants.push({ title: c.titles[0].rawName, storeCount: c.storeCount, existing_id: dupe.id });
      continue;
    }
    proposed.push({
      id: cc.idFor(r.brand, r.mold_name, allIds),
      name: r.mold_name,
      brand: r.brand,
      type: r.type,
      flight: r.flight,
      // Only plastics the store titles really carry, and never an ordinary
      // word ("Soft", "Glow"): a new brand's plastic list is what lets a bare
      // title prove the brand.
      plastics: (r.plastics || []).filter((p) => cc.norm(p).length >= 3 && !cc.GENERIC_WORDS.includes(cc.norm(p)) && c.titles.some((t) => ` ${cc.norm(t.rawName)} `.includes(` ${cc.norm(p)} `))),
      generic_word: !!r.generic_word,
      sources: r.sources,
      note: r.note,
      catalogAddedAt: `${TODAY}T00:00:00.000Z`,
      key: c.key,
      titles: c.titles,
      newBrand: !discs.some((d) => d.brand === r.brand),
    });
  }

  // Apply, prove each against the matcher, keep the ones that hold.
  const before = snapshot();
  const baseline = proposed.length ? verify([], true).slugs : {};
  let added = [];
  let stolen = [];
  if (proposed.length) {
    apply(proposed, discs);
    const { caught } = verify(proposed);
    const keep = proposed.filter((e) => caught[e.id].length >= MIN_STORES);
    for (const e of proposed) {
      if (keep.includes(e)) continue;
      review[e.key] = { verdict: 'research_failed', date: TODAY, reason: `matched only ${caught[e.id].length} store(s) once added` };
      rejected.push({ label: `${e.brand} ${e.name}`, why: `matcheren fanget bare ${caught[e.id].length} butikk(er) etter at den ble lagt inn` });
    }
    restore(before);
    if (keep.length) {
      apply(keep, discs);
      const again = verify(keep, true);
      added = keep.map((e) => ({ ...e, matchedStores: again.caught[e.id], matchedTitles: again.titles[e.id] }));
      // Every existing listing that would read as another disc after this
      // change: a new mold claiming it, or a new plastic moving it elsewhere.
      stolen = Object.entries(again.slugs)
        .filter(([k, id]) => baseline[k] !== id)
        .map(([k, id]) => ({ from: baseline[k] || 'umatchet', to: id || 'umatchet', store: k.split('|')[0], url: k.slice(k.indexOf('|') + 1) }));
    }
  }
  for (const e of added) review[e.key] = { verdict: 'proposed', date: TODAY, id: e.id };

  if (added.length && !DRY_RUN && !fake) {
    // Descriptions come from the site's own generator and its guards.
    execFileSync(process.execPath, [P('scripts/generate-descriptions.js')], { stdio: 'inherit', cwd: ROOT });
  }
  if (DRY_RUN) restore(before);
  finish({ added, rejected, variants, stolen, notDiscs, unsure }, review);
}

function finish(result, review) {
  if (!DRY_RUN) writeJson('data/catalog-review.json', Object.fromEntries(Object.entries(review).sort(([a], [b]) => a.localeCompare(b))));
  const body = report(result);
  const meta = { added: result.added.map((e) => ({ id: e.id, key: e.key })), date: TODAY };
  const full = `${body}\n\n<!-- katalog-speider ${JSON.stringify(meta)} -->\n`;
  if (REPORT) fs.writeFileSync(REPORT, full);
  console.log('\n' + full);
  if (process.env.GITHUB_OUTPUT) fs.appendFileSync(process.env.GITHUB_OUTPUT, `added=${result.added.length}\n`);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
