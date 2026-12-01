import { seasonFor } from "@/lib/season";

// lib/seo.ts — shared Open Graph fallback for every page without its own
// real image (disc detail pages are the one exception — they use the
// disc's actual photo). Next.js's Metadata API does NOT deep-merge a page's
// `openGraph` object with the root layout's: a page that defines its own
// openGraph (even just for a page-specific title/description) silently
// drops the layout's images/type along with it. Confirmed in production:
// every page below except the homepage was missing og:image entirely
// (not falling back to anything — genuinely absent), and the homepage
// itself pointed at a leftover /discdrop-logo-clean.svg. Import this into
// every page-level `openGraph` block that doesn't have a real image of its
// own, rather than repeating the literal.
//
// Seasonal: the photo follows the build's season (lib/season.ts), so a link
// shared in January shows the snowy basket. public/og.png is the summer one,
// kept at its old path for anything that cached or hardcoded it.
const OG_SEASON = seasonFor(new Date());

export const BRAND_OG_IMAGE = {
  url: `https://discdrop.net/og-${OG_SEASON}.jpg`,
  width: 1200,
  height: 630,
  alt: "DiscDrop — Sammenlign diskgolfpriser i Norge",
};

export const OG_TYPE_WEBSITE = "website" as const;
