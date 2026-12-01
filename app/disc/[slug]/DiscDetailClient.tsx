"use client";

// The disc page's shared pieces: the per-store dedupe, the flight path
// chart and the price-alert form. The page itself is DiscBuy.tsx.
import { useState } from "react";
import { type RichStoreEntry } from "@/lib/disc-utils";
import { PriceThresholdInput, validatePriceThreshold } from "@/components/PriceThresholdInput";
import { ARMS, flightFor, type Arm, type FlightNumbers } from "@/lib/flight-path";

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

// ── Flight Path SVG (inline, no section wrapper) ─────────────────────────────
// The physics is lib/flight-path.ts; this only draws it. Each arm's path is a
// cubic: straight off the tee, out to its widest turn at ~65 % of the flight,
// then the fade back across to where it lands.

export function FlightPathSVG({ flight }: { flight: FlightNumbers }) {
  const [isForehand, setIsForehand] = useState(false);

  const W = 340, H = 400;
  const padL = 40, padR = 12, padT = 14, padB = 20;
  const chartW = W - padL - padR;
  const chartH = 310;
  const cx = padL + chartW / 2;
  const baseY = padT + chartH;
  const scale = chartH / 150; // 150 m fills the chart
  const dir = isForehand ? -1 : 1;

  function curve(arm: Arm) {
    const { distM, turnM, fadeM } = flightFor(flight, arm);
    const t = dir * turnM;
    const end = dir * (turnM + fadeM);
    const p1y = baseY - distM * scale * 0.35;
    const p2x = cx + t * 1.5 * scale, p2y = baseY - distM * scale * 0.65;
    const p3x = cx + end * scale, p3y = baseY - distM * scale;
    return { d: `M ${cx} ${baseY} C ${cx} ${p1y} ${p2x} ${p2y} ${p3x} ${p3y}`, endX: p3x, endY: p3y };
  }

  const yTicks = [50, 100, 150];
  const xTicks = [-60, -40, -20, 0, 20, 40, 60];
  const legendY = baseY + padB + 14;
  const legendItemW = chartW / 3;

  // Corner labels flip with throw direction
  const leftLabel = isForehand ? "← Turn" : "← Fade";
  const rightLabel = isForehand ? "Fade →" : "Turn →";

  return (
    <div className="flex flex-col items-center gap-2">
      {/* Toggle */}
      <div className="flex rounded-full bg-dd-dune p-0.5 text-xs font-bold">
        <button
          type="button"
          onClick={() => setIsForehand(false)}
          aria-pressed={!isForehand}
          className={`rounded-full px-3 py-1 transition-colors ${!isForehand ? "bg-dd-ink text-dd-paper" : "text-dd-muted hover:text-dd-ink"}`}
        >
          Backhand
        </button>
        <button
          type="button"
          onClick={() => setIsForehand(true)}
          aria-pressed={isForehand}
          className={`rounded-full px-3 py-1 transition-colors ${isForehand ? "bg-dd-ink text-dd-paper" : "text-dd-muted hover:text-dd-ink"}`}
        >
          Forehand
        </button>
      </div>

      <svg
        viewBox={`0 0 ${W} ${H}`}
        style={{ maxWidth: 340, width: "100%", fontFamily: "inherit" }}
        role="img"
        aria-label={`Flybane for høyrehendt ${isForehand ? "forehand" : "backhand"} med sakte, medium og rask arm`}
      >
        <rect x={padL} y={padT} width={chartW} height={chartH} fill="#F6EDE2" rx="10" />
        {yTicks.map((m) => {
          const y = baseY - m * scale;
          return (
            <g key={`y-${m}`}>
              <line x1={padL} y1={y} x2={padL + chartW} y2={y} stroke="#D9C7B2" strokeWidth="0.75" />
              <text x={padL - 6} y={y + 4} textAnchor="end" fontSize="10" fill="#6E625A">{m} m</text>
            </g>
          );
        })}
        {xTicks.map((m) => {
          const x = cx + m * scale;
          const isCenter = m === 0;
          return (
            <line
              key={`x-${m}`}
              x1={x} y1={padT} x2={x} y2={baseY}
              stroke="#D9C7B2"
              strokeWidth={isCenter ? 1.25 : 0.75}
              strokeDasharray={isCenter ? undefined : "3 4"}
            />
          );
        })}
        <text x={padL + 8} y={padT + 16} fontSize="10" fill="#6E625A">{leftLabel}</text>
        <text x={padL + chartW - 8} y={padT + 16} fontSize="10" fill="#6E625A" textAnchor="end">{rightLabel}</text>
        {ARMS.map((arm) => {
          const { d, endX, endY } = curve(arm);
          return (
            <g key={arm.id}>
              <path d={d} fill="none" stroke={arm.color} strokeWidth="3" strokeLinecap="round" />
              <circle cx={endX} cy={endY} r="4" fill={arm.color} />
            </g>
          );
        })}
        <circle cx={cx} cy={baseY} r="4" fill="#231C16" />
        {ARMS.map((arm, i) => {
          const lx = padL + i * legendItemW + 4;
          return (
            <g key={`legend-${arm.id}`}>
              <line x1={lx} y1={legendY + 5} x2={lx + 16} y2={legendY + 5} stroke={arm.color} strokeWidth="3" strokeLinecap="round" />
              <text x={lx + 22} y={legendY + 9} fontSize="11" fill="#231C16" fontWeight="700">{arm.label}</text>
              <text x={lx + 22} y={legendY + 23} fontSize="10" fill="#6E625A">{arm.sub}</text>
            </g>
          );
        })}
      </svg>
      <p className="text-center text-xs text-dd-muted">
        Høyrehendt kast. Med en sakte arm flyr raske disker kortere og faller tidligere av {isForehand ? "til høyre" : "til venstre"}.
      </p>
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
    <div className="rounded-3xl bg-dd-ink px-6 py-5">
          {submitted ? (
            <div className="flex items-center gap-4">
              <span className="text-3xl text-dd-flame">✓</span>
              <div>
                <p className="font-bold text-dd-paper">Varsel opprettet!</p>
                <p className="text-sm text-dd-paper/70">
                  {targetPrice
                    ? `Vi sender deg en e-post når ${discName} går under ønsket pris.`
                    : `Vi sender deg en e-post så snart ${discName} er tilgjengelig i en butikk.`}
                </p>
              </div>
            </div>
          ) : (
            <>
              <h2 className="mb-1 text-xl font-bold text-dd-paper">Bli varslet</h2>
              <p className="mb-4 text-xs text-dd-paper/60">
                La prisfeltet stå tomt for å bli varslet så snart disken er tilgjengelig, uansett pris.
              </p>
              <form onSubmit={handleSubmit}>
                <div className="flex flex-wrap items-start gap-3 md:flex-nowrap">
                  <div className="min-w-0 flex-1">
                    <label htmlFor="alert-email" className="mb-1 block text-xs font-semibold text-dd-paper/70">
                      E-post
                    </label>
                    <input
                      id="alert-email"
                      type="email"
                      required
                      placeholder="din@epost.no"
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      className="min-h-[44px] w-full rounded-xl border border-white/10 bg-white/10 px-4 py-3 text-sm text-dd-paper placeholder:text-dd-paper/50 outline-none focus:border-dd-flame/60"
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
                    className="mt-0.5 h-4 w-4 shrink-0 accent-dd-flame"
                  />
                  <span className="text-xs leading-relaxed text-dd-paper/70">
                    Jeg godtar at discdrop lagrer e-postadressen min for å sende prisvarsler. Se vår{" "}
                    <a href="/personvern" className="underline underline-offset-2 transition-colors hover:text-dd-flame">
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
    <section className="w-full bg-dd-sand px-4 py-8 sm:px-8">
      <div className="mx-auto max-w-5xl">
        {card}
      </div>
    </section>
  );
}
