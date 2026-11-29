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
  /** One cycle of the trail, the same for every pixel. */
  duration: number;
  /** When in the cycle this pixel lights: the disc end first, the tail last. */
  delay: number;
};

/** Seconds for one pass of the trail, and the stagger between pixels. */
export const TRAIL_CYCLE = 2.6;
const TRAIL_STEP = 0.07;
const TRAIL_COUNT = 14;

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
    sway: r1(lerp(3, 6, rnd())),
  }));
}

/**
 * Fourteen pixels from the disc's trailing rim in the photo (59 % across,
 * 35.5 % down) out to the upper left, shrinking and fading as they go. They
 * light one after another from the disc outwards and drift off as they fade,
 * so the trail reads as shed by a disc in flight (app/globals.css,
 * ddTrail). The same coordinates hold in every photo — it is one scene,
 * re-dressed per season.
 */
export function trailPixels(): TrailPixel[] {
  const rnd = rng(11);
  return Array.from({ length: TRAIL_COUNT }, (_, i) => {
    const t = i / (TRAIL_COUNT - 1);
    return {
      x: r1(lerp(59, 34, t)),
      y: r1(lerp(35.5, 25, t) + (rnd() - 0.5) * 2.4),
      size: Math.round(lerp(12, 4, t)),
      opacity: Math.round(lerp(1, 0.45, t) * 100) / 100,
      duration: TRAIL_CYCLE,
      delay: Math.round(i * TRAIL_STEP * 100) / 100,
    };
  });
}
