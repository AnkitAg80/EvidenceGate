"use client";

import { AnimatePresence, MotionConfig, motion } from "framer-motion";
import { ArrowLeft, History, RotateCcw } from "lucide-react";
import { useCallback, useEffect, useRef, useState } from "react";
import { DEFAULT_FIXTURE_ID, FIXTURE_PACKS } from "@/data/fixtures";
import { canUnlockExport } from "@/lib/export";
import type {
  AnalyzeRequest,
  AnalyzeResponse,
  FixturePack,
  FounderDecision,
  InterviewExcerpt,
  PreCommitmentPrediction,
  RunMode,
} from "@/lib/types";
import { STAGES, type HealthInfo, type QuoteOverride, type StageId } from "./app-types";
import { CalibrationStage } from "./CalibrationStage";
import { EvidenceStage } from "./EvidenceStage";
import { PredictStage } from "./PredictStage";
import { RulingStage } from "./RulingStage";
import { playLock } from "./sound";
import { Spine } from "./Spine";
import { TraceDrawer } from "./TraceDrawer";
import { FeedbackLayer, notify } from "./feedback";
import { Button, GRADE_META, MaskRise, PREDICTION_LABEL } from "./ui";

const STORAGE_KEY = "evidence-gate:arena-kiro:v1";

const STAGE_COPY: Record<StageId, { title: string; sub: string }> = {
  predict: {
    title: "Record your prediction before you review the interviews",
    sub: "Choose a sample interview set or paste your own notes. Your prediction is saved first, so you can compare it with the evidence afterwards.",
  },
  evidence: {
    title: "Review what customers actually did",
    sub: "Every quote below was matched word for word against the transcript. Select a quote to see it in context.",
  },
  calibration: {
    title: "Compare your prediction with the evidence",
    sub: "A second AI model also makes the strongest case against your hypothesis, using only verified quotes.",
  },
  ruling: {
    title: "Record your decision",
    sub: "The decision brief unlocks once you choose an outcome, note what would change your mind, and sign it.",
  },
};

interface PersistedSession {
  stage: StageId;
  mode: RunMode;
  soundEnabled: boolean;
  selectedFixtureId?: string;
  hypothesis: string;
  targetSegment: string;
  whatWouldProveMeWrong: string;
  excerpts: InterviewExcerpt[];
  prediction: PreCommitmentPrediction | null;
  confidence: number;
  confidenceTouched?: boolean;
  simulateHallucination: boolean;
  analysis: AnalyzeResponse | null;
  activeQuoteId: string | null;
  quoteOverrides: QuoteOverride[];
  decision: FounderDecision | null;
  challengedAssumptionIds: string[];
  falsificationCondition: string;
  rationale: string;
  overrideJustification: string;
  founderName: string;
  ruledAt: string | null;
}

function defaultPack(): FixturePack {
  return FIXTURE_PACKS.find((p) => p.id === DEFAULT_FIXTURE_ID) ?? FIXTURE_PACKS[0];
}

export function EvidenceGateApp() {
  const initial = defaultPack();
  const [hydrated, setHydrated] = useState(false);
  const [health, setHealth] = useState<HealthInfo | null>(null);
  const [traceOpen, setTraceOpen] = useState(false);
  const [stage, setStage] = useState<StageId>("predict");
  const [direction, setDirection] = useState(1);

  const [mode, setMode] = useState<RunMode>("replay");
  const [soundEnabled, setSoundEnabled] = useState(true);
  const [selectedFixtureId, setSelectedFixtureId] = useState<string | undefined>(initial.id);
  const [lastPackId, setLastPackId] = useState<string>(initial.id);
  const [hypothesis, setHypothesis] = useState(initial.hypothesis);
  const [targetSegment, setTargetSegment] = useState(initial.targetSegment);
  const [whatWouldProveMeWrong, setWhatWouldProveMeWrong] = useState(initial.whatWouldProveMeWrong);
  const [excerpts, setExcerpts] = useState<InterviewExcerpt[]>(initial.excerpts);
  const [activeExcerptIndex, setActiveExcerptIndex] = useState(0);
  const [prediction, setPrediction] = useState<PreCommitmentPrediction | null>(null);
  const [confidence, setConfidence] = useState(50);
  const [confidenceTouched, setConfidenceTouched] = useState(false);
  const [restored, setRestored] = useState(false);
  const [simulateHallucination, setSimulateHallucination] = useState(false);

  const [isLoading, setIsLoading] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [analysis, setAnalysis] = useState<AnalyzeResponse | null>(null);

  const [activeQuoteId, setActiveQuoteId] = useState<string | null>(null);
  const [quoteOverrides, setQuoteOverrides] = useState<QuoteOverride[]>([]);
  const [decision, setDecision] = useState<FounderDecision | null>(null);
  const [challengedAssumptionIds, setChallengedAssumptionIds] = useState<string[]>([]);
  const [falsificationCondition, setFalsificationCondition] = useState("");
  const [rationale, setRationale] = useState("");
  const [overrideJustification, setOverrideJustification] = useState("");
  const [founderName, setFounderName] = useState("");
  const [ruledAt, setRuledAt] = useState<string | null>(null);

  const titleRef = useRef<HTMLHeadingElement>(null);
  const firstStage = useRef(true);

  // Move keyboard and screen-reader focus to the new stage title after every stage change.
  useEffect(() => {
    if (firstStage.current) {
      firstStage.current = false;
      return;
    }
    const t = window.setTimeout(() => titleRef.current?.focus({ preventScroll: true }), 220);
    return () => window.clearTimeout(t);
  }, [stage]);

  // ------------------------------------------------------------ persistence
  useEffect(() => {
    try {
      const raw = window.localStorage.getItem(STORAGE_KEY);
      if (raw) {
        const s = JSON.parse(raw) as Partial<PersistedSession>;
        if (s.mode === "live" || s.mode === "replay") setMode(s.mode);
        if (typeof s.soundEnabled === "boolean") setSoundEnabled(s.soundEnabled);
        if (typeof s.selectedFixtureId === "string" || s.selectedFixtureId === undefined) setSelectedFixtureId(s.selectedFixtureId);
        if (typeof s.selectedFixtureId === "string") setLastPackId(s.selectedFixtureId);
        if (typeof s.hypothesis === "string") setHypothesis(s.hypothesis);
        if (typeof s.targetSegment === "string") setTargetSegment(s.targetSegment);
        if (typeof s.whatWouldProveMeWrong === "string") setWhatWouldProveMeWrong(s.whatWouldProveMeWrong);
        if (Array.isArray(s.excerpts) && s.excerpts.length) setExcerpts(s.excerpts);
        if (s.prediction === null || s.prediction === "survived" || s.prediction === "inconclusive" || s.prediction === "invalidated") setPrediction(s.prediction);
        if (typeof s.confidence === "number") setConfidence(s.confidence);
        if (typeof s.confidenceTouched === "boolean") setConfidenceTouched(s.confidenceTouched);
        if (typeof s.simulateHallucination === "boolean") setSimulateHallucination(s.simulateHallucination);
        if (s.analysis && Array.isArray(s.analysis.verifiedQuotes)) setAnalysis(s.analysis);
        if (typeof s.activeQuoteId === "string") setActiveQuoteId(s.activeQuoteId);
        if (Array.isArray(s.quoteOverrides)) setQuoteOverrides(s.quoteOverrides);
        if (s.decision === "test_next" || s.decision === "proceed_with_rationale" || s.decision === "park") setDecision(s.decision);
        if (Array.isArray(s.challengedAssumptionIds)) setChallengedAssumptionIds(s.challengedAssumptionIds);
        if (typeof s.falsificationCondition === "string") setFalsificationCondition(s.falsificationCondition);
        if (typeof s.rationale === "string") setRationale(s.rationale);
        if (typeof s.overrideJustification === "string") setOverrideJustification(s.overrideJustification);
        if (typeof s.founderName === "string") setFounderName(s.founderName);
        if (typeof s.ruledAt === "string") setRuledAt(s.ruledAt);
        if (s.stage && STAGES.some((x) => x.id === s.stage) && (s.stage === "predict" || s.analysis)) setStage(s.stage);
        // Never reopen an old session silently: show a banner with a one-click "Start fresh".
        if (s.analysis || s.prediction || s.selectedFixtureId !== DEFAULT_FIXTURE_ID) setRestored(true);
      }
    } catch {
      // Ignore malformed storage.
    } finally {
      setHydrated(true);
    }
  }, []);

  useEffect(() => {
    let alive = true;
    fetch("/api/health")
      .then((r) => (r.ok ? r.json() : null))
      .then((data: HealthInfo | null) => {
        if (!alive || !data) return;
        // Live AI is offered, never switched on automatically. First visits start on the recorded sample.
        setHealth(data);
      })
      .catch(() => {});
    return () => {
      alive = false;
    };
  }, []);

  useEffect(() => {
    if (!hydrated) return;
    const payload: PersistedSession = {
      stage, mode, soundEnabled, selectedFixtureId, hypothesis, targetSegment, whatWouldProveMeWrong, excerpts, prediction, confidence, confidenceTouched,
      simulateHallucination, analysis, activeQuoteId, quoteOverrides, decision, challengedAssumptionIds, falsificationCondition, rationale,
      overrideJustification, founderName, ruledAt,
    };
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(payload));
    } catch {
      // Ignore quota errors.
    }
  }, [
    hydrated, stage, mode, soundEnabled, selectedFixtureId, hypothesis, targetSegment, whatWouldProveMeWrong, excerpts, prediction, confidence, confidenceTouched,
    simulateHallucination, analysis, activeQuoteId, quoteOverrides, decision, challengedAssumptionIds, falsificationCondition, rationale,
    overrideJustification, founderName, ruledAt,
  ]);

  // ------------------------------------------------------------ navigation
  const goTo = useCallback(
    (next: StageId) => {
      if (next !== "predict" && !analysis) return;
      const from = STAGES.findIndex((s) => s.id === stage);
      const to = STAGES.findIndex((s) => s.id === next);
      if (from === to) return;
      setDirection(to > from ? 1 : -1);
      setStage(next);
      window.scrollTo({ top: 0, behavior: "smooth" });
    },
    [analysis, stage],
  );
  const stageIndex = STAGES.findIndex((s) => s.id === stage);

  // ------------------------------------------------------------ actions
  const clearRuling = () => {
    setActiveQuoteId(null);
    setQuoteOverrides([]);
    setDecision(null);
    setChallengedAssumptionIds([]);
    setFalsificationCondition("");
    setRationale("");
    setOverrideJustification("");
    setRuledAt(null);
  };

  const selectPack = (pack: FixturePack) => {
    setSelectedFixtureId(pack.id);
    setLastPackId(pack.id);
    setHypothesis(pack.hypothesis);
    setTargetSegment(pack.targetSegment);
    setWhatWouldProveMeWrong(pack.whatWouldProveMeWrong);
    setExcerpts(pack.excerpts);
    setActiveExcerptIndex(0);
    setErrorMessage(null);
  };

  const runAudit = async () => {
    if (!prediction || isLoading) return;
    if (!hypothesis.trim() || !targetSegment.trim()) {
      setErrorMessage("Add a hypothesis and a target segment first.");
      return;
    }
    const usable = excerpts.filter((e) => e.text.trim() && e.participantId.trim());
    if (!usable.length) {
      setErrorMessage("Add at least one interview excerpt with text and a speaker ID.");
      return;
    }
    setErrorMessage(null);
    setIsLoading(true);
    setRestored(false);
    playLock(soundEnabled);

    const body: AnalyzeRequest = {
      hypothesis: hypothesis.trim(),
      targetSegment: targetSegment.trim(),
      whatWouldProveMeWrong: whatWouldProveMeWrong.trim() || undefined,
      excerpts: usable.map((e) => ({
        ...e,
        participantLabel: e.participantLabel.trim() || `${e.participantId} · ${e.role || "Interviewee"}`,
        role: e.role.trim(),
      })),
      preCommitment: {
        prediction,
        confidence: Math.max(0, Math.min(100, Math.round(confidence))),
        lockedAt: new Date().toISOString(),
      },
      mode,
      fixtureId: selectedFixtureId,
      simulateHallucination,
    };

    try {
      const res = await fetch("/api/analyze", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) });
      const data = (await res.json()) as AnalyzeResponse & { error?: string };
      if (!res.ok) throw new Error(data.error || `Analysis failed (HTTP ${res.status}).`);
      clearRuling();
      setAnalysis(data);
      setActiveQuoteId(data.verifiedQuotes[0]?.id ?? null);
      setDirection(1);
      setStage("evidence");
      window.scrollTo({ top: 0, behavior: "smooth" });
      notify(`Analysis done: ${data.composition.totalVerifiedQuotes} quotes checked, ${data.composition.droppedQuoteCount} made-up quote(s) removed`, {
        tone: data.composition.droppedQuoteCount ? "alert" : "hard",
        where: "Step 2",
      });
    } catch (err) {
      const message = err instanceof Error ? err.message : "Unexpected error while running the analysis.";
      setErrorMessage(message);
      notify(`Analysis failed: ${message}`, { tone: "alert", target: "belief-plate", where: "Your prediction" });
    } finally {
      setIsLoading(false);
    }
  };

  const startNewRun = () => {
    setAnalysis(null);
    clearRuling();
    setErrorMessage(null);
    setDirection(-1);
    setStage("predict");
  };

  const resetSession = () => {
    try {
      window.localStorage.removeItem(STORAGE_KEY);
    } catch {
      // ignore
    }
    selectPack(defaultPack());
    setMode("replay");
    setPrediction(null);
    setConfidence(50);
    setConfidenceTouched(false);
    setRestored(false);
    setSimulateHallucination(false);
    setAnalysis(null);
    clearRuling();
    setFounderName("");
    setDirection(-1);
    setStage("predict");
    window.scrollTo({ top: 0, behavior: "smooth" });
    notify("Session reset. Starting fresh with the default sample", { tone: "alert", where: "Step 1" });
  };

  const toggleAssumption = useCallback((id: string) => {
    setChallengedAssumptionIds((prev) => (prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]));
  }, []);
  const closeTrace = useCallback(() => setTraceOpen(false), []);
  const markCustom = () => setSelectedFixtureId(undefined);

  // ------------------------------------------------------------ spine captions
  const exportUnlocked = analysis
    ? canUnlockExport(analysis, { decision: decision ?? undefined, challengedAssumptionIds, falsificationCondition, rationale, overrideJustification, founderName }).unlocked
    : false;
  const overrideMap = new Map(quoteOverrides.map((o) => [o.quoteId, o.newGrade]));
  const effHard = analysis ? analysis.verifiedQuotes.filter((q) => GRADE_META[overrideMap.get(q.id) ?? q.grade].hard).length : 0;
  const hardPct = analysis && analysis.verifiedQuotes.length ? Math.round((effHard / analysis.verifiedQuotes.length) * 100) : 0;
  const captions: Record<StageId, string> = {
    predict: analysis
      ? `Saved: ${analysis.calibration.lockedConfidence}% ${PREDICTION_LABEL[analysis.calibration.lockedPrediction].toLowerCase()}`
      : prediction
        ? `Draft: ${confidence}% ${PREDICTION_LABEL[prediction].toLowerCase()}`
        : "Not started",
    evidence: analysis ? `${analysis.composition.totalVerifiedQuotes} quotes checked, ${analysis.composition.droppedQuoteCount} removed` : "After your prediction",
    calibration: analysis
      ? `${PREDICTION_LABEL[analysis.calibration.lockedPrediction]} · ${analysis.calibration.lockedConfidence}% sure vs ${hardPct}% hard quotes`
      : "After your prediction",
    ruling: analysis ? (exportUnlocked ? "Signed, brief ready" : "Brief locked until signed") : "After your prediction",
  };
  const done: Record<StageId, boolean> = {
    predict: Boolean(analysis),
    evidence: Boolean(analysis) && stageIndex > 1,
    calibration: Boolean(analysis) && stageIndex > 2,
    ruling: exportUnlocked,
  };
  const run = analysis
    ? { replay: analysis.isRecordedReplay, calls: analysis.usage.totalLlmCalls, tokens: analysis.usage.totalInputTokens + analysis.usage.totalOutputTokens }
    : null;
  const liveReady = Boolean(health?.runtimeProviders?.groqConfigured || health?.runtimeProviders?.openrouterConfigured);
  const lastPack = FIXTURE_PACKS.find((p) => p.id === lastPackId) ?? defaultPack();
  const copy = STAGE_COPY[stage];
  const current = STAGES[stageIndex];

  return (
    <MotionConfig reducedMotion="user">
      <a href="#stage-content" className="skip-link">
        Skip to stage content
      </a>
      <div className="relative z-10 flex min-h-[100dvh] flex-col lg:flex-row">
        <Spine
          stage={stage}
          hasAnalysis={Boolean(analysis)}
          captions={captions}
          done={done}
          onNavigate={goTo}
          mode={mode}
          onModeChange={setMode}
          modeLocked={Boolean(analysis) || isLoading}
          health={health}
          soundEnabled={soundEnabled}
          onToggleSound={() => setSoundEnabled((s) => !s)}
          onOpenTrace={() => setTraceOpen(true)}
          run={run}
        />

        <div className="flex min-w-0 flex-1 flex-col">
          <main id="stage-content" tabIndex={-1} className="mx-auto outline-none w-full max-w-[1240px] flex-1 overflow-x-clip px-4 pt-8 pb-16 sm:px-8 lg:px-10 lg:pt-10">
            <AnimatePresence mode="wait" initial={false} custom={direction}>
              <motion.div
                key={stage}
                custom={direction}
                variants={{
                  enter: (d: number) => ({ opacity: 0, y: d * 18 }),
                  center: { opacity: 1, y: 0, transition: { duration: 0.2, ease: [0.16, 1, 0.3, 1] } },
                  exit: (d: number) => ({ opacity: 0, y: d * -8, transition: { duration: 0.1, ease: [0.7, 0, 0.84, 0] } }),
                }}
                initial="enter"
                animate="center"
                exit="exit"
              >
                {restored && (
                  <div role="status" className="mb-6 flex flex-wrap items-center justify-between gap-3 rounded-md border border-rule-strong bg-sheet px-4 py-3">
                    <p className="flex items-center gap-2 text-[14px] text-ink">
                      <History className="h-4 w-4 text-graphite" aria-hidden="true" />
                      Your previous session in this browser was reopened.
                    </p>
                    <div className="flex gap-2">
                      <Button size="sm" variant="quiet" onClick={() => setRestored(false)}>
                        Keep going
                      </Button>
                      <Button size="sm" variant="outline" onClick={resetSession}>
                        <RotateCcw className="h-4 w-4" aria-hidden="true" /> Start fresh
                      </Button>
                    </div>
                  </div>
                )}
                <header className="mb-8 border-b border-rule pb-6">
                  <p className="flex flex-wrap items-center gap-2 text-[13px] font-semibold text-graphite">
                    Step {stageIndex + 1} of 4 · {current.label}
                    {analysis?.isRecordedReplay && stage !== "predict" && (
                      <span className="rounded border border-yolk-ink/40 bg-yolk-soft px-2 py-0.5 text-[12px] font-semibold text-yolk-ink">Recorded Replay — Not Live AI</span>
                    )}
                  </p>
                  <h1 ref={titleRef} tabIndex={-1} className="mt-1 max-w-4xl text-[28px] font-semibold leading-tight tracking-[-0.01em] outline-none">
                    <MaskRise text={copy.title} />
                  </h1>
                  <p className="mt-2 max-w-[72ch] text-[15px] leading-relaxed text-ink-soft">{copy.sub}</p>
                </header>

                {stage === "predict" && (
                  <PredictStage
                    packs={FIXTURE_PACKS}
                    selectedFixtureId={selectedFixtureId}
                    onSelectPack={selectPack}
                    hypothesis={hypothesis}
                    onHypothesisChange={(v) => {
                      setHypothesis(v);
                      markCustom();
                    }}
                    targetSegment={targetSegment}
                    onTargetSegmentChange={(v) => {
                      setTargetSegment(v);
                      markCustom();
                    }}
                    whatWouldProveMeWrong={whatWouldProveMeWrong}
                    onWhatWouldProveMeWrongChange={setWhatWouldProveMeWrong}
                    excerpts={excerpts}
                    onExcerptsChange={(next) => {
                      setExcerpts(next);
                      markCustom();
                    }}
                    activeExcerptIndex={activeExcerptIndex}
                    onActiveExcerptIndexChange={setActiveExcerptIndex}
                    prediction={prediction}
                    onPredictionChange={setPrediction}
                    confidence={confidence}
                    confidenceTouched={confidenceTouched}
                    onConfidenceChange={(v) => {
                      setConfidence(v);
                      setConfidenceTouched(true);
                    }}
                    simulateHallucination={simulateHallucination}
                    onSimulateHallucinationChange={setSimulateHallucination}
                    mode={mode}
                    liveReady={liveReady}
                    onSwitchToLive={() => setMode("live")}
                    lastPackTitle={lastPack.title}
                    onResetToSample={() => selectPack(lastPack)}
                    analysis={analysis}
                    isLoading={isLoading}
                    errorMessage={errorMessage}
                    onRun={runAudit}
                    onStartNewRun={startNewRun}
                    onContinue={() => goTo("evidence")}
                    soundEnabled={soundEnabled}
                  />
                )}

                {stage === "evidence" && analysis && (
                  <EvidenceStage
                    analysis={analysis}
                    quoteOverrides={quoteOverrides}
                    onSetOverride={(entry) => setQuoteOverrides((prev) => [...prev.filter((o) => o.quoteId !== entry.quoteId), entry])}
                    onRemoveOverride={(id) => setQuoteOverrides((prev) => prev.filter((o) => o.quoteId !== id))}
                    activeQuoteId={activeQuoteId}
                    onSelectQuote={setActiveQuoteId}
                    onContinue={() => goTo("calibration")}
                    soundEnabled={soundEnabled}
                  />
                )}

                {stage === "calibration" && analysis && (
                  <CalibrationStage
                    analysis={analysis}
                    quoteOverrides={quoteOverrides}
                    challengedAssumptionIds={challengedAssumptionIds}
                    onToggleAssumption={toggleAssumption}
                    onJumpToQuote={(id) => {
                      setActiveQuoteId(id);
                      goTo("evidence");
                    }}
                    onContinue={() => goTo("ruling")}
                    soundEnabled={soundEnabled}
                  />
                )}

                {stage === "ruling" && analysis && (
                  <RulingStage
                    analysis={analysis}
                    decision={decision}
                    onDecisionChange={setDecision}
                    challengedAssumptionIds={challengedAssumptionIds}
                    onToggleAssumption={toggleAssumption}
                    falsificationCondition={falsificationCondition}
                    onFalsificationConditionChange={setFalsificationCondition}
                    rationale={rationale}
                    onRationaleChange={setRationale}
                    overrideJustification={overrideJustification}
                    onOverrideJustificationChange={setOverrideJustification}
                    founderName={founderName}
                    onFounderNameChange={setFounderName}
                    quoteOverrides={quoteOverrides}
                    ruledAt={ruledAt}
                    onRuledAtChange={setRuledAt}
                    onReset={resetSession}
                    soundEnabled={soundEnabled}
                  />
                )}

                {stageIndex > 0 && (
                  <div className="mt-10">
                    <Button variant="quiet" onClick={() => goTo(STAGES[stageIndex - 1].id)}>
                      <ArrowLeft className="h-4 w-4" /> Back to step {stageIndex}: {STAGES[stageIndex - 1].label}
                    </Button>
                  </div>
                )}
              </motion.div>
            </AnimatePresence>
          </main>

          <footer className="border-t border-rule">
            <div className="mx-auto flex max-w-[1240px] flex-wrap items-center justify-between gap-3 px-4 py-5 text-[13px] text-graphite sm:px-8 lg:px-10">
              <span>Runs on free AI models only. Every quote is checked by code, and every decision is made by you.</span>
              <span>Built for HETIC 2026, AI Agents for Founders</span>
            </div>
          </footer>
        </div>

        <FeedbackLayer hapticsEnabled={soundEnabled} />
        <TraceDrawer mode={mode} onModeChange={setMode} modeLocked={Boolean(analysis) || isLoading} open={traceOpen} onClose={closeTrace} analysis={analysis} health={health} onReset={resetSession} />
      </div>
    </MotionConfig>
  );
}
