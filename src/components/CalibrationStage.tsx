"use client";

import { AnimatePresence, motion } from "framer-motion";
import { AlertTriangle, ArrowRight, ArrowUpRight, Check, FlaskConical } from "lucide-react";
import { useMemo, useState } from "react";
import type { AnalyzeResponse, EvidenceGrade } from "@/lib/types";
import type { QuoteOverride } from "./app-types";
import { playToggle } from "./sound";
import { Button, cn, EASE_OUT, GRADE_META, Odometer, Panel, PREDICTION_LABEL, SectionTitle, SIGNAL_META } from "./ui";

export function CalibrationStage({
  analysis,
  quoteOverrides,
  challengedAssumptionIds,
  onToggleAssumption,
  onJumpToQuote,
  onContinue,
  soundEnabled,
}: {
  analysis: AnalyzeResponse;
  quoteOverrides: QuoteOverride[];
  challengedAssumptionIds: string[];
  onToggleAssumption: (id: string) => void;
  onJumpToQuote: (quoteId: string) => void;
  onContinue: () => void;
  soundEnabled: boolean;
}) {
  const cal = analysis.calibration;
  const overrides = useMemo(() => new Map(quoteOverrides.map((o) => [o.quoteId, o.newGrade])), [quoteOverrides]);
  const gradeOf = (id: string, grade: EvidenceGrade): EvidenceGrade => overrides.get(id) ?? grade;
  const total = analysis.verifiedQuotes.length;
  const hardCount = analysis.verifiedQuotes.filter((q) => GRADE_META[gradeOf(q.id, q.grade)].hard).length;
  const hardPct = total ? Math.round((hardCount / total) * 100) : 0;
  const edited = analysis.verifiedQuotes.some((q) => overrides.has(q.id) && overrides.get(q.id) !== q.grade);
  const signal = SIGNAL_META[cal.evidenceSignal];
  const differs = (cal.lockedPrediction === "survived" && cal.evidenceSignal !== "strong") || (cal.lockedPrediction === "invalidated" && cal.evidenceSignal === "strong");
  const da = analysis.devilsAdvocate;
  const indexOf = new Map(analysis.verifiedQuotes.map((q, i) => [q.id, i + 1]));
  const reviewed = challengedAssumptionIds.filter((id) => da.challengedAssumptions.some((a) => a.id === id)).length;
  // The library's warning text is phrased from the AI grades; keep the categorical warnings only.
  const warnings = cal.warnings;

  return (
    <div className="grid gap-6">
      {/* comparison: two different things, shown side by side and never subtracted */}
      <Panel className="p-6">
        <SectionTitle>Your prediction next to the evidence</SectionTitle>
        <div className="mt-5 grid gap-4 sm:grid-cols-2">
          <div className="rounded-md border border-rule-strong bg-sheet p-4">
            <p className="text-[14px] font-semibold text-graphite">Your locked prediction</p>
            <p className="mt-1 text-[28px] font-semibold leading-tight">{PREDICTION_LABEL[cal.lockedPrediction]}</p>
            <p className="text-[15px] text-ink-soft">
              <span className="font-semibold text-ink tnum">{cal.lockedConfidence}%</span> sure, saved before you saw the evidence
            </p>
          </div>
          <div className={cn("rounded-md p-4", signal.bg)}>
            <p className="text-[14px] font-semibold text-graphite">Verified evidence</p>
            <p className={cn("mt-1 text-[28px] font-semibold leading-tight", signal.text)}>
              <Odometer value={hardPct} suffix="%" /> hard quotes · {signal.label}
            </p>
            <p className="text-[15px] text-ink-soft">
              {hardCount} of {total} quotes describe something people actually did.
              {edited && " Includes your grade changes."}
            </p>
          </div>
        </div>
        <p className={cn("mt-4 flex items-start gap-2 text-[15px]", differs ? "text-vermilion-ink" : "text-ink")}>
          {differs ? <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" /> : <Check className="mt-0.5 h-4 w-4 shrink-0 text-teal-ink" aria-hidden="true" />}
          {differs
            ? `You predicted "${PREDICTION_LABEL[cal.lockedPrediction]}", but the evidence signal is ${signal.label.toLowerCase()}.`
            : `Your prediction is consistent with a ${signal.label.toLowerCase()} evidence signal.`}
        </p>

        {warnings.length > 0 && (
          <ul className="mt-5 grid gap-2 border-t border-rule pt-4">
            {warnings.map((w) => (
              <li key={w} className="flex gap-2.5 text-[14px] leading-relaxed text-ink-soft">
                <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-vermilion-ink" aria-hidden="true" />
                {w}
              </li>
            ))}
          </ul>
        )}
      </Panel>

      {/* counter-argument */}
      <Panel className="p-6">
        <SectionTitle hint={analysis.isRecordedReplay ? "Recorded replay" : da.status === "completed" ? "Second AI model" : da.status === "fallback_used" ? "Backup AI model" : "Skipped: rate limit"}>
          The case against your hypothesis
        </SectionTitle>
        <div className="mt-4 grid gap-6 md:grid-cols-2">
          <div>
            <p className="text-[14px] font-semibold text-graphite">Another explanation</p>
            <p className="mt-1 text-[15px] leading-relaxed">{da.competingExplanation}</p>
          </div>
          <div>
            <p className="text-[14px] font-semibold text-graphite">Strongest argument against</p>
            <p className="mt-1 text-[15px] leading-relaxed">{da.strongestCounterCase}</p>
          </div>
        </div>
      </Panel>

      {/* assumptions */}
      {da.challengedAssumptions.length > 0 && (
        <Panel className="p-6">
          <SectionTitle hint={`${reviewed} of ${da.challengedAssumptions.length} reviewed`}>Assumptions to question</SectionTitle>
          <p className="mt-1 text-[14px] text-graphite">Tick each one once you have thought it through. You need at least one before you can export.</p>
          <div className="mt-4 grid gap-3 lg:grid-cols-3">
            {da.challengedAssumptions.map((a, i) => (
              <Assumption
                key={a.id}
                index={i}
                assumption={a}
                analysis={analysis}
                gradeOf={gradeOf}
                indexOf={indexOf}
                checked={challengedAssumptionIds.includes(a.id)}
                onToggle={() => {
                  const nowChecked = !challengedAssumptionIds.includes(a.id);
                  onToggleAssumption(a.id);
                  playToggle(soundEnabled, nowChecked);
                }}
                onJumpToQuote={onJumpToQuote}
              />
            ))}
          </div>
        </Panel>
      )}

      {/* next test */}
      <Panel className="border-l-4 border-l-yolk-ink p-6">
        <div className="flex items-start gap-3">
          <FlaskConical className="mt-0.5 h-5 w-5 shrink-0 text-yolk-ink" aria-hidden="true" />
          <div className="min-w-0">
            <p className="text-[14px] font-semibold text-yolk-ink">Cheapest test to check this</p>
            <h2 className="mt-0.5 text-[18px] font-semibold">{da.disconfirmingExperiment.title}</h2>
            <p className="mt-2 max-w-[75ch] text-[15px] leading-relaxed text-ink-soft">{da.disconfirmingExperiment.action}</p>
            <dl className="mt-3 grid gap-2 sm:grid-cols-[auto_1fr] sm:gap-x-4">
              <dt className="text-[14px] font-semibold">It passes if</dt>
              <dd className="text-[14px] text-ink-soft">{da.disconfirmingExperiment.passThreshold}</dd>
              <dt className="text-[14px] font-semibold">Effort</dt>
              <dd className="text-[14px] text-ink-soft">{da.disconfirmingExperiment.estimatedEffort}</dd>
            </dl>
          </div>
        </div>
      </Panel>

      <div className="flex justify-end">
        <Button variant="ink" size="lg" onClick={onContinue}>
          Record your decision <ArrowRight className="h-4 w-4" />
        </Button>
      </div>
    </div>
  );
}

function Assumption({
  index,
  assumption,
  analysis,
  gradeOf,
  indexOf,
  checked,
  onToggle,
  onJumpToQuote,
}: {
  index: number;
  assumption: AnalyzeResponse["devilsAdvocate"]["challengedAssumptions"][number];
  analysis: AnalyzeResponse;
  gradeOf: (id: string, grade: EvidenceGrade) => EvidenceGrade;
  indexOf: Map<string, number>;
  checked: boolean;
  onToggle: () => void;
  onJumpToQuote: (id: string) => void;
}) {
  const [peek, setPeek] = useState<string | null>(null);
  const quote = analysis.verifiedQuotes.find((q) => q.id === peek);
  const grade = quote ? gradeOf(quote.id, quote.grade) : undefined;
  return (
    <div id={`assumption-${assumption.id}`} className={cn("flex flex-col rounded-md border p-4 transition-colors", checked ? "border-teal-ink/50 bg-teal-soft/50" : "border-rule-strong")}>
      <label className="flex cursor-pointer items-start gap-3">
        <input type="checkbox" checked={checked} onChange={onToggle} className="mt-1 h-4 w-4 shrink-0 accent-[#006b63]" />
        <span>
          <span className="block text-[15px] font-semibold leading-snug">
            {index + 1}. {assumption.assumption}
          </span>
          <span className="mt-1 block text-[14px] leading-relaxed text-ink-soft">{assumption.whyFragile}</span>
        </span>
      </label>
      <div className="mt-3 flex flex-wrap items-center gap-1.5 pl-7">
        <span className="text-[13px] text-graphite">Based on</span>
        {assumption.citedQuoteIds.map((id) => (
          <button
            key={id}
            type="button"
            onClick={() => setPeek((p) => (p === id ? null : id))}
            aria-expanded={peek === id}
            className={cn("rounded border px-2 py-0.5 text-[13px] font-semibold transition-colors", peek === id ? "border-ink bg-ink text-white" : "border-rule-strong bg-sheet hover:border-ink")}
          >
            Quote #{String(indexOf.get(id) ?? 0).padStart(2, "0")}
          </button>
        ))}
        {checked && (
          <span className="ml-auto flex items-center gap-1 text-[13px] font-semibold text-teal-ink">
            <Check className="h-3.5 w-3.5" strokeWidth={3} /> Reviewed
          </span>
        )}
      </div>
      <AnimatePresence initial={false}>
        {quote && grade && (
          <motion.div
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: "auto", opacity: 1 }}
            exit={{ height: 0, opacity: 0, transition: { duration: 0.1 } }}
            transition={{ duration: 0.2, ease: EASE_OUT }}
            className="overflow-hidden pl-7"
          >
            <div className="mt-3 rounded-md bg-paper px-3 py-2">
              <p className="text-[14px] leading-relaxed">“{quote.quote}”</p>
              <p className="mt-1 text-[13px] text-graphite">
                {quote.participantId}, {quote.excerptId} line {quote.lineNumber}, {GRADE_META[grade].label.toLowerCase()}
                {grade !== quote.grade && " (your grade)"}
              </p>
              <button type="button" onClick={() => onJumpToQuote(quote.id)} className="mt-1 inline-flex items-center gap-1 text-[13px] font-semibold underline underline-offset-4">
                Show in transcript <ArrowUpRight className="h-3.5 w-3.5" />
              </button>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
