"use client";

import { AnimatePresence, motion } from "framer-motion";
import { ArrowRight, Check, ChevronDown, Loader2, Lock, Plus, RotateCcw, ShieldCheck, Trash2 } from "lucide-react";
import { useEffect, useMemo, useRef, useState } from "react";
import { redactExcerptsPII } from "@/lib/pii";
import type { AnalyzeResponse, FixturePack, InterviewExcerpt, PreCommitmentPrediction, RunMode } from "@/lib/types";
import { ConfidenceDial } from "./ConfidenceDial";
import { notify } from "./feedback";
import { playTick, playToggle } from "./sound";
import { Button, cn, EASE_OUT, FieldLabel, inputClass, Meta, PREDICTION_LABEL, SPRING, Toggle } from "./ui";

const VERDICTS: Array<{ id: PreCommitmentPrediction; sign: string }> = [
  { id: "survived", sign: "+" },
  { id: "inconclusive", sign: "~" },
  { id: "invalidated", sign: "−" },
];

export interface PredictStageProps {
  packs: FixturePack[];
  selectedFixtureId?: string;
  onSelectPack: (pack: FixturePack) => void;
  hypothesis: string;
  onHypothesisChange: (value: string) => void;
  targetSegment: string;
  onTargetSegmentChange: (value: string) => void;
  whatWouldProveMeWrong: string;
  onWhatWouldProveMeWrongChange: (value: string) => void;
  excerpts: InterviewExcerpt[];
  onExcerptsChange: (next: InterviewExcerpt[]) => void;
  activeExcerptIndex: number;
  onActiveExcerptIndexChange: (index: number) => void;
  prediction: PreCommitmentPrediction | null;
  onPredictionChange: (value: PreCommitmentPrediction) => void;
  confidence: number;
  onConfidenceChange: (value: number) => void;
  simulateHallucination: boolean;
  onSimulateHallucinationChange: (value: boolean) => void;
  mode: RunMode;
  onModeChange: (mode: RunMode) => void;
  onRestoreSample: () => void;
  analysis: AnalyzeResponse | null;
  isLoading: boolean;
  pipelineStep: number;
  errorMessage: string | null;
  onRun: () => void;
  onStartNewRun: () => void;
  onContinue: () => void;
  soundEnabled: boolean;
}

export function PredictStage(props: PredictStageProps) {
  const {
    packs,
    selectedFixtureId,
    onSelectPack,
    hypothesis,
    onHypothesisChange,
    targetSegment,
    onTargetSegmentChange,
    whatWouldProveMeWrong,
    onWhatWouldProveMeWrongChange,
    excerpts,
    onExcerptsChange,
    activeExcerptIndex,
    onActiveExcerptIndexChange,
    analysis,
    soundEnabled,
  } = props;
  const locked = Boolean(analysis);
  const [showKill, setShowKill] = useState(Boolean(whatWouldProveMeWrong));
  const textareaRef = useRef<HTMLTextAreaElement>(null);

  const speakers = useMemo(() => {
    const counts = new Map<string, number>();
    for (const e of excerpts) counts.set(e.participantId, (counts.get(e.participantId) ?? 0) + 1);
    return [...counts.entries()];
  }, [excerpts]);

  const active = excerpts[Math.min(activeExcerptIndex, excerpts.length - 1)];

  useEffect(() => {
    if (textareaRef.current) textareaRef.current.scrollTop = 0;
  }, [active?.id]);

  const updateExcerpt = (patch: Partial<InterviewExcerpt>) => {
    onExcerptsChange(
      excerpts.map((e, i) => {
        if (i !== activeExcerptIndex) return e;
        const merged = { ...e, ...patch };
        if (patch.participantId !== undefined || patch.role !== undefined) {
          merged.participantLabel = `${merged.participantId || "P?"} · ${merged.role || "Interviewee"}`;
        }
        return merged;
      }),
    );
  };

  const addExcerpt = () => {
    const used = new Set(excerpts.map((e) => e.id));
    let n = excerpts.length + 1;
    while (used.has(`INT-${String(n).padStart(2, "0")}`)) n++;
    const id = `INT-${String(n).padStart(2, "0")}`;
    const pid = `P${new Set(excerpts.map((e) => e.participantId)).size + 1}`;
    onExcerptsChange([...excerpts, { id, participantId: pid, participantLabel: `${pid} · Interviewee`, role: "Interviewee", text: "" }]);
    onActiveExcerptIndexChange(excerpts.length);
    playTick(soundEnabled);
    notify(`Added excerpt E${String(excerpts.length + 1).padStart(2, "0")} for ${pid}`, { target: "excerpt-editor", where: "Testimony" });
  };

  const removeExcerpt = () => {
    if (excerpts.length <= 1) return;
    onExcerptsChange(excerpts.filter((_, i) => i !== activeExcerptIndex));
    onActiveExcerptIndexChange(Math.max(0, activeExcerptIndex - 1));
    notify(`Removed excerpt E${String(activeExcerptIndex + 1).padStart(2, "0")}`, { tone: "alert", target: "excerpt-editor", where: "Testimony" });
  };

  const pii = useMemo(() => redactExcerptsPII(excerpts).summary, [excerpts]);

  const maxCount = Math.max(...speakers.map(([, c]) => c), 1);

  return (
    <div className="grid gap-10 xl:grid-cols-12 xl:gap-0">
      {/* ======================================================== CASE FILE */}
      <section id="case-file" className="xl:col-span-7 xl:border-r xl:border-rule xl:pr-10" aria-label="Case file">
        {/* Pack index */}
        <div className="flex items-end justify-between border-b border-ink pb-2">
          <Meta>Case file · sample packs</Meta>
          {!selectedFixtureId && <span className="bg-yolk px-1.5 py-0.5 font-mono text-[11px] font-semibold uppercase tracking-[0.1em] text-ink">Custom input</span>}
        </div>
        <div role="tablist" aria-label="Sample packs" className="grid grid-cols-3 border-b border-rule">
          {packs.map((pack, i) => {
            const selected = pack.id === selectedFixtureId;
            return (
              <button
                key={pack.id}
                type="button"
                role="tab"
                aria-selected={selected}
                disabled={locked}
                onClick={() => {
                  onSelectPack(pack);
                  playTick(soundEnabled);
                }}
                className={cn(
                  "relative flex flex-col justify-between px-3 py-3.5 text-left transition-colors sm:px-4",
                  i > 0 && "border-l border-rule",
                  "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-vermilion disabled:cursor-not-allowed",
                  selected ? "text-paper" : "text-ink hover:bg-vellum/70",
                )}
              >
                {selected && <motion.span layoutId="pack-block" transition={SPRING} className="absolute inset-0 bg-ink" />}
                <div>
                  <span className={cn("relative block font-mono text-[11.5px] tnum", selected ? "text-yolk" : "text-graphite")}>{String.fromCharCode(65 + i)}</span>
                  <span className="font-display relative mt-1 block min-h-[2.05em] text-[22px] uppercase leading-[0.95] sm:text-[25px]">{pack.title}</span>
                </div>
                <span className={cn("relative mt-2 block line-clamp-2 text-[12px] leading-snug", selected ? "text-paper/75" : "text-graphite")}>{pack.badge}</span>
              </button>
            );
          })}
        </div>

        {/* Hypothesis */}
        <div className="mt-8 grid gap-6">
          <div>
            <FieldLabel htmlFor="hypothesis" hint={`${hypothesis.length}/700`}>
              Hypothesis on trial
            </FieldLabel>
            <textarea
              id="hypothesis"
              rows={3}
              maxLength={700}
              disabled={locked}
              value={hypothesis}
              onChange={(e) => onHypothesisChange(e.target.value)}
              className="w-full resize-none border-0 border-b-2 border-ink bg-transparent px-0 py-2 text-[21px] leading-snug text-ink focus:border-vermilion focus:outline-none disabled:text-ink-soft"
            />
          </div>
          <div className="grid gap-6 sm:grid-cols-[1fr_auto] sm:items-end">
            <div>
              <FieldLabel htmlFor="segment">Target segment</FieldLabel>
              <input id="segment" maxLength={300} disabled={locked} value={targetSegment} onChange={(e) => onTargetSegmentChange(e.target.value)} className={inputClass} />
            </div>
            <button
              type="button"
              onClick={() => setShowKill((s) => !s)}
              aria-expanded={showKill}
              className="flex h-[42px] items-center gap-1.5 font-mono text-[11.5px] font-semibold uppercase tracking-[0.1em] text-ink-soft hover:text-ink"
            >
              <ChevronDown className={cn("h-3.5 w-3.5 transition-transform duration-200", showKill && "rotate-180")} /> Kill criterion
            </button>
          </div>
          <AnimatePresence initial={false}>
            {showKill && (
              <motion.div
                initial={{ height: 0, opacity: 0 }}
                animate={{ height: "auto", opacity: 1 }}
                exit={{ height: 0, opacity: 0, transition: { duration: 0.12 } }}
                transition={{ duration: 0.24, ease: EASE_OUT }}
                className="overflow-hidden"
              >
                <FieldLabel htmlFor="kill" hint="Optional">
                  What would prove me wrong
                </FieldLabel>
                <textarea
                  id="kill"
                  rows={2}
                  maxLength={700}
                  disabled={locked}
                  value={whatWouldProveMeWrong}
                  onChange={(e) => onWhatWouldProveMeWrongChange(e.target.value)}
                  className={cn(inputClass, "resize-none")}
                />
              </motion.div>
            )}
          </AnimatePresence>
        </div>

        {/* Testimony */}
        <div className="mt-10">
          <div className="flex items-end justify-between border-b border-ink pb-2">
            <Meta>Testimony</Meta>
            <span className="font-mono text-[11.5px] text-graphite tnum">
              {excerpts.length} excerpts · {speakers.length} people
            </span>
          </div>

          {/* speaker concentration preview */}
          <div className="mt-3 flex h-9 items-stretch gap-[3px]" aria-label="Speakers and how often they appear">
            {speakers.map(([pid, count]) => (
              <button
                key={pid}
                type="button"
                onClick={() => {
                  const idx = excerpts.findIndex((e) => e.participantId === pid);
                  onActiveExcerptIndexChange(idx);
                  notify(`Showing E${String(idx + 1).padStart(2, "0")}, the first excerpt from ${pid}`, { target: "excerpt-editor", where: "Testimony" });
                }}
                style={{ flexGrow: count }}
                title={count > 1 ? `${pid} speaks in ${count} excerpts` : pid}
                className={cn(
                  "relative flex min-w-[52px] basis-0 items-center justify-between px-2 font-mono text-[11.5px] font-semibold transition-colors",
                  active?.participantId === pid
                    ? "bg-ink text-paper"
                    : count > 1
                      ? "border border-vermilion/50 bg-vermilion-soft text-vermilion-ink hover:bg-vermilion-chip/60"
                      : "bg-vellum text-ink-soft hover:bg-fog-soft",
                )}
              >
                <span>{pid}</span>
                {count > 1 && <span className={cn("tnum", active?.participantId === pid && "text-yolk")}>×{count}</span>}
                <span
                  className={cn("absolute bottom-0 left-0 h-[3px]", active?.participantId === pid ? "bg-yolk" : count > 1 ? "bg-vermilion" : "bg-ink/70")}
                  style={{ width: `${(count / maxCount) * 100}%` }}
                />
              </button>
            ))}
          </div>

          <div className="mt-4 flex items-center overflow-x-auto overflow-y-hidden border-y border-rule scroll-ledger" role="tablist" aria-label="Excerpts">
            {excerpts.map((excerpt, index) => {
              const selected = index === activeExcerptIndex;
              return (
                <button
                  key={excerpt.id}
                  type="button"
                  role="tab"
                  aria-selected={selected}
                  onClick={() => onActiveExcerptIndexChange(index)}
                  className={cn(
                    "relative shrink-0 border-r border-rule px-3 py-2.5 font-mono text-[12px] font-medium tnum transition-colors",
                    selected ? "bg-sheet text-ink" : "text-graphite hover:text-ink",
                  )}
                >
                  E{String(index + 1).padStart(2, "0")} · {excerpt.participantId}
                  {selected && <motion.span layoutId="excerpt-rule" transition={SPRING} className="absolute inset-x-0 bottom-0 h-[2px] bg-vermilion" />}
                </button>
              );
            })}
            {!locked && excerpts.length < 12 && (
              <button
                type="button"
                onClick={addExcerpt}
                className="flex shrink-0 items-center gap-1 px-3 py-2.5 font-mono text-[12px] font-semibold text-ink-soft hover:text-ink"
              >
                <Plus className="h-3 w-3" /> Add
              </button>
            )}
          </div>

          <AnimatePresence mode="wait" initial={false}>
            {active && (
              <motion.div
                key={active.id}
                initial={{ opacity: 0, y: 6 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -4, transition: { duration: 0.1 } }}
                transition={{ duration: 0.2, ease: EASE_OUT }}
                id="excerpt-editor"
                className="mt-4 grid gap-3"
              >
                <div className="grid gap-3 sm:grid-cols-[110px_1fr]">
                  <div>
                    <FieldLabel htmlFor="pid">Speaker</FieldLabel>
                    <input
                      id="pid"
                      disabled={locked}
                      value={active.participantId}
                      maxLength={24}
                      onChange={(e) => updateExcerpt({ participantId: e.target.value.replace(/[^a-zA-Z0-9_-]/g, "") })}
                      className={cn(inputClass, "font-mono text-[13px]")}
                    />
                  </div>
                  <div>
                    <FieldLabel htmlFor="role">Role</FieldLabel>
                    <input id="role" disabled={locked} value={active.role} maxLength={120} onChange={(e) => updateExcerpt({ role: e.target.value })} className={inputClass} />
                  </div>
                </div>
                <div>
                  <FieldLabel
                    htmlFor="excerpt-text"
                    hint={
                      <span className={cn("inline-flex items-center gap-1", pii.redactedCount ? "text-vermilion-ink" : "text-teal-ink")}>
                        <ShieldCheck className="h-3.5 w-3.5" />
                        {pii.redactedCount ? `${pii.redactedCount} PII item(s) will be redacted` : "No PII detected"}
                      </span>
                    }
                  >
                    {active.participantLabel}
                  </FieldLabel>
                  <textarea
                    ref={textareaRef}
                    id="excerpt-text"
                    rows={8}
                    disabled={locked}
                    value={active.text}
                    placeholder="Paste one interview excerpt. One speaker turn per line works best."
                    onChange={(e) => updateExcerpt({ text: e.target.value })}
                    className={cn(inputClass, "scroll-ledger resize-y font-mono text-[12.5px] leading-relaxed")}
                  />
                </div>
                {!locked && excerpts.length > 1 && (
                  <div className="flex justify-end">
                    <Button variant="quiet" size="sm" onClick={removeExcerpt}>
                      <Trash2 className="h-3.5 w-3.5" /> Remove excerpt
                    </Button>
                  </div>
                )}
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      </section>

      {/* ======================================================== BELIEF */}
      <section className="xl:col-span-5 xl:pl-10" aria-label="Your belief">
        <div className="xl:sticky xl:top-8">
          <BeliefPlate {...props} replayNeedsPack={props.mode === "replay" && !selectedFixtureId} />
        </div>
      </section>
    </div>
  );
}

function BeliefPlate({
  prediction,
  onPredictionChange,
  confidence,
  onConfidenceChange,
  simulateHallucination,
  onSimulateHallucinationChange,
  analysis,
  mode,
  onModeChange,
  onRestoreSample,
  isLoading,
  pipelineStep,
  errorMessage,
  onRun,
  onStartNewRun,
  onContinue,
  soundEnabled,
  replayNeedsPack,
}: PredictStageProps & { replayNeedsPack: boolean }) {
  const locked = Boolean(analysis);
  const shownPrediction = analysis?.calibration.lockedPrediction ?? prediction;
  const shownConfidence = analysis?.calibration.lockedConfidence ?? confidence;

  return (
    <div id="belief-plate" className="relative border border-ink bg-sheet">
      <div className="flex items-center justify-between border-b border-ink px-5 py-2.5">
        <Meta className="text-ink">Pre-commitment</Meta>
        <AnimatePresence>
          {locked && (
            <motion.span
              initial={{ scale: 1.6, opacity: 0, rotate: -12 }}
              animate={{ scale: 1, opacity: 1, rotate: -4 }}
              transition={{ type: "spring", stiffness: 500, damping: 18 }}
              className="flex items-center gap-1.5 border-2 border-ink bg-yolk px-2 py-0.5 font-mono text-[11.5px] font-bold uppercase tracking-[0.08em]"
            >
              <Lock className="h-3 w-3" strokeWidth={2.5} /> Locked
            </motion.span>
          )}
        </AnimatePresence>
      </div>

      <div className="px-5 pt-4 sm:px-6">
        <h2 className="font-display text-[30px] uppercase leading-[0.9]">
          Before you read a word,
          <span className="font-display-light block normal-case text-vermilion-ink">what do you believe?</span>
        </h2>

        <div role="radiogroup" aria-label="Predicted outcome" className="mt-3.5 grid grid-cols-3 border border-ink">
          {VERDICTS.map(({ id, sign }, i) => {
            const selected = shownPrediction === id;
            return (
              <button
                key={id}
                type="button"
                role="radio"
                aria-checked={selected}
                disabled={locked || isLoading}
                onClick={() => {
                  onPredictionChange(id);
                  notify(`Prediction set to ${PREDICTION_LABEL[id]}`, { tone: "belief", target: "belief-plate", where: "Pre-commitment", noScroll: true });
                  playTick(soundEnabled);
                }}
                className={cn(
                  "relative flex flex-col items-start gap-0.5 px-3 py-2.5 text-left disabled:cursor-not-allowed",
                  i > 0 && "border-l border-ink",
                  "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-vermilion",
                )}
              >
                {selected && <motion.span layoutId="verdict-fill" transition={SPRING} className="absolute inset-0 bg-yolk" />}
                <span className="relative font-mono text-[20px] font-semibold leading-none">{sign}</span>
                <span className="relative text-[13px] font-semibold">{PREDICTION_LABEL[id]}</span>
              </button>
            );
          })}
        </div>

        <div className="mt-3">
          <ConfidenceDial value={shownConfidence} onChange={onConfidenceChange} disabled={locked || isLoading} soundEnabled={soundEnabled} />
        </div>
      </div>

      {!locked && (
        <div className="mt-3 border-t border-rule px-5 py-3 sm:px-6">
          <Toggle
            checked={simulateHallucination}
            onChange={(next) => {
              onSimulateHallucinationChange(next);
              notify(next ? "A fake quote will be planted for the verifier to catch" : "No fake quote will be planted", { tone: next ? "alert" : "neutral", where: "Pre-commitment" });
              playToggle(soundEnabled, next);
            }}
            label="Plant a fake quote"
            description="Demo: injects one fabricated quote so you can watch the verifier catch it."
          />
        </div>
      )}

      <div className="border-t border-ink p-4 sm:px-6 sm:py-4">
        <AnimatePresence mode="wait" initial={false}>
          {isLoading ? (
            <motion.div key="progress" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
              <Pipeline step={pipelineStep} mode={mode} />
            </motion.div>
          ) : locked ? (
            <motion.div key="locked" initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} className="grid gap-2">
              <Button variant="ink" size="lg" onClick={onContinue} className="w-full">
                Open the evidence <ArrowRight className="h-4 w-4" />
              </Button>
              <Button variant="quiet" size="sm" onClick={onStartNewRun} className="w-full">
                <RotateCcw className="h-3.5 w-3.5" /> Start a new run
              </Button>
            </motion.div>
          ) : (
            <motion.div key="cta" initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }}>
              <Button variant="yolk" size="lg" className="w-full text-[15px] font-semibold" disabled={!prediction || replayNeedsPack} onClick={onRun}>
                <Lock className="h-4 w-4" strokeWidth={2.2} /> Lock belief & run audit
              </Button>
              {replayNeedsPack && (
                <div className="mt-2.5 border border-vermilion/40 bg-vermilion-soft px-3 py-2 text-center text-[12.5px] text-ink">
                  <p>Replay uses bundled packs. Run your edits with free Live AI or restore a sample:</p>
                  <div className="mt-2 flex items-center justify-center gap-3 font-mono text-[11px] font-semibold uppercase tracking-[0.08em]">
                    <button type="button" onClick={() => onModeChange("live")} className="underline decoration-ink underline-offset-4 hover:text-vermilion-ink">
                      Switch to Live
                    </button>
                    <span className="text-graphite">·</span>
                    <button type="button" onClick={onRestoreSample} className="underline decoration-ink underline-offset-4 hover:text-vermilion-ink">
                      Restore sample
                    </button>
                  </div>
                </div>
              )}
            </motion.div>
          )}
        </AnimatePresence>
        <AnimatePresence>
          {errorMessage && (
            <motion.p
              role="alert"
              initial={{ opacity: 0, height: 0 }}
              animate={{ opacity: 1, height: "auto" }}
              exit={{ opacity: 0, height: 0 }}
              className="mt-3 overflow-hidden border-l-4 border-vermilion bg-vermilion-soft px-3 py-2 text-[13.5px] text-ink"
            >
              {errorMessage}
            </motion.p>
          )}
        </AnimatePresence>
      </div>
    </div>
  );
}

function Pipeline({ step, mode }: { step: number; mode: RunMode }) {
  const replay = mode === "replay";
  const steps = [
    { label: "Redact PII", detail: "deterministic · before any model call" },
    { label: replay ? "Load recorded extraction" : "Call 1 · extract & grade", detail: replay ? "bundled replay · no model call" : "groq free · gpt-oss-20b" },
    { label: "Verify every quote verbatim", detail: "code check against the transcript" },
    { label: replay ? "Load recorded counter-case" : "Call 2 · devil's advocate", detail: replay ? "bundled replay · no model call" : "groq free · gpt-oss-120b" },
  ];
  return (
    <ol id="pipeline" className="grid gap-0 border-l-2 border-ink" aria-live="polite">
      {steps.map((s, index) => {
        const done = index < step;
        const current = index === step;
        return (
          <li key={s.label} className="relative flex items-center gap-3 py-2 pl-4">
            <span
              className={cn(
                "absolute -left-[7px] grid h-3 w-3 place-items-center border-2 border-ink",
                done ? "bg-teal" : current ? "bg-yolk" : "bg-sheet",
              )}
            />
            <span className="flex-1">
              <span className={cn("block text-[13px] font-semibold", done || current ? "text-ink" : "text-graphite")}>{s.label}</span>
              <span className="block font-mono text-[11px] uppercase tracking-[0.08em] text-graphite">{s.detail}</span>
            </span>
            {done ? (
              <motion.span initial={{ scale: 0.4 }} animate={{ scale: 1 }} transition={SPRING}>
                <Check className="h-4 w-4 text-teal-ink" strokeWidth={3} />
              </motion.span>
            ) : current ? (
              <Loader2 className="h-4 w-4 animate-spin text-ink" />
            ) : null}
          </li>
        );
      })}
    </ol>
  );
}
