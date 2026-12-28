import type { MetadataRoute } from "next";
import { discs } from "@/data/discs.js";
import { SLUG_TO_BRAND } from "@/app/brand/[slug]/page";
import { getWeekIndex } from "@/lib/new-in-stores";
import { discsForSlug } from "@/lib/brands";
import { scrapedLastUpdated } from "@/lib/disc-utils";
import pageDates from "@/data/page-dates.json";

export const dynamic = "force-static";

// <lastmod> must be true or absent: Google ignores it site-wide once it learns
// the dates are unreliable. Disc dates come from scripts/build-page-dates.js;
// a page we have no real date for simply gets none. Never use new Date() here.
const DISC_DATES = pageDates as Record<string, { date: string } | undefined>;

function latest(dates: (string | undefined)[]): string | undefined {
  return dates.filter((d): d is string => Boolean(d)).sort().at(-1);
}

export default function sitemap(): MetadataRoute.Sitemap {
  // IMPORTANT: All URLs must end with "/" because next.config.ts sets
  // trailingSlash: true. Mismatched URLs cause 308 redirects, which Google
  // flags as "Page with redirect — not indexed" in Search Console.
  const base = "https://discdrop.net";

  // The day of the last scrape: when the price-driven listing pages last changed.
  const scrapedOn = scrapedLastUpdated?.slice(0, 10);

  const discEntries: MetadataRoute.Sitemap = discs.map((d) => ({
    url: `${base}/disc/${d.id}/`,
    lastModified: DISC_DATES[d.id]?.date,
    changeFrequency: "daily",
    priority: 0.8,
  }));

  // 21 real, statically-generated pages that were entirely missing from
  // the sitemap — confirmed live via curl against /sitemap.xml (16.08.2026,
  // investigating the GSC indexed-pages drop). They're reachable via
  // on-site navigation, so Google could still find them by crawling links,
  // but an explicit sitemap entry is the more reliable discovery signal.
  const brandEntries: MetadataRoute.Sitemap = Object.keys(SLUG_TO_BRAND).map((slug) => ({
    url: `${base}/brand/${slug}/`,
    lastModified: latest(discsForSlug(slug).map((d) => DISC_DATES[d.id]?.date)),
    changeFrequency: "weekly",
    priority: 0.7,
  }));

  // A frozen week's file is immutable once written (see CLAUDE.md's
  // "Hard-earned rules") — "never" is the accurate changeFrequency, not a
  // guess. The live current week still updates daily.
  const nyttWeekEntries: MetadataRoute.Sitemap = getWeekIndex().map((w) => ({
    url: `${base}/nytt/${w.slug}/`,
    lastModified: w.frozen ? w.endDate : scrapedOn,
    changeFrequency: w.frozen ? "never" : "daily",
    priority: 0.6,
  }));

  return [
    {
      url: `${base}/`,
      lastModified: scrapedOn,
      changeFrequency: "daily",
      priority: 1.0,
    },
    {
      url: `${base}/browse/`,
      lastModified: scrapedOn,
      changeFrequency: "daily",
      priority: 0.9,
    },
    {
      url: `${base}/prisfall/`,
      lastModified: scrapedOn,
      changeFrequency: "daily",
      priority: 0.9,
    },
    {
      url: `${base}/nytt/`,
      lastModified: scrapedOn,
      changeFrequency: "daily",
      priority: 0.9,
    },
    {
      url: `${base}/bag/build/`,
      changeFrequency: "monthly",
      priority: 0.6,
    },
    {
      url: `${base}/butikker/`,
      changeFrequency: "monthly",
      priority: 0.5,
    },
    {
      url: `${base}/kontakt/`,
      changeFrequency: "yearly",
      priority: 0.3,
    },
    {
      url: `${base}/personvern/`,
      changeFrequency: "yearly",
      priority: 0.3,
    },
    ...brandEntries,
    ...nyttWeekEntries,
    ...discEntries,
  ];
}
