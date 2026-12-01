'use strict';
/**
 * Cuts every disc's product photo out of its white background, so the disc
 * sits on the site's own colours instead of in a white box.
 *
 * Discs are round, so the cutout is geometric, not colour-keyed: trim the
 * white to find the disc's bounding box, take the circle that fits it, mask
 * everything outside. A white disc on white survives that; a colour key would
 * eat it.
 *
 * Nothing is guessed. A photo is used only if it passes every check below;
 * otherwise the next photo of the same disc is tried (catalogue image, then
 * data/disc-images.json, then the stores' photos, plastic-parsed listings
 * first, as getDiscImage orders them). If none pass, the disc gets no cutout
 * and the site keeps showing the original photo. The sample run on
 * 2026-11-29 showed why: the old "assume a centred disc" fallback cut
 * Destroyer's off-centre photo in half, and Aviar's photo was cropped at the
 * frame's edge.
 *
 * Checks, per photo:
 *   1. the four corners are white (a product shot, not a lifestyle photo);
 *   2. the trimmed box is square-ish (0.9-1.11) and fills >= 25 % of the frame;
 *   3. the box does not run into the frame's edge unless it is square
 *      (a tight crop of a whole disc is fine, a disc cut off by the frame is not);
 *   4. the box's own corners, which lie outside the inscribed circle, are
 *      white — so what was found is round, not a disc plus a shadow, a logo
 *      or a second disc;
 *   5. the disc is at least 200 px across.
 *
 * Writes public/images/discs-cut/<id>.webp (512 px, transparent outside the
 * disc) and data/disc-cutouts.json (id -> source URL), which getDiscImage
 * reads. Incremental: discs already in the manifest are skipped unless --all
 * is passed or their id is named on the command line. Also writes review
 * sheets and a report to design-review/disc-cutouts/.
 *
 * Needs ImageMagick. Run from a GitHub runner (.github/workflows/disc-cutouts.yml):
 * the stores' image hosts are not reachable from every network.
 *
 * Run: node scripts/build-disc-cutouts.js [--all] [discId ...]
 */

const fs = require('fs');
const path = require('path');
const os = require('os');
const { execFile } = require('child_process');
const { promisify } = require('util');

const run = promisify(execFile);
const ROOT = path.join(__dirname, '..');
const OUT_DIR = path.join(ROOT, 'public', 'images', 'discs-cut');
const MANIFEST = path.join(ROOT, 'data', 'disc-cutouts.json');
const REVIEW = path.join(ROOT, 'design-review', 'disc-cutouts');
const TMP = path.join(os.tmpdir(), 'dd-cutouts');
const UA = 'DiscDrop/1.0 (+https://discdrop.net)';
const SIZE = 512;
const MAX_CANDIDATES = 8;
const CONCURRENCY = 6;
const BLANK_IMAGE_PATTERN = /\bblank\b/i;
// Stores whose photos carry something printed over the disc, so they are
// never used for a cutout (found in the first full run, 2026-11-29):
// Rocketdiscs stamps "© Rocket Disc" across every stock photo (Shogun, Guard,
// Heist), and Krokhol's carry a coloured speed/glide/turn/fade badge on the
// disc itself (Hypercane, Tsunami, Älva). On the disc alone, with nothing
// around it, both look like part of the disc.
const OVERLAID_IMAGE_HOSTS = ['rocketdiscs.com', 'krokholdgs.no'];
const isOverlaid = (url) => !url.startsWith('/') && OVERLAID_IMAGE_HOSTS.some((h) => new URL(url).host.endsWith(h));

async function im(args) {
  const { stdout } = await run('convert', args, { maxBuffer: 1 << 24 });
  return stdout.trim();
}

/** Same order getDiscImage uses, de-duplicated, blanks last. */
function candidatesFor(disc, images, prices) {
  const urls = [];
  if (disc.image) urls.push(disc.image);
  if (images[disc.id]) urls.push(images[disc.id]);
  const entries = prices[disc.id] || [];
  const scraped = [...entries.filter((e) => e.plastic), ...entries.filter((e) => !e.plastic)]
    .map((e) => e.image)
    .filter(Boolean);
  urls.push(...scraped.filter((u) => !BLANK_IMAGE_PATTERN.test(u)), ...scraped.filter((u) => BLANK_IMAGE_PATTERN.test(u)));
  return [...new Set(urls)].filter((u) => !isOverlaid(u)).slice(0, MAX_CANDIDATES);
}

async function fetchTo(url, file) {
  if (url.startsWith('/')) {
    fs.copyFileSync(path.join(ROOT, 'public', url), file);
    return;
  }
  const res = await fetch(url, { headers: { 'user-agent': UA }, signal: AbortSignal.timeout(20000) });
  if (!res.ok) throw new Error(`HTTP ${res.status}`);
  fs.writeFileSync(file, Buffer.from(await res.arrayBuffer()));
}

const mean = (file, geom) => im([file, '-crop', geom, '+repage', '-colorspace', 'Gray', '-format', '%[fx:int(255*mean)]', 'info:']).then(Number);

/** Returns { ok: true } after writing dst, or { ok: false, reason }. */
async function tryCutout(src, dst) {
  const flat = `${src}.flat.png`;
  await im([src, '-background', 'white', '-alpha', 'remove', '-alpha', 'off', flat]);
  const [W, H] = (await im([flat, '-format', '%w %h', 'info:'])).split(' ').map(Number);

  const c = 4;
  const corners = await Promise.all([[0, 0], [W - c, 0], [0, H - c], [W - c, H - c]].map(([x, y]) => mean(flat, `${c}x${c}+${x}+${y}`)));
  if (Math.min(...corners) < 232) return { ok: false, reason: 'background not white' };

  const [w, h, x, y] = (await im([flat, '-fuzz', '9%', '-trim', '-format', '%w %h %X %Y', 'info:'])).split(' ').map((v) => parseInt(v, 10));
  const ratio = w / h;
  if (!(ratio >= 0.9 && ratio <= 1.11)) return { ok: false, reason: `not round (box ${w}x${h})` };
  if (w * h < 0.25 * W * H) return { ok: false, reason: 'disc too small in frame' };
  const touches = x <= 1 || y <= 1 || x + w >= W - 1 || y + h >= H - 1;
  if (touches && Math.abs(w - h) / Math.max(w, h) > 0.03) return { ok: false, reason: 'cut off by the frame' };

  const d = Math.max(w, h);
  if (d < 200) return { ok: false, reason: `too small (${d}px)` };
  const cx = x + w / 2;
  const cy = y + h / 2;
  const left = Math.round(cx - d / 2);
  const top = Math.round(cy - d / 2);

  // Box corners lie outside the inscribed circle: they must be background.
  const s = Math.max(4, Math.round(d * 0.09));
  const boxCorners = await Promise.all(
    [[left, top], [left + d - s, top], [left, top + d - s], [left + d - s, top + d - s]]
      .map(([bx, by]) => [Math.max(0, Math.min(W - s, bx)), Math.max(0, Math.min(H - s, by))])
      .map(([bx, by]) => mean(flat, `${s}x${s}+${bx}+${by}`)),
  );
  if (Math.min(...boxCorners) < 238) return { ok: false, reason: 'not round (something outside the circle)' };

  await im([
    flat, '-background', 'white', '-gravity', 'NorthWest', '-extent', `${W + d}x${H + d}`,
    '-crop', `${d}x${d}+${left}+${top}`, '+repage',
    '(', '-size', `${d}x${d}`, 'xc:black', '-fill', 'white', '-draw', `circle ${d / 2},${d / 2} ${d / 2},${Math.max(1, Math.round(d * 0.004))}`, '-blur', '0x0.8', ')',
    '-alpha', 'off', '-compose', 'CopyOpacity', '-composite',
    '-resize', `${SIZE}x${SIZE}`, '-strip', '-quality', '80', '-define', 'webp:alpha-quality=90', dst,
  ]);
  return { ok: true };
}

async function processDisc(disc, images, prices) {
  const tried = [];
  for (const [i, url] of candidatesFor(disc, images, prices).entries()) {
    const src = path.join(TMP, `${disc.id}.${i}`);
    try {
      await fetchTo(url, src);
      const dst = path.join(OUT_DIR, `${disc.id}.webp`);
      const r = await tryCutout(src, dst);
      if (r.ok) return { id: disc.id, source: url, flat: `${src}.flat.png`, tried };
      tried.push(`${r.reason}: ${url}`);
    } catch (e) {
      tried.push(`${e.message}: ${url}`);
    }
  }
  return { id: disc.id, source: null, tried };
}

async function pool(items, n, fn) {
  const out = [];
  let next = 0;
  await Promise.all(Array.from({ length: n }, async () => {
    while (next < items.length) {
      const i = next++;
      out[i] = await fn(items[i]);
    }
  }));
  return out;
}

async function sheets(name, tiles, cols = 10, perSheet = 120) {
  for (let p = 0; p * perSheet < tiles.length; p++) {
    const chunk = tiles.slice(p * perSheet, (p + 1) * perSheet);
    await run('montage', [...chunk, '-tile', `${cols}x`, '-geometry', '+6+6', '-background', '#F6EDE2', path.join(REVIEW, `${name}-${p + 1}.png`)], { maxBuffer: 1 << 24 });
  }
}

async function tile(file, label, out, bg) {
  await im([
    '-size', '170x170', `xc:${bg}`, '(', file, '-resize', '150x150', ')', '-gravity', 'center', '-composite',
    '-gravity', 'South', '-background', '#F6EDE2', '-splice', '0x18', '-font', 'DejaVu-Sans', '-pointsize', '11', '-annotate', '+0+2', label, out,
  ]);
  return out;
}

async function main() {
  const argv = process.argv.slice(2);
  const all = argv.includes('--all');
  const named = argv.filter((a) => !a.startsWith('--'));
  for (const dir of [OUT_DIR, REVIEW, TMP]) fs.mkdirSync(dir, { recursive: true });

  const { discs } = await import(path.join(ROOT, 'data', 'discs.js'));
  const images = JSON.parse(fs.readFileSync(path.join(ROOT, 'data', 'disc-images.json'), 'utf8'));
  const prices = JSON.parse(fs.readFileSync(path.join(ROOT, 'data', 'scraped-prices.json'), 'utf8')).prices;
  const manifest = fs.existsSync(MANIFEST) ? JSON.parse(fs.readFileSync(MANIFEST, 'utf8')) : {};

  const todo = discs.filter((d) => (named.length ? named.includes(d.id) : all || !manifest[d.id]));
  console.log(`Cutting ${todo.length} of ${discs.length} discs`);
  const results = await pool(todo, CONCURRENCY, (d) => processDisc(d, images, prices));

  for (const r of results) {
    if (r.source) manifest[r.id] = r.source;
    else {
      delete manifest[r.id];
      fs.rmSync(path.join(OUT_DIR, `${r.id}.webp`), { force: true });
    }
  }
  const sorted = Object.fromEntries(Object.entries(manifest).sort(([a], [b]) => a.localeCompare(b)));
  fs.writeFileSync(MANIFEST, JSON.stringify(sorted, null, 2) + '\n');

  const ok = results.filter((r) => r.source);
  const failed = results.filter((r) => !r.source);
  const fallbacks = ok.filter((r) => r.tried.length);
  const report = [
    `${ok.length} cut, ${failed.length} without a usable photo (they keep the original), of ${results.length} processed.`,
    `${fallbacks.length} needed a photo other than the first one.`,
    '',
    '## No usable photo',
    ...failed.map((r) => `${r.id}\n${r.tried.map((t) => `  - ${t}`).join('\n') || '  - no photo at all'}`),
    '',
    '## Cut from a later photo',
    ...fallbacks.map((r) => `${r.id} <- ${r.source}\n${r.tried.map((t) => `  - ${t}`).join('\n')}`),
  ].join('\n');
  fs.writeFileSync(path.join(REVIEW, 'report.md'), report + '\n');
  console.log(report.split('\n').slice(0, 2).join('\n'));

  // Review sheets: every cutout on the page's dune colour, then the failures' first photo.
  for (const f of fs.readdirSync(REVIEW)) if (/^(cut|failed)-\d+\.png$/.test(f)) fs.rmSync(path.join(REVIEW, f));
  const okTiles = await pool(ok.sort((a, b) => a.id.localeCompare(b.id)), CONCURRENCY, (r) =>
    tile(path.join(OUT_DIR, `${r.id}.webp`), r.id, path.join(TMP, `${r.id}.tile.png`), '#F1E2CF'));
  if (okTiles.length) await sheets('cut', okTiles);
  const failTiles = [];
  for (const r of failed) {
    const first = path.join(TMP, `${r.id}.0.flat.png`);
    if (fs.existsSync(first)) failTiles.push(await tile(first, r.id, path.join(TMP, `${r.id}.fail.png`), '#FFFFFF'));
  }
  if (failTiles.length) await sheets('failed', failTiles);
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
