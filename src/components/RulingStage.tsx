"use client";

import { AnimatePresence, motion } from "framer-motion";
import { AlertTriangle, Check, Copy, FileDown, FileJson, RotateCcw } from "lucide-react";
import { useEffect, useMemo, useRef, useState } from "react";
import { canUnlockExport, renderDecisionBriefMarkdown } from "@/lib/export";
import type { AnalyzeResponse, FounderDecision, FounderRuling } from "@/lib/types";
import type { QuoteOverride } from "./app-types";
import { notify } from "./feedback";
import { playTick, playUnlock } from "./sound";
import { Button, cn, downloadFile, EASE_IN, EASE_OUT, FieldLabel, inputClass, Meta, SPRING } from "./ui";

const DECISIONS: Array<{ id: FounderDecision; label: string; blurb: string }> = [
  { id: "test_next", label: "Test next", blurb: "Run the cheapest disconfirming test before building." },
  { id: "proceed_with_rationale", label: "Proceed", blurb: "Build it, with your reasoning on the record." },
  { id: "park", label: "Park", blurb: "Stop and revisit with new evidence." },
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

  // The checklist is derived from canUnlockExport itself, so it can never drift from the real rules.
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

  // Report every change to the seal: what happened, how far along the founder is, and where to look.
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
    if (!previous) return; // first render: nothing changed yet

    if (justUnlocked) {
      playUnlock(soundEnabled);
      notify("Seal broken: the decision brief is unlocked for export", { tone: "hard", target: "brief-panel", where: "Decision brief" });
      return;
    }
    if (justLocked) {
      notify(`Brief sealed again: ${requirements.find((r) => !r.met)?.text ?? "a condition is missing"}`, { tone: "alert", target: "seal-checklist", where: "Seal checklist" });
      return;
    }
    const newlyMet = [...met].find((t) => !previous.has(t));
    const newlyUnmet = [...previous].find((t) => !met.has(t) && requirements.some((r) => r.text === t));
    if (pending) {
      notify(`${pending}. ${done} of ${total} seal conditions met`, { tone: "belief", target: "seal-checklist", where: "Seal checklist", noScroll: true });
    } else if (newlyMet) {
      notify(`Seal condition met: ${newlyMet.replace(/\.$/, "")} (${done}/${total})`, { tone: "hard", target: "seal-checklist", where: "Seal checklist", noScroll: true });
    } else if (newlyUnmet) {
      notify(`Needed again: ${newlyUnmet.replace(/\.$/, "")}`, { tone: "alert", target: "seal-checklist", where: "Seal checklist", noScroll: true });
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
    <div className="grid gap-10 xl:grid-cols-12 xl:gap-0">
      {/* ================================================ the bench */}
      <section className="xl:col-span-6 xl:border-r xl:border-rule xl:pr-10" aria-label="Your ruling">
        <div className="border-b border-ink pb-2">
          <Meta className="text-ink">The bench · your ruling</Meta>
        </div>
        <div id="decision-group" role="radiogroup" aria-label="Decision" className="mt-5 grid border border-ink sm:grid-cols-3">
          {DECISIONS.map(({ id, label, blurb }, i) => {
            const selected = decision === id;
            const warn = id === "proceed_with_rationale" && analysis.calibration.requiresOverrideJustification;
            return (
              <button
                key={id}
                type="button"
                role="radio"
                aria-checked={selected}
                onClick={() => {
                  pendingAction.current = `Decision set to ${label}`;
                  onDecisionChange(id);
                  playTick(soundEnabled);
                }}
                className={cn(
                  "relative flex flex-col items-start gap-2 p-4 text-left",
                  i > 0 && "border-t border-ink sm:border-t-0 sm:border-l",
                  "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-vermilion",
                )}
              >
                {selected && <motion.span layoutId="decision-fill" transition={SPRING} className="absolute inset-0 bg-yolk" />}
                <span className="font-display relative text-[30px] uppercase leading-[0.85]">{label}</span>
                <span className="relative text-[13px] leading-snug text-ink-soft">{blurb}</span>
                {warn && (
                  <span className="relative flex items-center gap-1 font-mono text-[11px] font-semibold uppercase text-vermilion-ink">
                    <AlertTriangle className="h-3 w-3" /> needs justification
                  </span>
                )}
              </button>
            );
          })}
        </div>

        {assumptions.length > 0 && (
          <fieldset className="mt-7">
            <legend className="mb-2 text-[13px] font-semibold">Assumptions you reviewed</legend>
            <div className="border-y border-rule">
              {assumptions.map((a, i) => {
                const checked = challengedAssumptionIds.includes(a.id);
                return (
                  <button
                    key={a.id}
                    type="button"
                    role="checkbox"
                    aria-checked={checked}
                    onClick={() => {
                      pendingAction.current = `Assumption ${String.fromCharCode(65 + i)} ${checked ? "unmarked" : "marked reviewed"}`;
                      onToggleAssumption(a.id);
                    }}
                    className={cn(
                      "flex w-full items-start gap-3 px-1 py-2.5 text-left transition-colors hover:bg-sheet focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-vermilion",
                      i > 0 && "border-t border-rule",
                    )}
                  >
                    <span className={cn("mt-0.5 grid h-5 w-5 shrink-0 place-items-center border-2 border-ink", checked ? "bg-ink" : "bg-sheet")}>
                      {checked && (
                        <motion.span initial={{ scale: 0 }} animate={{ scale: 1 }} transition={{ type: "spring", stiffness: 600, damping: 17 }}>
                          <Check className="h-3 w-3 text-yolk" strokeWidth={3.5} />
                        </motion.span>
                      )}
                    </span>
                    <span className="font-display w-5 text-[18px] leading-none text-graphite">{String.fromCharCode(65 + i)}</span>
                    <span className={cn("text-[13.5px] leading-snug", checked ? "text-ink" : "text-ink-soft")}>{a.assumption}</span>
                  </button>
                );
              })}
            </div>
          </fieldset>
        )}

        <div className="mt-7 grid gap-5">
          <div>
            <FieldLabel htmlFor="falsify" hint="required">
              What evidence would change your mind?
            </FieldLabel>
            <textarea id="falsify" rows={2} value={falsificationCondition} onChange={(e) => onFalsificationConditionChange(e.target.value)} placeholder={analysis.devilsAdvocate.disconfirmingExperiment.passThreshold} className={cn(inputClass, "resize-none")} />
          </div>
          <div>
            <FieldLabel htmlFor="rationale" hint={decision === "proceed_with_rationale" ? "required" : "optional"}>
              Rationale
            </FieldLabel>
            <textarea id="rationale" rows={3} value={rationale} onChange={(e) => onRationaleChange(e.target.value)} className={cn(inputClass, "resize-none")} />
          </div>
          <AnimatePresence initial={false}>
            {needsOverride && (
              <motion.div
                initial={{ height: 0, opacity: 0 }}
                animate={{ height: "auto", opacity: 1 }}
                exit={{ height: 0, opacity: 0, transition: { duration: 0.12 } }}
                transition={{ duration: 0.26, ease: EASE_OUT }}
                className="overflow-hidden"
              >
                <div className="border-2 border-vermilion bg-vermilion-soft/70 p-4">
                  <FieldLabel htmlFor="override" hint="required">
                    <span className="flex items-center gap-1.5 text-vermilion-ink">
                      <AlertTriangle className="h-3.5 w-3.5" /> Why proceed despite weak evidence?
                    </span>
                  </FieldLabel>
                  <p className="mb-2 text-[13px] text-ink-soft">
                    Hard evidence is {Math.round(analysis.composition.hardEvidenceRatio * 100)}% of the sample, from {analysis.composition.hardSupportingUniqueParticipants} supporting{" "}
                    {analysis.composition.hardSupportingUniqueParticipants === 1 ? "person" : "people"}.
                  </p>
                  <textarea id="override" rows={2} value={overrideJustification} onChange={(e) => onOverrideJustificationChange(e.target.value)} className={cn(inputClass, "resize-none")} />
                </div>
              </motion.div>
            )}
          </AnimatePresence>
          <div className="pt-2">
            <label htmlFor="founder" className="font-mono text-[11px] font-semibold uppercase tracking-[0.08em] text-graphite">
              Signed by the founder
            </label>
            <input
              id="founder"
              value={founderName}
              onChange={(e) => onFounderNameChange(e.target.value)}
              autoComplete="name"
              placeholder="Your name"
              className="font-display mt-1 w-full border-0 border-b-2 border-ink bg-transparent px-0 pb-1 text-[34px] uppercase leading-none placeholder:text-ink/20 focus:border-vermilion focus:outline-none"
            />
          </div>
        </div>
      </section>

      {/* ================================================ the sealed brief */}
      <section className="xl:col-span-6 xl:pl-10" aria-label="Decision brief">
        <div className="xl:sticky xl:top-8">
          <SealedBrief analysis={analysis} requirements={requirements} markdown={markdown} ruling={ruling} onReset={props.onReset} soundEnabled={soundEnabled} />
        </div>
      </section>
    </div>
  );
}

// ---------------------------------------------------------------------------
function Seal({ half }: { half?: "left" | "right" }) {
  const id = `seal-${half ?? "full"}`;
  return (
    <svg viewBox="0 0 160 160" className="h-full w-full" aria-hidden="true">
      <defs>
        <path id={`${id}-ring`} d="M80,80 m-56,0 a56,56 0 1,1 112,0 a56,56 0 1,1 -112,0" />
        {half && (
          <clipPath id={`${id}-clip`}>
            <rect x={half === "left" ? 0 : 80} y="0" width="80" height="160" />
          </clipPath>
        )}
      </defs>
      <g clipPath={half ? `url(#${id}-clip)` : undefined}>
        <circle cx="80" cy="80" r="76" fill="#f15a30" stroke="#253122" strokeWidth="3" />
        <circle cx="80" cy="80" r="66" fill="none" stroke="#253122" strokeWidth="1" strokeDasharray="2 3" />
        <g className="seal-spin">
          <text fontSize="9" letterSpacing="1.5" className="font-mono" fill="#253122" fontWeight="600">
            <textPath href={`#${id}-ring`} textLength="350">
              SEALED · EVIDENCE GATE · SEALED · EVIDENCE GATE ·
            </textPath>
          </text>
        </g>
        <circle cx="80" cy="80" r="40" fill="#253122" />
        <rect x="68" y="78" width="24" height="18" fill="#ffdd00" />
        <path d="M72 78 v-6 a8 8 0 0 1 16 0 v6" fill="none" stroke="#ffdd00" strokeWidth="3.5" />
      </g>
    </svg>
  );
}

function SealedBrief({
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
    <div id="brief-panel" className="relative min-h-[600px] overflow-hidden border border-ink bg-sheet">
      <div className="flex items-center justify-between border-b border-ink px-5 py-3">
        <Meta className="text-ink">Decision brief</Meta>
        <span className={cn("px-1.5 py-0.5 font-mono text-[11px] font-bold uppercase tracking-[0.08em]", unlocked ? "bg-teal-ink text-sheet" : "bg-ink text-paper")}>
          {unlocked ? "unsealed" : `sealed · ${done}/${requirements.length}`}
        </span>
      </div>

      {unlocked && markdown ? (
        <motion.div initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.4, ease: EASE_OUT, delay: 0.35 }}>
          <div id="brief-actions" className="flex flex-wrap gap-2 border-b border-rule px-5 py-3">
            <Button
              size="sm"
              variant="ink"
              onClick={async () => {
                try {
                  await navigator.clipboard.writeText(markdown);
                  setCopied(true);
                  notify("Decision brief copied to the clipboard as Markdown", { tone: "hard", target: "brief-actions", where: "Clipboard", noScroll: true });
                  playTick(soundEnabled);
                  window.setTimeout(() => setCopied(false), 1600);
                } catch {
                  setCopied(false);
                }
              }}
            >
              {copied ? <Check className="h-3.5 w-3.5" /> : <Copy className="h-3.5 w-3.5" />} {copied ? "Copied" : "Copy Markdown"}
            </Button>
            <Button size="sm" onClick={() => { downloadFile(`evidence-gate-${stamp}.md`, markdown, "text/markdown"); notify(`Downloaded evidence-gate-${stamp}.md`, { tone: "hard", where: "Downloads folder" }); }}>
              <FileDown className="h-3.5 w-3.5" /> .md
            </Button>
            <Button size="sm" onClick={() => { downloadFile(`evidence-gate-${stamp}.json`, JSON.stringify({ analysis, ruling }, null, 2), "application/json"); notify(`Downloaded evidence-gate-${stamp}.json`, { tone: "hard", where: "Downloads folder" }); }}>
              <FileJson className="h-3.5 w-3.5" /> .json
            </Button>
            <Button size="sm" variant="quiet" className={cn("ml-auto", confirmReset && "text-vermilion-ink")} onClick={() => { if (confirmReset) onReset(); else { setConfirmReset(true); notify("Press Reset again within 3 seconds to wipe this session", { tone: "alert", target: "brief-actions", where: "Decision brief", noScroll: true }); } }}>
              <RotateCcw className="h-3.5 w-3.5" /> {confirmReset ? "Click again to wipe" : "Reset session"}
            </Button>
          </div>
          <pre className="scroll-ledger max-h-[62vh] overflow-auto whitespace-pre-wrap px-5 py-4 font-mono text-[12px] leading-[1.9] text-ink">{markdown}</pre>
        </motion.div>
      ) : (
        <div className="grid gap-3 p-6" aria-hidden="true">
          {[68, 92, 54, 80, 40, 88, 62, 75, 50, 84, 66, 44].map((w, i) => (
            <div key={i} className="h-2.5 bg-ink/10" style={{ width: `${w}%` }} />
          ))}
        </div>
      )}

      <AnimatePresence>
        {!unlocked && (
          <motion.div
            key="seal"
            className="fluted-glass absolute inset-x-0 top-[45px] bottom-0 flex flex-col items-center px-6 pt-8"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0, y: -28, transition: { delay: 0.32, duration: 0.32, ease: EASE_IN } }}
          >
            <div className="relative h-40 w-40">
              <motion.div className="absolute inset-0" exit={{ x: -90, rotate: -28, opacity: 0, transition: { duration: 0.42, ease: EASE_OUT } }}>
                <Seal half="left" />
              </motion.div>
              <motion.div className="absolute inset-0" exit={{ x: 90, rotate: 28, opacity: 0, transition: { duration: 0.42, ease: EASE_OUT } }}>
                <Seal half="right" />
              </motion.div>
            </div>
            <div id="seal-checklist" className="mt-6 w-full max-w-sm border-2 border-ink bg-sheet">
              <div className="flex items-center justify-between border-b border-ink px-3 py-2">
                <span className="font-mono text-[11px] font-semibold uppercase tracking-[0.08em]">To break the seal</span>
                <span className="font-mono text-[11px] tnum">
                  {done}/{requirements.length}
                </span>
              </div>
              <div className="h-1.5 bg-ink/10">
                <motion.div className="h-full origin-left bg-teal" animate={{ scaleX: requirements.length ? done / requirements.length : 0 }} transition={SPRING} />
              </div>
              <ul className="grid" aria-live="polite">
                {requirements.map((r, i) => (
                  <li key={r.text} className={cn("flex items-center gap-2.5 px-3 py-2 text-[13.5px]", i > 0 && "border-t border-rule")}>
                    <span className={cn("grid h-4 w-4 shrink-0 place-items-center border-2 border-ink transition-colors", r.met ? "bg-teal" : "bg-sheet")}>
                      <AnimatePresence>
                        {r.met && (
                          <motion.span initial={{ scale: 0.4, opacity: 0 }} animate={{ scale: [0.6, 1.15, 1], opacity: 1 }} exit={{ scale: 0, opacity: 0 }} transition={{ duration: 0.26 }}>
                            <Check className="h-2.5 w-2.5 text-sheet" strokeWidth={4} />
                          </motion.span>
                        )}
                      </AnimatePresence>
                    </span>
                    <span className={cn("transition-colors", r.met ? "text-graphite line-through decoration-ink/30" : "text-ink")}>{r.text}</span>
                  </li>
                ))}
              </ul>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
