"use client";

import { AnimatePresence, motion } from "framer-motion";
import { ArrowRight, Check, ChevronDown, Loader2, Lock, Plus, RotateCcw, ShieldCheck, Trash2 } from "lucide-react";
import { useMemo, useRef, useState } from "react";
import { redactTextPII } from "@/lib/pii";
import type { AnalyzeResponse, FixturePack, InterviewExcerpt, PreCommitmentPrediction, RunMode } from "@/lib/types";
import { notify } from "./feedback";
import { haptic, playTick, playToggle } from "./sound";
import { Button, cn, confidenceLabel, EASE_OUT, FieldLabel, inputClass, Odometer, Panel, PREDICTION_LABEL, SectionTitle, SPRING, Toggle } from "./ui";

const VERDICTS: Array<{ id: PreCommitmentPrediction; blurb: string }> = [
  { id: "survived", blurb: "The interviews will back it up" },
  { id: "inconclusive", blurb: "It could go either way" },
  { id: "invalidated", blurb: "The interviews will contradict it" },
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

  const counts = useMemo(() => {
    const m = new Map<string, number>();
    for (const e of excerpts) m.set(e.participantId, (m.get(e.participantId) ?? 0) + 1);
    return m;
  }, [excerpts]);
  const repeated = [...counts.entries()].filter(([, n]) => n > 1).map(([pid]) => pid);
  const active = excerpts[Math.min(activeExcerptIndex, excerpts.length - 1)];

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
    playTick(soundEnabled);
    notify(`Added interview ${excerpts.length + 1} for ${pid}. Paste the notes below`, { target: "excerpt-editor", where: "Interviews" });
  };

  const removeExcerpt = () => {
    if (excerpts.length <= 1) return;
    onExcerptsChange(excerpts.filter((_, i) => i !== activeExcerptIndex));
    onActiveExcerptIndexChange(Math.max(0, activeExcerptIndex - 1));
    notify(`Removed interview ${activeExcerptIndex + 1}`, { tone: "alert", target: "excerpt-list", where: "Interviews" });
  };

  const pii = useMemo(() => {
    const summary = { redactedCount: 0, categories: [] as string[] };
    if (active) redactTextPII(active.text, summary);
    return summary;
  }, [active]);

  return (
    <div className="grid gap-6 xl:grid-cols-[minmax(0,1.45fr)_minmax(0,1fr)]">
      {/* ======================================================== INPUTS */}
      <div className="grid gap-6">
        <Panel id="case-file" className="p-6">
          <SectionTitle hint={!selectedFixtureId ? "Your own input" : undefined}>1. Choose an interview set</SectionTitle>
          <p className="mt-1 text-[14px] text-graphite">Start with a sample, or edit the fields to use your own interviews.</p>
          <div role="radiogroup" aria-label="Sample interview sets" className="mt-4 grid gap-2 sm:grid-cols-3">
            {packs.map((pack) => {
              const selected = pack.id === selectedFixtureId;
              return (
                <button
                  key={pack.id}
                  type="button"
                  role="radio"
                  aria-checked={selected}
                  disabled={locked}
                  onClick={() => {
                    onSelectPack(pack);
                    playTick(soundEnabled);
                  }}
                  className={cn(
                    "relative rounded-md border p-3.5 text-left transition-colors disabled:cursor-not-allowed",
                    selected ? "border-ink bg-vellum" : "border-rule-strong hover:border-ink",
                  )}
                >
                  <span className="flex items-center justify-between gap-2">
                    <span className="text-[15px] font-semibold leading-tight">{pack.title}</span>
                    {selected && <Check className="h-4 w-4 shrink-0" strokeWidth={2.5} />}
                  </span>
                  <span className="mt-1 block text-[13px] leading-snug text-graphite">{pack.subtitle}</span>
                </button>
              );
            })}
          </div>
        </Panel>

        <Panel className="grid gap-5 p-6">
          <SectionTitle>2. State your hypothesis</SectionTitle>
          <div>
            <FieldLabel htmlFor="hypothesis" hint={`${hypothesis.length} / 700`}>
              Hypothesis
            </FieldLabel>
            <textarea
              id="hypothesis"
              rows={3}
              maxLength={700}
              disabled={locked}
              value={hypothesis}
              onChange={(e) => onHypothesisChange(e.target.value)}
              className={cn(inputClass, "resize-none leading-relaxed")}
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
              <ChevronDown className={cn("h-4 w-4 transition-transform duration-200", showKill && "rotate-180")} />
              What would prove you wrong? (optional)
            </button>
            <AnimatePresence initial={false}>
              {showKill && (
                <motion.div
                  id="kill-field"
                  initial={{ height: 0, opacity: 0 }}
                  animate={{ height: "auto", opacity: 1 }}
                  exit={{ height: 0, opacity: 0, transition: { duration: 0.12 } }}
                  transition={{ duration: 0.22, ease: EASE_OUT }}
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
                    className={cn(inputClass, "mt-2 resize-none")}
                  />
                </motion.div>
              )}
            </AnimatePresence>
          </div>
        </Panel>

        <Panel className="p-6">
          <SectionTitle hint={`${excerpts.length} interviews, ${counts.size} people`}>3. Check the interview notes</SectionTitle>
          {repeated.length > 0 && (
            <p className="mt-2 rounded-md bg-yolk-soft px-3 py-2 text-[14px] text-ink">
              {repeated.join(" and ")} appear{repeated.length === 1 ? "s" : ""} in more than one interview. The analysis counts each person once.
            </p>
          )}

          <ul id="excerpt-list" className="mt-4 divide-y divide-rule overflow-hidden rounded-md border border-rule" aria-label="Interviews">
            {excerpts.map((excerpt, index) => {
              const selected = index === activeExcerptIndex;
              const firstLine = excerpt.text.split("\n").find((l) => l.trim() && !/^interviewer:/i.test(l.trim())) ?? excerpt.text.split("\n")[0] ?? "";
              return (
                <li key={excerpt.id}>
                  <button
                    type="button"
                    onClick={() => onActiveExcerptIndexChange(index)}
                    aria-pressed={selected}
                    className={cn("grid w-full grid-cols-[auto_1fr_auto] items-center gap-3 px-4 py-2.5 text-left transition-colors", selected ? "bg-vellum" : "hover:bg-paper")}
                  >
                    <span className="font-mono text-[13px] font-semibold text-graphite tnum">#{index + 1}</span>
                    <span className="min-w-0">
                      <span className="block truncate text-[14px] font-semibold">
                        {excerpt.participantId} · {excerpt.role || "Interviewee"}
                      </span>
                      <span className="block truncate text-[13px] text-graphite">{firstLine.replace(/^P\d+:\s*/, "") || "No notes yet"}</span>
                    </span>
                    {(counts.get(excerpt.participantId) ?? 0) > 1 ? (
                      <span className="rounded bg-yolk-soft px-2 py-0.5 text-[12px] font-semibold text-yolk-ink">Same person</span>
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
              <Plus className="h-4 w-4" /> Add interview
            </Button>
          )}

          <AnimatePresence mode="wait" initial={false}>
            {active && (
              <motion.div
                key={active.id}
                id="excerpt-editor"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0, transition: { duration: 0.08 } }}
                transition={{ duration: 0.18 }}
                className="mt-5 grid gap-3 border-t border-rule pt-5"
              >
                <p className="text-[15px] font-semibold">Interview #{activeExcerptIndex + 1}</p>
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
                      <span className={cn("inline-flex items-center gap-1", pii.redactedCount ? "text-vermilion-ink" : "text-teal-ink")}>
                        <ShieldCheck className="h-4 w-4" />
                        {pii.redactedCount ? `${pii.redactedCount} personal detail(s) will be hidden` : "No personal details found"}
                      </span>
                    }
                  >
                    Interview notes
                  </FieldLabel>
                  <textarea
                    id="excerpt-text"
                    rows={8}
                    disabled={locked}
                    value={active.text}
                    placeholder="Paste the interview notes. One speaker per line works best."
                    onChange={(e) => updateExcerpt({ text: e.target.value })}
                    className={cn(inputClass, "scroll-ledger resize-y font-mono text-[14px] leading-6")}
                  />
                </div>
                {!locked && excerpts.length > 1 && (
                  <div className="flex justify-end">
                    <Button variant="quiet" size="sm" onClick={removeExcerpt}>
                      <Trash2 className="h-4 w-4" /> Remove this interview
                    </Button>
                  </div>
                )}
              </motion.div>
            )}
          </AnimatePresence>
        </Panel>
      </div>

      {/* ======================================================== PREDICTION */}
      <div className="xl:sticky xl:top-6 xl:self-start">
        <PredictionPanel {...props} replayNeedsPack={props.mode === "replay" && !selectedFixtureId} />
      </div>
    </div>
  );
}

function PredictionPanel({
  prediction,
  onPredictionChange,
  confidence,
  onConfidenceChange,
  simulateHallucination,
  onSimulateHallucinationChange,
  analysis,
  mode,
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
  const lastDecade = useRef(Math.floor(shownConfidence / 10));

  return (
    <Panel id="belief-plate" className={cn("p-6", locked && "border-yolk-ink/40")}>
      <div className="flex items-start justify-between gap-3">
        <SectionTitle>4. Your prediction</SectionTitle>
        {locked && (
          <span className="flex items-center gap-1.5 rounded bg-yolk-soft px-2 py-1 text-[13px] font-semibold text-yolk-ink">
            <Lock className="h-3.5 w-3.5" /> Saved
          </span>
        )}
      </div>
      <p className="mt-1 text-[14px] text-graphite">Will the interviews support your hypothesis? This is saved before any analysis runs.</p>

      <fieldset className="mt-5">
        <legend className="sr-only">Predicted outcome</legend>
        <div className="grid gap-2">
          {VERDICTS.map(({ id, blurb }) => {
            const selected = shownPrediction === id;
            return (
              <label
                key={id}
                className={cn(
                  "flex cursor-pointer items-center gap-3 rounded-md border px-3.5 py-3 transition-colors",
                  selected ? "border-ink bg-vellum" : "border-rule-strong hover:border-ink",
                  (locked || isLoading) && "cursor-not-allowed opacity-80",
                )}
              >
                <input
                  type="radio"
                  name="prediction"
                  className="h-4 w-4 accent-[#253122]"
                  checked={selected}
                  disabled={locked || isLoading}
                  onChange={() => {
                    onPredictionChange(id);
                    playTick(soundEnabled);
                    notify(`Prediction set to ${PREDICTION_LABEL[id]}`, { tone: "belief", target: "belief-plate", where: "Your prediction", noScroll: true });
                  }}
                />
                <span>
                  <span className="block text-[15px] font-semibold">{PREDICTION_LABEL[id]}</span>
                  <span className="block text-[13px] text-graphite">{blurb}</span>
                </span>
              </label>
            );
          })}
        </div>
      </fieldset>

      <div className="mt-6">
        <div className="flex items-end justify-between">
          <label htmlFor="confidence" className="text-[14px] font-semibold">
            How sure are you?
          </label>
          <span className="text-[14px] font-semibold text-yolk-ink">{confidenceLabel(shownConfidence)}</span>
        </div>
        <p className="mt-1 text-[40px] font-semibold leading-none text-ink">
          <Odometer value={shownConfidence} suffix="%" />
        </p>
        <input
          id="confidence"
          type="range"
          min={0}
          max={100}
          step={5}
          disabled={locked || isLoading}
          value={shownConfidence}
          onChange={(e) => {
            const v = Number(e.target.value);
            const decade = Math.floor(v / 10);
            if (decade !== lastDecade.current) {
              lastDecade.current = decade;
              playTick(soundEnabled);
              haptic(soundEnabled, 5);
            }
            onConfidenceChange(v);
          }}
          className="confidence-range mt-3"
          style={{ ["--fill" as string]: `${shownConfidence}%` }}
          aria-valuetext={`${shownConfidence}%, ${confidenceLabel(shownConfidence)}`}
        />
        <div className="flex justify-between text-[12px] text-graphite">
          <span>0%</span>
          <span>50%</span>
          <span>100%</span>
        </div>
      </div>

      {!locked && (
        <div className="mt-6 border-t border-rule pt-5">
          <Toggle
            checked={simulateHallucination}
            onChange={(next) => {
              onSimulateHallucinationChange(next);
              playToggle(soundEnabled, next);
              notify(next ? "Demo on: one fake quote will be added so you can see it get removed" : "Demo off: no fake quote will be added", { tone: next ? "alert" : "neutral", where: "Your prediction" });
            }}
            label="Demo: add a fake quote"
            description="Shows how the checker removes quotes that are not in the transcript."
          />
        </div>
      )}

      <div className="mt-6">
        <AnimatePresence mode="wait" initial={false}>
          {isLoading ? (
            <motion.div key="progress" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
              <Pipeline step={pipelineStep} mode={mode} />
            </motion.div>
          ) : locked ? (
            <motion.div key="locked" initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="grid gap-2">
              <Button variant="ink" size="lg" onClick={onContinue} className="w-full">
                Review the evidence <ArrowRight className="h-4 w-4" />
              </Button>
              <Button variant="quiet" size="md" onClick={onStartNewRun} className="w-full">
                <RotateCcw className="h-4 w-4" /> Start a new analysis
              </Button>
            </motion.div>
          ) : (
            <motion.div key="cta" initial={{ opacity: 0 }} animate={{ opacity: 1 }}>
              <Button variant="ink" size="lg" className="w-full" disabled={!prediction || replayNeedsPack} onClick={onRun}>
                <Lock className="h-4 w-4" /> Save prediction and analyse
              </Button>
              {replayNeedsPack && (
                <p className="mt-2 text-[13px] text-vermilion-ink">Sample data only works with an unedited sample set. Pick a sample or switch the data source to Live AI.</p>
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

function Pipeline({ step, mode }: { step: number; mode: RunMode }) {
  const replay = mode === "replay";
  const steps = [
    { label: "Hiding personal details", detail: "Done in code, before any AI call" },
    { label: replay ? "Loading sample extraction" : "Finding and grading quotes", detail: replay ? "Recorded sample, no AI call" : "Free AI model (gpt-oss-20b)" },
    { label: "Checking every quote word for word", detail: "Done in code, against the transcript" },
    { label: replay ? "Loading sample counter-argument" : "Writing the counter-argument", detail: replay ? "Recorded sample, no AI call" : "Second free AI model (gpt-oss-120b)" },
  ];
  return (
    <ol id="pipeline" className="grid gap-2.5" aria-live="polite">
      {steps.map((s, index) => {
        const done = index < step;
        const current = index === step;
        return (
          <li key={s.label} className="flex items-center gap-3">
            <span
              className={cn(
                "grid h-7 w-7 shrink-0 place-items-center rounded-full border",
                done ? "border-teal-ink bg-teal-ink text-white" : current ? "border-ink text-ink" : "border-rule-strong text-graphite",
              )}
            >
              {done ? (
                <motion.span initial={{ scale: 0.5 }} animate={{ scale: 1 }} transition={SPRING}>
                  <Check className="h-3.5 w-3.5" strokeWidth={3} />
                </motion.span>
              ) : current ? (
                <Loader2 className="h-3.5 w-3.5 animate-spin" />
              ) : (
                <span className="text-[12px] font-semibold">{index + 1}</span>
              )}
            </span>
            <span>
              <span className={cn("block text-[14px] font-semibold", done || current ? "text-ink" : "text-graphite")}>{s.label}</span>
              <span className="block text-[13px] text-graphite">{s.detail}</span>
            </span>
          </li>
        );
      })}
    </ol>
  );
}
