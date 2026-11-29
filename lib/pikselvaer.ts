// lib/pikselvaer.ts — the "pikselvær" on the seasonal hero: a few dozen
// square CSS particles (pollen rising in summer and spring, leaves falling
// in autumn, snow in winter and at Christmas) plus the animated pixel trail
// behind the disc. The photos carry no trail of their own since 2026-11-29:
// the trail is drawn here, so it can move. Pure and deterministic: the same season always yields the
// same particles, so the static build and the client's hydration render
// agree to the byte. No canvas, no video, no extra request.

import type { Season } from "@/lib/season";

type WeatherConfig = {
  motion: "rise" | "fall";
  colors: string[];
  count: number;
  size: [number, number];
  seconds: [number, number];
  opacity: number;
};

export type SeasonLook = {
  /** Colour of the pixel trail behind the disc. */
  trail: string;
  weather: WeatherConfig;
  alt: string;
};

export const SEASON_LOOK: Record<Season, SeasonLook> = {
  sommer: {
    trail: "#FFC36A",
    weather: { motion: "rise", colors: ["#FFE3A3", "#FFD27A"], count: 22, size: [3, 5], seconds: [9, 15], opacity: 0.9 },
    alt: "Diskgolfkurv på en kolle over et vann en sommerkveld, med en disk på vei inn",
  },
  host: {
    trail: "#F28A3A",
    weather: { motion: "fall", colors: ["#E8742A", "#C9402B", "#F2B84B"], count: 18, size: [5, 8], seconds: [8, 13], opacity: 1 },
    alt: "Diskgolfkurv på en kolle over et vann om høsten, med en disk på vei inn",
  },
  vinter: {
    trail: "#E6F2FF",
    weather: { motion: "fall", colors: ["#FFFFFF", "#DCEBFF"], count: 34, size: [3, 6], seconds: [10, 16], opacity: 0.95 },
    alt: "Snødekt diskgolfkurv på en kolle over et frossent vann med nordlys, med en disk på vei inn",
  },
  jul: {
    trail: "#FFD88A",
    weather: { motion: "fall", colors: ["#FFFFFF", "#FFF3DC"], count: 38, size: [3, 6], seconds: [10, 16], opacity: 0.95 },
    alt: "Diskgolfkurv med nisselue og julelys på en snødekt kolle en julekveld, med nissen på sleden over himmelen og en disk på vei inn",
  },
  var: {
    trail: "#B9F06A",
    weather: { motion: "rise", colors: ["#D8F7A8", "#FFFFFF"], count: 16, size: [3, 5], seconds: [11, 17], opacity: 0.85 },
    alt: "Diskgolfkurv på en kolle over et vann om våren, med en disk på vei inn",
  },
};

export type Particle = {
  /** Horizontal position, % of the hero's width. */
  x: number;
  size: number;
  color: string;
  opacity: number;
  motion: "rise" | "fall";
  /** Seconds for one pass, and a negative delay so the sky starts full. */
  duration: number;
  delay: number;
  sway: number;
};

export type TrailPixel = {
  /** Position in the photo's own coordinates, % of its width/height. */
  x: number;
  y: number;
  size: number;
  /** Brightest the pixel gets: full at the disc, fainter further out. */
  opacity: number;
  /** Near the disc some pixels burn hotter: the season's colour mixed toward white. */
  hot: boolean;
  /** One shimmer cycle, the same for every pixel. */
  duration: number;
  /** Negative, so the trail is already lit on first paint; nearer the disc runs ahead. */
  delay: number;
};

/** One shimmer cycle of the trail, and how many pixels it has. */
export const TRAIL_CYCLE = 2.4;
const TRAIL_COUNT = 130;

/** Small LCG — deterministic, so SSR and hydration produce the same sky. */
function rng(seed: number) {
  let s = seed;
  return () => {
    s = (s * 9301 + 49297) % 233280;
    return s / 233280;
  };
}

const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
const r1 = (n: number) => Math.round(n * 10) / 10;

export function weatherFor(season: Season): Particle[] {
  const w = SEASON_LOOK[season].weather;
  const rnd = rng(7);
  return Array.from({ length: w.count }, (_, i) => ({
    x: r1(rnd() * 100),
    size: Math.round(lerp(w.size[0], w.size[1], rnd())),
    color: w.colors[i % w.colors.length],
    opacity: w.opacity,
    motion: w.motion,
    duration: r1(lerp(w.seconds[0], w.seconds[1], rnd())),
    delay: r1(-rnd() * 16),
    sway: r1(lerp(3.5, 6.5, rnd())),
  }));
}

/**
 * The trail as Higgsfield first painted it into the photos (Tobba,
 * 2026-11-29: "stående, men med bevegelse"): a dense band of square pixels
 * from the disc's trailing rim (60 % across, 34.5 % down) out to the upper
 * left (30 %, 22.5 %), thick and hot at the disc, thinning, shrinking and
 * fading toward the tail. Measured off the original 2026-11-28 photos.
 *
 * It is always lit. What moves is a shimmer that runs outward from the disc
 * (each pixel dims and drifts back a few px, then returns; app/globals.css,
 * ddTrail), so it reads as a streak still being shed, not a flash that
 * comes and goes. The same coordinates hold in every photo: one scene,
 * re-dressed per season.
 */
export function trailPixels(): TrailPixel[] {
  const rnd = rng(11);
  return Array.from({ length: TRAIL_COUNT }, () => {
    // More pixels near the disc than out in the tail.
    const t = Math.pow(rnd(), 1.15);
    const spread = lerp(2.4, 0.5, t);
    const big = lerp(4.5, 8.5, rnd());
    const small = lerp(2.5, 4.5, rnd());
    return {
      x: r1(lerp(60, 30, t) + (rnd() - 0.5) * 1.2),
      // A slight sag: the band rises faster near the disc than in the tail.
      y: r1(lerp(34.5, 22.5, Math.pow(t, 0.85)) + (rnd() - 0.5) * 2 * spread),
      size: Math.round(lerp(big, small, t)),
      opacity: Math.round(lerp(1, 0.55, t) * lerp(0.75, 1, rnd()) * 100) / 100,
      hot: t < 0.3 && rnd() < 0.3,
      duration: TRAIL_CYCLE,
      delay: -Math.round((t * 1.6 + rnd() * 0.5) * 100) / 100,
    };
  });
}
