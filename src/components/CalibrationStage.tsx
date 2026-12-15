"use client";

import { AnimatePresence, motion } from "framer-motion";
import { AlertTriangle, ArrowRight, ArrowUpRight, Check, FlaskConical } from "lucide-react";
import { useState } from "react";
import type { AnalyzeResponse } from "@/lib/types";
import { notify } from "./feedback";
import { playToggle } from "./sound";
import { Button, cn, EASE_OUT, GRADE_META, Odometer, Panel, PREDICTION_LABEL, SectionTitle, SIGNAL_META } from "./ui";

function Bar({ label, value, tone }: { label: string; value: number; tone: string }) {
  return (
    <div className="grid grid-cols-[minmax(0,10rem)_1fr_3.5rem] items-center gap-3">
      <span className="text-[14px] text-ink-soft">{label}</span>
      <span className="h-3 overflow-hidden rounded-full bg-vellum">
        <motion.span
          className={cn("block h-full origin-left rounded-full", tone)}
          style={{ width: `${Math.max(0, Math.min(100, value))}%` }}
          initial={{ scaleX: 0 }}
          animate={{ scaleX: 1 }}
          transition={{ duration: 0.7, ease: EASE_OUT }}
        />
      </span>
      <span className="text-right text-[14px] font-semibold tnum">{value}%</span>
    </div>
  );
}

export function CalibrationStage({
  analysis,
  challengedAssumptionIds,
  onToggleAssumption,
  onJumpToQuote,
  onContinue,
  soundEnabled,
}: {
  analysis: AnalyzeResponse;
  challengedAssumptionIds: string[];
  onToggleAssumption: (id: string) => void;
  onJumpToQuote: (quoteId: string) => void;
  onContinue: () => void;
  soundEnabled: boolean;
}) {
  const cal = analysis.calibration;
  const hardPct = Math.round(analysis.composition.hardEvidenceRatio * 100);
  const gap = cal.lockedConfidence - hardPct;
  const signal = SIGNAL_META[cal.evidenceSignal];
  const da = analysis.devilsAdvocate;
  const indexOf = new Map(analysis.verifiedQuotes.map((q, i) => [q.id, i + 1]));
  const reviewed = challengedAssumptionIds.filter((id) => da.challengedAssumptions.some((a) => a.id === id)).length;

  return (
    <div className="grid gap-6">
      {/* comparison */}
      <Panel className="p-6">
        <SectionTitle>Your prediction against the evidence</SectionTitle>
        <div className="mt-5 grid gap-6 sm:grid-cols-2">
          <div className="rounded-md bg-yolk-soft p-4">
            <p className="text-[14px] font-semibold text-yolk-ink">You predicted</p>
            <p className="mt-1 text-[36px] font-semibold leading-tight">
              <Odometer value={cal.lockedConfidence} suffix="%" />
            </p>
            <p className="text-[15px] text-ink">sure the hypothesis is {PREDICTION_LABEL[cal.lockedPrediction].toLowerCase()}</p>
          </div>
          <div className={cn("rounded-md p-4", signal.bg)}>
            <p className={cn("text-[14px] font-semibold", signal.text)}>The interviews show</p>
            <p className="mt-1 text-[36px] font-semibold leading-tight text-teal-ink">
              <Odometer value={hardPct} suffix="%" />
            </p>
            <p className="text-[15px] text-ink">
              hard evidence, signal: <span className={cn("font-semibold", signal.text)}>{signal.label.toLowerCase()}</span>
            </p>
          </div>
        </div>
        <div className="mt-6 grid gap-2.5" aria-hidden="true">
          <Bar label="Your confidence" value={cal.lockedConfidence} tone="bg-yolk-ink" />
          <Bar label="Hard evidence" value={hardPct} tone="bg-teal-ink" />
        </div>
        <p className="mt-3 text-[15px] text-ink">
          {Math.abs(gap) < 10
            ? "Your confidence is close to the share of hard evidence."
            : gap > 0
              ? `Your confidence is ${gap} points higher than the share of hard evidence.`
              : `Your confidence is ${Math.abs(gap)} points lower than the share of hard evidence.`}
        </p>

        <div className="mt-6 border-t border-rule pt-5">
          <p className="text-[16px] font-semibold leading-relaxed">{cal.calibrationHeadline}</p>
          {cal.warnings.length > 0 && (
            <ul className="mt-3 grid gap-2">
              {cal.warnings.map((w) => (
                <li key={w} className="flex gap-2.5 text-[14px] leading-relaxed text-ink-soft">
                  <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-vermilion-ink" aria-hidden="true" />
                  {w}
                </li>
              ))}
            </ul>
          )}
        </div>
      </Panel>

      {/* counter-argument */}
      <Panel className="p-6">
        <SectionTitle hint={analysis.isRecordedReplay ? "Sample run" : da.status === "completed" ? "Second AI model" : da.status === "fallback_used" ? "Backup AI model" : "Skipped: rate limit"}>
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
                indexOf={indexOf}
                checked={challengedAssumptionIds.includes(a.id)}
                onToggle={() => {
                  const nowChecked = !challengedAssumptionIds.includes(a.id);
                  onToggleAssumption(a.id);
                  playToggle(soundEnabled, nowChecked);
                  notify(`Assumption ${i + 1} ${nowChecked ? "marked as reviewed" : "unmarked"} (${reviewed + (nowChecked ? 1 : -1)} of ${da.challengedAssumptions.length}). Also updated in step 4`, {
                    tone: nowChecked ? "hard" : "neutral",
                    target: `assumption-${a.id}`,
                    where: "Assumptions",
                    noScroll: true,
                  });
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
  indexOf,
  checked,
  onToggle,
  onJumpToQuote,
}: {
  index: number;
  assumption: AnalyzeResponse["devilsAdvocate"]["challengedAssumptions"][number];
  analysis: AnalyzeResponse;
  indexOf: Map<string, number>;
  checked: boolean;
  onToggle: () => void;
  onJumpToQuote: (id: string) => void;
}) {
  const [peek, setPeek] = useState<string | null>(null);
  const quote = analysis.verifiedQuotes.find((q) => q.id === peek);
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
        {quote && (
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
                {quote.participantId}, {quote.excerptId} line {quote.lineNumber}, {GRADE_META[quote.grade].label.toLowerCase()}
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
