"use client";

// The disc page's shared pieces: the per-store dedupe, the flight path
// chart and the price-alert form. The page itself is DiscBuy.tsx.
import { useState } from "react";
import { type RichStoreEntry } from "@/lib/disc-utils";
import { PriceThresholdInput, validatePriceThreshold } from "@/components/PriceThresholdInput";

/**
 * One row per store, preferring an in-stock listing and then the cheaper one.
 * Applied WITHIN a plastic, never across them — collapsing across plastics is
 * what let a store's DX listing stand in for its Star listing.
 */
export function dedupeByStore(entries: RichStoreEntry[]): RichStoreEntry[] {
  const byStore = new Map<string, RichStoreEntry>();
  for (const e of entries) {
    const existing = byStore.get(e.storeKey);
    if (!existing) {
      byStore.set(e.storeKey, e);
    } else if (e.inStock && !existing.inStock) {
      byStore.set(e.storeKey, e);
    } else if (e.inStock === existing.inStock && e.price < existing.price) {
      byStore.set(e.storeKey, e);
    }
  }
  return [...byStore.values()];
}

type FlightNumbers = { speed: number; glide: number; turn: number; fade: number };

// ── Flight Path SVG (inline, no section wrapper) ─────────────────────────────

export function FlightPathSVG({ flight }: { flight: FlightNumbers }) {
  const [isForehand, setIsForehand] = useState(false);

  const W = 340, H = 440;
  const padL = 52, padR = 12, padT = 28, padB = 20;
  const chartW = W - padL - padR;
  const chartH = 300;
  const cx = padL + chartW / 2;
  const baseY = padT + chartH;
  const scale = 2.0;
  const dir = isForehand ? -1 : 1;

  const baseM = 25 + flight.speed * 6 + flight.glide * 8;

  const arms = [
    { id: "slow",   label: "Sakte",   sub: "< 60 km/h",  color: "#4CAF82", distF: 0.78, turnF: 0.15, fadeF: 0.75 },
    { id: "medium", label: "Medium",  sub: "60–80 km/h", color: "#E8A838", distF: 0.92, turnF: 0.60, fadeF: 0.90 },
    { id: "fast",   label: "Rask",    sub: "80+ km/h",   color: "#E8704A", distF: 1.00, turnF: 1.00, fadeF: 1.00 },
  ] as const;

  function calcCurve(arm: (typeof arms)[number]) {
    const distM = Math.min(baseM * arm.distF, 150);
    const turnM  = dir * (-flight.turn * 7 * arm.turnF);
    const fadeM  = dir * (-flight.fade * 5 * arm.fadeF);
    const endLat = turnM + fadeM;
    const peakTurn = turnM * 1.5;
    const p0x = cx, p0y = baseY;
    const p1x = cx, p1y = baseY - distM * scale * 0.35;
    const p2x = cx + peakTurn * scale, p2y = baseY - distM * scale * 0.65;
    const p3x = cx + endLat * scale,   p3y = baseY - distM * scale;
    return { d: `M ${p0x} ${p0y} C ${p1x} ${p1y} ${p2x} ${p2y} ${p3x} ${p3y}`, endX: p3x, endY: p3y };
  }

  const yTicks = [50, 100, 150];
  const xTicks = [-60, -40, -20, 0, 20, 40, 60];
  const legendY = baseY + padB + 22;
  const legendItemW = chartW / 3;

  // Corner labels flip with throw direction
  const leftLabel  = isForehand ? "← Turn" : "← Fade";
  const rightLabel = isForehand ? "Fade →" : "Turn →";

  return (
    <div className="flex flex-col items-center gap-2">
      {/* Toggle */}
      <div className="flex rounded-full bg-[#F1EFE6] p-0.5 text-xs font-bold">
        <button
          type="button"
          onClick={() => setIsForehand(false)}
          className={`rounded-full px-3 py-1 transition-colors ${!isForehand ? "bg-[#101C14] text-[#B8E04A]" : "text-[#101C1499] hover:text-[#101C14]"}`}
        >
          BH
        </button>
        <button
          type="button"
          onClick={() => setIsForehand(true)}
          className={`rounded-full px-3 py-1 transition-colors ${isForehand ? "bg-[#101C14] text-[#B8E04A]" : "text-[#101C1499] hover:text-[#101C14]"}`}
        >
          FH
        </button>
      </div>

      <svg viewBox={`0 0 ${W} ${H}`} style={{ maxWidth: 340, width: "100%" }} aria-label="Disc flight path chart">
        <rect width={W} height={H} fill="#FFFDF6" rx="12" stroke="#101C14" strokeWidth="2" />
        <rect x={padL} y={padT} width={chartW} height={chartH} fill="white" rx="6" stroke="#101C14" strokeWidth="1.5" />
        {yTicks.map((m) => {
          const y = baseY - m * scale;
          return (
            <g key={`y-${m}`}>
              <line x1={padL} y1={y} x2={padL + chartW} y2={y} stroke="#101C14" strokeWidth="0.5" strokeOpacity="0.15" />
              <text x={padL - 5} y={y + 4} textAnchor="end" fontSize="9" fill="#101C14" fontFamily="system-ui,sans-serif" opacity="0.6">{m}m</text>
            </g>
          );
        })}
        <text x={padL - 5} y={baseY + 4} textAnchor="end" fontSize="9" fill="#101C14" fontFamily="system-ui,sans-serif" opacity="0.6">0m</text>
        {xTicks.map((m) => {
          const x = cx + m * scale;
          const isCenter = m === 0;
          return (
            <g key={`x-${m}`}>
              <line x1={x} y1={padT} x2={x} y2={baseY} stroke="#101C14"
                strokeWidth={isCenter ? 1.0 : 0.5} strokeOpacity={isCenter ? 0.3 : 0.1}
                strokeDasharray={isCenter ? undefined : "3 3"} />
            </g>
          );
        })}
        <text x={padL + 5} y={padT + 15} fontSize="8" fill="#101C14" fontFamily="system-ui,sans-serif" opacity="0.5">{leftLabel}</text>
        <text x={padL + chartW - 5} y={padT + 15} fontSize="8" fill="#101C14" fontFamily="system-ui,sans-serif" opacity="0.5" textAnchor="end">{rightLabel}</text>
        {arms.map((arm) => {
          const { d, endX, endY } = calcCurve(arm);
          return (
            <g key={arm.id}>
              <path d={d} fill="none" stroke={arm.color} strokeWidth="2.5" strokeLinecap="round" />
              <circle cx={endX} cy={endY} r="3.5" fill={arm.color} />
            </g>
          );
        })}
        <circle cx={cx} cy={baseY} r="5" fill="#101C14" opacity="0.15" />
        <circle cx={cx} cy={baseY} r="3" fill="#101C14" />
        <circle cx={cx} cy={baseY} r="1.5" fill="#FFFDF6" />
        {arms.map((arm, i) => {
          const lx = padL + i * legendItemW + 6;
          const ly = legendY;
          return (
            <g key={`legend-${arm.id}`}>
              <line x1={lx} y1={ly + 5} x2={lx + 18} y2={ly + 5} stroke={arm.color} strokeWidth="2.5" strokeLinecap="round" />
              <circle cx={lx + 18} cy={ly + 5} r="3" fill={arm.color} />
              <text x={lx + 25} y={ly + 9} fontSize="9" fill="#101C14" fontFamily="system-ui,sans-serif" fontWeight="700">{arm.label}</text>
              <text x={lx + 25} y={ly + 21} fontSize="8" fill="#101C1499" fontFamily="system-ui,sans-serif">{arm.sub}</text>
            </g>
          );
        })}
      </svg>
    </div>
  );
}

// ── Variant Price Section ────────────────────────────────────────────────────


// ── Brand logo helpers ───────────────────────────────────────────────────────

// Brand slugs come from lib/brands.ts. This file used to keep its own map
// with a `?? brand.toLowerCase().replace(/\s+/g, "-")` fallback, which meant
// an unmapped brand produced a link to a /brand/ page that was never built —
// 32 disc pages pointing at 404s, silently, because a fallback that guesses
// never looks broken.



// ── Disc Hero Section ────────────────────────────────────────────────────────

export const TYPE_LABELS_CLIENT: Record<string, string> = {
  distance: "Distance Driver",
  fairway: "Fairway Driver",
  midrange: "Midrange",
  putter: "Putter",
};

export type DiscInfo = {
  name: string;
  brand: string;
  type: string;
  player?: string;
  tags: string[];
  flight: { speed: number; glide: number; turn: number; fade: number };
  image: string;
};

export function PriceAlertSignup({ discId, discName, inline }: { discId: string; discName: string; inline?: boolean }) {
  const [email, setEmail] = useState("");
  const [targetPrice, setTargetPrice] = useState("");
  const [consent, setConsent] = useState(false);
  const [submitted, setSubmitted] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!email || !consent || validatePriceThreshold(targetPrice)) return;
    setLoading(true);
    setError(null);
    try {
      const res = await fetch("/api/alerts", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          discId,
          email,
          targetPrice: targetPrice ? Number(targetPrice) : 0,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error ?? "Noe gikk galt. Prøv igjen.");
      } else {
        setSubmitted(true);
      }
    } catch {
      setError("Noe gikk galt. Prøv igjen.");
    } finally {
      setLoading(false);
    }
  }

  const card = (
    <div className="rounded-2xl border-2 border-[#101C14] bg-[#101C14] px-6 py-5 shadow-[4px_4px_0_#B8E04A]">
          {submitted ? (
            <div className="flex items-center gap-4">
              <span className="text-3xl text-[#B8E04A]">✓</span>
              <div>
                <p className="font-extrabold text-[#FFFDF6]">Varsel opprettet!</p>
                <p className="text-sm text-[#FFFDF6]/70">
                  {targetPrice
                    ? `Vi sender deg en e-post når ${discName} går under ønsket pris.`
                    : `Vi sender deg en e-post så snart ${discName} er tilgjengelig i en butikk.`}
                </p>
              </div>
            </div>
          ) : (
            <>
              <h2 className="mb-1 text-xl font-extrabold text-[#FFFDF6]">Bli varslet</h2>
              <p className="mb-4 text-xs text-[#FFFDF6]/60">
                La prisfeltet stå tomt for å bli varslet så snart disken er tilgjengelig, uansett pris.
              </p>
              <form onSubmit={handleSubmit}>
                <div className="flex flex-wrap items-start gap-3 md:flex-nowrap">
                  <div className="min-w-0 flex-1">
                    <label htmlFor="alert-email" className="mb-1 block text-xs font-semibold text-[#FFFDF6]/70">
                      E-post
                    </label>
                    <input
                      id="alert-email"
                      type="email"
                      required
                      placeholder="din@epost.no"
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      className="min-h-[44px] w-full rounded-xl border border-white/10 bg-white/10 px-4 py-3 text-sm text-[#FFFDF6] placeholder:text-[#FFFDF6]/50 outline-none focus:border-[#B8E04A]/60"
                    />
                  </div>
                  <PriceThresholdInput value={targetPrice} onChange={setTargetPrice} variant="dark" className="w-48 shrink-0" />
                  <button
                    type="submit"
                    disabled={!consent || loading || validatePriceThreshold(targetPrice) != null}
                    className="dd-cta mt-[21px] whitespace-nowrap px-5 py-3 text-sm disabled:cursor-not-allowed disabled:opacity-40"
                  >
                    {loading ? "Lagrer…" : "Varsle meg"}
                  </button>
                </div>
                {error && <p className="mt-2 text-xs text-red-400">{error}</p>}
                <label className="mt-3 flex cursor-pointer items-start gap-2.5">
                  <input
                    type="checkbox"
                    required
                    checked={consent}
                    onChange={(e) => setConsent(e.target.checked)}
                    className="mt-0.5 h-4 w-4 shrink-0 accent-[#B8E04A]"
                  />
                  <span className="text-xs leading-relaxed text-[#FFFDF6]/70">
                    Jeg godtar at discdrop lagrer e-postadressen min for å sende prisvarsler. Se vår{" "}
                    <a href="/personvern" className="underline underline-offset-2 transition-colors hover:text-[#B8E04A]">
                      personvernserklæring
                    </a>
                    .
                  </span>
                </label>
              </form>
            </>
          )}
        </div>
  );

  if (inline) return card;

  return (
    <section className="w-full bg-[#FFFDF6] px-4 py-8 sm:px-8">
      <div className="mx-auto max-w-5xl">
        {card}
      </div>
    </section>
  );
}
