"use client";

import { AnimatePresence, motion } from "framer-motion";
import { ArrowRight, Check, ChevronDown, Eye, EyeOff, Loader2, Lock, Plus, RotateCcw, ShieldCheck, Trash2, Zap } from "lucide-react";
import { useEffect, useMemo, useRef, useState } from "react";
import { redactExcerptsPII } from "@/lib/pii";
import type { AnalyzeResponse, FixturePack, InterviewExcerpt, PreCommitmentPrediction, RunMode } from "@/lib/types";
import { Button, cn, confidenceLabel, EASE_OUT, FieldLabel, inputClass, Odometer, Panel, PREDICTION_LABEL, SectionTitle, Toggle } from "./ui";

const VERDICTS: Array<{ id: PreCommitmentPrediction; blurb: string }> = [
  { id: "survived", blurb: "Interviews will back it" },
  { id: "inconclusive", blurb: "Could go either way" },
  { id: "invalidated", blurb: "Interviews will contradict it" },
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
  confidenceTouched: boolean;
  onConfidenceChange: (value: number) => void;
  simulateHallucination: boolean;
  onSimulateHallucinationChange: (value: boolean) => void;
  mode: RunMode;
  liveReady: boolean;
  onSwitchToLive: () => void;
  lastPackTitle?: string;
  onResetToSample: () => void;
  analysis: AnalyzeResponse | null;
  isLoading: boolean;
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
    analysis,
  } = props;
  const locked = Boolean(analysis);
  const [showKill, setShowKill] = useState(false);

  return (
    <div className="grid gap-5 xl:grid-cols-[minmax(0,1.4fr)_minmax(0,1fr)] xl:gap-6">
      {/* A: sample + hypothesis */}
      <div className="grid content-start gap-5 xl:col-start-1 xl:row-start-1">
        <Panel id="case-file" className="p-5">
          <SectionTitle hint={!selectedFixtureId ? "Your own input" : undefined}>1. Choose an interview set</SectionTitle>
          <div role="radiogroup" aria-label="Sample interview sets" className="mt-3 grid gap-2 sm:grid-cols-3">
            {packs.map((pack) => {
              const selected = pack.id === selectedFixtureId;
              return (
                <button
                  key={pack.id}
                  type="button"
                  role="radio"
                  aria-checked={selected}
                  disabled={locked}
                  onClick={() => onSelectPack(pack)}
                  className={cn(
                    "flex h-full min-w-0 flex-col items-start rounded-md border p-3 text-left transition-colors disabled:cursor-not-allowed",
                    selected ? "border-ink bg-vellum" : "border-rule-strong hover:border-ink",
                  )}
                >
                  <span className="flex w-full items-start justify-between gap-2">
                    <span className="text-[15px] font-semibold leading-tight">{pack.title}</span>
                    {selected && <Check className="mt-0.5 h-4 w-4 shrink-0" strokeWidth={2.5} aria-hidden="true" />}
                  </span>
                  <span className="mt-1 line-clamp-2 text-[13px] leading-snug text-graphite">{pack.subtitle}</span>
                </button>
              );
            })}
          </div>
        </Panel>

        <Panel className="grid gap-4 p-5">
          <SectionTitle>2. State your hypothesis</SectionTitle>
          <div>
            <FieldLabel htmlFor="hypothesis" hint={`${hypothesis.length} / 700`}>
              Hypothesis
            </FieldLabel>
            <textarea
              id="hypothesis"
              rows={2}
              maxLength={700}
              disabled={locked}
              value={hypothesis}
              onChange={(e) => onHypothesisChange(e.target.value)}
              className={cn(inputClass, "auto-grow resize-none leading-relaxed")}
            />
          </div>
          <div>
            <FieldLabel htmlFor="segment">Target customers</FieldLabel>
            <input id="segment" maxLength={300} disabled={locked} value={targetSegment} onChange={(e) => onTargetSegmentChange(e.target.value)} className={inputClass} />
          </div>
          <div>
            <button
              type="button"
              onClick={() => setShowKill((s) => !s)}
              aria-expanded={showKill}
              aria-controls="kill-field"
              className="flex items-center gap-1.5 text-[14px] font-semibold text-ink-soft hover:text-ink"
            >
              <ChevronDown className={cn("h-4 w-4 transition-transform duration-200", showKill && "rotate-180")} aria-hidden="true" />
              What would prove you wrong? (optional)
            </button>
            <AnimatePresence initial={false}>
              {showKill && (
                <motion.div
                  id="kill-field"
                  initial={{ height: 0, opacity: 0 }}
                  animate={{ height: "auto", opacity: 1 }}
                  exit={{ height: 0, opacity: 0, transition: { duration: 0.12 } }}
                  transition={{ duration: 0.2, ease: EASE_OUT }}
                  className="overflow-hidden"
                >
                  <label htmlFor="kill" className="sr-only">
                    What would prove you wrong
                  </label>
                  <textarea
                    id="kill"
                    rows={2}
                    maxLength={700}
                    disabled={locked}
                    value={whatWouldProveMeWrong}
                    onChange={(e) => onWhatWouldProveMeWrongChange(e.target.value)}
                    className={cn(inputClass, "auto-grow mt-2 resize-none")}
                  />
                </motion.div>
              )}
            </AnimatePresence>
          </div>
        </Panel>
      </div>

      {/* B: prediction (sticky on desktop, directly after the hypothesis on smaller screens) */}
      <div className="xl:sticky xl:top-6 xl:col-start-2 xl:row-span-2 xl:row-start-1 xl:self-start">
        <PredictionPanel {...props} />
      </div>

      {/* C: interview notes, closed by default so they cannot spoil the prediction */}
      <div className="xl:col-start-1 xl:row-start-2">
        <InterviewsDrawer {...props} excerpts={excerpts} />
      </div>
    </div>
  );
}

// ===========================================================================
function InterviewsDrawer({
  excerpts,
  onExcerptsChange,
  activeExcerptIndex,
  onActiveExcerptIndexChange,
  analysis,
}: PredictStageProps) {
  const locked = Boolean(analysis);
  const [open, setOpen] = useState(false);
  const [showRedacted, setShowRedacted] = useState(false);
  const textRef = useRef<HTMLTextAreaElement>(null);

  const counts = useMemo(() => {
    const m = new Map<string, number>();
    for (const e of excerpts) m.set(e.participantId, (m.get(e.participantId) ?? 0) + 1);
    return m;
  }, [excerpts]);
  const repeated = [...counts.entries()].filter(([, n]) => n > 1).map(([pid]) => pid);
  const active = excerpts[Math.min(activeExcerptIndex, excerpts.length - 1)];

  // Scan every excerpt, not just the open one.
  const redaction = useMemo(() => redactExcerptsPII(excerpts), [excerpts]);
  const redactedActive = redaction.excerpts[Math.min(activeExcerptIndex, excerpts.length - 1)];

  // Notes always open at line 1 when switching interviews.
  useEffect(() => {
    if (textRef.current) textRef.current.scrollTop = 0;
  }, [activeExcerptIndex, open, showRedacted]);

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
    const pid = `P${counts.size + 1}`;
    onExcerptsChange([...excerpts, { id, participantId: pid, participantLabel: `${pid} · Interviewee`, role: "Interviewee", text: "" }]);
    onActiveExcerptIndexChange(excerpts.length);
  };

  const removeExcerpt = () => {
    if (excerpts.length <= 1) return;
    onExcerptsChange(excerpts.filter((_, i) => i !== activeExcerptIndex));
    onActiveExcerptIndexChange(Math.max(0, activeExcerptIndex - 1));
  };

  return (
    <Panel className="overflow-hidden">
      <button
        type="button"
        onClick={() => setOpen((o) => !o)}
        aria-expanded={open}
        aria-controls="interviews-body"
        className="flex w-full items-center justify-between gap-4 px-5 py-4 text-left hover:bg-paper"
      >
        <span>
          <span className="block text-[16px] font-semibold">
            {open ? "Hide" : "Inspect or edit"} {excerpts.length} interview excerpts
          </span>
          <span className="block text-[13px] text-graphite">
            {counts.size} people
            {repeated.length ? `, ${repeated.join(" and ")} appear more than once` : ""}
            {" · "}
            {redaction.summary.redactedCount
              ? `${redaction.summary.redactedCount} personal detail(s) will be hidden`
              : "no personal details found"}
            {!locked && " · reading these first can bias your prediction"}
          </span>
        </span>
        <ChevronDown className={cn("h-5 w-5 shrink-0 transition-transform duration-200", open && "rotate-180")} aria-hidden="true" />
      </button>

      <AnimatePresence initial={false}>
        {open && (
          <motion.div
            id="interviews-body"
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: "auto", opacity: 1 }}
            exit={{ height: 0, opacity: 0, transition: { duration: 0.12 } }}
            transition={{ duration: 0.22, ease: EASE_OUT }}
            className="overflow-hidden"
          >
            <div className="border-t border-rule px-5 py-5">
              <ul id="excerpt-list" className="divide-y divide-rule overflow-hidden rounded-md border border-rule" aria-label="Interviews">
                {excerpts.map((excerpt, index) => {
                  const selected = index === activeExcerptIndex;
                  return (
                    <li key={excerpt.id}>
                      <button
                        type="button"
                        onClick={() => onActiveExcerptIndexChange(index)}
                        aria-pressed={selected}
                        className={cn("grid w-full grid-cols-[auto_1fr_auto] items-center gap-3 px-4 py-2.5 text-left transition-colors", selected ? "bg-vellum" : "hover:bg-paper")}
                      >
                        <span className="font-mono text-[13px] font-semibold text-graphite tnum">#{index + 1}</span>
                        <span className="min-w-0 truncate text-[14px] font-semibold">
                          {excerpt.participantId} · {excerpt.role || "Interviewee"}
                        </span>
                        {(counts.get(excerpt.participantId) ?? 0) > 1 ? (
                          <span className="rounded bg-yolk-soft px-2 py-0.5 text-[12px] font-semibold text-yolk-ink">Same person ×{counts.get(excerpt.participantId)}</span>
                        ) : (
                          <span />
                        )}
                      </button>
                    </li>
                  );
                })}
              </ul>
              {!locked && excerpts.length < 12 && (
                <Button variant="outline" size="sm" className="mt-3" onClick={addExcerpt}>
                  <Plus className="h-4 w-4" aria-hidden="true" /> Add interview
                </Button>
              )}

              {active && (
                <div id="excerpt-editor" className="mt-5 grid gap-3 border-t border-rule pt-5">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <p className="text-[15px] font-semibold">Interview #{activeExcerptIndex + 1}</p>
                    <span className="flex gap-1">
                      <Button variant="quiet" size="sm" onClick={() => setShowRedacted((s) => !s)} aria-pressed={showRedacted}>
                        {showRedacted ? <EyeOff className="h-4 w-4" aria-hidden="true" /> : <Eye className="h-4 w-4" aria-hidden="true" />}
                        {showRedacted ? "Show original" : "Preview redacted text"}
                      </Button>
                      {!locked && excerpts.length > 1 && (
                        <Button variant="quiet" size="sm" onClick={removeExcerpt}>
                          <Trash2 className="h-4 w-4" aria-hidden="true" /> Remove
                        </Button>
                      )}
                    </span>
                  </div>
                  <div className="grid gap-3 sm:grid-cols-[140px_1fr]">
                    <div>
                      <FieldLabel htmlFor="pid">Person ID</FieldLabel>
                      <input
                        id="pid"
                        disabled={locked}
                        value={active.participantId}
                        maxLength={24}
                        onChange={(e) => updateExcerpt({ participantId: e.target.value.replace(/[^a-zA-Z0-9_-]/g, "") })}
                        className={cn(inputClass, "font-mono")}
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
                        <span className={cn("inline-flex items-center gap-1", redaction.summary.redactedCount ? "text-vermilion-ink" : "text-teal-ink")}>
                          <ShieldCheck className="h-4 w-4" aria-hidden="true" />
                          {redaction.summary.redactedCount
                            ? `${redaction.summary.redactedCount} hidden across all interviews (${redaction.summary.categories.join(", ")})`
                            : "No personal details in any interview"}
                        </span>
                      }
                    >
                      {showRedacted ? "Redacted notes (what the AI will see)" : "Interview notes"}
                    </FieldLabel>
                    <textarea
                      ref={textRef}
                      id="excerpt-text"
                      rows={8}
                      disabled={locked}
                      readOnly={showRedacted}
                      value={showRedacted ? (redactedActive?.text ?? "") : active.text}
                      placeholder="Paste the interview notes. One speaker per line works best."
                      onChange={(e) => !showRedacted && updateExcerpt({ text: e.target.value })}
                      className={cn(inputClass, "scroll-ledger resize-y font-mono text-[14px] leading-6", showRedacted && "bg-paper")}
                    />
                  </div>
                </div>
              )}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </Panel>
  );
}

// ===========================================================================
function PredictionPanel({
  prediction,
  onPredictionChange,
  confidence,
  confidenceTouched,
  onConfidenceChange,
  simulateHallucination,
  onSimulateHallucinationChange,
  analysis,
  mode,
  liveReady,
  onSwitchToLive,
  lastPackTitle,
  onResetToSample,
  selectedFixtureId,
  isLoading,
  errorMessage,
  onRun,
  onStartNewRun,
  onContinue,
}: PredictStageProps) {
  const locked = Boolean(analysis);
  const shownPrediction = analysis?.calibration.lockedPrediction ?? prediction;
  const shownConfidence = analysis?.calibration.lockedConfidence ?? confidence;
  const replayNeedsPack = mode === "replay" && !selectedFixtureId && !locked;

  return (
    <Panel id="belief-plate" className={cn("p-5", locked && "border-yolk-ink/40")}>
      <div className="flex items-start justify-between gap-3">
        <SectionTitle>3. Your prediction</SectionTitle>
        {locked && (
          <span className="flex items-center gap-1.5 rounded bg-yolk-soft px-2 py-1 text-[13px] font-semibold text-yolk-ink">
            <Lock className="h-3.5 w-3.5" aria-hidden="true" /> Saved
          </span>
        )}
      </div>
      <p className="mt-1 text-[14px] text-graphite">Will the interviews support your hypothesis? Choose before you read them.</p>

      <fieldset className="mt-4">
        <legend className="sr-only">Predicted outcome</legend>
        <div className="grid grid-cols-3 gap-2">
          {VERDICTS.map(({ id, blurb }) => {
            const selected = shownPrediction === id;
            return (
              <label
                key={id}
                className={cn(
                  "flex cursor-pointer flex-col gap-0.5 rounded-md border px-3 py-2.5 transition-colors has-[:focus-visible]:outline has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-ink",
                  selected ? "border-ink bg-yolk-soft" : "border-rule-strong hover:border-ink",
                  (locked || isLoading) && "cursor-not-allowed",
                )}
              >
                <span className="flex items-center gap-2">
                  <input
                    type="radio"
                    name="prediction"
                    className="h-4 w-4 accent-[#253122]"
                    checked={selected}
                    disabled={locked || isLoading}
                    onChange={() => onPredictionChange(id)}
                  />
                  <span className="text-[14px] font-semibold leading-tight">{PREDICTION_LABEL[id]}</span>
                </span>
                <span className="text-[12px] leading-snug text-graphite">{blurb}</span>
              </label>
            );
          })}
        </div>
        {!shownPrediction && <p className="mt-2 text-[13px] text-graphite">Nothing is selected yet. Pick the outcome you expect.</p>}
      </fieldset>

      <div className="mt-5">
        <div className="flex items-baseline justify-between gap-3">
          <label htmlFor="confidence" className="text-[14px] font-semibold">
            How sure are you?
          </label>
          <span className="flex items-baseline gap-2">
            <span className={cn("text-[13px] font-semibold", confidenceTouched || locked ? "text-yolk-ink" : "text-graphite")}>
              {confidenceTouched || locked ? confidenceLabel(shownConfidence) : "Not set yet, drag to choose"}
            </span>
            <span className={cn("text-[28px] font-semibold leading-none", !(confidenceTouched || locked) && "text-graphite")}>
              <Odometer value={shownConfidence} suffix="%" />
            </span>
          </span>
        </div>
        <input
          id="confidence"
          type="range"
          min={0}
          max={100}
          step={5}
          disabled={locked || isLoading}
          value={shownConfidence}
          onChange={(e) => {
            onConfidenceChange(Number(e.target.value));
          }}
          className={cn("confidence-range mt-2", !(confidenceTouched || locked) && "opacity-70")}
          style={{ ["--fill" as string]: `${shownConfidence}%` }}
          aria-valuetext={`${shownConfidence}%, ${confidenceLabel(shownConfidence)}`}
        />
        <div className="flex justify-between text-[12px] text-graphite" aria-hidden="true">
          <span>0%</span>
          <span>50%</span>
          <span>100%</span>
        </div>
      </div>

      {!locked && (
        <div className="mt-4 border-t border-rule pt-4">
          <Toggle
            checked={simulateHallucination}
            onChange={onSimulateHallucinationChange}
            label="Demo: add a fake quote"
            description="Shows the checker removing a quote that is not in the transcript."
          />
        </div>
      )}

      <div className="mt-5">
        <AnimatePresence mode="wait" initial={false}>
          {isLoading ? (
            <motion.div key="progress" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
              <Pipeline mode={mode} />
            </motion.div>
          ) : locked ? (
            <motion.div key="locked" initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="grid gap-2">
              <Button variant="yolk" size="lg" onClick={onContinue} className="w-full">
                Review the evidence <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </Button>
              <Button variant="quiet" size="md" onClick={onStartNewRun} className="w-full">
                <RotateCcw className="h-4 w-4" aria-hidden="true" /> Start a new analysis
              </Button>
            </motion.div>
          ) : (
            <motion.div key="cta" initial={{ opacity: 0 }} animate={{ opacity: 1 }}>
              {replayNeedsPack && (
                <div className="mb-3 rounded-md border border-vermilion-ink/30 bg-vermilion-soft px-3 py-2.5" role="status">
                  <p className="text-[13px] text-ink">You edited the sample, so its recorded replay can no longer be used.</p>
                  <div className="mt-2 flex flex-wrap gap-2">
                    <Button size="sm" variant="ink" disabled={!liveReady} onClick={onSwitchToLive} title={liveReady ? undefined : "No free AI key is configured on this server"}>
                      <Zap className="h-4 w-4" aria-hidden="true" /> Switch to Live AI
                    </Button>
                    <Button size="sm" variant="outline" onClick={onResetToSample}>
                      <RotateCcw className="h-4 w-4" aria-hidden="true" /> Reset to {lastPackTitle ? `"${lastPackTitle}"` : "sample"}
                    </Button>
                  </div>
                  {!liveReady && <p className="mt-1.5 text-[12px] text-graphite">Live AI needs a free Groq or OpenRouter key on the server.</p>}
                </div>
              )}
              <Button variant="yolk" size="lg" className="w-full" disabled={!prediction || replayNeedsPack} onClick={onRun}>
                <Lock className="h-4 w-4" aria-hidden="true" /> Save prediction and analyse
              </Button>
              {!prediction && <p className="mt-2 text-center text-[13px] text-graphite">Choose an outcome above to continue.</p>}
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
              className="mt-3 overflow-hidden rounded-md bg-vermilion-soft px-3 py-2 text-[14px] text-vermilion-ink"
            >
              {errorMessage}
            </motion.p>
          )}
        </AnimatePresence>
      </div>
    </Panel>
  );
}

/** Honest progress: the server runs these steps in one request, so we show them as one pending job. */
function Pipeline({ mode }: { mode: RunMode }) {
  const replay = mode === "replay";
  const steps = [
    "Hide personal details (code)",
    replay ? "Load the recorded extraction (no AI call)" : "Find and grade quotes (free AI model 1)",
    "Check every quote word for word (code)",
    replay ? "Load the recorded counter-argument (no AI call)" : "Write the counter-argument (free AI model 2)",
  ];
  return (
    <div id="pipeline" role="status" aria-live="polite" className="rounded-md border border-rule px-4 py-3">
      <p className="flex items-center gap-2 text-[14px] font-semibold">
        <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" /> Running on the server…
      </p>
      <ol className="mt-2 grid gap-1 text-[13px] text-graphite">
        {steps.map((s, i) => (
          <li key={s}>
            {i + 1}. {s}
          </li>
        ))}
      </ol>
    </div>
  );
}
