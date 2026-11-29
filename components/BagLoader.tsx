"use client";

// components/BagLoader.tsx — the wait while the AI builds a bag
// (app/bag/build/page.tsx), typically 5–15 s. A photo of an empty disc golf
// bag in a Norwegian forest fills up, a few discs at a time, while the line
// under the heading says what is being picked (Tobba, 2026-11-29: the drawn
// disc-into-basket loop before this one "var skikkelig dårlig").
//
// Five frames of one scene (public/images/bag-loader/fill-0…4.webp), made in
// Higgsfield as a chain of edits so each keeps the previous one's discs and
// framing: empty, 2, 5, 9, full with putters on top. fill-0 sits underneath;
// 1–4 fade in over it one after another and stay, then all four fade out
// together and the bag is empty again (app/globals.css, "Bag loader").
// Plain discs, no logos, no brand on the bag. prefers-reduced-motion shows
// the full bag, still.

import { useEffect, useState } from "react";

const STEPS = [
  "Plukker distance-drivere …",
  "Finner fairway-drivere …",
  "Velger midrange …",
  "Matcher puttere …",
  "Sjekker beste pris med frakt …",
];

/** One step per frame: the 10 s cycle in globals.css has five 2 s beats. */
const STEP_MS = 2000;

export const BAG_LOADER_FRAMES = [0, 1, 2, 3, 4].map((i) => `/images/bag-loader/fill-${i}.webp`);

export function BagLoader() {
  const [step, setStep] = useState(0);

  useEffect(() => {
    const id = window.setInterval(() => setStep((s) => (s + 1) % STEPS.length), STEP_MS);
    return () => window.clearInterval(id);
  }, []);

  return (
    <div className="flex w-full flex-col items-center gap-6 px-4">
      <div
        className="relative aspect-[3/4] w-full max-w-[340px] overflow-hidden rounded-3xl bg-dd-dune shadow-[0_18px_40px_rgba(35,28,22,0.18)]"
        aria-hidden
      >
        <div className="dd-bagfill-zoom absolute inset-0">
          {BAG_LOADER_FRAMES.map((src, i) => (
            // eslint-disable-next-line @next/next/no-img-element
            <img
              key={src}
              src={src}
              alt=""
              decoding="async"
              className={`absolute inset-0 h-full w-full object-cover ${i > 0 ? `dd-bagfill dd-bagfill-${i}` : ""}`}
            />
          ))}
        </div>
      </div>

      <div className="flex flex-col items-center gap-2 text-center">
        <p className="font-display text-3xl font-bold tracking-[-0.04em] text-dd-ink">Bygger bagen din …</p>
        <p key={step} className="dd-bagloader-step text-sm text-dd-muted" aria-live="polite">
          {STEPS[step]}
        </p>
      </div>
    </div>
  );
}
