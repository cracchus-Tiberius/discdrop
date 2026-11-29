"use client";

// components/BagLoader.tsx — the wait while the AI builds a bag
// (app/bag/build/page.tsx), typically 5–15 s. The site's own disc and pixel
// trail (the Spor mark, the hero) flies an arc into a basket, the chains
// shake, the disc drops into the tray, and it throws again. A line under the
// heading says what is being picked, so the wait reads as work being done.
//
// Motion is split over nested elements (app/globals.css, "Bag loader"):
// the outer one moves along x at constant speed, the inner one along y with
// ease-out up and ease-in down, which together trace a smooth throw. One
// element with many transform stops reads as choppy — the easing restarts
// at every stop (the 2026-08-17 "hakker" report on the old loader).
// prefers-reduced-motion leaves the disc still in mid-air.

import { useEffect, useState } from "react";

const STEPS = [
  "Plukker distance-drivere …",
  "Finner fairway-drivere …",
  "Velger midrange …",
  "Matcher puttere …",
  "Sjekker beste pris med frakt …",
];

/** Same length as one throw, so the line changes as the disc lands. */
const STEP_MS = 2600;

const TRAIL = [
  { left: -6, top: 9, size: 6, opacity: 0.85, delay: 0 },
  { left: -15, top: 6, size: 5, opacity: 0.65, delay: 0.12 },
  { left: -23, top: 11, size: 4, opacity: 0.5, delay: 0.24 },
  { left: -31, top: 7, size: 4, opacity: 0.38, delay: 0.36 },
  { left: -38, top: 10, size: 3, opacity: 0.25, delay: 0.48 },
];

const CHAIN_X = [232, 240, 248, 256, 264, 272, 280, 288];

export function BagLoader() {
  const [step, setStep] = useState(0);

  useEffect(() => {
    const id = window.setInterval(() => setStep((s) => (s + 1) % STEPS.length), STEP_MS);
    return () => window.clearInterval(id);
  }, []);

  return (
    <div className="flex flex-col items-center gap-6">
      <div className="relative h-[170px] w-[320px] max-w-full" aria-hidden>
        <svg viewBox="0 0 320 170" className="absolute inset-0 h-full w-full" fill="none">
          <ellipse cx="260" cy="164" rx="44" ry="4" fill="var(--color-dd-line)" />
          {/* Pole */}
          <line x1="260" y1="40" x2="260" y2="163" stroke="var(--color-dd-ink-2)" strokeWidth="4" strokeLinecap="round" />
          {/* Chains, hanging from the band to a ring above the tray */}
          <g className="dd-bagloader-chains" stroke="var(--color-dd-muted)" strokeWidth="1.6" strokeLinecap="round">
            {CHAIN_X.map((x) => (
              <path key={x} d={`M${x} 44 Q${(x + 260) / 2} 80 260 104`} />
            ))}
          </g>
          {/* Band */}
          <rect x="224" y="33" width="72" height="11" rx="3" fill="var(--color-dd-flame)" />
        </svg>

        {/* The disc: x on the outer element, y (and fade) on the inner. */}
        <div className="dd-bagloader-x absolute left-[8px] top-[104px]">
          <div className="dd-bagloader-y relative">
            {TRAIL.map((p, i) => (
              <span
                key={i}
                className="dd-bagloader-px absolute bg-dd-flame"
                style={{
                  left: p.left,
                  top: p.top,
                  width: p.size,
                  height: p.size,
                  opacity: p.opacity,
                  animationDelay: `${p.delay}s`,
                }}
              />
            ))}
            <svg width="40" height="22" viewBox="0 0 40 22" className="-rotate-6">
              <ellipse cx="20" cy="12" rx="19" ry="8" fill="var(--color-dd-ink)" opacity="0.18" />
              <ellipse cx="20" cy="11" rx="18" ry="7.5" fill="var(--color-dd-flame)" />
              <ellipse cx="20" cy="9.5" rx="10" ry="3" fill="#FFFFFF" opacity="0.35" />
            </svg>
          </div>
        </div>
        {/* The middle chains and the tray again, in front of the disc, so it
            lands in the chains and drops into the tray rather than over them. */}
        <svg viewBox="0 0 320 170" className="pointer-events-none absolute inset-0 h-full w-full" fill="none">
          <g className="dd-bagloader-chains" stroke="var(--color-dd-muted)" strokeWidth="1.6" strokeLinecap="round">
            {CHAIN_X.filter((x) => x >= 248 && x <= 272).map((x) => (
              <path key={x} d={`M${x} 44 Q${(x + 260) / 2} 80 260 104`} />
            ))}
          </g>
          {/* Tray, in front too: the disc drops into it */}
          <path
            d="M222 113 H298 L289 138 H231 Z"
            fill="var(--color-dd-dune)"
            stroke="var(--color-dd-ink-2)"
            strokeWidth="2.5"
            strokeLinejoin="round"
          />
          <g stroke="var(--color-dd-ink-2)" strokeWidth="1.5">
            {[236, 248, 260, 272, 284].map((x) => (
              <line key={x} x1={x} y1="114" x2={x - (x - 260) * 0.12} y2="137" />
            ))}
          </g>
        </svg>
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
