export type BadgeStyle = { bg: string; text: string; label: string };

// Single source of truth for disc tag badges — keeps every page's "HOT"/"NY DROP"/etc.
// sticker the same color instead of each page inventing its own palette. Colors are
// drawn from the 1b Pop token set (globals.css): lime accent, ink, alert, muted-bg.
export const BADGE_STYLES: Record<string, BadgeStyle> = {
  hot: { bg: "#F26A1B", text: "#FFFFFF", label: "HOT" },
  new: { bg: "#F26A1B", text: "#231C16", label: "NY DROP" },
  "new-drop": { bg: "#F26A1B", text: "#231C16", label: "NY DROP" },
  limited: { bg: "#F26A1B", text: "#FFFFFF", label: "BEGRENSET" },
  "tour-series": { bg: "#231C16", text: "#F26A1B", label: "TOUR SERIES" },
  "first-run": { bg: "#231C16", text: "#F26A1B", label: "FIRST RUN" },
  "sold-out": { bg: "#88888D", text: "#FFFFFF", label: "UTSOLGT" },
  upcoming: { bg: "#F1E2CF", text: "#231C16", label: "KOMMENDE" },
  // "Nytt i butikk" feature (data/new-in-stores/, lib/new-in-stores.ts).
  // new-disc reuses the lime "new-drop" look (it IS a new-drop, just a
  // stronger claim — first time this mold has ever been seen); new-edition
  // gets the brand's primary green (CLAUDE.md's #0F7A5C) instead of lime, so
  // it doesn't visually compete with an actual new-disc card sitting next
  // to it in the same grid. new-at-store has no badge — it never gets an
  // individual card, only a compact per-store grouped list.
  "new-disc": { bg: "#F26A1B", text: "#231C16", label: "NY DISK" },
  "new-edition": { bg: "#0F7A5C", text: "#FFFFFF", label: "NY UTGAVE" },
};
