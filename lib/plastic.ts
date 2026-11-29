/**
 * Plastic grouping for the disc price comparison.
 *
 * Two jobs that used to be one, which is where the old normalizePlastic went
 * wrong: deciding whether two spellings are the SAME plastic, and deciding what
 * to CALL it on screen. It sorted the words and used the result for both, so
 * "Proto Glow" was displayed as "Glow Proto", "Z Swirl" as "Swirl Z" and
 * "K1 Soft Glow" as "Glow K1 Soft" — mangled names on every chip.
 */

/**
 * Grouping key. Lowercased, split on anything non-alphanumeric, sorted, joined
 * with no separator at all. Never shown to anyone.
 *
 * The separator-stripping is what collapses "G-Star" with "GStar" and
 * "Opto Ice" with "Opto-Ice"; the sort is what collapses "Proto Glow Halo Star"
 * with "Halo Star Proto Glow" and "Horizon C-Line" with "C-Line Horizon".
 * Verified against all 265 plastic strings in the live data: exactly those five
 * pairs merge and nothing else does.
 */
export function plasticKey(plastic: string): string {
  return plastic
    .toLowerCase()
    .split(/[^a-z0-9]+/)
    .filter(Boolean)
    .sort()
    .join("");
}

export type PlasticGroup = {
  key: string;
  /** The spelling most stores actually use — what the chip and row labels show. */
  label: string;
  /** Stores with this plastic in stock. Drives the default selection. */
  storeCount: number;
  /** Cheapest in-stock price, used only to break a storeCount tie. */
  minPrice: number;
};

type Entry = { plastic: string | null; inStock: boolean; price: number; storeKey: string };

/**
 * Groups entries by plastic, in first-seen order, labelling each group with the
 * spelling the most listings use.
 */
export function groupPlastics(entries: Entry[]): PlasticGroup[] {
  const groups = new Map<string, { spellings: Map<string, number>; stores: Set<string>; minPrice: number }>();

  for (const e of entries) {
    if (!e.plastic) continue;
    const key = plasticKey(e.plastic);
    if (!key) continue;
    let g = groups.get(key);
    if (!g) {
      g = { spellings: new Map(), stores: new Set(), minPrice: Infinity };
      groups.set(key, g);
    }
    const spelling = e.plastic.trim();
    g.spellings.set(spelling, (g.spellings.get(spelling) ?? 0) + 1);
    // Only in-stock listings count toward coverage and price. A plastic three
    // stores list but none of them have is not the one to open the page on.
    if (e.inStock) {
      g.stores.add(e.storeKey);
      if (e.price < g.minPrice) g.minPrice = e.price;
    }
  }

  return [...groups.entries()].map(([key, g]) => ({
    key,
    label: [...g.spellings.entries()].sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0], "nb"))[0][0],
    storeCount: g.stores.size,
    minPrice: g.minPrice,
  }));
}

/**
 * Which plastic the page should open on: the one with the widest in-stock store
 * coverage, ties broken by price.
 *
 * Deliberately NOT the cheapest. Opening on the cheapest plastic is how the
 * page came to headline a DX Valkyrie at 125 kr against Star and Champion
 * listings elsewhere — it reproduces the very comparison this grouping exists
 * to stop. Widest coverage gives the most honest comparison the data supports.
 *
 * Not used by the disc page since 2026-11-29: it now opens on "Billigst"
 * (Tobba's option A), and the Valkyrie problem is handled by naming the
 * plastic on the best-price card and every row instead. Kept for the day a
 * page needs a single representative plastic again.
 */
export function defaultPlasticKey(groups: PlasticGroup[]): string | null {
  const stocked = groups.filter((g) => g.storeCount > 0);
  const pool = stocked.length ? stocked : groups;
  if (!pool.length) return null;
  return [...pool].sort((a, b) => b.storeCount - a.storeCount || a.minPrice - b.minPrice)[0].key;
}

/**
 * Words that make a plastic a VARIANT of a base plastic rather than a plastic
 * of its own: effects (glow, swirl, metal flake, halo …), feel (soft, hard,
 * firm …) and edition lines (tour series, cosmic, prism …). Compared on the
 * word lowercased with everything but letters and digits stripped, so
 * "I-Dye" is "idye" and "Glo" is "glo".
 *
 * Built against all 266 plastic strings in the live data (2026-11-29). A word
 * goes in only if every plastic it appears in is still the same base plastic
 * without it: "K1 Soft Glow" is K1, "Cosmic Neutron" is Neutron, "Proto Glow
 * Halo Star" is Star. Base names stay out even when they read like effects
 * ("Jawbreaker", "Lucid", "Moonshine" alone is its own line) — a plastic made
 * only of these words keeps its own name, so "Metal Flake", "Color Glow" and
 * "Tour Series" are never cut down to nothing.
 */
const VARIANT_WORDS = new Set([
  "glow", "glo", "lumen", "soft", "hard", "firm", "medium", "ultra",
  "swirl", "swirly", "grind", "metal", "flake", "metallic", "burst", "halo",
  "color", "colorshift", "moonshine", "moondust", "sparkle", "glimmer",
  "shimmer", "chameleon", "ice", "air", "flx", "big", "lite", "uv", "idye",
  "cosmic", "prism", "particle", "proto", "nebula", "horizon", "tour",
  "series", "recycled", "echo", "orbit", "r2",
]);

const wordKey = (w: string) => w.toLowerCase().replace(/[^a-z0-9]/g, "");

/**
 * "K1 Soft Glow" -> { family: "K1", variant: "Soft Glow" }. A plain base
 * plastic, or one made only of variant words, is its own family with no
 * variant: "K1" -> { family: "K1", variant: null }.
 */
export function splitPlastic(label: string): { family: string; variant: string | null } {
  const words = label.trim().split(/\s+/);
  const base = words.filter((w) => !VARIANT_WORDS.has(wordKey(w)));
  const variant = words.filter((w) => VARIANT_WORDS.has(wordKey(w)));
  if (!base.length || !variant.length) return { family: label.trim(), variant: null };
  return { family: base.join(" "), variant: variant.join(" ") };
}

export type PlasticFamily = {
  key: string;
  /** The family's name as the most-stocked of its plastics spells it. */
  label: string;
  /** Its plastics; the base plastic itself has variantLabel "Vanlig". */
  members: (PlasticGroup & { variantLabel: string })[];
};

/**
 * Groups plastics into families (K1 with K1 Glow, K1 Soft …), in first-seen
 * order. Two choices instead of eleven: the family decides price and feel,
 * the variant is fine-tuning (Tobba, 2026-11-29, option A on the canvas).
 */
export function groupFamilies(groups: PlasticGroup[]): PlasticFamily[] {
  const families = new Map<string, PlasticFamily>();
  for (const g of groups) {
    const { family, variant } = splitPlastic(g.label);
    const key = plasticKey(family);
    let f = families.get(key);
    if (!f) {
      f = { key, label: family, members: [] };
      families.set(key, f);
    }
    f.members.push({ ...g, variantLabel: variant ?? "Vanlig" });
  }
  for (const f of families.values()) {
    const top = [...f.members].sort((a, b) => b.storeCount - a.storeCount)[0];
    f.label = splitPlastic(top.label).family;
  }
  return [...families.values()];
}
