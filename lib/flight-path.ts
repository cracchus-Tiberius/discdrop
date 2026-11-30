// lib/flight-path.ts — the disc page's flight chart ("Slik flyr den"): where a
// disc goes for a slow, a medium and a fast arm, from its four flight numbers.
//
// The numbers describe a disc thrown at the speed it is rated for, so the arm
// matters relative to the disc. Each arm can power discs up to `cap` speed:
// below that the disc is underpowered (flies shorter, turns less, fades
// harder and earlier: it acts more overstable), above it a big arm
// overpowers it (a putter thrown hard turns over). The model before this one
// (2026-11-30) scaled every disc by the same three factors, so a slow arm
// threw a Destroyer 107 m and faded it LESS than a fast arm did.
//
// Right-hand backhand frame: positive is right of the line, as the thrower
// sees it. Negative turn drifts right at speed; fade hooks left at the end.
// Forehand mirrors it (the chart flips the sign).

export type FlightNumbers = { speed: number; glide: number; turn: number; fade: number };

export type Arm = {
  id: "slow" | "medium" | "fast";
  label: string;
  sub: string;
  color: string;
  /** Highest disc speed this arm gets up to speed. */
  cap: number;
  /** Longest throw this arm makes with anything. */
  maxM: number;
};

export const ARMS: readonly Arm[] = [
  { id: "slow", label: "Sakte", sub: "< 60 km/t", color: "#4FD1A8", cap: 6, maxM: 55 },
  { id: "medium", label: "Medium", sub: "60–80 km/t", color: "#E8A838", cap: 9, maxM: 90 },
  { id: "fast", label: "Rask", sub: "80+ km/t", color: "#F26A1B", cap: 13, maxM: 150 },
];

export type FlightResult = {
  /** Metres down the fairway. */
  distM: number;
  /** Lateral drift from turn (right is positive on backhand). */
  turnM: number;
  /** Lateral hook from fade (left is negative on backhand). */
  fadeM: number;
};

export function flightFor(f: FlightNumbers, arm: Arm): FlightResult {
  // What the disc does for an arm that fully powers it.
  const potential = Math.min(150, 25 + f.speed * 6 + f.glide * 8);
  const e = arm.cap / Math.max(1, f.speed); // > 1 overpowered, < 1 underpowered
  const over = arm.cap >= 13 && e > 1; // only a big arm overpowers a slow disc

  const distM = Math.min(potential, arm.maxM) * (0.75 + 0.25 * Math.min(1, e));

  const turnF = e < 0.6 ? 0 : e <= 1 ? (e - 0.6) / 0.4 : over ? Math.min(1.35, 1 + (e - 1) * 0.12) : 1;
  const fadeF = e >= 1 ? (over ? Math.max(0.75, 1 - (e - 1) * 0.08) : 1) : Math.min(1.45, 1 + (1 - e) * 0.9);

  // A shorter flight has less room to drift either way.
  const lat = 0.55 + 0.45 * (distM / potential);
  // A disc rated turn 0 still drifts a little right when overpowered.
  const turn = f.turn - (over && e > 1.3 ? Math.min(1, (e - 1.3) * 0.25) : 0);

  return {
    distM,
    turnM: -turn * 7 * turnF * lat,
    fadeM: -f.fade * 5 * fadeF * lat,
  };
}
