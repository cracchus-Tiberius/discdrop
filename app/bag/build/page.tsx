"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { SiteHeader } from "@/components/SiteHeader";
import { SiteFooter } from "@/components/SiteFooter";
import { BagLoader, BAG_LOADER_FRAMES } from "@/components/BagLoader";
import type { StoredBag, GeneratedDisc, WizardAnswers } from "@/app/bag/[id]/BagPageClient";

// ── API types ──────────────────────────────────────────────────────────────

type ApiDisc = {
  name: string;
  brand: string;
  type: string;
  plastic: string;
  speed: number;
  glide: number;
  turn: number;
  fade: number;
  priceNOK: number | null;
  reason: string;
  slug: string;
};

type BagApiResponse = {
  summary: string;
  discs: ApiDisc[];
  bagTips: string;
};

function apiTypeToCategory(type: string, speed: number): GeneratedDisc["category"] {
  const t = type.toLowerCase();
  if (t.includes("putter")) return "putter";
  if (t.includes("midrange") || t.includes("mid")) return "midrange";
  if (speed >= 9) return "driver";
  if (speed >= 6) return "fairway";
  return "midrange";
}

// ── Step indicator ─────────────────────────────────────────────────────────

function StepIndicator({ step }: { step: number }) {
  const steps = [
    { num: 1, label: "Nivå" },
    { num: 2, label: "Kasteteknikk" },
    { num: 3, label: "Behov" },
    { num: 4, label: "Preferanser" },
  ];

  return (
    <div className="relative mb-8">
      {/* Track */}
      <div className="absolute left-4 right-4 top-4 h-0.5 bg-dd-dune">
        <div
          className="h-full bg-dd-ink transition-all duration-500 ease-out"
          style={{ width: `${((step - 1) / 3) * 100}%` }}
        />
      </div>
      {/* Circles + labels */}
      <div className="relative flex justify-between">
        {steps.map((s) => {
          const done = step > s.num;
          const active = step === s.num;
          return (
            <div key={s.num} className="flex flex-col items-center gap-1.5">
              <div
                className={`flex h-8 w-8 items-center justify-center rounded-full text-sm font-bold transition-all duration-300 ${
                  done
                    ? "bg-dd-ink text-dd-flame"
                    : active
                    ? "bg-dd-ink text-dd-flame"
                    : " bg-dd-dune text-dd-muted"
                }`}
              >
                {done ? (
                  <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" aria-hidden>
                    <polyline points="20 6 9 17 4 12" />
                  </svg>
                ) : (
                  s.num
                )}
              </div>
              <span
                className={`text-[10px] font-bold leading-none ${
                  step >= s.num ? "text-dd-ink" : "text-dd-muted"
                }`}
              >
                {s.label}
              </span>
            </div>
          );
        })}
      </div>
    </div>
  );
}

// ── Selection card (single-select) ─────────────────────────────────────────

function SelectCard({
  selected,
  onClick,
  children,
}: {
  selected: boolean;
  onClick: () => void;
  children: React.ReactNode;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-pressed={selected}
      className={`min-h-[84px] w-full rounded-2xl px-4 py-4 text-left transition-colors ${
        selected ? "bg-dd-ink text-dd-paper" : "bg-dd-dune/70 text-dd-ink hover:bg-dd-dune"
      }`}
    >
      {children}
    </button>
  );
}

// ── Pill button ─────────────────────────────────────────────────────────────

function Pill({
  selected,
  onClick,
  children,
}: {
  selected: boolean;
  onClick: () => void;
  children: React.ReactNode;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-pressed={selected}
      className={`min-h-[44px] rounded-full px-4 py-2 text-sm font-semibold transition-colors ${
        selected ? "bg-dd-ink text-dd-paper" : "bg-dd-dune text-dd-ink hover:bg-dd-dune-deep/60"
      }`}
    >
      {children}
    </button>
  );
}

// ── Nav buttons ─────────────────────────────────────────────────────────────

function BackBtn({ onClick }: { onClick: () => void }) {
  return (
    <button
      type="button"
      onClick={onClick}
      className="flex items-center gap-1.5 text-sm font-semibold text-dd-muted transition-colors hover:text-dd-ink"
    >
      <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden>
        <path d="M19 12H5M12 5l-7 7 7 7" />
      </svg>
      Tilbake
    </button>
  );
}

function NextBtn({
  onClick,
  disabled,
  label = "Neste →",
}: {
  onClick: () => void;
  disabled?: boolean;
  label?: string;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={disabled}
      className="flex h-12 w-full items-center justify-center rounded-2xl bg-dd-flame px-6 text-base font-bold text-dd-ink transition-colors hover:bg-[#e05c10] disabled:cursor-not-allowed disabled:opacity-40"
    >
      {label}
    </button>
  );
}

// ── Wizard ─────────────────────────────────────────────────────────────────

export default function BuildBagPage() {
  const router = useRouter();

  const [step, setStep] = useState(1);

  // Step 1 — Nivå
  const [level, setLevel] = useState<WizardAnswers["level"] | null>(null);

  // Step 2 — Kasteteknikk
  const [throwingStyle, setThrowingStyle] = useState<WizardAnswers["throwingStyle"] | null>(null);

  // Step 3 — Behov (multi)
  const [needs, setNeeds] = useState<string[]>([]);

  // Step 4 — Preferanser
  const [budget, setBudget] = useState<string | null>(null);
  const [brands, setBrands] = useState<string[]>([]);
  const [discCount, setDiscCount] = useState<string | null>(null);

  const [isLoading, setIsLoading] = useState(false);

  // The loader is a photo series (~400 kB in all): fetch it while the visitor
  // answers the questions, so the first frame is there the moment they submit.
  useEffect(() => {
    for (const src of BAG_LOADER_FRAMES) {
      const img = new Image();
      img.src = src;
    }
  }, []);
  const [buildError, setBuildError] = useState<string | null>(null);

  function next() { setStep((s) => s + 1); }
  function back() { setStep((s) => Math.max(1, s - 1)); }

  function toggleNeed(n: string) {
    setNeeds((prev) => (prev.includes(n) ? prev.filter((x) => x !== n) : [...prev, n]));
  }

  function toggleBrand(b: string) {
    if (b === "no-preference") {
      setBrands((prev) => (prev.includes("no-preference") ? [] : ["no-preference"]));
      return;
    }
    setBrands((prev) =>
      prev.includes(b)
        ? prev.filter((x) => x !== b && x !== "no-preference")
        : [...prev.filter((x) => x !== "no-preference"), b]
    );
  }

  async function handleBuild() {
    if (!level || !throwingStyle) return;

    const answers: WizardAnswers = {
      level,
      throwingStyle,
      needs,
      budget,
      brands,
      discCount,
    };

    setIsLoading(true);
    setBuildError(null);

    try {
      const res = await fetch("/api/bag/generate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(answers),
      });

      if (!res.ok) throw new Error("API error");

      const data: BagApiResponse = await res.json();

      const generated: GeneratedDisc[] = data.discs.map((d) => ({
        id: d.slug,
        name: d.name,
        brand: d.brand,
        type: d.type,
        flight: { speed: d.speed, glide: d.glide, turn: d.turn, fade: d.fade },
        category: apiTypeToCategory(d.type, d.speed),
        quantity: 1 as const,
        reason: d.reason,
        priceNOK: d.priceNOK,
      }));

      const stored: StoredBag = {
        answers,
        discs: generated,
        generatedAt: Date.now(),
        summary: data.summary,
        bagTips: data.bagTips,
      };

      // Save server-side so a shared /bag/[id] link resolves on any device —
      // localStorage alone only works in the browser that generated it.
      const saveRes = await fetch("/api/bags", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(stored),
      });
      if (!saveRes.ok) throw new Error("Failed to save bag");
      const { id } = (await saveRes.json()) as { id: string };

      // Cache locally too, so this same device doesn't need a network round
      // trip to view the bag it just built.
      localStorage.setItem(`discdrop_bag_${id}`, JSON.stringify(stored));
      router.push(`/bag?id=${id}`);
    } catch {
      setBuildError("Noe gikk galt. Prøv igjen.");
    } finally {
      setIsLoading(false);
    }
  }

  // ── Loading state ────────────────────────────────────────────────────────

  if (isLoading) {
    return (
      <div className="flex min-h-screen flex-col items-center justify-center bg-dd-sand">
        <BagLoader />
      </div>
    );
  }

  return (
    <div className="flex min-h-screen flex-col bg-dd-sand font-body text-dd-ink">
      <SiteHeader />
      <main className="flex flex-1 flex-col items-center px-4 pb-14 pt-6 md:pt-10">
        <div className="mb-5 w-full max-w-xl">
          <h1 className="font-display text-[40px] font-bold leading-none tracking-[-0.045em] md:text-6xl">Bygg min bag</h1>
          <p className="mt-2 text-[15px] leading-relaxed text-dd-ink-2">
            Svar på fire spørsmål, så setter vi sammen en bag med disker som passer deg, med beste pris hos butikkene.
          </p>
        </div>
        <div className="w-full max-w-xl rounded-3xl bg-dd-paper p-5 md:p-8">
          <StepIndicator step={step} />

          {/* ── Step 1: Nivå ── */}
          {step === 1 && (
            <div key={1} style={{ animation: "fadeIn 250ms ease forwards" }}>
              <h2 className="mb-1.5 font-display text-[26px] font-bold leading-tight tracking-[-0.04em] text-dd-ink">
                Hva er ditt spillnivå?
              </h2>
              <p className="mb-6 text-sm text-dd-muted">
                Vær ærlig — riktige disker for ditt nivå utgjør en enorm forskjell.
              </p>
              <div className="grid grid-cols-2 gap-3">
                {(
                  [
                    { value: "beginner" as const, label: "Nybegynner", desc: "Under 1 år med erfaring" },
                    { value: "intermediate" as const, label: "Middels", desc: "1–3 år, kaster ca. 60–80m" },
                    { value: "advanced" as const, label: "Avansert", desc: "3+ år, kaster 80m+" },
                    { value: "pro" as const, label: "Pro / Elite", desc: "Turneringsspiller, tourer eller sponset" },
                  ]
                ).map(({ value, label, desc }) => (
                  <SelectCard
                    key={value}
                    selected={level === value}
                    onClick={() => setLevel(value)}
                  >
                    <div className="font-bold">{label}</div>
                    <div className="mt-1 text-xs leading-snug opacity-70">{desc}</div>
                  </SelectCard>
                ))}
              </div>
              <div className="mt-6">
                <NextBtn onClick={next} disabled={!level} />
              </div>
            </div>
          )}

          {/* ── Step 2: Kasteteknikk ── */}
          {step === 2 && (
            <div key={2} style={{ animation: "fadeIn 250ms ease forwards" }}>
              <div className="mb-5">
                <BackBtn onClick={back} />
              </div>
              <h2 className="mb-1.5 font-display text-[26px] font-bold leading-tight tracking-[-0.04em] text-dd-ink">
                Hva er din kastestil?
              </h2>
              <p className="mb-6 text-sm text-dd-muted">
                Dette påvirker hvilke disker som passer din teknikk.
              </p>
              <div className="grid grid-cols-2 gap-3">
                {(
                  [
                    { value: "rhbh" as const, label: "Høyre backhand", sub: "RHBH", desc: "Vanligst" },
                    { value: "lhbh" as const, label: "Venstre backhand", sub: "LHBH", desc: "Speilvendt" },
                    { value: "forehand" as const, label: "Primært forehand", sub: "Flick / sidearm", desc: "" },
                    { value: "both" as const, label: "Begge", sub: "Allsidig", desc: "Bruker begge" },
                  ]
                ).map(({ value, label, sub, desc }) => (
                  <SelectCard
                    key={value}
                    selected={throwingStyle === value}
                    onClick={() => setThrowingStyle(value)}
                  >
                    <div className="font-bold">{label}</div>
                    <div className="mt-1 text-xs leading-snug opacity-70">
                      {sub}{desc ? ` — ${desc}` : ""}
                    </div>
                  </SelectCard>
                ))}
              </div>
              <div className="mt-6">
                <NextBtn onClick={next} disabled={!throwingStyle} />
              </div>
            </div>
          )}

          {/* ── Step 3: Behov ── */}
          {step === 3 && (
            <div key={3} style={{ animation: "fadeIn 250ms ease forwards" }}>
              <div className="mb-5">
                <BackBtn onClick={back} />
              </div>
              <h2 className="mb-1.5 font-display text-[26px] font-bold leading-tight tracking-[-0.04em] text-dd-ink">
                Hva trenger du?
              </h2>
              <p className="mb-6 text-sm text-dd-muted">
                Velg ett eller flere områder du vil forbedre.
              </p>
              <div className="flex flex-wrap gap-2">
                {(
                  [
                    { value: "distance", label: "Mer distanse" },
                    { value: "precision", label: "Bedre presisjon" },
                    { value: "approach", label: "Sterkere innspill" },
                    { value: "putting", label: "Sikrere putting" },
                    { value: "wind", label: "Disker for vind" },
                    { value: "full-bag", label: "Komplett bag" },
                  ]
                ).map(({ value, label }) => (
                  <Pill
                    key={value}
                    selected={needs.includes(value)}
                    onClick={() => toggleNeed(value)}
                  >
                    {label}
                  </Pill>
                ))}
              </div>
              <div className="mt-8">
                <NextBtn onClick={next} disabled={needs.length === 0} />
              </div>
            </div>
          )}

          {/* ── Step 4: Preferanser ── */}
          {step === 4 && (
            <div key={4} style={{ animation: "fadeIn 250ms ease forwards" }}>
              <div className="mb-5">
                <BackBtn onClick={back} />
              </div>
              <h2 className="mb-1.5 font-display text-[26px] font-bold leading-tight tracking-[-0.04em] text-dd-ink">
                Noen siste preferanser?
              </h2>
              <p className="mb-6 text-sm text-dd-muted">
                Valgfritt — hjelper oss å gi bedre forslag.
              </p>

              {/* Budget */}
              <div className="mb-6">
                <p className="label-caps mb-2.5 text-[12px] text-dd-muted">Budsjett</p>
                <div className="flex flex-wrap gap-2">
                  {(
                    [
                      { value: "under-500", label: "Under kr 500" },
                      { value: "500-1000", label: "kr 500–1000" },
                      { value: "1000+", label: "kr 1000+" },
                      { value: "doesnt-matter", label: "Spiller ingen rolle" },
                    ]
                  ).map(({ value, label }) => (
                    <Pill key={value} selected={budget === value} onClick={() => setBudget(budget === value ? null : value)}>
                      {label}
                    </Pill>
                  ))}
                </div>
              </div>

              {/* Favorittmerke */}
              <div className="mb-6">
                <p className="label-caps mb-2.5 text-[12px] text-dd-muted">Favorittmerke</p>
                <div className="flex flex-wrap gap-2">
                  {(
                    [
                      { value: "innova", label: "Innova" },
                      { value: "discmania", label: "Discmania" },
                      { value: "kastaplast", label: "Kastaplast" },
                      { value: "mvp", label: "MVP" },
                      { value: "discraft", label: "Discraft" },
                      { value: "latitude64", label: "Latitude 64" },
                      { value: "no-preference", label: "Ingen preferanse" },
                    ]
                  ).map(({ value, label }) => (
                    <Pill key={value} selected={brands.includes(value)} onClick={() => toggleBrand(value)}>
                      {label}
                    </Pill>
                  ))}
                </div>
              </div>

              {/* Antall disker */}
              <div className="mb-8">
                <p className="label-caps mb-2.5 text-[12px] text-dd-muted">Antall disker</p>
                <div className="flex flex-wrap gap-2">
                  {(
                    [
                      { value: "3-5", label: "3–5 starter" },
                      { value: "6-10", label: "6–10 standard" },
                      { value: "10+", label: "10+ turneringsbag" },
                    ]
                  ).map(({ value, label }) => (
                    <Pill key={value} selected={discCount === value} onClick={() => setDiscCount(discCount === value ? null : value)}>
                      {label}
                    </Pill>
                  ))}
                </div>
              </div>

              <button
                type="button"
                onClick={handleBuild}
                className="flex h-12 w-full items-center justify-center rounded-2xl bg-dd-flame px-6 text-base font-bold text-dd-ink transition-colors hover:bg-[#e05c10]"
              >
                Vis forslag →
              </button>

              {buildError && (
                <div className="mt-4 flex items-center justify-between gap-3 rounded-2xl bg-dd-dune px-4 py-3">
                  <p className="text-sm text-dd-rust">{buildError}</p>
                  <button
                    type="button"
                    onClick={handleBuild}
                    className="shrink-0 text-sm font-semibold text-dd-rust underline underline-offset-4"
                  >
                    Prøv igjen
                  </button>
                </div>
              )}
            </div>
          )}
        </div>
      </main>

      <SiteFooter />

      <style>{`
        @keyframes fadeIn {
          from { opacity: 0; transform: translateY(8px); }
          to { opacity: 1; transform: translateY(0); }
        }
      `}</style>
    </div>
  );
}
