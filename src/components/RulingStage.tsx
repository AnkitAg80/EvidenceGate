"use client";

import { AnimatePresence, motion } from "framer-motion";
import { AlertTriangle, Check, CheckCircle2, Copy, FileDown, FileJson, Lock, RotateCcw } from "lucide-react";
import { useEffect, useMemo, useRef, useState } from "react";
import { canUnlockExport, renderDecisionBriefMarkdown } from "@/lib/export";
import type { AnalyzeResponse, FounderDecision, FounderRuling } from "@/lib/types";
import type { QuoteOverride } from "./app-types";
import { notify } from "./feedback";
import { playTick, playUnlock } from "./sound";
import { Button, cn, downloadFile, EASE_OUT, FieldLabel, inputClass, Panel, SectionTitle, SPRING } from "./ui";

const DECISIONS: Array<{ id: FounderDecision; label: string; blurb: string }> = [
  { id: "test_next", label: "Test first", blurb: "Run the cheapest test before building anything." },
  { id: "proceed_with_rationale", label: "Proceed", blurb: "Build it, and record why." },
  { id: "park", label: "Park", blurb: "Stop for now and revisit with new evidence." },
];

export interface RulingStageProps {
  analysis: AnalyzeResponse;
  decision: FounderDecision | null;
  onDecisionChange: (d: FounderDecision) => void;
  challengedAssumptionIds: string[];
  onToggleAssumption: (id: string) => void;
  falsificationCondition: string;
  onFalsificationConditionChange: (v: string) => void;
  rationale: string;
  onRationaleChange: (v: string) => void;
  overrideJustification: string;
  onOverrideJustificationChange: (v: string) => void;
  founderName: string;
  onFounderNameChange: (v: string) => void;
  quoteOverrides: QuoteOverride[];
  ruledAt: string | null;
  onRuledAtChange: (v: string | null) => void;
  onReset: () => void;
  soundEnabled: boolean;
}

export function RulingStage(props: RulingStageProps) {
  const {
    analysis,
    decision,
    onDecisionChange,
    challengedAssumptionIds,
    onToggleAssumption,
    falsificationCondition,
    onFalsificationConditionChange,
    rationale,
    onRationaleChange,
    overrideJustification,
    onOverrideJustificationChange,
    founderName,
    onFounderNameChange,
    quoteOverrides,
    ruledAt,
    onRuledAtChange,
    soundEnabled,
  } = props;

  const gate = canUnlockExport(analysis, {
    decision: decision ?? undefined,
    challengedAssumptionIds,
    falsificationCondition,
    rationale,
    overrideJustification,
    founderName,
    quoteOverrides,
  });
  const needsOverride = analysis.calibration.requiresOverrideJustification && decision === "proceed_with_rationale";

  // The checklist comes from canUnlockExport itself, so it can never drift from the real rules.
  const requirements = useMemo(() => {
    const base = canUnlockExport(analysis, {}).missingReasons;
    const extra =
      decision === "proceed_with_rationale"
        ? canUnlockExport(analysis, { decision: "proceed_with_rationale" }).missingReasons.filter((r) => !base.includes(r))
        : [];
    return [...base, ...extra].map((text) => ({ text, met: !gate.missingReasons.includes(text) }));
  }, [analysis, decision, gate.missingReasons]);

  const was = useRef(gate.unlocked);
  const pendingAction = useRef<string | null>(null);
  const prevMet = useRef<Set<string> | null>(null);
  const metKey = requirements.map((r) => (r.met ? "1" : "0")).join("");

  useEffect(() => {
    if (gate.unlocked && !ruledAt) onRuledAtChange(new Date().toISOString());
    if (!gate.unlocked && ruledAt) onRuledAtChange(null);
  }, [gate.unlocked, ruledAt, onRuledAtChange]);

  // Report every change to the checklist: what happened, progress, and where to look.
  useEffect(() => {
    const met = new Set(requirements.filter((r) => r.met).map((r) => r.text));
    const done = met.size;
    const total = requirements.length;
    const previous = prevMet.current;
    prevMet.current = met;
    const pending = pendingAction.current;
    pendingAction.current = null;
    const justUnlocked = gate.unlocked && !was.current;
    const justLocked = !gate.unlocked && was.current;
    was.current = gate.unlocked;
    if (!previous) return;

    if (justUnlocked) {
      playUnlock(soundEnabled);
      notify("Done: your decision brief is ready to copy or download", { tone: "hard", target: "brief-panel", where: "Decision brief" });
      return;
    }
    if (justLocked) {
      notify(`Brief locked again: ${requirements.find((r) => !r.met)?.text ?? "an item is missing"}`, { tone: "alert", target: "seal-checklist", where: "Checklist" });
      return;
    }
    const newlyMet = [...met].find((t) => !previous.has(t));
    const newlyUnmet = [...previous].find((t) => !met.has(t) && requirements.some((r) => r.text === t));
    if (pending) {
      notify(`${pending}. ${done} of ${total} items done`, { tone: "belief", target: "seal-checklist", where: "Checklist", noScroll: true });
    } else if (newlyMet) {
      notify(`Done: ${newlyMet.replace(/\.$/, "")} (${done} of ${total})`, { tone: "hard", target: "seal-checklist", where: "Checklist", noScroll: true });
    } else if (newlyUnmet) {
      notify(`Needed again: ${newlyUnmet.replace(/\.$/, "")}`, { tone: "alert", target: "seal-checklist", where: "Checklist", noScroll: true });
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [metKey, decision, challengedAssumptionIds.join(","), gate.unlocked, requirements.length]);

  const ruling: FounderRuling | null =
    gate.unlocked && decision
      ? {
          decision,
          challengedAssumptionIds,
          falsificationCondition: falsificationCondition.trim(),
          rationale: rationale.trim(),
          overrideJustification: overrideJustification.trim() || undefined,
          founderName: founderName.trim(),
          ruledAt: ruledAt ?? new Date().toISOString(),
          quoteOverrides,
        }
      : null;
  let markdown: string | null = null;
  if (ruling) {
    try {
      markdown = renderDecisionBriefMarkdown(analysis, ruling);
    } catch {
      markdown = null;
    }
  }

  const assumptions = analysis.devilsAdvocate.challengedAssumptions;

  return (
    <div className="grid gap-6 xl:grid-cols-[minmax(0,1fr)_minmax(0,1fr)]">
      <div className="grid content-start gap-6">
        <Panel className="p-6">
          <SectionTitle>1. Choose an outcome</SectionTitle>
          <fieldset id="decision-group" className="mt-4">
            <legend className="sr-only">Decision</legend>
            <div className="grid gap-2 sm:grid-cols-3">
              {DECISIONS.map(({ id, label, blurb }) => {
                const selected = decision === id;
                const warn = id === "proceed_with_rationale" && analysis.calibration.requiresOverrideJustification;
                return (
                  <label
                    key={id}
                    className={cn("flex cursor-pointer flex-col gap-1 rounded-md border p-3.5 transition-colors", selected ? "border-ink bg-vellum" : "border-rule-strong hover:border-ink")}
                  >
                    <span className="flex items-center gap-2">
                      <input
                        type="radio"
                        name="decision"
                        checked={selected}
                        onChange={() => {
                          pendingAction.current = `Outcome set to ${label}`;
                          onDecisionChange(id);
                          playTick(soundEnabled);
                        }}
                        className="h-4 w-4 accent-[#253122]"
                      />
                      <span className="text-[15px] font-semibold">{label}</span>
                    </span>
                    <span className="text-[13px] leading-snug text-graphite">{blurb}</span>
                    {warn && (
                      <span className="flex items-center gap-1 text-[13px] font-semibold text-vermilion-ink">
                        <AlertTriangle className="h-3.5 w-3.5" /> Needs a reason
                      </span>
                    )}
                  </label>
                );
              })}
            </div>
          </fieldset>
        </Panel>

        {assumptions.length > 0 && (
          <Panel className="p-6">
            <SectionTitle>2. Assumptions you reviewed</SectionTitle>
            <div className="mt-3 grid gap-1">
              {assumptions.map((a, i) => {
                const checked = challengedAssumptionIds.includes(a.id);
                return (
                  <label key={a.id} className="flex cursor-pointer items-start gap-3 rounded-md px-2 py-2 hover:bg-paper">
                    <input
                      type="checkbox"
                      checked={checked}
                      onChange={() => {
                        pendingAction.current = `Assumption ${i + 1} ${checked ? "unmarked" : "marked as reviewed"}`;
                        onToggleAssumption(a.id);
                      }}
                      className="mt-1 h-4 w-4 shrink-0 accent-[#006b63]"
                    />
                    <span className={cn("text-[15px] leading-snug", checked ? "text-ink" : "text-ink-soft")}>
                      {i + 1}. {a.assumption}
                    </span>
                  </label>
                );
              })}
            </div>
          </Panel>
        )}

        <Panel className="grid gap-5 p-6">
          <SectionTitle>3. Explain and sign</SectionTitle>
          <div>
            <FieldLabel htmlFor="falsify" hint="Required">
              What evidence would change your mind?
            </FieldLabel>
            <textarea id="falsify" rows={2} value={falsificationCondition} onChange={(e) => onFalsificationConditionChange(e.target.value)} placeholder={analysis.devilsAdvocate.disconfirmingExperiment.passThreshold} className={cn(inputClass, "resize-none")} />
          </div>
          <div>
            <FieldLabel htmlFor="rationale" hint={decision === "proceed_with_rationale" ? "Required" : "Optional"}>
              Reasoning
            </FieldLabel>
            <textarea id="rationale" rows={3} value={rationale} onChange={(e) => onRationaleChange(e.target.value)} className={cn(inputClass, "resize-none")} />
          </div>
          <AnimatePresence initial={false}>
            {needsOverride && (
              <motion.div
                initial={{ height: 0, opacity: 0 }}
                animate={{ height: "auto", opacity: 1 }}
                exit={{ height: 0, opacity: 0, transition: { duration: 0.12 } }}
                transition={{ duration: 0.24, ease: EASE_OUT }}
                className="overflow-hidden"
              >
                <div className="rounded-md border border-vermilion-ink/40 bg-vermilion-soft p-4">
                  <FieldLabel htmlFor="override" hint="Required">
                    Why proceed when the evidence is weak?
                  </FieldLabel>
                  <p className="mb-2 text-[14px] text-ink-soft">
                    Only {Math.round(analysis.composition.hardEvidenceRatio * 100)}% of quotes are hard evidence, from {analysis.composition.hardSupportingUniqueParticipants} supporting{" "}
                    {analysis.composition.hardSupportingUniqueParticipants === 1 ? "person" : "people"}.
                  </p>
                  <textarea id="override" rows={2} value={overrideJustification} onChange={(e) => onOverrideJustificationChange(e.target.value)} className={cn(inputClass, "resize-none")} />
                </div>
              </motion.div>
            )}
          </AnimatePresence>
          <div>
            <FieldLabel htmlFor="founder" hint="Appears on the brief">
              Your name
            </FieldLabel>
            <input id="founder" value={founderName} onChange={(e) => onFounderNameChange(e.target.value)} autoComplete="name" className={inputClass} />
          </div>
        </Panel>
      </div>

      <div className="xl:sticky xl:top-6 xl:self-start">
        <Brief analysis={analysis} requirements={requirements} markdown={markdown} ruling={ruling} onReset={props.onReset} soundEnabled={soundEnabled} />
      </div>
    </div>
  );
}

function Brief({
  analysis,
  requirements,
  markdown,
  ruling,
  onReset,
  soundEnabled,
}: {
  analysis: AnalyzeResponse;
  requirements: Array<{ text: string; met: boolean }>;
  markdown: string | null;
  ruling: FounderRuling | null;
  onReset: () => void;
  soundEnabled: boolean;
}) {
  const unlocked = Boolean(markdown && ruling);
  const done = requirements.filter((r) => r.met).length;
  const [copied, setCopied] = useState(false);
  const [confirmReset, setConfirmReset] = useState(false);
  useEffect(() => {
    if (!confirmReset) return;
    const t = window.setTimeout(() => setConfirmReset(false), 3500);
    return () => window.clearTimeout(t);
  }, [confirmReset]);
  const stamp = analysis.runId.replace(/[^a-zA-Z0-9-]/g, "").slice(0, 40);

  return (
    <Panel id="brief-panel" className="overflow-hidden">
      <div className="flex items-center justify-between gap-3 border-b border-rule px-6 py-4">
        <SectionTitle>Decision brief</SectionTitle>
        <span className={cn("flex items-center gap-1.5 rounded px-2 py-1 text-[13px] font-semibold", unlocked ? "bg-teal-soft text-teal-ink" : "bg-vellum text-ink-soft")}>
          {unlocked ? <CheckCircle2 className="h-4 w-4" /> : <Lock className="h-3.5 w-3.5" />}
          {unlocked ? "Ready" : `Locked, ${done} of ${requirements.length} done`}
        </span>
      </div>

      {!unlocked && (
        <div id="seal-checklist" className="px-6 py-5">
          <p className="text-[15px] font-semibold">To unlock the brief</p>
          <div className="mt-2 h-2 overflow-hidden rounded-full bg-vellum" aria-hidden="true">
            <motion.div className="h-full origin-left rounded-full bg-teal-ink" animate={{ scaleX: requirements.length ? done / requirements.length : 0 }} transition={SPRING} />
          </div>
          <ul className="mt-4 grid gap-2.5" aria-live="polite">
            {requirements.map((r) => (
              <li key={r.text} className="flex items-start gap-2.5 text-[15px]">
                <span className={cn("mt-0.5 grid h-5 w-5 shrink-0 place-items-center rounded-full border-2 transition-colors", r.met ? "border-teal-ink bg-teal-ink" : "border-rule-strong")}>
                  {r.met && <Check className="h-3 w-3 text-white" strokeWidth={3.5} />}
                </span>
                <span className={cn(r.met ? "text-graphite line-through" : "text-ink")}>
                  {r.text}
                  <span className="sr-only">{r.met ? " (done)" : " (to do)"}</span>
                </span>
              </li>
            ))}
          </ul>
          <p className="mt-5 text-[14px] text-graphite">
            The brief includes your decision, the verified quotes, any grades you changed, the counter-argument, and the next test.
          </p>
        </div>
      )}

      <AnimatePresence>
        {unlocked && markdown && (
          <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ duration: 0.25 }}>
            <div id="brief-actions" className="flex flex-wrap gap-2 border-b border-rule px-6 py-3">
              <Button
                size="sm"
                variant="ink"
                onClick={async () => {
                  try {
                    await navigator.clipboard.writeText(markdown);
                    setCopied(true);
                    playTick(soundEnabled);
                    notify("Decision brief copied to the clipboard", { tone: "hard", target: "brief-actions", where: "Clipboard", noScroll: true });
                    window.setTimeout(() => setCopied(false), 1600);
                  } catch {
                    notify("Copy failed. Use Download instead", { tone: "alert", target: "brief-actions", where: "Decision brief", noScroll: true });
                  }
                }}
              >
                {copied ? <Check className="h-4 w-4" /> : <Copy className="h-4 w-4" />} {copied ? "Copied" : "Copy"}
              </Button>
              <Button
                size="sm"
                onClick={() => {
                  downloadFile(`evidence-gate-${stamp}.md`, markdown, "text/markdown");
                  notify(`Downloaded evidence-gate-${stamp}.md`, { tone: "hard", where: "Downloads folder" });
                }}
              >
                <FileDown className="h-4 w-4" /> Download .md
              </Button>
              <Button
                size="sm"
                onClick={() => {
                  downloadFile(`evidence-gate-${stamp}.json`, JSON.stringify({ analysis, ruling }, null, 2), "application/json");
                  notify(`Downloaded evidence-gate-${stamp}.json`, { tone: "hard", where: "Downloads folder" });
                }}
              >
                <FileJson className="h-4 w-4" /> Download .json
              </Button>
              <Button
                size="sm"
                variant="quiet"
                className={cn("ml-auto", confirmReset && "text-vermilion-ink")}
                onClick={() => {
                  if (confirmReset) onReset();
                  else {
                    setConfirmReset(true);
                    notify("Press “Start over” again within 3 seconds to clear this session", { tone: "alert", target: "brief-actions", where: "Decision brief", noScroll: true });
                  }
                }}
              >
                <RotateCcw className="h-4 w-4" /> {confirmReset ? "Confirm start over" : "Start over"}
              </Button>
            </div>
            <pre className="scroll-ledger max-h-[60vh] overflow-auto whitespace-pre-wrap px-6 py-4 font-mono text-[13px] leading-[1.75] text-ink">{markdown}</pre>
          </motion.div>
        )}
      </AnimatePresence>
    </Panel>
  );
}
