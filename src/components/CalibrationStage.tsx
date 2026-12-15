"use client";

import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import { ArrowRight, ArrowUpRight } from "lucide-react";
import { useState } from "react";
import type { AnalyzeResponse } from "@/lib/types";
import type { QuoteOverride } from "./app-types";
import { notify } from "./feedback";
import { playToggle } from "./sound";
import { Button, cn, EASE_OUT, GRADE_META, MaskRise, Meta, Odometer, PREDICTION_LABEL, SIGNAL_META } from "./ui";

// ---------------------------------------------------------------------------
// Calibration arc: belief (yolk) vs verified hard evidence (teal), gap band in vermilion.
// ---------------------------------------------------------------------------
const W = 520;
const H = 292;
const CX = W / 2;
const CY = 268;

function pt(v: number, r: number) {
  const a = Math.PI - (Math.max(0, Math.min(100, v)) / 100) * Math.PI;
  return { x: CX + r * Math.cos(a), y: CY - r * Math.sin(a) };
}
function arc(from: number, to: number, r: number) {
  const a = pt(from, r);
  const b = pt(to, r);
  return `M ${a.x} ${a.y} A ${r} ${r} 0 0 1 ${b.x} ${b.y}`;
}

function CalibrationArc({ belief, evidence }: { belief: number; evidence: number }) {
  const reduce = useReducedMotion();
  const lo = Math.min(belief, evidence);
  const hi = Math.max(belief, evidence);
  const t = (delay: number) => (reduce ? { duration: 0 } : { duration: 1, ease: EASE_OUT, delay });
  const gap = belief - evidence;
  const beliefTip = pt(belief, 236);
  const evidenceTip = pt(evidence, 150);

  return (
    <svg viewBox={`0 0 ${W} ${H}`} className="w-full" role="img" aria-label={`Belief ${belief}%, hard evidence ${evidence}%, gap ${gap} points`}>
      <defs>
        <pattern id="gap-dots" width="5" height="5" patternUnits="userSpaceOnUse">
          <circle cx="1.5" cy="1.5" r="1" fill="#f15a30" />
        </pattern>
      </defs>
      {/* scale ticks */}
      {Array.from({ length: 21 }, (_, i) => i * 5).map((v) => {
        const major = v % 25 === 0;
        const a = pt(v, 252);
        const b = pt(v, major ? 266 : 259);
        return <line key={v} x1={a.x} y1={a.y} x2={b.x} y2={b.y} stroke="#253122" strokeWidth={major ? 1.4 : 0.8} opacity={major ? 0.9 : 0.45} />;
      })}
      {[0, 50, 100].map((v) => {
        const p = pt(v, 280);
        return (
          <text key={v} x={p.x} y={p.y + (v === 50 ? 4 : -2)} textAnchor="middle" fontSize="10" className="fill-graphite font-mono">
            {v}
          </text>
        );
      })}

      {/* tracks */}
      <path d={arc(0, 100, 236)} fill="none" stroke="#253122" strokeOpacity="0.14" strokeWidth="22" />
      <path d={arc(0, 100, 193)} fill="none" stroke="#253122" strokeOpacity="0.08" strokeWidth="30" />
      <path d={arc(0, 100, 150)} fill="none" stroke="#253122" strokeOpacity="0.14" strokeWidth="22" />

      {/* belief */}
      <motion.path d={arc(0, Math.max(belief, 0.5), 236)} fill="none" stroke="#253122" strokeWidth="24" initial={{ pathLength: 0 }} animate={{ pathLength: 1 }} transition={t(0.15)} />
      <motion.path d={arc(0, Math.max(belief, 0.5), 236)} fill="none" stroke="#ffdd00" strokeWidth="20" initial={{ pathLength: 0 }} animate={{ pathLength: 1 }} transition={t(0.15)} />
      {/* evidence */}
      <motion.path d={arc(0, Math.max(evidence, 0.5), 150)} fill="none" stroke="#00978d" strokeWidth="22" initial={{ pathLength: 0 }} animate={{ pathLength: 1 }} transition={t(0.35)} />
      {/* gap band */}
      {hi - lo > 0.5 && (
        <motion.path
          d={arc(lo, hi, 193)}
          fill="none"
          stroke="url(#gap-dots)"
          strokeWidth="30"
          initial={{ pathLength: 0, opacity: 0 }}
          animate={{ pathLength: 1, opacity: 1 }}
          transition={t(1.05)}
        />
      )}
      {/* markers */}
      <motion.g initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={t(1.1)}>
        <rect x={beliefTip.x - 6} y={beliefTip.y - 6} width="12" height="12" fill="#253122" transform={`rotate(45 ${beliefTip.x} ${beliefTip.y})`} />
        <circle cx={evidenceTip.x} cy={evidenceTip.y} r="7" fill="#253122" />
        <circle cx={evidenceTip.x} cy={evidenceTip.y} r="3" fill="#00978d" />
      </motion.g>
    </svg>
  );
}

// ---------------------------------------------------------------------------
export function CalibrationStage({
  analysis,
  quoteOverrides = [],
  challengedAssumptionIds,
  onToggleAssumption,
  onJumpToQuote,
  onContinue,
  soundEnabled,
}: {
  analysis: AnalyzeResponse;
  quoteOverrides?: QuoteOverride[];
  challengedAssumptionIds: string[];
  onToggleAssumption: (id: string) => void;
  onJumpToQuote: (quoteId: string) => void;
  onContinue: () => void;
  soundEnabled: boolean;
}) {
  const cal = analysis.calibration;
  const overrideMap = new Map(quoteOverrides.map((o) => [o.quoteId, o]));
  const effectiveHardCount = analysis.verifiedQuotes.filter((q) => GRADE_META[overrideMap.get(q.id)?.newGrade ?? q.grade].hard).length;
  const hardPct = analysis.verifiedQuotes.length ? Math.round((effectiveHardCount / analysis.verifiedQuotes.length) * 100) : 0;
  const gap = cal.lockedConfidence - hardPct;
  const signal = SIGNAL_META[cal.evidenceSignal];
  const da = analysis.devilsAdvocate;
  const indexOf = new Map(analysis.verifiedQuotes.map((q, i) => [q.id, i + 1]));
  const reviewed = challengedAssumptionIds.filter((id) => da.challengedAssumptions.some((a) => a.id === id)).length;

  return (
    <div className="grid gap-14">
      {/* ================================================ verdict plate */}
      <section className="border border-ink bg-sheet" aria-label="Calibration">
        <div className="grid lg:grid-cols-[1fr_minmax(0,1.5fr)_1fr]">
          <div className="border-b border-ink p-6 lg:border-r lg:border-b-0">
            <Meta className="text-ink">Your locked belief</Meta>
            <p className="font-display mt-3 text-[88px] leading-[0.8]">
              <span className="bg-yolk px-1 shadow-[inset_0_0_0_2px_#253122]">
                <Odometer value={cal.lockedConfidence} suffix="%" />
              </span>
            </p>
            <p className="mt-4 text-[15px] font-semibold">{PREDICTION_LABEL[cal.lockedPrediction]}</p>
            <p className="mt-1 font-mono text-[11px] uppercase tracking-[0.1em] text-graphite">locked before the audit</p>
          </div>
          <div className="relative border-b border-ink px-4 pt-6 pb-2 lg:border-r lg:border-b-0">
            <CalibrationArc belief={cal.lockedConfidence} evidence={hardPct} />
            <div className="pointer-events-none absolute inset-x-0 bottom-6 flex flex-col items-center">
              <span className="font-display text-[56px] leading-none text-vermilion-ink tnum">
                {gap >= 0 ? "+" : "−"}
                <Odometer value={Math.abs(gap)} />
              </span>
              <span className="font-mono text-[11px] uppercase tracking-[0.08em] text-graphite">point gap</span>
            </div>
          </div>
          <div className="p-6 lg:text-right">
            <Meta className="text-ink">The verified record</Meta>
            <p className="font-display mt-3 text-[88px] leading-[0.8] text-teal-ink">
              <Odometer value={hardPct} suffix="%" />
            </p>
            <p className="mt-4 text-[15px] font-semibold">hard evidence</p>
            <p className="mt-1 font-mono text-[11px] font-semibold uppercase tracking-[0.1em]" style={{ color: signal.color === "#f15a30" ? "#c23d17" : signal.color }}>
              signal · {signal.label}
            </p>
          </div>
        </div>
        <div className="border-t border-ink px-6 py-7 sm:px-8">
          <h2 className="font-display max-w-5xl text-[34px] uppercase leading-[0.95] sm:text-[44px]">
            <MaskRise text={cal.calibrationHeadline} delay={0.3} />
          </h2>
          {cal.warnings.length > 0 && (
            <ol className="mt-6 grid gap-x-8 gap-y-2 border-t border-rule pt-4 sm:grid-cols-2">
              {cal.warnings.map((w, i) => (
                <motion.li
                  key={w}
                  initial={{ opacity: 0, y: 5 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: 0.8 + i * 0.05, duration: 0.24, ease: EASE_OUT }}
                  className="grid grid-cols-[26px_1fr] text-[13px] leading-relaxed text-ink-soft"
                >
                  <span className="font-mono text-[11.5px] font-semibold text-vermilion-ink tnum">{String(i + 1).padStart(2, "0")}</span>
                  {w}
                </motion.li>
              ))}
            </ol>
          )}
        </div>
      </section>

      {/* ================================================ the prosecution */}
      <section aria-labelledby="prosecution">
        <div className="flex flex-wrap items-end justify-between gap-3 border-b-2 border-ink pb-3">
          <h2 id="prosecution" className="font-display text-[44px] uppercase leading-[0.85] sm:text-[56px]">
            The case <span className="font-display-light normal-case text-vermilion-ink">against you</span>
          </h2>
          <span className="border border-ink px-2 py-1 font-mono text-[11px] font-semibold uppercase tracking-[0.08em]">
            {analysis.isRecordedReplay ? "recorded replay" : da.status === "completed" ? "second model · completed" : da.status === "fallback_used" ? "fallback model used" : "skipped · rate limit"}
          </span>
        </div>
        {da.note && <p className="mt-2 font-mono text-[11.5px] text-graphite">{da.note}</p>}

        <div className="mt-8 grid gap-10 md:grid-cols-2">
          {[
            ["Competing explanation", da.competingExplanation],
            ["Strongest counter-case", da.strongestCounterCase],
          ].map(([label, body], i) => (
            <motion.div key={label} initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.1 + i * 0.08, duration: 0.3, ease: EASE_OUT }} className="relative pl-10">
              <span className="font-display absolute top-[-14px] left-0 text-[72px] leading-none text-vermilion" aria-hidden="true">
                “
              </span>
              <Meta>{label}</Meta>
              <p className="mt-2 text-[16.5px] leading-[1.6] text-ink">{body}</p>
            </motion.div>
          ))}
        </div>

        {da.challengedAssumptions.length > 0 && (
          <div className="mt-12">
            <div className="flex items-baseline justify-between border-b border-ink pb-2">
              <Meta className="text-ink">Exhibits · assumptions to challenge</Meta>
              <span className="font-mono text-[11.5px] text-graphite tnum">
                {reviewed}/{da.challengedAssumptions.length} reviewed
              </span>
            </div>
            <div className="grid md:grid-cols-2 xl:grid-cols-3">
              {da.challengedAssumptions.map((a, i) => (
                <Exhibit
                  key={a.id}
                  letter={String.fromCharCode(65 + i)}
                  index={i}
                  assumption={a}
                  analysis={analysis}
                  overrideMap={overrideMap}
                  indexOf={indexOf}
                  checked={challengedAssumptionIds.includes(a.id)}
                  onToggle={() => {
                    const nowChecked = !challengedAssumptionIds.includes(a.id);
                    onToggleAssumption(a.id);
                    playToggle(soundEnabled, nowChecked);
                    const count = reviewed + (nowChecked ? 1 : -1);
                    notify(`Exhibit ${String.fromCharCode(65 + i)} ${nowChecked ? "marked challenged" : "unmarked"}: ${count}/${da.challengedAssumptions.length} reviewed, also synced to the ruling`, {
                      tone: nowChecked ? "hard" : "neutral",
                      target: `exhibit-${a.id}`,
                      where: "Exhibits",
                      noScroll: true,
                    });
                  }}
                  onJumpToQuote={onJumpToQuote}
                />
              ))}
            </div>
          </div>
        )}
      </section>

      {/* ================================================ experiment poster */}
      <section aria-labelledby="exp" className="relative overflow-hidden border-2 border-ink bg-yolk">
        <div className="halftone absolute inset-y-0 right-0 w-1/3 opacity-25" aria-hidden="true" style={{ maskImage: "linear-gradient(to left, #000, transparent)", WebkitMaskImage: "linear-gradient(to left, #000, transparent)" }} />
        <div className="relative grid gap-6 p-6 sm:p-9 lg:grid-cols-[1.2fr_1fr]">
          <div>
            <Meta className="text-ink">Cheapest test that could prove you wrong</Meta>
            <h2 id="exp" className="font-display mt-2 text-[40px] uppercase leading-[0.9] sm:text-[52px]">
              {da.disconfirmingExperiment.title}
            </h2>
            <span className="mt-4 inline-block bg-ink px-2 py-1 font-mono text-[11.5px] font-semibold uppercase tracking-[0.08em] text-yolk">
              Effort · {da.disconfirmingExperiment.estimatedEffort}
            </span>
          </div>
          <div className="grid content-start gap-4 border-t-2 border-ink pt-4 lg:border-t-0 lg:border-l-2 lg:pt-0 lg:pl-8">
            <p className="text-[15px] leading-relaxed">{da.disconfirmingExperiment.action}</p>
            <p className="border-t border-ink/40 pt-3 text-[15px] leading-relaxed">
              <span className="font-mono text-[11.5px] font-bold uppercase tracking-[0.08em]">Pass if · </span>
              {da.disconfirmingExperiment.passThreshold}
            </p>
          </div>
        </div>
      </section>

      <div className="flex items-center justify-end border-t border-ink pt-5">
        <Button variant="ink" size="lg" onClick={onContinue}>
          Go to the ruling <ArrowRight className="h-4 w-4" />
        </Button>
      </div>
    </div>
  );
}

function Exhibit({
  letter,
  index,
  assumption,
  analysis,
  overrideMap,
  indexOf,
  checked,
  onToggle,
  onJumpToQuote,
}: {
  letter: string;
  index: number;
  assumption: AnalyzeResponse["devilsAdvocate"]["challengedAssumptions"][number];
  analysis: AnalyzeResponse;
  overrideMap: Map<string, QuoteOverride>;
  indexOf: Map<string, number>;
  checked: boolean;
  onToggle: () => void;
  onJumpToQuote: (id: string) => void;
}) {
  const [peek, setPeek] = useState<string | null>(null);
  const quote = analysis.verifiedQuotes.find((q) => q.id === peek);
  return (
    <motion.article
      id={`exhibit-${assumption.id}`}
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay: index * 0.06, duration: 0.26, ease: EASE_OUT }}
      className={cn(
        "relative flex flex-col border-b border-rule p-5 transition-colors md:border-r",
        checked ? "bg-teal-soft/60" : "hover:bg-sheet",
      )}
    >
      <button type="button" onClick={onToggle} aria-pressed={checked} className="text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-vermilion">
        <div className="flex items-start justify-between gap-3">
          <span className="font-display text-[54px] leading-[0.8] text-ink/85">{letter}</span>
          <span className={cn("relative grid h-8 w-8 place-items-center border-2 border-ink", checked ? "bg-ink" : "bg-sheet")}>
            <AnimatePresence>
              {checked && (
                <motion.svg viewBox="0 0 24 24" className="h-5 w-5" initial={{ scale: 0 }} animate={{ scale: 1 }} exit={{ scale: 0 }} transition={{ type: "spring", stiffness: 600, damping: 17 }}>
                  <motion.path d="M5 12.5l4.2 4.2L19 7" fill="none" stroke="#ffdd00" strokeWidth="3" initial={{ pathLength: 0 }} animate={{ pathLength: 1 }} transition={{ duration: 0.22 }} />
                </motion.svg>
              )}
            </AnimatePresence>
          </span>
        </div>
        <p className="mt-3 text-[15px] font-semibold leading-snug">{assumption.assumption}</p>
        <p className="mt-2 text-[13px] leading-relaxed text-ink-soft">{assumption.whyFragile}</p>
      </button>
      <AnimatePresence>
        {checked && (
          <motion.span
            initial={{ scale: 1.7, opacity: 0, rotate: -16 }}
            animate={{ scale: 1, opacity: 1, rotate: -7 }}
            exit={{ opacity: 0, transition: { duration: 0.1 } }}
            transition={{ type: "spring", stiffness: 520, damping: 16 }}
            className="pointer-events-none absolute top-6 right-16 border-2 border-teal-ink px-1.5 py-0.5 font-mono text-[11px] font-bold uppercase tracking-[0.08em] text-teal-ink"
          >
            Challenged
          </motion.span>
        )}
      </AnimatePresence>
      <div className="mt-4 flex flex-wrap items-center gap-1.5">
        <span className="font-mono text-[11px] uppercase text-graphite">cites</span>
        {assumption.citedQuoteIds.map((id) => (
          <button
            key={id}
            type="button"
            onClick={() => setPeek((p) => (p === id ? null : id))}
            aria-expanded={peek === id}
            className={cn("border px-1.5 py-0.5 font-mono text-[11px] font-semibold tnum transition-colors", peek === id ? "border-ink bg-yolk" : "border-rule-strong hover:border-ink")}
          >
            №{String(indexOf.get(id) ?? 0).padStart(2, "0")}
          </button>
        ))}
      </div>
      <AnimatePresence initial={false}>
        {quote && (
          <motion.div
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: "auto", opacity: 1 }}
            exit={{ height: 0, opacity: 0, transition: { duration: 0.1 } }}
            transition={{ duration: 0.2, ease: EASE_OUT }}
            className="overflow-hidden"
          >
            <div className="mt-3 border-l-4 border-yolk bg-sheet px-3 py-2">
              <p className="text-[13px] leading-relaxed">“{quote.quote}”</p>
              <p className="mt-1 font-mono text-[11px] uppercase text-graphite">
                {quote.participantId} · {quote.excerptId} L{quote.lineNumber} · {GRADE_META[overrideMap.get(quote.id)?.newGrade ?? quote.grade].label}
                {overrideMap.has(quote.id) ? " (edited)" : ""}
              </p>
              <button type="button" onClick={() => onJumpToQuote(quote.id)} className="mt-1.5 inline-flex items-center gap-1 font-mono text-[11px] font-semibold uppercase tracking-[0.08em] text-ink underline-offset-4 hover:underline">
                Open in transcript <ArrowUpRight className="h-3 w-3" />
              </button>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </motion.article>
  );
}
