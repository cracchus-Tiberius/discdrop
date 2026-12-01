// lib/season.ts — which season the site dresses in. Decided by the build's
// date, not the visitor's clock: the site is a static export rebuilt by the
// daily scrape, so the hero photo, og:image and pikselvær all turn over on
// the first build of the month the season starts in, and every visitor that
// day sees the same page. Meteorological seasons, as Norway counts them,
// plus "jul": from 10 December to 6 January (Tobba, 2026-11-29) the winter
// photo is swapped for the same hilltop on a Christmas evening, then winter
// resumes until March.

export type Season = "vinter" | "jul" | "var" | "sommer" | "host";

export const SEASONS: readonly Season[] = ["vinter", "jul", "var", "sommer", "host"];

export const SEASON_LABEL: Record<Season, string> = {
  vinter: "Vinter",
  jul: "Jul",
  var: "Vår",
  sommer: "Sommer",
  host: "Høst",
};

/** 10 December to 6 January, both days included. */
function isJul(date: Date): boolean {
  const m = date.getUTCMonth();
  const d = date.getUTCDate();
  return (m === 11 && d >= 10) || (m === 0 && d <= 6);
}

/** Dec–Feb vinter (jul inside it), Mar–May vår, Jun–Aug sommer, Sep–Nov høst. */
export function seasonFor(date: Date): Season {
  const m = date.getUTCMonth(); // 0 = January
  if (isJul(date)) return "jul";
  if (m === 11 || m <= 1) return "vinter";
  if (m <= 4) return "var";
  if (m <= 7) return "sommer";
  return "host";
}

/** Text on the hero photo: dark everywhere except on the winter and Christmas evening skies. */
export const SEASON_TEXT_TONE: Record<Season, "light" | "dark"> = {
  vinter: "light",
  jul: "light",
  var: "dark",
  sommer: "dark",
  host: "dark",
};

/** Widths the hero photo is published at (public/images/hero/). */
export const HERO_WIDTHS = [768, 1280, 1920, 2688] as const;

export function heroSrcSet(season: Season): string {
  return HERO_WIDTHS.map((w) => `/images/hero/kolle-${season}-${w}.webp ${w}w`).join(", ");
}

export function heroSrc(season: Season): string {
  return `/images/hero/kolle-${season}-1280.webp`;
}
