"use client";

import Link from "next/link";
import { useState, type CSSProperties } from "react";
import { SearchInput } from "@/components/SearchInput";
import { SiteHeader } from "@/components/SiteHeader";
import { CheckedAtLabel } from "@/components/CheckedAtLabel";
import { discs } from "@/data/discs.js";
import { scrapedLastUpdated } from "@/lib/disc-utils";
import { SEASON_TEXT_TONE, heroSrc, heroSrcSet, type Season } from "@/lib/season";
import { SEASON_LOOK, trailPixels, weatherFor } from "@/lib/pikselvaer";
import { storesLabel } from "@/lib/pluralize";

const TYPE_LINKS = [
  { type: "putter", label: "Putter" },
  { type: "midrange", label: "Midrange" },
  { type: "fairway", label: "Fairway" },
  { type: "distance", label: "Driver" },
];

const TRAIL = trailPixels();
const r2 = (n: number) => Math.round(n * 100) / 100;

/**
 * The homepage's top: one photo of the same hilltop basket dressed for the
 * season, a slow Ken Burns, a pixel trail pulsing off the disc, and
 * the season's weather drifting across. Everything animated is CSS
 * (app/globals.css, "Seasonal hero"); prefers-reduced-motion stops it all.
 *
 * `season` comes from the server component (app/page.tsx) on purpose: it is
 * decided by the build date, and computing it here would re-decide it from
 * the visitor's clock during hydration.
 */
export function SeasonHero({ season, storeCount }: { season: Season; storeCount: number }) {
  const [query, setQuery] = useState("");
  const look = SEASON_LOOK[season];
  const weather = weatherFor(season);
  const onDarkSky = SEASON_TEXT_TONE[season] === "light";

  // The photo frames the search, it is not the page: a bit under a phone
  // screen, about two thirds of a laptop's, never taller than 680 px.
  return (
    <section className="relative h-[540px] bg-dd-dune-deep md:h-[clamp(480px,64vh,680px)]">
      <div className="dd-hero-media absolute inset-0 overflow-hidden">
        <div className="dd-cover dd-kenburns">
          {/* Plain <img>: static export, and the photo is pre-sized to four
              widths in public/images/hero/. sizes under-reports the phone
              width on purpose — the cropped layer is ~1070 css px wide on a
              phone, and at 3x that would fetch the 2688 file (~450 kB);
              640 lands on 1280/1920 instead, sharp enough under the zoom. */}
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={heroSrc(season)}
            srcSet={heroSrcSet(season)}
            sizes="(max-width: 767px) 640px, 100vw"
            alt={look.alt}
            fetchPriority="high"
            decoding="async"
            className="absolute inset-0 h-full w-full object-cover"
          />
          {/* The hot streak right behind the disc's rim, under the pixels. */}
          <span
            aria-hidden
            className="dd-trail-glow absolute"
            style={{
              left: "47%",
              top: "31.5%",
              width: "14%",
              height: "5.5%",
              background: `radial-gradient(ellipse at 85% 55%, color-mix(in srgb, ${look.trail} 55%, white) 0%, ${look.trail} 30%, transparent 72%)`,
            }}
          />
          {TRAIL.map((p, i) => {
            const color = p.hot ? `color-mix(in srgb, ${look.trail} 45%, white)` : look.trail;
            return (
              <span
                key={i}
                aria-hidden
                className="dd-trail absolute"
                style={
                  {
                    left: `${p.x}%`,
                    top: `${p.y}%`,
                    // Grows with the photo on wide screens (0.07 % of its width
                    // per px of size), never below the px size on a phone.
                    width: `max(${p.size}px, ${r2(p.size * 0.07)}%)`,
                    aspectRatio: "1",
                    background: color,
                    boxShadow: `0 0 ${Math.round(p.size * 0.6)}px ${look.trail}`,
                    "--dd-o": p.opacity,
                    "--dd-d": `${p.duration}s`,
                    "--dd-delay": `${p.delay}s`,
                  } as CSSProperties
                }
              />
            );
          })}
        </div>

        <div className="dd-weather absolute inset-0" aria-hidden>
          {weather.map((p, i) => (
            <span
              key={i}
              className="dd-weather-col"
              style={
                {
                  left: `${p.x}%`,
                  "--dd-motion": p.motion === "fall" ? "ddFall" : "ddRise",
                  "--dd-d": `${p.duration}s`,
                  "--dd-delay": `${p.delay}s`,
                  "--dd-sway": `${p.sway}s`,
                } as CSSProperties
              }
            >
              <span style={{ width: p.size, height: p.size, background: p.color, opacity: p.opacity }} />
            </span>
          ))}
        </div>

        {/* Phones only: the text sits low, over trees and rock, so the bottom
            of the photo is washed toward the text's opposite tone. */}
        <div
          aria-hidden
          className="absolute inset-x-0 bottom-0 h-[62%] md:hidden"
          style={{
            background: onDarkSky
              ? "linear-gradient(to top, rgba(18,22,44,0.55), rgba(18,22,44,0.3) 55%, transparent)"
              : "linear-gradient(to top, rgba(255,250,243,0.6), rgba(255,250,243,0.35) 55%, transparent)",
          }}
        />
      </div>

      <SiteHeader overPhoto />

      {/* Left edge = the logo glyph's (header px-8 + pill padding 14px), so
          text, search and logo share one line on wide screens. */}
      {/* On a phone the text stacks at the bottom, over the search: the crop
          puts the disc right where a top-aligned headline would be. */}
      {/* z-20, not z-10: the search's suggestion list opens downward over
          the price ticker below the hero, whose "Prisfall" label is z-10 and
          comes later in the page, so at an equal z it painted over the list.
          Still under the header (z-30). */}
      <div className="relative z-20 flex h-full flex-col justify-end px-4 pb-5 pt-[84px] md:justify-center md:pb-10 md:pl-[46px] md:pr-8 md:pt-24">
        <div className={`flex flex-col gap-2 md:max-w-[min(46%,820px)] md:gap-3.5 ${onDarkSky ? "hero-text-on-dark" : "hero-text-on-light"}`}>
          <p className="label-caps md:text-sm">
            Priser fra {storeCount} {storesLabel(storeCount)}
            {scrapedLastUpdated && (
              <>
                {" · "}
                oppdatert <CheckedAtLabel iso={scrapedLastUpdated} />
              </>
            )}
          </p>
          <h1 className="font-display max-w-[250px] text-[46px] font-bold leading-[0.95] tracking-[-0.045em] md:max-w-none md:text-[clamp(56px,5.4vw,112px)] md:leading-[0.92] md:tracking-[-0.05em]">
            <span className="block">Riktig disk.</span>
            <span className="block">Riktig pris.</span>
          </h1>
        </div>

        <div className="mt-4 flex flex-col gap-2.5 md:mt-8 md:w-[clamp(480px,40vw,700px)]">
          <SearchInput
            value={query}
            onChange={setQuery}
            placeholder={`Søk blant ${discs.length} disker`}
            inputId="hero-search-input"
            variant="soft"
            submitOnEnter
          />
          <div className="flex gap-2 overflow-x-auto [scrollbar-width:none]">
            {TYPE_LINKS.map((t) => (
              <Link
                key={t.type}
                href={`/browse?type=${t.type}`}
                className="glass font-body flex h-9 shrink-0 items-center rounded-full px-3.5 text-sm font-semibold"
              >
                {t.label}
              </Link>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}
