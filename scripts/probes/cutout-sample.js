'use strict';
/**
 * Sample run of the disc-photo cutout, for review before it is used anywhere.
 *
 * Most product photos are a centred disc on white. Discs are round, so the
 * cutout is geometric, not colour-keyed: find the disc's bounding box (trim
 * the white), take the circle that fits it, mask everything outside. A white
 * disc on white survives that, which a colour key would not. Photos that do
 * not have white corners (lifestyle shots, coloured backgrounds) are left as
 * they are and reported, never forced.
 *
 * Needs ImageMagick (`convert`, present on GitHub's Ubuntu runners). Writes
 * design-review/cutouts/<discId>.webp and design-review/cutouts.png — a
 * contact sheet of original vs cutout on the site's sand colour. Nothing
 * under public/ changes; this is for looking at.
 *
 * Run: node scripts/probes/cutout-sample.js [discId ...]
 */

const fs = require('fs');
const path = require('path');
const { execFileSync } = require('child_process');

const ROOT = path.join(__dirname, '..', '..');
const OUT = path.join(ROOT, 'design-review', 'cutouts');
const TMP = path.join(require('os').tmpdir(), 'dd-cutout');
const UA = 'DiscDrop/1.0 (+https://discdrop.net)';

const SAMPLE = [
  'kastaplast-berg', 'discmania-fd', 'discraft-buzzz', 'latitude-grace', 'innova-firebird', 'mvp-pixel',
  'innova-mako3', 'mvp-glitch', 'discmania-md3', 'discmania-dd3', 'latitude-saint', 'latitude-river',
  'mvp-trail', 'innova-teebird', 'mvp-wave', 'innova-destroyer', 'axiom-crave', 'axiom-hex',
  'discraft-passion', 'kastaplast-reko', 'innova-aviar', 'innova-wraith', 'innova-roc', 'discraft-zone',
  'discmania-p2', 'kastaplast-falk', 'discraft-luna', 'innova-valkyrie', 'latitude-diamond', 'dynamic-truth',
  'westside-harp', 'discmania-cd1', 'innova-leopard3', 'discraft-zeus', 'kastaplast-stig', 'mvp-detour',
];

function sh(args) {
  return execFileSync('convert', args, { encoding: 'utf8' }).trim();
}

function imageFor(discId, catalog, images, prices) {
  const disc = catalog.find((d) => d.id === discId);
  if (!disc) return null;
  if (disc.image) return disc.image;
  if (images[discId]) return images[discId];
  const entries = (prices[discId] || []).filter((e) => e.image);
  const withPlastic = entries.find((e) => e.plastic);
  return (withPlastic || entries[0] || {}).image || null;
}

async function fetchTo(url, file) {
  if (url.startsWith('/')) { fs.copyFileSync(path.join(ROOT, 'public', url), file); return; }
  const res = await fetch(url, { headers: { 'user-agent': UA }, signal: AbortSignal.timeout(20000) });
  if (!res.ok) throw new Error(`HTTP ${res.status}`);
  fs.writeFileSync(file, Buffer.from(await res.arrayBuffer()));
}

function cutout(src, dst) {
  // Flatten onto white first: some PNGs are already transparent.
  const flat = `${src}.flat.png`;
  sh([src, '-background', 'white', '-alpha', 'remove', '-alpha', 'off', flat]);
  const [W, H] = sh([flat, '-format', '%w %h', 'info:']).split(' ').map(Number);
  const corner = (x, y) => Number(sh([flat, '-format', `%[fx:int(255*p{${x},${y}}.intensity)]`, 'info:']));
  const m = 3;
  const corners = [corner(m, m), corner(W - 1 - m, m), corner(m, H - 1 - m), corner(W - 1 - m, H - 1 - m)];
  if (Math.min(...corners) < 232) return { status: 'skipped: background is not white', corners };

  const trim = sh([flat, '-fuzz', '9%', '-trim', '-format', '%w %h %X %Y', 'info:']).split(' ');
  let [w, h, x, y] = trim.map((v) => parseInt(v, 10));
  let how = 'trimmed';
  const ratio = w / h;
  if (!(ratio > 0.85 && ratio < 1.18) || w * h < 0.25 * W * H) {
    // White disc on white, or a shadow skewing the box: assume a centred disc.
    const d = Math.round(Math.min(W, H) * 0.94);
    w = h = d; x = Math.round((W - d) / 2); y = Math.round((H - d) / 2); how = 'centred fallback';
  }
  const d = Math.max(w, h);
  const cx = x + w / 2;
  const cy = y + h / 2;
  const crop = `${d}x${d}+${Math.round(cx - d / 2)}+${Math.round(cy - d / 2)}`;
  sh([
    flat, '-background', 'white', '-gravity', 'NorthWest', '-extent', `${W + d}x${H + d}`,
    '-crop', crop, '+repage',
    '(', '-size', `${d}x${d}`, 'xc:black', '-fill', 'white', '-draw', `circle ${d / 2},${d / 2} ${d / 2},${Math.max(1, Math.round(d * 0.004))}`, '-blur', '0x0.8', ')',
    '-alpha', 'off', '-compose', 'CopyOpacity', '-composite', '-resize', '360x360', '-quality', '82', dst,
  ]);
  return { status: `ok (${how})`, corners };
}

async function main() {
  fs.mkdirSync(OUT, { recursive: true });
  fs.mkdirSync(TMP, { recursive: true });
  const { discs } = await import(path.join(ROOT, 'data', 'discs.js'));
  const images = JSON.parse(fs.readFileSync(path.join(ROOT, 'data', 'disc-images.json'), 'utf8'));
  const prices = JSON.parse(fs.readFileSync(path.join(ROOT, 'data', 'scraped-prices.json'), 'utf8')).prices;
  const ids = process.argv.slice(2).length ? process.argv.slice(2) : SAMPLE;
  const tiles = [];
  const report = [];
  for (const id of ids) {
    const url = imageFor(id, discs, images, prices);
    if (!url) { report.push(`${id}: no image`); continue; }
    const src = path.join(TMP, `${id}.src`);
    const dst = path.join(OUT, `${id}.webp`);
    try {
      await fetchTo(url, src);
      const r = cutout(src, dst);
      report.push(`${id}: ${r.status}  corners=${r.corners.join(',')}  ${url}`);
      const tile = path.join(TMP, `${id}.tile.png`);
      const right = fs.existsSync(dst) && r.status.startsWith('ok') ? dst : 'xc:none';
      sh([
        '(', `${src}.flat.png`, '-resize', '220x220', '-background', 'white', '-gravity', 'center', '-extent', '220x220', ')',
        '(', '-size', '240x240', 'xc:#F1E2CF', '(', right, '-resize', '220x220', ')', '-gravity', 'center', '-composite', ')',
        '+append', '-gravity', 'South', '-background', '#F6EDE2', '-splice', '0x24', '-font', 'DejaVu-Sans', '-pointsize', '15',
        '-annotate', '+0+3', `${id} · ${r.status}`, tile,
      ]);
      tiles.push(tile);
    } catch (e) {
      report.push(`${id}: FAILED ${e.message}  ${url}`);
    }
  }
  fs.writeFileSync(path.join(ROOT, 'design-review', 'cutouts.txt'), report.join('\n') + '\n');
  console.log(report.join('\n'));
  if (tiles.length) {
    execFileSync('montage', [...tiles, '-tile', '3x', '-geometry', '+12+12', '-background', '#F6EDE2', path.join(ROOT, 'design-review', 'cutouts.png')]);
  }
}

main().catch((e) => { console.error(e); process.exit(1); });
