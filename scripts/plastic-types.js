'use strict';
/**
 * plastic-types.js — central plastic type library for all DiscDrop scrapers
 *
 * Brand keys must exactly match the 'brand' field in data/discs.js / DISC_CATALOG.
 * Each entry has:
 *   prefix: plastics that appear before the disc name (most common)
 *   suffix: plastics that appear after the disc name (rare)
 * Lists are ordered longest-to-shortest within each group so the first match wins.
 */

const PLASTIC_TYPES = {
  Kastaplast: {
    prefix: [
      'K1 Soft Glow', 'K1 Hard Glow', 'K3 Hard Glow',
      'K1 Grind', 'K1 Swirl', 'K1 Glow',
      'K1 Soft', 'K1 Hard', 'K3 Soft', 'K3 Glow', 'K3 Hard',
      'K4 Glow', 'K1', 'K3', 'K4',
    ],
    suffix: [],
  },
  Innova: {
    prefix: [
      // Multi-word — longest first
      'Metal Flake Halo Champion', 'Halo Champion Metal Flake',
      'Halo Champion Moondust', 'Halo Champion Proto Glow',
      'Halo Star Color Glow', 'Halo Star Proto Glow',
      'Proto Glow Halo Star', 'Proto Glow Halo Champion', 'Proto Glow Champion',
      'Halo Star', 'Halo Champion', 'Halo Nexus',
      'Metal Flake Champion', 'Metal Flake',
      'KC Pro Glow', 'Star Glow', 'Proto Glow',
      'I-Dye Champion', 'I-Dye Star',
      'Champion Glow', 'Color Glow',
      'Blizzard Champion', 'Color Glow Pro', 'Color Glow Champion',
      'Gummy Champion', 'Gummy Star', 'Echo Star', 'Shimmer Star', 'Swirly Star',
      'Classic Glow',
      'Champion', 'Blizzard', 'GStar', 'G-Star',
      'R-Pro', 'KC Pro', 'JK Pro',
      'Soft Pro',
      'Star', 'Glow DX', 'Glow', 'DX', 'XT', 'Pro',
      'Luster', 'Duo',
    ],
    suffix: [],
  },
  // DGA's own store titles, most frequent first: ProLine (24 products),
  // Spark (17), Atmos (10), SP Line (9), D-Line (5), Signature Line, Stone,
  // Granite Blend, Confetti. Note D-Line collides with Discmania's D-Line and
  // Swirl/Glow/Ice are shared with several brands — stores.config.js's
  // fingerprint computation drops any plastic claimed by more than one brand,
  // so those are listed here for variant extraction but never used as brand
  // evidence.
  DGA: {
    prefix: [
      '50 Year Limited Edition', 'Tour Series Swirl', 'Granite Blend',
      'Signature Line', 'D-Line Stone', 'SP Line', 'ProLine', 'Pro Line',
      'Confetti', 'D-Line', 'Atmos', 'Spark', 'Stone', 'Swirl', 'Glow', 'Ice',
    ],
    suffix: [],
  },
  Discmania: {
    prefix: [
      'Metal Flake C-Line', 'Metal Flake P-Line', 'Metal Flake',
      'Color Glow C-Line', 'Swirly S-Line', 'Swirl D-Line',
      'Luster Vapor', 'Luster C-Line', 'Luster P-Line', 'Luster S-Line',
      'C-Line Horizon', 'S-Line Swirl', 'P-Line Swirl', 'S-Line Glow', 'C-Line Glow',
      'Horizon C-Line', 'Horizon S-Line', 'Horizon P-Line',
      'D-Line Glow', 'Extra Soft Exo',
      'Active Premium Glow', 'Active Premium', 'Active Soft',
      'Luster', 'Horizon', 'Lux Vapor', 'Neo Lumen',
      'Soft Exo', 'Exo',
      'Geo', 'Lux', 'Meta', 'Forge', 'Neo',
      'Active', 'S-Line', 'C-Line', 'P-Line', 'Q-Line', 'D-Line',
      'Vapor',
    ],
    suffix: [],
  },
  'Dynamic Discs': {
    prefix: [
      'Classic Supreme Orbit',
      'Lucid Air', 'Lucid Ice', 'Lucid X',
      'Fuzion Air', 'Fuzion X',
      'Classic Soft', 'Classic Burst', 'Classic Blend',
      'BioFuzion Air', 'BioFuzion',
      'Moonshine', 'Emac', 'Supreme',
      'Fuzion', 'Lucid', 'Classic', 'Prime',
    ],
    suffix: [],
  },
  'Latitude 64': {
    prefix: [
      'Opto-X Chameleon', 'Opto-X Glimmer', 'Opto Chameleon', 'Opto-X',
      'Opto Glimmer', 'Opto Ice', 'Opto-Ice', 'Opto Air',
      'Gold Orbit', 'Gold Glimmer', 'Gold Ice', 'Gold Line',
      'Grand Orbit', 'Retro Burst', 'Royal Grand', 'Royal Clear',
      'Classic Supreme Orbit', 'Classic Supreme',
      'Zero Soft', 'Zero Medium', 'Zero Hard',
      'BioGold', 'Moonshine',
      'Royal', 'Opto', 'Gold', 'Grand', 'Sense', 'Frost',
      // 'VIP' and 'Neo' were listed here and are not Latitude 64 plastics:
      // VIP is Westside's, Neo is Discmania's Evolution line — which Latitude
      // 64 manufacture for Discmania, presumably how it crept in. Their
      // presence made brandPlasticPresent('Latitude 64', ...) true for other
      // brands' discs, actively confirming the wrong brand, and is the root of
      // the whole latitude-* mis-attribution family (latitude-function was
      // 10/10 Discmania Neo; latitude-mutant is 13/16).
      'Retro', 'Zero', 'Project Grip', 'Clear',
    ],
    suffix: [],
  },
  'Westside Discs': {
    prefix: [
      'Elasto Moonshine', 'VIP-X Orbit',
      'VIP X Moonshine', 'VIP Ice', 'VIP Air', 'VIP Glimmer', 'VIP Moonshine',
      'BT Burst Swan Soft', 'BT Soft', 'BT Medium', 'BT Hard',
      'Magic Super Soft', 'Voodoo Super Soft', 'Stupid Soft',
      'Organic Hemp',
      'Origio Burst', 'Moonshine VIP', 'Moonshine', 'Moondust',
      'Tournament', 'Origio', 'Elasto', 'Frost',
      'VIP', 'BT', 'Nylon',
    ],
    suffix: [],
  },
  Discraft: {
    prefix: [
      'Z Jawbreaker',
      'Tour Series Swirly ESP', 'Tour Series Z Swirl', 'Tour Series ESP', 'Tour Series',
      'CryZtal FLX Sparkle', 'CryZtal Glo FLX', 'CryZtal Glo', 'CryZtal FLX',
      'CryZtal Sparkle', 'CryZtal', 'Cryztal',
      'Titanium FLX', 'Ti Colorshift', 'Ti Swirl', 'Ti FLX', 'Titanium',
      'Z Metallic FLX', 'Z Metallic', 'Z Glo FLX', 'Z Glo',
      'Z Swirl', 'Z FLX', 'Z Lite', 'Z Sparkle',
      'Big Z Swirl', 'Big Z Nebula', 'Big Z FLX', 'Big Z',
      'ESP Glo Sparkle', 'ESP Glo', 'ESP Swirl', 'ESP FLX', 'ESP',
      'Jawbreaker Z FLX', 'Jawbreaker Swirl', 'Jawbreaker Glo',
      'Jawbreaker Z', 'Jawbreaker',
      'Putter Line Super Soft', 'Putter Line Swirl Soft',
      'Putter Line Soft', 'Putter Line Hard', 'Putter Line',
      'Rubber Blend Swirl', 'Rubber Blend',
      'Recycled ESP', 'Fused Line',
      'Colorshift Z', 'Midnight Z', 'UV Z', 'Crazy Tuff',
      'X Line', 'Pro-D',
      'Total Eclipse',
      'X', 'Z',
    ],
    suffix: [],
  },
  MVP: {
    prefix: [
      'Particle Glow Proton Soft', 'Particle Glow Proton', 'Particle Glow Eclipse',
      'Particle Proton Soft', 'Particle Proton', 'Particle Glow', 'Particle',
      'Cosmic Electron Soft', 'Cosmic Electron Firm', 'Cosmic Electron',
      'Cosmic Neutron', 'Prism Neutron', 'Prism Proton', 'Prism Plasma',
      'R2 Neutron', 'Soft Neutron', 'Neutron Soft', 'Proton Soft',
      'Eclipse Soft SL', 'Eclipse Electron', 'Eclipse 2.0',
      'Total Eclipse', 'Eclipse',
      'Electron Soft', 'Electron Firm',
      'Electron', 'Fission', 'Plasma Soft', 'Plasma', 'Proton', 'Neutron',
    ],
    suffix: [],
  },
  Axiom: {
    prefix: [
      'Particle Glow Proton Soft', 'Particle Glow Proton', 'Particle Glow Eclipse',
      'Particle Proton Soft', 'Particle Proton', 'Particle Glow', 'Particle',
      'Cosmic Electron Soft', 'Cosmic Electron Firm', 'Cosmic Electron',
      'Cosmic Neutron', 'Prism Neutron', 'Prism Proton', 'Prism Plasma',
      'R2 Neutron', 'Soft Neutron', 'Neutron Soft', 'Proton Soft',
      'Eclipse Soft SL', 'Eclipse Electron', 'Eclipse 2.0',
      'Total Eclipse', 'Eclipse',
      'Electron Soft', 'Electron Firm',
      'Electron', 'Fission', 'Plasma Soft', 'Plasma', 'Proton', 'Neutron',
    ],
    suffix: [],
  },
  Streamline: {
    prefix: [
      'Electron Soft', 'Electron Firm',
      'Electron', 'Neutron', 'Proton', 'Eclipse',
    ],
    suffix: [],
  },
  'RPM Discs': {
    prefix: [
      'RPM Glow',
      'Cosmic', 'Magma Soft', 'Magma Hard', 'Strata Soft', 'Strata Hard',
      'Magma', 'Strata', 'Atomic',
    ],
    suffix: [],
  },
  Prodigy: {
    prefix: [
      '500 Ultra Soft', '400 Ultra Soft', '300 Ultra Soft',
      '500 Glimmer', '400G Spectrum', '400 Glimmer', '400 Spectrum',
      '300 Firm', '300 Soft', 'Glimmer Glow',
      'Special Blend', 'ProFlex', 'ReBlend',
      'Spectrum', 'Glimmer',
      '750G', '400G', '500', '350G', '350', '300G', '200G',
      'Halo', 'Air', 'ET', 'AIR',
      '750', '400', '300', '200',
    ],
    suffix: [],
  },
  'Viking Discs': {
    prefix: [
      'Warpaint', 'Ground', 'Explorer', 'Warrior',
      'Armor', 'Swirl', 'Storm', 'Air', 'Ice', 'Origin', 'Fire', 'Sigr',
    ],
    suffix: [],
  },
  Millennium: {
    prefix: ['Quantum', 'Sirius', 'Polaris LS', 'Polaris', 'Lunar'],
    suffix: [],
  },
  'Infinite Discs': {
    prefix: [
      'Metal Flake C-Blend', 'Glow C-Blend',
      'S-Blend', 'I-Blend', 'X-Blend', 'C-Blend',
      'Luster', 'Glow',
    ],
    suffix: [],
  },
  Gateway: {
    prefix: ['OG Soft', 'OG Medium', 'OG Firm', 'OG', 'Base'],
    suffix: [],
  },
  'Lone Star Discs': {
    prefix: ['Alpha', 'Bravo', 'Charlie', 'Delta'],
    suffix: [],
  },
  'Clash Discs': {
    prefix: ['Base Blend', 'Tone', 'Premium', 'Salt', 'Popcorn', 'Hardy', 'Softy'],
    suffix: [],
  },
  'Thought Space Athletics': {
    prefix: [
      'Nebula Ethereal', 'Nebula Aura', 'Shimmer Parallel',
      'Ethereal', 'Ethos Soft', 'Ethos', 'Aura', 'Parallel', 'Vex', 'Premium',
    ],
    suffix: [],
  },
  // Keyed 'Dino Discs' to match data/discs.js's brand field, per this file's
  // header. It was 'EggShell Discs' — a brand that appears nowhere in the
  // catalog — so brandPlasticPresent() never fired for Dino Discs, and the
  // foreign-plastic gate read their own "Egg Shell" plastic as another
  // brand's evidence and rejected their discs outright.
  'Dino Discs': {
    prefix: ['Egg Shell Glow', 'Egg Shell'],
    suffix: [],
  },
  Prodiscus: {
    prefix: ['NS Line', 'Major Line', 'Trophy Line', 'Competition Line'],
    suffix: [],
  },
  Alfa: {
    prefix: ['Chrome Line', 'Copper Line', 'Crystal Line', 'Chrome', 'Copper', 'Crystal'],
    suffix: [],
  },
  // Three brands added with the 2026-12-01 catalogue round. Only plastics
  // seen in real store titles: Trash Panda's "Super" and "Phone Case" lines
  // are left out (one is an ordinary word, the other a NON_DISC phrase).
  'Trash Panda': {
    prefix: ['Metal Flake', 'Premium', 'Rubber', 'Glow'],
    suffix: [],
  },
  Yikun: {
    prefix: ['Dragon Line', 'Phoenix Line'],
    suffix: [],
  },
  'Finish Line Discs': {
    prefix: ['Composite', 'Forged'],
    suffix: [],
  },
};

// ── Player names ──────────────────────────────────────────────────────────────
// Ordered longest / most-specific first to avoid partial matches.

const PLAYER_NAMES = [
  // Full names (must stay before surname-only variants)
  'Anniken Kristiansen Steen',
  'Eagle McMahon', 'Calvin Heimburg', 'Ricky Wysocki', 'Simon Lizotte',
  'Paige Pierce', 'Brodie Smith', 'Paul McBeth', 'Niklas Anttila',
  'Bradley Williams', 'Gannon Buhr', 'Clay Edwards', 'Isaac Robinson',
  'Casey White', 'Nate Sexton', 'Anthony Barela', 'Catrina Allen',
  'Henna Blomroos', 'Eveliina Salonen', 'Vaino Makela', 'Kristofer Hivju',
  'Joel Freeman', 'Thomas Gilbert', 'Ellen Widbom', 'Kona Star Panis',
  'Seppo Paju', 'Reeta Piho', 'Albert Tamm', 'Kristin Lätt', 'Kristin Latt',
  'Kristin Tattar',
  'JohnE McCray', 'Dallas Garber', 'Joseph Anderson', 'Silva Saarinen',
  'Jeremy Koling', 'James Conrad', 'Kona Montgomery',
  'Ida Emilie Nesse', 'Anniken Steen',
  'Julia Fors', 'Juliana Korver', 'Josef Berg', 'Cadence Burge',
  'Kyle Klein', 'Aaron Gossage', 'Holyn Handley', 'Ella Hansen',
  'Silas Schultz', 'Adam Hammes', 'Chris Dickerson', 'Matthew Orum',
  'Kevin Jones', 'Austin Turner',
  // Nicknames / signatures
  'Sockibomb',
];

// ── Edition keywords ──────────────────────────────────────────────────────────
// Ordered longest first so "Team Championship Series" beats "Team Series".

const EDITION_KEYWORDS = [
  'Team Championship Series', 'European Disc Golf Championship',
  'World Championship', 'Nordic Phenom',
  'Signature Series', 'Tour Series', 'Team Series',
  'Special Edition', 'Limited Edition', 'First Run', 'Primal Run',
  'Project Lab Coat', 'Lab Coat',
  'Get Freaky', 'Show Stopper', 'Mold Team',
  'Ledgestone', 'OTB Open', 'Gyropalooza', 'MVP Open', 'USDGC', 'EDGF',
  'Nordic', 'Sky Stone', 'Solar Flare', 'Fly Dye', 'Color Glow', 'Swirly',
  'Bottom Stamp', 'Triple Foil', 'Bar Stamp',
  'Prototype', 'Retooled', 'Pre-Sale',
  'Confetti', 'DyeMax', 'Supercolor', 'Goliath', 'Caprap',
  '2026', '2025', '2024',
];

// ── Used / B-grade filter ─────────────────────────────────────────────────────

const USED_KEYWORDS = [
  'second hand', 'brukt', 'x-out', ' xout', 'x out',
  'blank stamp', 'blank disc', 'nice not perfect', 'recycled', 'recycling',
  'b-grade', 'b grade', 'factory second', 'lab second', 'practice disc',
  'begagnad', 'begagnade', 'disc replay',
];

// ── Helpers ───────────────────────────────────────────────────────────────────

function escapeRe(str) {
  return str.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

/**
 * Converts ALL CAPS product names (e.g. WeAreDiscGolf format) to Title Case.
 * Only converts when ≥70% of alphabetic characters are uppercase.
 *
 * @param {string} rawName
 * @returns {string}
 */
function normalizeProductName(rawName) {
  const letters = rawName.replace(/[^a-zA-Z]/g, '');
  if (letters.length >= 4) {
    const uppercaseCount = (rawName.match(/[A-Z]/g) || []).length;
    if (uppercaseCount / letters.length >= 0.7) {
      return rawName
        .toLowerCase()
        .replace(/(?:^|\s)\S/g, (c) => c.toUpperCase());
    }
  }
  return rawName;
}

/**
 * Parses a raw product name into its semantic components.
 *
 * Handles:
 * - Dash/em-dash separated editions: "Neutron Engine – Eagle McMahon Team Series 2026"
 * - ALL CAPS product names (WeAreDiscGolf): "HALO STAR MAMBA JULIANA KORVER 2026"
 * - Standard format: "ESP Buzzz Tour Series", "Star Destroyer Paul McBeth"
 *
 * @param {string} rawName
 * @param {string} brand - must match a key in PLASTIC_TYPES
 * @returns {{ discName: string, plastic: string|null, edition: string|null }}
 */
function parseProductName(rawName, brand) {
  // Normalize ALL CAPS first (WeAreDiscGolf uses all-caps product names)
  let remaining = normalizeProductName(rawName.trim());
  let plastic = null;
  let edition = null;

  // 1. Plastic — try prefix (appears at start), then suffix, then contains
  const def = PLASTIC_TYPES[brand];
  if (def) {
    for (const p of def.prefix) {
      const re = new RegExp('^' + escapeRe(p) + '(?=[\\s\\-–—]|$)', 'i');
      if (re.test(remaining)) {
        plastic = p;
        remaining = remaining.slice(p.length).replace(/^[\s\-–—,]+/, '').trim();
        break;
      }
    }
    if (!plastic) {
      for (const p of def.suffix) {
        const re = new RegExp('[\\s\\-–—]' + escapeRe(p) + '$', 'i');
        if (re.test(remaining)) {
          plastic = p;
          remaining = remaining.slice(0, remaining.length - p.length).replace(/[\s\-–—,]+$/, '').trim();
          break;
        }
      }
    }
    if (!plastic) {
      const allPlastics = [...def.prefix, ...def.suffix];
      for (const p of allPlastics) {
        const re = new RegExp('(?:^|\\s)' + escapeRe(p) + '(?:\\s|$)', 'i');
        if (re.test(remaining)) {
          plastic = p;
          remaining = remaining.replace(new RegExp('\\s*' + escapeRe(p) + '\\s*', 'i'), ' ').trim();
          break;
        }
      }
    }
  }

  // 2. Dash-based edition splitting
  // "Neutron Engine – Eagle McMahon Team Series 2026" → discZone="Engine", editionZone="Eagle McMahon Team Series 2026"
  // "C-Line Glow FD - Show Stopper 3 - Ella Hansen Signature Series" → discZone="FD", editionZone="Show Stopper 3 - Ella Hansen Signature Series"
  // Note: only split on em-dash/en-dash (always edition separator) or hyphen surrounded by spaces
  const emDashMatch = /^(.*?)\s+[–—]\s+(.+)$/.exec(remaining);
  const hyphenMatch = !emDashMatch && /^([\w\s'().]+?)\s+-\s+(.+)$/.exec(remaining);
  const sepMatch = emDashMatch || hyphenMatch;

  let discZone = remaining;
  let editionZone = null;
  if (sepMatch) {
    discZone = sepMatch[1].trim();
    editionZone = sepMatch[2].trim();
  }

  // 3. Search for player names and edition keywords
  // When we have a dash separator, prioritize searching the edition zone
  const primarySearch = editionZone || remaining;
  const secondarySearch = editionZone ? null : null; // only search remaining once

  for (const player of PLAYER_NAMES) {
    const re = new RegExp('(?:^|[\\s\\-–—])' + escapeRe(player) + '(?:[\\s\\-–—,0-9]|$)', 'i');
    if (re.test(primarySearch)) {
      edition = player;
      if (editionZone) {
        remaining = discZone;
      } else {
        remaining = remaining.replace(
          new RegExp('[\\s\\-–—,]*' + escapeRe(player) + '.*$', 'i'), ''
        ).trim();
      }
      break;
    }
  }
  if (!edition) {
    for (const kw of EDITION_KEYWORDS) {
      const re = new RegExp('(?:^|[\\s\\-–—])' + escapeRe(kw) + '(?:[\\s\\-–—,]|$)', 'i');
      if (re.test(primarySearch)) {
        edition = kw;
        if (editionZone) {
          remaining = discZone;
        } else {
          remaining = remaining.replace(
            new RegExp('[\\s\\-–—,]*' + escapeRe(kw) + '.*$', 'i'), ''
          ).trim();
        }
        break;
      }
    }
  }

  // 4. If there's a dash separator but no specific keyword matched,
  // check if the edition zone contains a year — that signals a special run
  if (!edition && editionZone) {
    if (/\b(202[4-9]|202\d)\b/.test(editionZone)) {
      edition = editionZone;
      remaining = discZone;
    }
  }

  // 5. Strip trailing colour / weight noise ("- Blue 175g", "(167-169g)", etc.)
  const discName = remaining
    .replace(/\s*[-–—]\s*(blue|red|green|yellow|orange|purple|black|white|pink|gold|silver|teal|grey|gray)\b.*/i, '')
    .replace(/\s*\(?\d{3}(?:-\d{3})?g\)?.*$/i, '')
    .replace(/\s*[-–—]\s*\d+.*$/, '')
    .replace(/\s+/g, ' ')
    .trim();

  return { discName, plastic, edition };
}

/**
 * Returns true when the product name suggests a used, B-grade, or
 * otherwise non-new disc that should be excluded from price comparison.
 */
// 'recycled' sits in USED_KEYWORDS for stores that sell pre-owned discs under
// that word, but Discraft's Recycled ESP is a plastic line — new discs pressed
// from recycled material — and PLASTIC_TYPES above lists it as one. The two
// lists disagreed, and USED_KEYWORDS won: on 2026-11-13 not a single entry in
// scraped-prices.json, across all nineteen stores, had "recycl" in its URL.
// Krokhol alone was listing "ESP Recycled Zone" and "ESP Recycled Challenger"
// as new discs when the gap was found. The phrase is removed before the
// keyword test, in both word orders stores use, so it exempts only the plastic
// — "recycled disc" and the like are still treated as used.
const RECYCLED_ESP_RE = /\b(?:recycled\s+esp|esp\s+recycled)\b/g;

function isUsedDisc(rawName) {
  const lower = rawName.toLowerCase().replace(RECYCLED_ESP_RE, ' ');
  return USED_KEYWORDS.some((kw) => lower.includes(kw));
}

function isMiniDisc(rawName) {
  const lower = rawName.toLowerCase();
  // "Macro" is MVP's brand name for mini-marker discs. "Puppy" is Latitude
  // 64's naming for a lighter, smaller-diameter version of a mold aimed at
  // kids/dogs (confirmed in production: Discsport's "Opto Bite Puppy" —
  // 0/0/0/0 flight numbers, "smaller version of the bite... for you and
  // your small canine friend" — matched catalog id latitude-bite, showing
  // up as a fake 21% "prisfall" against the real disc's price). Also catch
  // "mini" appearing anywhere in the name (e.g. "K1 Reko Mini").
  return (
    /\bmini\b/.test(lower) ||
    lower.includes('mini-marker') ||
    lower.includes('mini marker') ||
    /\bmacro\b/.test(lower) ||
    /\bpuppy\b/.test(lower)
  );
}

// Multi-word phrases that mean the product is NOT a disc.
// Substring match (lowercased). Conservative — avoid words that overlap
// real disc names (Halo, Star, Particle, Eclipse, etc.).
const NON_DISC_PHRASES = [
  // Sets / bundles
  'disc golf set', 'disc golf bag', 'starter set', 'starter bag', 'starter pack',
  'mystery box', 'mystery disc', 'mystery pack', 'mysteri pack', 'distance set',
  'komplett paket',
  // Innova's Birdie Pro board game and its expansions matched innova-birdie
  // (the "Pro" in the name reads as Innova plastic), found 2026-12-01.
  'board game', 'expansion pack', 'expansion course',
  'evolution disc golf', 'advanced startset', 'training set', 'träningspaket',
  // Baskets / targets
  'tävlingskorg', 'throwing net', 'kastnät', 'pro target', 'foldable target',
  'lite basket', 'active target', 'pro basket', 'probasket', 'sten fot',
  'portabel fot', 'tee sign', 'teesign', 'hålkartehållare',
  'ground attachment', 'jordfeste', 'fjellfeste', 'banekurv', 'betongfeste',
  'betong fundament',
  // Bags
  'grip eq', 'lilly eq', 'shuttle bag', 'shuttle sekk', 'sport bag', 'osmosis sport',
  'core backpack', 'core pro', 'shoulder bag', 'arc backpack', 'drawstring bag',
  'dry bag', 'chalk bag', 'tech towel', 'sound barrier',
  // Accessories
  'with cooler', 'w/cooler', 'w/ cooler', 'seat cushion', 'tool kit',
  'pvc patch', 'birdie challange', 'birdie challenge',
  // Phone cases — "Phone Case Inner Core" (wearediscgolf, kvamdgs) was live on
  // latitude-core on 2026-11-13 and sat behind a frozen /nytt signal in W34.
  // The apparel audit the day before missed it: not a garment, same failure.
  'phone case', 'mobildeksel', 'mobilskal',
  'pro rainfly', 'slim rainfly', 'rain fly',
  // Apparel
  'hand warmers', 'hettegenser',
  // Dog frisbees — confirmed in production 2026-08-31: Discsport's
  // "/discar/mold/fastback" page (no real "Fastback" mold exists in our
  // catalog) turned out to be entirely dog-toy inventory from the brand
  // "Dog Eat Disc", not disc golf discs. One of them, "Dog Eat Disc World
  // Fastback Frisbee", matched catalog id westside-world purely because the
  // word "World" appears in its name, making a 67 kr dog toy show up as the
  // cheapest "World" price site-wide. "hundfrisbee"/"chomper" alone would
  // only catch some of that store's dog-toy lineup (see NON_DISC_WORDS) —
  // this phrase catches the rest that don't use those words.
  'dog eat disc',
];

// Phrases that start with a digit cannot be plain substring tests, because
// plenty of real molds end in one. NON_DISC_PHRASES is matched with
// includes(), so '3 disc' fired inside "MD3 Discmania" — the characters
// "3 disc" sit across the join of two perfectly good words. Confirmed
// 2026-11-12: it rejects "C-Line Glow MD3 Discmania Challenge", and the only
// reason the two MD3 listings in our data survived is that their real title
// happens to put a dash between the mold and the brand. PD3, FD3, TL3, Roc3,
// Mako3, Teebird3 and the rest are one careless store title away from the
// same fate, and "MD3 för 299" would have tripped '3 för' just as readily.
//
// A leading boundary is the whole fix: the digit must not follow a letter or
// another digit. Deliberately no trailing boundary — "3 discs set" is a real
// way to write a bundle, and anchoring the end would lose the plural.
const NON_DISC_NUMERIC_PHRASES = ['3-disc', '3 disc', '3-pack', '3 för'];

const NON_DISC_NUMERIC_RES = NON_DISC_NUMERIC_PHRASES.map(
  (p) => new RegExp('(?<![a-z0-9])' + p.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'i')
);

// Single words / regex tokens that mean the product is NOT a disc.
// Word-boundary match to avoid false positives.
const NON_DISC_WORDS = [
  // Apparel
  'hoodie', 'jacket', 'jersey', 'tröja', 't-shirt', 'tshirt',
  'snapback', 'flexfit', 'keps', 'sock', 'strumpor',
  // Headwear and the rest of the apparel rack. Confirmed in production
  // 2026-11-12: a corpus audit found six garments matched to three discs —
  // wearediscgolf's "Cap Astronaut" became discmania-astronaut (and, having
  // the only product photo among that disc's entries, put a baseball cap on
  // the Astronaut card on /nytt), "Kastaplast Beanie Berg" became
  // kastaplast-berg at three separate stores, and two t-shirts became
  // latitude-core. None of them won best price, so nothing showed a wrong
  // number — they inflated store counts and waited for a sale.
  'cap', 'caps', 'hat', 'hats', 'lue', 'beanie', 'trucker',
  'genser', 'shirt', 'socks', 'sokker', 'jakke', 'polo',
  'crewneck', 'sweater',
  // Books / media
  'huvudbok', 'arbetsbok', 'kalender', 'ljudfiler', 'simulator',
  // Equipment / sundries
  'motståndsband', 'sugploppsboll', 'discställ', 'discstall',
  'myggolf', 'kløstopp', 'myggspray', 'myggmelk',
  'flashlight', 'rangefinder', 'retriever',
  // Baskets / accessories (single-word)
  'teepad', 'kastnät', 'cooler', 'umbrella', 'paraply', 'lykt', 'regntrekk',
  'sportsack', 'whalesack', 'dirtbag', 'kalkpose',
  // Glow-in-the-dark decal accessories that stick onto a disc — not a disc
  // themselves. Confirmed in production: "Hive Firefly Glow Vinyls" (a decal
  // set) matched the Innova Firefly disc, showing a 59 kr disc price that was
  // actually the sticker set's price.
  'vinyl', 'vinyls',
  // Sets (single-word)
  'startset', 'startpakke', 'nybegynnersett', 'lettkastet', 'lettkast',
  'startpakkett', 'gyropalooza',
  // Ultimate frisbee — different sport
  'ultrastar', 'umax', 'wham-o', 'whamo',
  // Dog frisbees — see NON_DISC_PHRASES's "dog eat disc" comment above for
  // the westside-world incident this covers the other half of.
  'hundfrisbee', 'chomper',
];

function isNonDiscProduct(rawName) {
  const lower = rawName.toLowerCase();

  // "tee" earns a guard rather than a place in NON_DISC_WORDS. It is how the
  // two t-shirts above are spelled ("Core Unify Training Tee", "Innova Unity
  // Core Womens Tee"), but it is also the first syllable of three real molds
  // — Teebird, Teebird3 and TeeDevil — and a store writing "Tee Devil" or
  // "Tee Bird" with a space would otherwise have a genuine disc thrown away.
  // Match the garment, never the mold.
  if (/\btee(?!\s*(?:devil|bird))\b/i.test(lower)) return true;

  // 'shield' used to sit here bare, next to 'face shield', and it silently
  // deleted a real disc: Westside Discs' Shield putter is in the catalogue
  // (westside-shield) with zero price entries, because every listing of it
  // was thrown away here before the matcher ever saw it. Nothing recorded it
  // either — rejected products never reach unmatched-products.json, so the
  // disc simply looked like one nobody stocks. Found 2026-11-12 by the same
  // corpus audit as the '3 disc' bug, and it is the same defect: a substring
  // broad enough to catch a real name. 'face shield' still covers what the
  // rule was for, and 'shield' is brand-checked in the matcher so a stray
  // product cannot take its place.
  if (
    lower.includes('sticker') ||
    lower.includes('pin badge') ||
    lower.includes('keychain') ||
    lower.includes('face shield') ||
    /\bclip\b/.test(lower) ||
    /\bpin\b/.test(lower)
  ) return true;

  for (const phr of NON_DISC_PHRASES) {
    if (lower.includes(phr)) return true;
  }

  for (const re of NON_DISC_NUMERIC_RES) {
    if (re.test(lower)) return true;
  }

  for (const w of NON_DISC_WORDS) {
    const re = new RegExp('(?:^|[\\s,/(\\-])' + w.replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + '(?:[\\s,/)\\-]|$)', 'i');
    if (re.test(rawName)) return true;
  }

  return false;
}

module.exports = {
  PLASTIC_TYPES,
  PLAYER_NAMES,
  EDITION_KEYWORDS,
  USED_KEYWORDS,
  normalizeProductName,
  parseProductName,
  isUsedDisc,
  isMiniDisc,
  isNonDiscProduct,
};
