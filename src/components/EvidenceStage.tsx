"use client";

import { AnimatePresence, motion } from "framer-motion";
import { ArrowRight, GitCompareArrows, PencilLine, X } from "lucide-react";
import { useEffect, useMemo, useRef, useState } from "react";
import type { AnalyzeResponse, EvidenceGrade, VerifiedQuote } from "@/lib/types";
import type { QuoteOverride } from "./app-types";
import { notify } from "./feedback";
import { playTick } from "./sound";
import { Button, cn, EASE_OUT, GRADE_META, GRADE_ORDER, GradeTag, inputClass, Meta, Odometer, SIGNAL_META, SPRING, STANCE_LABEL } from "./ui";

type Filter =
  | { kind: "all" }
  | { kind: "hard" }
  | { kind: "soft" }
  | { kind: "contradicts" }
  | { kind: "dropped" }
  | { kind: "grade"; grade: EvidenceGrade }
  | { kind: "speaker"; pid: string };

const TABS: Array<{ kind: "all" | "hard" | "soft" | "contradicts" | "dropped"; label: string }> = [
  { kind: "all", label: "All" },
  { kind: "hard", label: "Hard" },
  { kind: "soft", label: "Noise" },
  { kind: "contradicts", label: "Against" },
  { kind: "dropped", label: "Caught" },
];

export function EvidenceStage({
  analysis,
  quoteOverrides,
  onSetOverride,
  onRemoveOverride,
  activeQuoteId,
  onSelectQuote,
  onContinue,
  soundEnabled,
}: {
  analysis: AnalyzeResponse;
  quoteOverrides: QuoteOverride[];
  onSetOverride: (entry: QuoteOverride) => void;
  onRemoveOverride: (quoteId: string) => void;
  activeQuoteId: string | null;
  onSelectQuote: (id: string) => void;
  onContinue: () => void;
  soundEnabled: boolean;
}) {
  const [filter, setFilter] = useState<Filter>({ kind: "all" });
  const overrides = useMemo(() => new Map(quoteOverrides.map((o) => [o.quoteId, o])), [quoteOverrides]);
  const gradeOf = (q: VerifiedQuote): EvidenceGrade => overrides.get(q.id)?.newGrade ?? q.grade;
  const quotes = analysis.verifiedQuotes;

  const visible = quotes.filter((q) => {
    switch (filter.kind) {
      case "hard":
        return GRADE_META[gradeOf(q)].hard;
      case "soft":
        return !GRADE_META[gradeOf(q)].hard;
      case "contradicts":
        return q.stance === "contradicts";
      case "grade":
        return gradeOf(q) === filter.grade;
      case "speaker":
        return q.participantId === filter.pid;
      case "dropped":
        return false;
      default:
        return true;
    }
  });

  const counts = {
    all: quotes.length,
    hard: quotes.filter((q) => GRADE_META[gradeOf(q)].hard).length,
    soft: quotes.filter((q) => !GRADE_META[gradeOf(q)].hard).length,
    contradicts: quotes.filter((q) => q.stance === "contradicts").length,
    dropped: analysis.droppedQuotes.length,
  };

  const matches = (q: VerifiedQuote, f: Filter) => {
    switch (f.kind) {
      case "hard":
        return GRADE_META[gradeOf(q)].hard;
      case "soft":
        return !GRADE_META[gradeOf(q)].hard;
      case "contradicts":
        return q.stance === "contradicts";
      case "grade":
        return gradeOf(q) === f.grade;
      case "speaker":
        return q.participantId === f.pid;
      case "dropped":
        return false;
      default:
        return true;
    }
  };
  const filterName = (f: Filter) =>
    f.kind === "grade" ? GRADE_META[f.grade].label : f.kind === "speaker" ? `speaker ${f.pid}` : (TABS.find((t) => t.kind === f.kind)?.label ?? "All");

  const pick = (f: Filter) => {
    setFilter(f);
    playTick(soundEnabled);
    const n = f.kind === "dropped" ? analysis.droppedQuotes.length : quotes.filter((q) => matches(q, f)).length;
    const noun = f.kind === "dropped" ? "fabricated quote" : "quote";
    notify(`Ledger filtered to ${filterName(f)}: ${n} ${noun}${n === 1 ? "" : "s"}`, {
      tone: f.kind === "dropped" ? "alert" : f.kind === "hard" ? "hard" : "neutral",
      target: "ledger",
      where: "Ledger",
    });
  };

  const indexOf = new Map(quotes.map((q, i) => [q.id, i + 1]));
  const tabActive = (kind: string) => filter.kind === kind;

  const selectQuote = (id: string, fromReader = false) => {
    onSelectQuote(id);
    playTick(soundEnabled);
    if (fromReader) {
      if (filter.kind !== "all" && !visible.some((q) => q.id === id)) {
        setFilter({ kind: "all" });
      }
      window.setTimeout(() => {
        document.getElementById(`row-${id}`)?.scrollIntoView({ behavior: "smooth", block: "nearest" });
      }, 60);
    }
    const q = quotes.find((x) => x.id === id);
    if (q) {
      notify(`Quote №${String(indexOf.get(id) ?? 0).padStart(2, "0")} marked on line ${q.lineNumber} of ${q.excerptId}`, {
        tone: GRADE_META[gradeOf(q)].hard ? "hard" : "neutral",
        target: fromReader ? `row-${id}` : "reader",
        where: fromReader ? "Ledger" : "Transcript",
        noScroll: fromReader,
      });
    }
  };

  const usage = analysis.usage;
  const tokens = usage.totalInputTokens + usage.totalOutputTokens;

  return (
    <div className="grid gap-6">
      {analysis.isRecordedReplay ? (
        <div role="note" className="flex flex-wrap items-center gap-x-3 gap-y-1 border border-ink bg-yolk px-4 py-2.5 text-ink">
          <span className="font-mono text-[11.5px] font-bold uppercase tracking-[0.08em]">{usage.totalLlmCalls > 0
              ? `Recorded fixture replay · ${usage.totalLlmCalls} attempted live ${usage.totalLlmCalls === 1 ? "call" : "calls"} · $0.00`
              : "Recorded fixture replay · 0 model calls · $0.00"}</span>
          <span className="text-[13px]">Bundled sample output, not a live AI run. Quote verification still runs live in code.</span>
        </div>
      ) : (
        <div role="note" className="flex">
          <span className="border border-ink bg-teal-ink px-2.5 py-1 font-mono text-[11.5px] font-bold uppercase tracking-[0.08em] text-sheet tnum">
            Live · {usage.totalLlmCalls} {usage.totalLlmCalls === 1 ? "call" : "calls"} · {tokens.toLocaleString()} tok · $0.00
          </span>
        </div>
      )}

      <Instruments analysis={analysis} gradeOf={gradeOf} filter={filter} onFilter={pick} />

      {analysis.droppedQuotes.length > 0 && filter.kind !== "dropped" && (
        <div className="grid grid-cols-[12px_1fr_auto] items-center gap-4 border border-vermilion bg-vermilion-soft/80 pr-4">
          <div className="halftone-vermilion h-full border-r border-vermilion/40" aria-hidden="true" />
          <div className="min-w-0 py-3">
            <div className="flex flex-wrap items-center gap-2">
              <span className="border border-vermilion bg-sheet px-1.5 py-0.5 font-mono text-[11px] font-bold uppercase tracking-[0.08em] text-vermilion-ink">
                Verifier caught {analysis.droppedQuotes.length} fabricated quote{analysis.droppedQuotes.length === 1 ? "" : "s"}
              </span>
              <span className="truncate text-[13.5px] text-ink-soft line-through decoration-vermilion decoration-2">
                “{analysis.droppedQuotes[0].claimedQuote}”
              </span>
            </div>
            <p className="mt-1 text-[12.5px] text-ink">{analysis.droppedQuotes[0].dropReason}</p>
          </div>
          <button
            type="button"
            onClick={() => pick({ kind: "dropped" })}
            className="shrink-0 border border-ink bg-sheet px-3 py-1.5 font-mono text-[11px] font-semibold uppercase tracking-[0.08em] text-ink transition-colors hover:bg-yolk"
          >
            Inspect caught →
          </button>
        </div>
      )}

      {/* ============================================ SPLIT PANE (viewport fitted) */}
      <div className="grid border border-ink bg-sheet lg:h-[calc(100vh-290px)] lg:min-h-[540px] lg:grid-cols-[minmax(0,1fr)_minmax(0,1.08fr)]">
        {/* ---------------- ledger */}
        <section id="ledger" aria-label="Quote ledger" className="flex min-h-0 flex-col border-b border-ink lg:border-r lg:border-b-0">
          <div className="flex items-stretch border-b border-ink">
            <div role="tablist" aria-label="Filter the ledger" className="flex flex-1 overflow-x-auto scroll-ledger">
              {TABS.map((t) => (
                <button
                  key={t.kind}
                  type="button"
                  role="tab"
                  aria-selected={tabActive(t.kind)}
                  onClick={() => pick({ kind: t.kind } as Filter)}
                  className={cn(
                    "relative flex shrink-0 items-center gap-1.5 border-r border-rule px-3 py-3 font-mono text-[11.5px] font-semibold uppercase tracking-[0.1em] transition-colors",
                    tabActive(t.kind) ? (t.kind === "dropped" ? "bg-vermilion-chip text-ink" : "bg-ink text-paper") : t.kind === "dropped" ? "text-vermilion-ink hover:bg-vermilion-soft" : "text-graphite hover:text-ink",
                  )}
                >
                  {t.label}
                  <span className="tnum opacity-70">{counts[t.kind]}</span>
                </button>
              ))}
            </div>
            {(filter.kind === "grade" || filter.kind === "speaker") && (
              <button
                type="button"
                onClick={() => pick({ kind: "all" })}
                className="flex shrink-0 items-center gap-1 bg-yolk px-3 font-mono text-[11.5px] font-semibold uppercase tracking-[0.08em]"
              >
                {filter.kind === "grade" ? GRADE_META[filter.grade].label : filter.pid}
                <X className="h-3 w-3" />
              </button>
            )}
          </div>

          <div className="min-h-0 flex-1 overflow-y-auto scroll-ledger max-lg:max-h-[70vh]">
            {filter.kind === "contradicts" && analysis.contradictions.length > 0 && (
              <div className="border-b border-ink bg-vermilion-soft/60">
                {analysis.contradictions.map((pair) => (
                  <div key={pair.id} className="border-b border-rule px-4 py-3 last:border-b-0">
                    <p className="flex items-center gap-1.5 text-[13px] font-semibold">
                      <GitCompareArrows className="h-3.5 w-3.5 text-vermilion-ink" /> {pair.topic}
                    </p>
                    <p className="mt-1 text-[13.5px] leading-relaxed text-ink-soft">{pair.summary}</p>
                    <div className="mt-2 flex gap-1.5">
                      {[pair.quoteIdA, pair.quoteIdB].map((id) => (
                        <button key={id} type="button" onClick={() => selectQuote(id)} className="border border-ink bg-sheet px-1.5 py-0.5 font-mono text-[11px] font-semibold hover:bg-yolk">
                          №{String(indexOf.get(id) ?? 0).padStart(2, "0")}
                        </button>
                      ))}
                    </div>
                  </div>
                ))}
              </div>
            )}

            <AnimatePresence initial={false} mode="popLayout">
              {filter.kind === "dropped"
                ? analysis.droppedQuotes.map((d, i) => (
                    <motion.article
                      key={d.id}
                      layout
                      initial={{ opacity: 0, x: -10 }}
                      animate={{ opacity: 1, x: 0, transition: { delay: i * 0.05, duration: 0.24, ease: EASE_OUT } }}
                      exit={{ opacity: 0, transition: { duration: 0.1 } }}
                      className="grid grid-cols-[44px_1fr] border-b border-rule"
                    >
                      <div className="halftone-vermilion border-r border-rule" aria-hidden="true" />
                      <div className="px-4 py-4">
                        <div className="flex items-center justify-between">
                          <span className="border-2 border-vermilion px-1.5 py-0.5 font-mono text-[11px] font-bold uppercase tracking-[0.08em] text-vermilion-ink">Fabricated · dropped</span>
                          <span className="font-mono text-[11px] text-graphite">
                            {d.excerptId} · {d.participantId}
                          </span>
                        </div>
                        <p className="mt-3 text-[15px] leading-relaxed text-ink-soft line-through decoration-vermilion decoration-2">“{d.claimedQuote}”</p>
                        <div className="mt-2 flex items-center gap-2">
                          <span className="font-mono text-[11px] uppercase text-graphite">claimed as</span>
                          <GradeTag grade={d.claimedGrade} />
                        </div>
                        <p className="mt-3 border-t border-dashed border-vermilion/50 pt-2 text-[13.5px] leading-relaxed text-ink">{d.dropReason}</p>
                      </div>
                    </motion.article>
                  ))
                : visible.map((q, i) => (
                    <LedgerRow
                      key={q.id}
                      quote={q}
                      number={indexOf.get(q.id) ?? i + 1}
                      order={i}
                      active={q.id === activeQuoteId}
                      override={overrides.get(q.id)}
                      onSelect={() => selectQuote(q.id)}
                      onSetOverride={onSetOverride}
                      onRemoveOverride={onRemoveOverride}
                    />
                  ))}
            </AnimatePresence>
            {filter.kind !== "dropped" && visible.length === 0 && <p className="p-8 text-center text-[13px] text-graphite">No quotes in this view.</p>}
            {filter.kind === "dropped" && analysis.droppedQuotes.length === 0 && (
              <p className="p-8 text-center text-[13px] text-graphite">Every quote the model returned matched the transcript exactly.</p>
            )}
          </div>
        </section>

        {/* ---------------- reader */}
        <Reader analysis={analysis} activeQuoteId={activeQuoteId} onSelectQuote={(id) => selectQuote(id, true)} overrides={overrides} indexOf={indexOf} />
      </div>

      <div className="flex items-center justify-between gap-4 border-t border-ink pt-5">
        <p className="max-w-[60ch] text-[13px] text-graphite">Disagree with a grade? Open a row and override it with a reason. Your overrides go into the final brief.</p>
        <Button variant="ink" size="lg" onClick={onContinue}>
          Measure the gap <ArrowRight className="h-4 w-4" />
        </Button>
      </div>
    </div>
  );
}

// ===========================================================================
function Instruments({
  analysis,
  gradeOf,
  filter,
  onFilter,
}: {
  analysis: AnalyzeResponse;
  gradeOf: (q: VerifiedQuote) => EvidenceGrade;
  filter: Filter;
  onFilter: (f: Filter) => void;
}) {
  const c = analysis.composition;
  const total = Math.max(analysis.verifiedQuotes.length, 1);
  const byGrade = GRADE_ORDER.map((g) => ({ grade: g, n: analysis.verifiedQuotes.filter((q) => gradeOf(q) === g).length })).filter((x) => x.n > 0);
  const effectiveHardCount = analysis.verifiedQuotes.filter((q) => GRADE_META[gradeOf(q)].hard).length;
  const effectiveSoftCount = analysis.verifiedQuotes.length - effectiveHardCount;
  const hardPct = analysis.verifiedQuotes.length ? Math.round((effectiveHardCount / analysis.verifiedQuotes.length) * 100) : 0;

  const speakerRows = useMemo(() => {
    const excerptCount = new Map<string, number>();
    for (const e of analysis.excerpts) excerptCount.set(e.participantId, (excerptCount.get(e.participantId) ?? 0) + 1);
    return [...excerptCount.entries()].map(([pid, ex]) => ({
      pid,
      excerpts: ex,
      quotes: analysis.verifiedQuotes.filter((q) => q.participantId === pid).length,
    }));
  }, [analysis]);
  const signal = SIGNAL_META[analysis.calibration.evidenceSignal];

  return (
    <div className="grid border border-ink bg-sheet sm:grid-cols-2 xl:grid-cols-[1.35fr_1.1fr_0.7fr_0.7fr]">
      {/* signal vs noise */}
      <div className="border-b border-ink p-5 sm:border-r xl:border-b-0">
        <div className="flex items-baseline justify-between">
          <Meta className="text-ink">Signal vs noise</Meta>
          <span className="font-mono text-[11px] text-graphite tnum">
            {effectiveHardCount} hard / {effectiveSoftCount} noise
          </span>
        </div>
        <div className="mt-2 flex items-end gap-3">
          <span className="font-display text-[64px] leading-[0.8] text-teal-ink">
            <Odometer value={hardPct} suffix="%" />
          </span>
          <span className="pb-1 text-[13.5px] leading-snug text-ink-soft">
            of verified quotes are things people <em className="not-italic font-semibold text-ink">did</em>.
          </span>
        </div>
        <div className="mt-4 flex h-8 gap-[2px]" role="group" aria-label="Quotes by grade. Click a band to filter.">
          {byGrade.map(({ grade, n }, i) => {
            const meta = GRADE_META[grade];
            const selected = filter.kind === "grade" && filter.grade === grade;
            return (
              <motion.button
                key={grade}
                type="button"
                onClick={() => onFilter(selected ? { kind: "all" } : { kind: "grade", grade })}
                title={`${meta.label}: ${n}`}
                initial={{ scaleX: 0 }}
                animate={{ scaleX: 1 }}
                transition={{ duration: 0.6, ease: EASE_OUT, delay: 0.1 + i * 0.06 }}
                style={{ flexGrow: n, originX: 0 }}
                className={cn(
                  "relative basis-0 border border-ink transition-[filter]",
                  meta.hard ? "bg-teal" : "hatch bg-fog-soft",
                  selected && "outline outline-2 outline-offset-2 outline-ink",
                  "hover:brightness-95",
                )}
              >
                <span className={cn("absolute inset-0 grid place-items-center font-mono text-[11px] font-bold", meta.hard ? "text-sheet" : "text-ink")}>
                  {n / total > 0.06 ? meta.code : ""}
                </span>
              </motion.button>
            );
          })}
        </div>
        <div className="mt-2 flex flex-wrap gap-x-3 gap-y-1 font-mono text-[11px] uppercase tracking-[0.06em] text-graphite">
          {byGrade.map(({ grade, n }) => (
            <span key={grade} className="tnum">
              {GRADE_META[grade].code} {GRADE_META[grade].label} {n}
            </span>
          ))}
        </div>
      </div>

      {/* speaker concentration */}
      <div className="border-b border-ink p-5 xl:border-r xl:border-b-0">
        <div className="flex items-baseline justify-between">
          <Meta className="text-ink">Voices</Meta>
          <span className="font-mono text-[11px] text-graphite tnum">
            {c.uniqueParticipants} people / {c.totalExcerpts} excerpts
          </span>
        </div>
        <div className="mt-3 grid gap-1.5">
          {speakerRows.map((row, i) => {
            const selected = filter.kind === "speaker" && filter.pid === row.pid;
            const dup = row.excerpts > 1;
            return (
              <button
                key={row.pid}
                type="button"
                onClick={() => onFilter(selected ? { kind: "all" } : { kind: "speaker", pid: row.pid })}
                className={cn("group grid grid-cols-[52px_1fr_30px] items-center gap-2 text-left", selected && "bg-yolk/60")}
              >
                <span className="font-mono text-[11.5px] font-semibold tnum">
                  {row.pid}
                  {dup && <span className="ml-1 text-vermilion-ink">×{row.excerpts}</span>}
                </span>
                <span className="h-3 border border-ink/80 bg-paper">
                  <motion.span
                    className={cn("block h-full", dup ? "bg-vermilion" : "bg-ink-soft")}
                    initial={{ scaleX: 0 }}
                    animate={{ scaleX: row.quotes / total }}
                    transition={{ duration: 0.7, ease: EASE_OUT, delay: 0.15 + i * 0.05 }}
                    style={{ originX: 0, width: "100%" }}
                  />
                </span>
                <span className="text-right font-mono text-[11.5px] text-graphite tnum">{row.quotes}</span>
              </button>
            );
          })}
        </div>
        <p className={cn("mt-3 text-[13px] leading-snug", c.duplicateParticipantsDetected.length ? "text-vermilion-ink" : "text-graphite")}>
          {c.duplicateParticipantsDetected.length
            ? `${c.duplicateParticipantsDetected.map((d) => d.participantId).join(" and ")} speak more than once. Repeated voices count as one person.`
            : "Every excerpt is a different person."}
        </p>
      </div>

      {/* verifier + signal */}
      <>
        <button
          type="button"
          onClick={() => onFilter(filter.kind === "dropped" ? { kind: "all" } : { kind: "dropped" })}
          className={cn(
            "border-ink p-5 text-left transition-colors max-sm:border-b sm:border-r",
            filter.kind === "dropped" ? "bg-vermilion-soft/70" : "hover:bg-paper/70",
            "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-vermilion",
          )}
        >
          <Meta className="text-ink">Verifier</Meta>
          <div className="mt-1 flex items-center gap-3">
            <span className="font-display text-[48px] leading-none text-vermilion-ink">
              <Odometer value={c.droppedQuoteCount} />
            </span>
            {c.droppedQuoteCount > 0 && (
              <motion.span
                initial={{ scale: 1.8, opacity: 0, rotate: -14 }}
                animate={{ scale: 1, opacity: 1, rotate: -6 }}
                transition={{ type: "spring", stiffness: 520, damping: 16, delay: 0.45 }}
                className="border-2 border-vermilion px-1.5 py-0.5 font-mono text-[11px] font-bold uppercase tracking-[0.08em] text-vermilion-ink"
              >
                Caught
              </motion.span>
            )}
          </div>
          <p className="mt-1 text-[12.5px] leading-snug text-graphite">fabricated quote(s) dropped. {c.totalVerifiedQuotes} matched word for word.</p>
        </button>
        <div className="p-5" style={{ backgroundColor: `${signal.color}1f` }}>
          <Meta className="text-ink">Observed signal</Meta>
          <p className="font-display mt-1 text-[34px] uppercase leading-none" style={{ color: signal.color === "#f15a30" ? "#c23d17" : signal.color }}>
            {signal.label}
          </p>
          <p className="mt-1 text-[12.5px] text-graphite">
            {c.hardSupportingUniqueParticipants} {c.hardSupportingUniqueParticipants === 1 ? "person gives" : "people give"} hard support
          </p>
        </div>
      </>
    </div>
  );
}

// ===========================================================================
function LedgerRow({
  quote,
  number,
  order,
  active,
  override,
  onSelect,
  onSetOverride,
  onRemoveOverride,
}: {
  quote: VerifiedQuote;
  number: number;
  order: number;
  active: boolean;
  override?: QuoteOverride;
  onSelect: () => void;
  onSetOverride: (entry: QuoteOverride) => void;
  onRemoveOverride: (id: string) => void;
}) {
  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState<EvidenceGrade>(override?.newGrade ?? quote.grade);
  const [reason, setReason] = useState(override?.reason ?? "");
  const grade = override?.newGrade ?? quote.grade;
  const hard = GRADE_META[grade].hard;

  return (
    <motion.article
      id={`row-${quote.id}`}
      layout
      initial={{ opacity: 0, x: -8 }}
      animate={{ opacity: 1, x: 0, transition: { delay: Math.min(order, 8) * 0.03, duration: 0.22, ease: EASE_OUT } }}
      exit={{ opacity: 0, transition: { duration: 0.1 } }}
      className={cn("relative grid grid-cols-[48px_1fr] border-b border-rule transition-colors", active ? "bg-yolk-soft" : "hover:bg-paper/70")}
    >
      {active && <motion.span layoutId="ledger-active" transition={SPRING} className="absolute inset-y-0 left-0 w-[4px] bg-ink" />}
      <span className={cn("border-r border-rule pt-4 text-center font-mono text-[12px] font-semibold tnum", hard ? "text-teal-ink" : "text-graphite")}>
        {String(number).padStart(2, "0")}
      </span>
      <div className="min-w-0">
        <button type="button" onClick={onSelect} aria-pressed={active} className="block w-full px-4 pt-4 pb-2 text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-vermilion">
          <p className={cn("break-words text-[14.5px] leading-relaxed [overflow-wrap:anywhere]", hard ? "font-medium text-ink" : "text-ink-soft")}>“{quote.quote}”</p>
        </button>
        {quote.reason && (
          <p className="break-words px-4 pb-2 text-[13px] leading-snug text-graphite [overflow-wrap:anywhere]">
            <span className="font-mono text-[11px] font-semibold uppercase tracking-[0.08em] text-ink-soft">
              {override ? `Model reason (${GRADE_META[quote.grade].label.toLowerCase()}):` : `Why ${GRADE_META[quote.grade].label.toLowerCase()}:`}
            </span>{" "}
            {quote.reason}
          </p>
        )}
        <div className="flex flex-wrap items-center gap-2 px-4 pb-3">
          <GradeTag grade={grade} edited={Boolean(override)} />
          <span
            className={cn(
              "font-mono text-[11px] font-semibold uppercase tracking-[0.08em]",
              quote.stance === "contradicts" ? "bg-vermilion-chip px-1.5 py-[3px] text-ink" : quote.stance === "supports" ? "text-ink-soft" : "text-graphite",
            )}
          >
            {STANCE_LABEL[quote.stance]}
          </span>
          <span className="font-mono text-[11px] text-graphite tnum">
            {quote.excerptId} · L{quote.lineNumber} · {quote.participantId}
          </span>
          <button
            type="button"
            onClick={() => setEditing((e) => !e)}
            aria-expanded={editing}
            className="ml-auto flex items-center gap-1 font-mono text-[11px] font-semibold uppercase tracking-[0.08em] text-ink-soft hover:text-ink"
          >
            <PencilLine className="h-3 w-3" /> {override ? "Edit" : "Override"}
          </button>
        </div>
        <AnimatePresence initial={false}>
          {editing && (
            <motion.div
              initial={{ height: 0, opacity: 0 }}
              animate={{ height: "auto", opacity: 1 }}
              exit={{ height: 0, opacity: 0, transition: { duration: 0.12 } }}
              transition={{ duration: 0.22, ease: EASE_OUT }}
              className="overflow-hidden"
            >
              <div className="mx-4 mb-4 border border-ink bg-paper p-3">
                <p className="text-[13px] text-graphite">
                  Model: <span className="font-semibold text-ink">{GRADE_META[quote.grade].label}</span>. {quote.reason}
                </p>
                <div className="mt-2 flex flex-wrap gap-1" role="radiogroup" aria-label="Your grade">
                  {GRADE_ORDER.map((g) => (
                    <button
                      key={g}
                      type="button"
                      role="radio"
                      aria-checked={draft === g}
                      onClick={() => setDraft(g)}
                      className={cn(
                        "border px-1.5 py-1 font-mono text-[11px] font-semibold uppercase",
                        draft === g ? (GRADE_META[g].hard ? "border-teal bg-teal-ink text-sheet" : "border-ink bg-ink text-paper") : "border-rule-strong text-ink-soft hover:border-ink",
                      )}
                    >
                      {GRADE_META[g].label}
                    </button>
                  ))}
                </div>
                <input aria-label="Why you disagree" placeholder="Why you disagree (required)" value={reason} onChange={(e) => setReason(e.target.value)} className={cn(inputClass, "mt-2 py-2 text-[13px]")} />
                <div className="mt-2 flex justify-end gap-2">
                  {override && (
                    <Button
                      size="sm"
                      variant="quiet"
                      onClick={() => {
                        onRemoveOverride(quote.id);
                        notify(`Quote №${String(number).padStart(2, "0")} restored to the model grade: ${GRADE_META[quote.grade].label}`, { target: `row-${quote.id}`, where: "Ledger", noScroll: true });
                        setDraft(quote.grade);
                        setReason("");
                        setEditing(false);
                      }}
                    >
                      Restore model grade
                    </Button>
                  )}
                  <Button
                    size="sm"
                    variant="ink"
                    disabled={!reason.trim() || draft === quote.grade}
                    onClick={() => {
                      onSetOverride({ quoteId: quote.id, originalGrade: quote.grade, newGrade: draft, reason: reason.trim() });
                      notify(`Quote №${String(number).padStart(2, "0")} regraded: ${GRADE_META[quote.grade].label} to ${GRADE_META[draft].label}`, { tone: "belief", target: `row-${quote.id}`, where: "Ledger and brief", noScroll: true });
                      setEditing(false);
                    }}
                  >
                    Save override
                  </Button>
                </div>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </motion.article>
  );
}

// ===========================================================================
interface Segment {
  text: string;
  quote?: VerifiedQuote;
}

function buildLines(text: string, quotes: VerifiedQuote[]): Segment[][] {
  const sorted = [...quotes].sort((a, b) => a.startOffset - b.startOffset);
  const segments: Segment[] = [];
  let cursor = 0;
  for (const q of sorted) {
    if (q.startOffset < cursor || q.endOffset > text.length) continue;
    if (q.startOffset > cursor) segments.push({ text: text.slice(cursor, q.startOffset) });
    segments.push({ text: text.slice(q.startOffset, q.endOffset), quote: q });
    cursor = q.endOffset;
  }
  if (cursor < text.length) segments.push({ text: text.slice(cursor) });
  const lines: Segment[][] = [[]];
  for (const seg of segments) {
    seg.text.split("\n").forEach((part, i) => {
      if (i > 0) lines.push([]);
      if (part) lines[lines.length - 1].push({ text: part, quote: seg.quote });
    });
  }
  return lines;
}

function Reader({
  analysis,
  activeQuoteId,
  onSelectQuote,
  overrides,
  indexOf,
}: {
  analysis: AnalyzeResponse;
  activeQuoteId: string | null;
  onSelectQuote: (id: string) => void;
  overrides: Map<string, QuoteOverride>;
  indexOf: Map<string, number>;
}) {
  const activeQuote = analysis.verifiedQuotes.find((q) => q.id === activeQuoteId);
  const [excerptId, setExcerptId] = useState(activeQuote?.excerptId ?? analysis.excerpts[0]?.id);
  const scrollRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (activeQuote) setExcerptId(activeQuote.excerptId);
  }, [activeQuote]);

  const excerpt = analysis.excerpts.find((e) => e.id === excerptId) ?? analysis.excerpts[0];
  const lines = useMemo(() => (excerpt ? buildLines(excerpt.text, analysis.verifiedQuotes.filter((q) => q.excerptId === excerpt.id)) : []), [excerpt, analysis.verifiedQuotes]);

  useEffect(() => {
    const box = scrollRef.current;
    if (!box || !activeQuoteId) return;
    const frame = requestAnimationFrame(() => {
      const el = box.querySelector<HTMLElement>(`[data-quote-id="${CSS.escape(activeQuoteId)}"]`);
      if (!el) return;
      const b = box.getBoundingClientRect();
      const r = el.getBoundingClientRect();
      const top = r.top - b.top + box.scrollTop - box.clientHeight / 2 + r.height / 2;
      const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
      box.scrollTo({ top: Math.max(0, top), behavior: reduce ? "auto" : "smooth" });
    });
    return () => cancelAnimationFrame(frame);
  }, [activeQuoteId, excerptId]);

  if (!excerpt) return null;
  const dupCount = analysis.excerpts.filter((e) => e.participantId === excerpt.participantId).length;

  return (
    <section id="reader" aria-label="Source transcript" className="flex min-h-0 flex-col">
      <div className="flex items-stretch overflow-x-auto border-b border-ink scroll-ledger" role="tablist" aria-label="Excerpts">
        {analysis.excerpts.map((e, i) => {
          const selected = e.id === excerpt.id;
          return (
            <button
              key={e.id}
              type="button"
              role="tab"
              aria-selected={selected}
              onClick={() => setExcerptId(e.id)}
              className={cn(
                "relative shrink-0 border-r border-rule px-3 py-3 font-mono text-[11.5px] font-semibold tnum transition-colors",
                selected ? "bg-ink text-paper" : "text-graphite hover:text-ink",
              )}
            >
              E{String(i + 1).padStart(2, "0")} · {e.participantId}
            </button>
          );
        })}
      </div>
      <div className="flex items-baseline justify-between gap-3 border-b border-rule px-5 py-2.5">
        <p className="truncate text-[13.5px] font-semibold">{excerpt.participantLabel}</p>
        {dupCount > 1 && <span className="shrink-0 bg-vermilion-chip px-1.5 py-0.5 font-mono text-[11px] font-bold uppercase">same voice ×{dupCount}</span>}
      </div>
      <div ref={scrollRef} className="relative min-h-0 flex-1 overflow-y-auto py-3 scroll-ledger max-lg:max-h-[60vh]">
        <AnimatePresence mode="wait" initial={false}>
          <motion.div
            key={excerpt.id}
            initial={{ opacity: 0, y: 4 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, transition: { duration: 0.08 } }}
            transition={{ duration: 0.18 }}
            className="font-mono text-[13px] leading-[2.05]"
          >
            {lines.map((segments, li) => (
              <div key={li} className="grid grid-cols-[3.25rem_1fr] pr-5">
                <span className="select-none border-r border-rule pr-3 text-right text-[11.5px] text-graphite tnum">{li + 1}</span>
                <span className="whitespace-pre-wrap break-words pl-4 text-ink-soft">
                  {segments.length === 0 && "\u00a0"}
                  {segments.map((seg, i) =>
                    seg.quote ? (
                      <mark
                        key={i}
                        role="button"
                        tabIndex={0}
                        data-quote-id={seg.quote.id}
                        onClick={() => onSelectQuote(seg.quote!.id)}
                        onKeyDown={(e) => {
                          if (e.key === "Enter" || e.key === " ") {
                            e.preventDefault();
                            onSelectQuote(seg.quote!.id);
                          }
                        }}
                        title={`№${String(indexOf.get(seg.quote.id) ?? 0).padStart(2, "0")} · ${GRADE_META[overrides.get(seg.quote.id)?.newGrade ?? seg.quote.grade].label}`}
                        className={cn(
                          "mark-span cursor-pointer bg-transparent text-ink focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-vermilion",
                          GRADE_META[overrides.get(seg.quote.id)?.newGrade ?? seg.quote.grade].hard ? "mark-hard is-hard" : "mark-soft",
                          seg.quote.id === activeQuoteId && "mark-active",
                        )}
                      >
                        {seg.text}
                      </mark>
                    ) : (
                      <span key={i}>{seg.text}</span>
                    ),
                  )}
                </span>
              </div>
            ))}
          </motion.div>
        </AnimatePresence>
      </div>
      <div className="flex items-center gap-4 border-t border-ink px-5 py-2.5 font-mono text-[11px] uppercase tracking-[0.08em] text-graphite">
        <span className="flex items-center gap-1.5">
          <span className="h-2 w-4 bg-teal/40" /> hard
        </span>
        <span className="flex items-center gap-1.5">
          <span className="h-2 w-4 bg-fog" /> noise
        </span>
        <span className="flex items-center gap-1.5">
          <span className="h-2 w-4 bg-yolk" /> selected
        </span>
        <span className="ml-auto">{analysis.piiRedactionSummary.redactedCount} PII redacted</span>
      </div>
    </section>
  );
}
