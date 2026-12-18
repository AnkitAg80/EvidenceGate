"use client";

import { AnimatePresence, MotionConfig, motion } from "framer-motion";
import { ArrowLeft } from "lucide-react";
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
import { Button, MaskRise, PREDICTION_LABEL, SIGNAL_META } from "./ui";

const STORAGE_KEY = "factseal:session:v1";

const STAGE_COPY: Record<StageId, { title: string; sub: string }> = {
  predict: {
    title: "Commit to a *belief* before the evidence speaks.",
    sub: "Pick a sample pack or paste your own interview excerpts, then lock what you believe and how sure you are.",
  },
  evidence: {
    title: "What they *did*, not what they said.",
    sub: "Every quote on the ledger matched the transcript word for word. Select one to see it marked in place.",
  },
  calibration: {
    title: "Your belief, *measured* against the record.",
    sub: "A second model argues the opposite case, using only verified quotes.",
  },
  ruling: {
    title: "The founder *rules*. The brief stays sealed until then.",
    sub: "Decide, state what would change your mind, and sign. The export unlocks only when the record is complete.",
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
  // Live mirror of traceOpen so the delayed title-focus callback never steals focus from the open drawer.
  const traceOpenRef = useRef(false);
  useEffect(() => {
    traceOpenRef.current = traceOpen;
  }, [traceOpen]);
  const closeTrace = useCallback(() => setTraceOpen(false), []);
  // One handler for every Replay/Live switch (desktop Spine, Step 01, mobile AI trace drawer) so feedback is identical.
  const handleModeChange = useCallback((m: RunMode) => {
    setMode(m);
    notify(m === "live" ? "Run mode: live, using free-tier models" : "Run mode: replay, using bundled recorded runs", { where: "Run mode" });
  }, []);
  const [stage, setStage] = useState<StageId>("predict");
  const [direction, setDirection] = useState(1);

  const [mode, setMode] = useState<RunMode>("replay");
  const [soundEnabled, setSoundEnabled] = useState(true);
  const [selectedFixtureId, setSelectedFixtureId] = useState<string | undefined>(initial.id);
  const [hypothesis, setHypothesis] = useState(initial.hypothesis);
  const [targetSegment, setTargetSegment] = useState(initial.targetSegment);
  const [whatWouldProveMeWrong, setWhatWouldProveMeWrong] = useState(initial.whatWouldProveMeWrong);
  const [excerpts, setExcerpts] = useState<InterviewExcerpt[]>(initial.excerpts);
  const [activeExcerptIndex, setActiveExcerptIndex] = useState(0);
  const [prediction, setPrediction] = useState<PreCommitmentPrediction | null>("survived");
  const [confidence, setConfidence] = useState(80);
  const [simulateHallucination, setSimulateHallucination] = useState(false);

  const [isLoading, setIsLoading] = useState(false);
  const [pipelineStep, setPipelineStep] = useState(0);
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

  const timerRef = useRef<number | null>(null);
  // In-flight audit control: Reset / Start new run / unmount abort the request and invalidate its sequence number.
  const runAbortRef = useRef<AbortController | null>(null);
  const runSeqRef = useRef(0);
  const titleRef = useRef<HTMLHeadingElement>(null);
  const firstStage = useRef(true);

  // Move keyboard and screen-reader focus to the new stage title after every stage change.
  useEffect(() => {
    if (firstStage.current) {
      firstStage.current = false;
      return;
    }
    const t = window.setTimeout(() => {
      if (traceOpenRef.current) return;
      titleRef.current?.focus({ preventScroll: true });
    }, 360);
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
        if (typeof s.hypothesis === "string") setHypothesis(s.hypothesis);
        if (typeof s.targetSegment === "string") setTargetSegment(s.targetSegment);
        if (typeof s.whatWouldProveMeWrong === "string") setWhatWouldProveMeWrong(s.whatWouldProveMeWrong);
        if (Array.isArray(s.excerpts) && s.excerpts.length) setExcerpts(s.excerpts);
        if (s.prediction === null || s.prediction === "survived" || s.prediction === "inconclusive" || s.prediction === "invalidated") setPrediction(s.prediction);
        if (typeof s.confidence === "number") setConfidence(s.confidence);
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
      stage, mode, soundEnabled, selectedFixtureId, hypothesis, targetSegment, whatWouldProveMeWrong, excerpts, prediction, confidence,
      simulateHallucination, analysis, activeQuoteId, quoteOverrides, decision, challengedAssumptionIds, falsificationCondition, rationale,
      overrideJustification, founderName, ruledAt,
    };
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(payload));
    } catch {
      // Ignore quota errors.
    }
  }, [
    hydrated, stage, mode, soundEnabled, selectedFixtureId, hypothesis, targetSegment, whatWouldProveMeWrong, excerpts, prediction, confidence,
    simulateHallucination, analysis, activeQuoteId, quoteOverrides, decision, challengedAssumptionIds, falsificationCondition, rationale,
    overrideJustification, founderName, ruledAt,
  ]);

  useEffect(
    () => () => {
      runSeqRef.current += 1;
      runAbortRef.current?.abort();
      runAbortRef.current = null;
      if (timerRef.current !== null) window.clearInterval(timerRef.current);
      timerRef.current = null;
    },
    [],
  );

  const cancelInFlightRun = () => {
    runSeqRef.current += 1;
    runAbortRef.current?.abort();
    runAbortRef.current = null;
    if (timerRef.current !== null) window.clearInterval(timerRef.current);
    timerRef.current = null;
    setIsLoading(false);
  };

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
      notify(`Opened ${STAGES[to].index} / ${STAGES[to].label}`, { where: "Workspace" });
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

  const selectPack = (pack: FixturePack, silent = false) => {
    if (!silent) notify(`Loaded ${pack.title}: hypothesis and ${pack.excerpts.length} excerpts replaced`, { target: "case-file", where: "Case file", noScroll: true });
    setSelectedFixtureId(pack.id);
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
    runAbortRef.current?.abort();
    const controller = new AbortController();
    runAbortRef.current = controller;
    const seq = ++runSeqRef.current;
    setErrorMessage(null);
    setIsLoading(true);
    setPipelineStep(0);
    playLock(soundEnabled);
    notify(`Belief locked at ${confidence}% (${PREDICTION_LABEL[prediction].toLowerCase()}). Running the audit`, { tone: "belief", target: "pipeline", where: "Pre-commitment" });
    timerRef.current = window.setInterval(() => setPipelineStep((s) => Math.min(s + 1, 3)), 800);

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
      const res = await fetch("/api/analyze", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
        signal: controller.signal,
      });
      const data = (await res.json()) as AnalyzeResponse & { error?: string };
      if (seq !== runSeqRef.current) return;
      if (!res.ok) throw new Error(data.error || `Analysis failed (HTTP ${res.status}).`);
      if (timerRef.current !== null) window.clearInterval(timerRef.current);
      timerRef.current = null;
      setPipelineStep(4);
      const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
      await new Promise((r) => window.setTimeout(r, reduce ? 0 : 380));
      if (seq !== runSeqRef.current) return;
      clearRuling();
      setAnalysis(data);
      setActiveQuoteId(data.verifiedQuotes[0]?.id ?? null);
      setDirection(1);
      setStage("evidence");
      window.scrollTo({ top: 0, behavior: "smooth" });
      notify(`Audit done: ${data.composition.totalVerifiedQuotes} quotes verified, ${data.composition.droppedQuoteCount} fabricated quote(s) dropped`, {
        tone: data.composition.droppedQuoteCount ? "alert" : "hard",
        where: "02 / Evidence",
      });
    } catch (err) {
      // A cancelled or superseded run is not a failure: no banner, no toast.
      if (seq !== runSeqRef.current || (err instanceof DOMException && err.name === "AbortError")) return;
      const message = err instanceof Error ? err.message : "Unexpected error while running the audit.";
      setErrorMessage(message);
      notify(`Audit failed: ${message}`, { tone: "alert", target: "belief-plate", where: "Pre-commitment" });
    } finally {
      // Only the current run owns the shared timer and loading flag.
      if (seq === runSeqRef.current) {
        if (timerRef.current !== null) window.clearInterval(timerRef.current);
        timerRef.current = null;
        if (runAbortRef.current === controller) runAbortRef.current = null;
        setIsLoading(false);
      }
    }
  };

  const startNewRun = () => {
    cancelInFlightRun();
    setAnalysis(null);
    clearRuling();
    setErrorMessage(null);
    setDirection(-1);
    setStage("predict");
    notify("Belief unlocked. Inputs are editable again", { target: "case-file", where: "01 / Predict" });
  };

  const resetSession = () => {
    cancelInFlightRun();
    try {
      window.localStorage.removeItem(STORAGE_KEY);
    } catch {
      // ignore
    }
    selectPack(defaultPack(), true);
    setPrediction("survived");
    setConfidence(80);
    setSimulateHallucination(false);
    setAnalysis(null);
    clearRuling();
    setFounderName("");
    setDirection(-1);
    setStage("predict");
    window.scrollTo({ top: 0, behavior: "smooth" });
    notify("Session wiped. The default pack is loaded again", { tone: "alert", where: "01 / Predict" });
  };

  const toggleAssumption = useCallback((id: string) => {
    setChallengedAssumptionIds((prev) => (prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]));
  }, []);
  const markCustom = () => setSelectedFixtureId(undefined);

  // ------------------------------------------------------------ spine captions
  const exportUnlocked = analysis
    ? canUnlockExport(analysis, { decision: decision ?? undefined, challengedAssumptionIds, falsificationCondition, rationale, overrideJustification, founderName }).unlocked
    : false;
  const hardPct = analysis ? Math.round(analysis.composition.hardEvidenceRatio * 100) : 0;
  const captions: Record<StageId, string> = {
    predict: analysis
      ? `Locked · ${analysis.calibration.lockedConfidence}% ${PREDICTION_LABEL[analysis.calibration.lockedPrediction].toLowerCase()}`
      : prediction
        ? `Draft · ${confidence}% ${PREDICTION_LABEL[prediction].toLowerCase()}`
        : "Draft",
    evidence: analysis ? `${analysis.composition.totalVerifiedQuotes} verified · ${analysis.composition.droppedQuoteCount} caught` : "Opens after lock",
    calibration: analysis ? `Gap ${analysis.calibration.lockedConfidence - hardPct >= 0 ? "+" : ""}${analysis.calibration.lockedConfidence - hardPct} · ${SIGNAL_META[analysis.calibration.evidenceSignal].label}` : "Opens after lock",
    ruling: analysis ? (exportUnlocked ? "Signed · brief unsealed" : "Sealed · awaiting ruling") : "Opens after lock",
  };
  const done: Record<StageId, boolean> = {
    predict: Boolean(analysis),
    evidence: Boolean(analysis) && stageIndex > 1,
    calibration: Boolean(analysis) && stageIndex > 2,
    ruling: exportUnlocked,
  };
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
          onModeChange={handleModeChange}
          modeLocked={Boolean(analysis) || isLoading}
          health={health}
          soundEnabled={soundEnabled}
          onToggleSound={() => {
            setSoundEnabled((s) => !s);
            notify(soundEnabled ? "Sound and haptics off" : "Sound and haptics on", { where: "Spine" });
          }}
          onOpenTrace={() => setTraceOpen(true)}
        />

        <div className="flex min-w-0 flex-1 flex-col">
          <main id="stage-content" tabIndex={-1} className="mx-auto w-full max-w-[1240px] flex-1 overflow-x-clip px-4 pt-6 pb-16 outline-none sm:px-8 lg:px-10 lg:pt-8">
            <AnimatePresence mode="wait" initial={false} custom={direction}>
              <motion.div
                key={stage}
                custom={direction}
                variants={{
                  enter: (d: number) => ({ opacity: 0, y: d * 18 }),
                  center: { opacity: 1, y: 0, transition: { duration: 0.3, ease: [0.16, 1, 0.3, 1] } },
                  exit: (d: number) => ({ opacity: 0, y: d * -12, transition: { duration: 0.14, ease: [0.7, 0, 0.84, 0] } }),
                }}
                initial="enter"
                animate="center"
                exit="exit"
              >
                <header className="mb-6 grid gap-4 border-b-2 border-ink pb-4 lg:grid-cols-[1fr_auto] lg:items-end">
                  <div>
                    <p className="font-mono text-[11.5px] font-semibold uppercase tracking-[0.08em] text-vermilion-ink">
                      {current.index} / {current.label}
                    </p>
                    <h1 ref={titleRef} tabIndex={-1} className="font-display mt-1.5 max-w-5xl text-[42px] uppercase leading-[0.86] outline-none sm:text-[54px] xl:text-[60px]">
                      <MaskRise text={copy.title} />
                    </h1>
                  </div>
                  <p className="max-w-[30ch] text-balance text-[14.5px] leading-relaxed text-ink-soft lg:pb-1">{copy.sub}</p>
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
                    onConfidenceChange={setConfidence}
                    simulateHallucination={simulateHallucination}
                    onSimulateHallucinationChange={setSimulateHallucination}
                    mode={mode}
                    onModeChange={handleModeChange}
                    onRestoreSample={() => selectPack(FIXTURE_PACKS[0])}
                    analysis={analysis}
                    isLoading={isLoading}
                    pipelineStep={pipelineStep}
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
                      const q = analysis.verifiedQuotes.find((x) => x.id === id);
                      if (q) window.setTimeout(() => notify(`Quote marked on line ${q.lineNumber} of ${q.excerptId}`, { target: "reader", where: "Transcript" }), 450);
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
                      <ArrowLeft className="h-4 w-4" /> Back to {STAGES[stageIndex - 1].label.toLowerCase()}
                    </Button>
                  </div>
                )}
              </motion.div>
            </AnimatePresence>
          </main>

          <footer className="relative overflow-hidden border-t border-rule pt-4">
            <div
              aria-hidden="true"
              className="font-display pointer-events-none -mb-10 select-none px-4 text-[13vw] uppercase leading-[0.8] text-ink/[0.045] sm:px-8 lg:-mb-16 lg:text-[8vw]"
              style={{ maskImage: "linear-gradient(to bottom, #000 30%, transparent)", WebkitMaskImage: "linear-gradient(to bottom, #000 30%, transparent)" }}
            >
              FactSeal
            </div>
          </footer>
        </div>

        <FeedbackLayer hapticsEnabled={soundEnabled} />
        <TraceDrawer
          open={traceOpen}
          onClose={closeTrace}
          analysis={analysis}
          health={health}
          onReset={resetSession}
          mode={mode}
          onModeChange={handleModeChange}
          modeLocked={Boolean(analysis) || isLoading}
        />
      </div>
    </MotionConfig>
  );
}
