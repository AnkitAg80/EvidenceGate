"use client";

import { AnimatePresence, motion } from "framer-motion";
import { ArrowRight, Ban, GitCompareArrows, PencilLine, X } from "lucide-react";
import { useEffect, useMemo, useRef, useState } from "react";
import type { AnalyzeResponse, EvidenceGrade, VerifiedQuote } from "@/lib/types";
import type { QuoteOverride } from "./app-types";
import { notify } from "./feedback";
import { Button, cn, EASE_OUT, GRADE_META, GRADE_ORDER, GradeTag, inputClass, Odometer, Panel, SIGNAL_META, STANCE_LABEL } from "./ui";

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
  { kind: "hard", label: "Hard evidence" },
  { kind: "soft", label: "Soft noise" },
  { kind: "contradicts", label: "Against" },
  { kind: "dropped", label: "Removed" },
];

const qid = (n: number) => `#${String(n).padStart(2, "0")}`;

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
  onSelectQuote: (id: string | null) => void;
  onContinue: () => void;
  soundEnabled: boolean;
}) {
  const [filter, setFilter] = useState<Filter>({ kind: "all" });
  const overrides = useMemo(() => new Map(quoteOverrides.map((o) => [o.quoteId, o])), [quoteOverrides]);
  const gradeOf = (q: VerifiedQuote): EvidenceGrade => overrides.get(q.id)?.newGrade ?? q.grade;
  const quotes = analysis.verifiedQuotes;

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
  const visible = quotes.filter((q) => matches(q, filter));
  const counts = {
    all: quotes.length,
    hard: quotes.filter((q) => matches(q, { kind: "hard" })).length,
    soft: quotes.filter((q) => matches(q, { kind: "soft" })).length,
    contradicts: quotes.filter((q) => matches(q, { kind: "contradicts" })).length,
    dropped: analysis.droppedQuotes.length,
  };
  const filterName = (f: Filter) =>
    f.kind === "grade" ? GRADE_META[f.grade].label : f.kind === "speaker" ? `person ${f.pid}` : (TABS.find((t) => t.kind === f.kind)?.label ?? "All");

  const indexOf = new Map(quotes.map((q, i) => [q.id, i + 1]));

  // Routine filtering gives no toast. If the selected quote is filtered out, clear the stale highlight.
  const pick = (f: Filter) => {
    setFilter(f);
    const current = quotes.find((q) => q.id === activeQuoteId);
    if (current && !matches(current, f)) onSelectQuote(null);
  };

  const scrollRow = (id: string) =>
    window.requestAnimationFrame(() => document.getElementById(`row-${id}`)?.scrollIntoView({ block: "nearest", behavior: window.matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth" }));

  const selectQuote = (id: string) => onSelectQuote(id);

  // Clicking a highlight in the transcript selects the quote and brings its row into view on the left.
  const selectFromReader = (id: string) => {
    const q = quotes.find((x) => x.id === id);
    if (q && !matches(q, filter)) setFilter({ kind: "all" });
    onSelectQuote(id);
    window.setTimeout(() => scrollRow(id), 30);
  };
  return (
    <div className="grid gap-6">
      <Summary analysis={analysis} gradeOf={gradeOf} filter={filter} onFilter={pick} />

      {analysis.droppedQuotes.length > 0 && <CaughtBanner analysis={analysis} onShow={() => pick({ kind: "dropped" })} />}

      {/* Split pane: fixed height on desktop, both sides scroll independently */}
      <div className="grid overflow-hidden rounded-md border border-rule bg-sheet lg:h-[calc(100vh-290px)] lg:min-h-[540px] lg:grid-cols-[minmax(0,1fr)_minmax(0,1.05fr)]">
        <section id="ledger" aria-label="Quote list" className="flex min-h-0 flex-col border-b border-rule lg:border-r lg:border-b-0">
          <div className="flex flex-wrap items-center gap-1 border-b border-rule px-3 py-2.5">
            <div role="tablist" aria-label="Filter quotes" className="flex flex-wrap gap-1">
              {TABS.map((t) => {
                const on = filter.kind === t.kind;
                return (
                  <button
                    key={t.kind}
                    type="button"
                    role="tab"
                    aria-selected={on}
                    onClick={() => pick({ kind: t.kind } as Filter)}
                    className={cn(
                      "flex h-8 items-center gap-1.5 rounded-md px-2.5 text-[13px] font-semibold transition-colors",
                      on ? (t.kind === "dropped" ? "bg-vermilion-ink text-white" : "bg-ink text-white") : t.kind === "dropped" ? "text-vermilion-ink hover:bg-vermilion-soft" : "text-ink-soft hover:bg-vellum",
                    )}
                  >
                    {t.label}
                    <span className={cn("rounded px-1.5 text-[12px] tnum", on ? "bg-white/20" : "bg-vellum")}>{counts[t.kind]}</span>
                  </button>
                );
              })}
            </div>
            {(filter.kind === "grade" || filter.kind === "speaker") && (
              <button type="button" onClick={() => pick({ kind: "all" })} className="ml-auto flex h-8 items-center gap-1 rounded-md bg-yolk-soft px-2.5 text-[13px] font-semibold text-ink">
                {filterName(filter)} <X className="h-3.5 w-3.5" aria-label="Clear filter" />
              </button>
            )}
          </div>

          <div className="min-h-0 flex-1 overflow-y-auto scroll-ledger max-lg:max-h-[70vh]">
            {filter.kind === "contradicts" && analysis.contradictions.length > 0 && (
              <div className="border-b border-rule bg-vermilion-soft/60 px-4 py-3">
                <p className="text-[13px] font-semibold text-vermilion-ink">Conflicting statements</p>
                {analysis.contradictions.map((pair) => (
                  <div key={pair.id} className="mt-2">
                    <p className="flex items-center gap-1.5 text-[14px] font-semibold">
                      <GitCompareArrows className="h-4 w-4 text-vermilion-ink" /> {pair.topic}
                    </p>
                    <p className="mt-0.5 text-[14px] leading-relaxed text-ink-soft">{pair.summary}</p>
                    <div className="mt-1.5 flex gap-1.5">
                      {[pair.quoteIdA, pair.quoteIdB].map((id) => (
                        <button key={id} type="button" onClick={() => selectQuote(id)} className="rounded border border-rule-strong bg-sheet px-2 py-0.5 font-mono text-[12px] font-semibold hover:border-ink">
                          Quote {qid(indexOf.get(id) ?? 0)}
                        </button>
                      ))}
                    </div>
                  </div>
                ))}
              </div>
            )}

            <AnimatePresence initial={false} mode="popLayout">
              {filter.kind === "dropped"
                ? analysis.droppedQuotes.map((d) => (
                    <motion.article
                      key={d.id}
                      layout
                      initial={{ opacity: 0 }}
                      animate={{ opacity: 1 }}
                      exit={{ opacity: 0, transition: { duration: 0.1 } }}
                      className="border-b border-rule border-l-4 border-l-vermilion-ink px-4 py-4"
                    >
                      <p className="flex items-center gap-1.5 text-[13px] font-semibold text-vermilion-ink">
                        <Ban className="h-4 w-4" /> Removed: not found in {d.excerptId} ({d.participantId})
                      </p>
                      <p className="mt-2 text-[15px] leading-relaxed text-ink-soft line-through decoration-vermilion-ink/70">“{d.claimedQuote}”</p>
                      <p className="mt-2 text-[14px] leading-relaxed text-ink">{d.dropReason}</p>
                    </motion.article>
                  ))
                : visible.map((q) => (
                    <LedgerRow
                      key={q.id}
                      quote={q}
                      number={indexOf.get(q.id) ?? 0}
                      active={q.id === activeQuoteId}
                      override={overrides.get(q.id)}
                      onSelect={() => selectQuote(q.id)}
                      onSetOverride={onSetOverride}
                      onRemoveOverride={onRemoveOverride}
                    />
                  ))}
            </AnimatePresence>
            {filter.kind !== "dropped" && visible.length === 0 && <p className="p-8 text-center text-[14px] text-graphite">No quotes match this filter.</p>}
            {filter.kind === "dropped" && analysis.droppedQuotes.length === 0 && (
              <p className="p-8 text-center text-[14px] text-graphite">Every quote matched the transcript exactly. Nothing was removed.</p>
            )}
          </div>
        </section>

        <Reader analysis={analysis} activeQuoteId={activeQuoteId} onSelectQuote={selectFromReader} overrides={overrides} indexOf={indexOf} />
      </div>

      <div className="flex flex-wrap items-center justify-between gap-4">
        <p className="max-w-[60ch] text-[14px] text-graphite">Disagree with a grade? Use “Change grade” on any quote. Your changes are recorded in the final brief.</p>
        <Button variant="ink" size="lg" onClick={onContinue}>
          Compare with your prediction <ArrowRight className="h-4 w-4" />
        </Button>
      </div>
    </div>
  );
}

// ===========================================================================
function CaughtBanner({ analysis, onShow }: { analysis: AnalyzeResponse; onShow: () => void }) {
  const n = analysis.droppedQuotes.length;
  return (
    <section
      role="alert"
      aria-label="Fabricated quotes caught"
      className="rounded-md border-2 border-vermilion-ink bg-vermilion-soft px-5 py-4"
    >
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="flex items-center gap-2 text-[16px] font-semibold text-vermilion-ink">
          <Ban className="h-5 w-5" aria-hidden="true" />
          Caught: the AI made up {n === 1 ? "a quote" : `${n} quotes`} that no one said
        </p>
        <button type="button" onClick={onShow} className="text-[13px] font-semibold text-vermilion-ink underline underline-offset-4">
          Show in quote list
        </button>
      </div>
      <p className="mt-1 text-[14px] text-ink">
        {n === 1 ? "It was" : "They were"} checked word for word against the transcripts, not found, and removed before scoring.
      </p>
      <ul className="mt-3 grid gap-2">
        {analysis.droppedQuotes.map((d) => (
          <li key={d.id} className="rounded-md border border-vermilion-ink/30 bg-sheet px-4 py-3">
            <p className="text-[15px] leading-relaxed text-ink-soft line-through decoration-vermilion-ink decoration-2">“{d.claimedQuote}”</p>
            <p className="mt-1 text-[13px] text-ink">
              <span className="font-semibold text-vermilion-ink">
                Claimed from {d.excerptId} ({d.participantId}):
              </span>{" "}
              {d.dropReason}
            </p>
          </li>
        ))}
      </ul>
    </section>
  );
}

// ===========================================================================
function Summary({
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
  // Computed from the effective grades, so the founder's overrides update every number together.
  const hardCount = analysis.verifiedQuotes.filter((q) => GRADE_META[gradeOf(q)].hard).length;
  const hardPct = analysis.verifiedQuotes.length ? Math.round((hardCount / analysis.verifiedQuotes.length) * 100) : 0;
  const byGrade = GRADE_ORDER.map((g) => ({ grade: g, n: analysis.verifiedQuotes.filter((q) => gradeOf(q) === g).length })).filter((x) => x.n > 0);
  const people = useMemo(() => {
    const ex = new Map<string, number>();
    for (const e of analysis.excerpts) ex.set(e.participantId, (ex.get(e.participantId) ?? 0) + 1);
    return [...ex.entries()].map(([pid, n]) => ({ pid, excerpts: n, quotes: analysis.verifiedQuotes.filter((q) => q.participantId === pid).length }));
  }, [analysis]);
  const maxQuotes = Math.max(...people.map((p) => p.quotes), 1);
  const signal = SIGNAL_META[analysis.calibration.evidenceSignal];

  return (
    <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-[1.3fr_1.1fr_0.8fr_1fr]">
      <Panel className="p-5">
        <p className="text-[14px] font-semibold text-graphite">Hard evidence</p>
        <p className="mt-1 text-[32px] font-semibold leading-tight text-teal-ink">
          <Odometer value={hardPct} suffix="%" />
        </p>
        <p className="text-[14px] text-ink-soft">
          {hardCount} of {analysis.verifiedQuotes.length} quotes describe something people actually did.
          {analysis.verifiedQuotes.some((q) => gradeOf(q) !== q.grade) && <span className="block text-[13px] text-graphite">Includes your grade changes.</span>}
        </p>
        <div className="mt-3 flex h-3 gap-0.5 overflow-hidden rounded" aria-hidden="true">
          {byGrade.map(({ grade, n }) => (
            <span key={grade} style={{ flexGrow: n }} className={cn("basis-0", GRADE_META[grade].hard ? "bg-teal-ink" : "hatch bg-fog-soft")} />
          ))}
        </div>
        <div className="mt-3 flex flex-wrap gap-1.5" role="group" aria-label="Filter by grade">
          {byGrade.map(({ grade, n }) => {
            const on = filter.kind === "grade" && filter.grade === grade;
            return (
              <button
                key={grade}
                type="button"
                onClick={() => onFilter(on ? { kind: "all" } : { kind: "grade", grade })}
                aria-pressed={on}
                className={cn(
                  "rounded px-2 py-1 text-[12px] font-semibold transition-colors",
                  on ? "bg-ink text-white" : GRADE_META[grade].hard ? "bg-teal-soft text-teal-ink hover:bg-teal-soft/70" : "bg-fog-soft text-fog-ink hover:bg-vellum",
                )}
              >
                {GRADE_META[grade].label} {n}
              </button>
            );
          })}
        </div>
      </Panel>

      <Panel className="p-5">
        <p className="text-[14px] font-semibold text-graphite">People interviewed</p>
        <p className="mt-1 text-[32px] font-semibold leading-tight">
          <Odometer value={c.uniqueParticipants} />
          <span className="ml-2 text-[15px] font-medium text-graphite">in {c.totalExcerpts} interviews</span>
        </p>
        <div className="mt-2 grid gap-1.5">
          {people.map((p) => {
            const on = filter.kind === "speaker" && filter.pid === p.pid;
            return (
              <button
                key={p.pid}
                type="button"
                onClick={() => onFilter(on ? { kind: "all" } : { kind: "speaker", pid: p.pid })}
                aria-pressed={on}
                aria-label={`${p.pid}: ${p.quotes} quotes from ${p.excerpts} interview(s). Show only ${p.pid}`}
                className={cn("grid grid-cols-[44px_1fr_auto] items-center gap-2 rounded px-1 py-0.5 text-left", on && "bg-yolk-soft")}
              >
                <span className="font-mono text-[13px] font-semibold">{p.pid}</span>
                <span className="h-2.5 overflow-hidden rounded-full bg-vellum">
                  <span className={cn("block h-full rounded-full", p.excerpts > 1 ? "bg-yolk-ink" : "bg-ink-soft")} style={{ width: `${(p.quotes / maxQuotes) * 100}%` }} />
                </span>
                <span className="text-[13px] text-graphite tnum">
                  {p.quotes} quotes{p.excerpts > 1 ? `, ${p.excerpts} interviews` : ""}
                </span>
              </button>
            );
          })}
        </div>
      </Panel>

      <Panel className={cn("p-5", c.droppedQuoteCount > 0 && "border-vermilion-ink/40")}>
        <p className="text-[14px] font-semibold text-graphite">Fake quotes removed</p>
        <p className={cn("mt-1 text-[32px] font-semibold leading-tight", c.droppedQuoteCount ? "text-vermilion-ink" : "text-ink")}>
          <Odometer value={c.droppedQuoteCount} />
        </p>
        <p className="text-[14px] text-ink-soft">Quotes the AI returned that were not in the transcript.</p>
        {c.droppedQuoteCount > 0 && (
          <button type="button" onClick={() => onFilter({ kind: "dropped" })} className="mt-2 text-[13px] font-semibold text-vermilion-ink underline underline-offset-4">
            See what was removed
          </button>
        )}
      </Panel>

      <Panel className={cn("p-5", signal.bg)}>
        <p className="text-[14px] font-semibold text-graphite">Overall signal</p>
        <p className={cn("mt-1 text-[28px] font-semibold leading-tight", signal.text)}>{signal.label}</p>
        <p className="mt-1 text-[14px] text-ink">{signal.summary}</p>
      </Panel>
    </div>
  );
}

// ===========================================================================
function LedgerRow({
  quote,
  number,
  active,
  override,
  onSelect,
  onSetOverride,
  onRemoveOverride,
}: {
  quote: VerifiedQuote;
  number: number;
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

  return (
    <motion.article
      id={`row-${quote.id}`}
      layout
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0, transition: { duration: 0.1 } }}
      className={cn(
        "border-b border-rule border-l-4 transition-colors",
        active ? "border-l-ink bg-yolk-soft" : GRADE_META[grade].hard ? "border-l-teal-ink/60 bg-sheet hover:bg-paper" : "border-l-transparent bg-paper/70 hover:bg-paper",
      )}
    >
      <button type="button" onClick={onSelect} aria-pressed={active} className="block w-full px-4 pt-3.5 pb-2 text-left">
        <span className="flex items-baseline gap-3">
          <span className="font-mono text-[13px] font-semibold text-graphite tnum">{`#${String(number).padStart(2, "0")}`}</span>
          <span className={cn("text-[15px] leading-relaxed", GRADE_META[grade].hard ? "font-medium text-ink" : "text-ink-soft")}>“{quote.quote}”</span>
        </span>
      </button>
      <div className="flex flex-wrap items-center gap-2 px-4 pb-3 pl-[52px]">
        <GradeTag grade={grade} edited={Boolean(override)} />
        <span className={cn("rounded px-2 py-0.5 text-[12px] font-semibold", quote.stance === "contradicts" ? "bg-vermilion-soft text-vermilion-ink" : "bg-vellum text-ink-soft")}>
          {STANCE_LABEL[quote.stance]}
        </span>
        <span className="text-[13px] text-graphite">
          {quote.participantId}, {quote.excerptId} line {quote.lineNumber}
        </span>
        <button type="button" onClick={() => setEditing((e) => !e)} aria-expanded={editing} className="ml-auto flex items-center gap-1 rounded px-2 py-1 text-[13px] font-semibold text-ink-soft hover:bg-vellum hover:text-ink">
          <PencilLine className="h-3.5 w-3.5" /> {override ? "Edit change" : "Change grade"}
        </button>
      </div>
      <AnimatePresence initial={false}>
        {editing && (
          <motion.div
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: "auto", opacity: 1 }}
            exit={{ height: 0, opacity: 0, transition: { duration: 0.12 } }}
            transition={{ duration: 0.2, ease: EASE_OUT }}
            className="overflow-hidden"
          >
            <div className="mx-4 mb-4 rounded-md border border-rule bg-paper p-3">
              <p className="text-[14px] text-ink-soft">
                AI grade: <span className="font-semibold text-ink">{GRADE_META[quote.grade].label}</span>. {quote.reason}
              </p>
              <fieldset className="mt-2">
                <legend className="text-[13px] font-semibold">Your grade</legend>
                <div className="mt-1 flex flex-wrap gap-1.5">
                  {GRADE_ORDER.map((g) => (
                    <button
                      key={g}
                      type="button"
                      role="radio"
                      aria-checked={draft === g}
                      onClick={() => setDraft(g)}
                      className={cn("rounded border px-2 py-1 text-[13px] font-semibold", draft === g ? "border-ink bg-ink text-white" : "border-rule-strong bg-sheet hover:border-ink")}
                    >
                      {GRADE_META[g].label}
                    </button>
                  ))}
                </div>
              </fieldset>
              <label htmlFor={`reason-${quote.id}`} className="mt-3 block text-[13px] font-semibold">
                Why do you disagree? (required)
              </label>
              <input id={`reason-${quote.id}`} value={reason} onChange={(e) => setReason(e.target.value)} className={cn(inputClass, "mt-1 py-2 text-[14px]")} />
              <div className="mt-3 flex justify-end gap-2">
                {override && (
                  <Button
                    size="sm"
                    variant="quiet"
                    onClick={() => {
                      onRemoveOverride(quote.id);
                      notify(`Quote #${String(number).padStart(2, "0")} set back to the AI grade: ${GRADE_META[quote.grade].label}`, { target: `row-${quote.id}`, where: "Quote list" });
                      setDraft(quote.grade);
                      setReason("");
                      setEditing(false);
                    }}
                  >
                    Use AI grade
                  </Button>
                )}
                <Button
                  size="sm"
                  variant="ink"
                  disabled={!reason.trim() || draft === quote.grade}
                  onClick={() => {
                    onSetOverride({ quoteId: quote.id, originalGrade: quote.grade, newGrade: draft, reason: reason.trim() });
                    notify(`Quote #${String(number).padStart(2, "0")} changed from ${GRADE_META[quote.grade].label} to ${GRADE_META[draft].label}`, { tone: "belief", target: `row-${quote.id}`, where: "Quote list and brief" });
                    setEditing(false);
                  }}
                >
                  Save change
                </Button>
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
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
  const sameCount = analysis.excerpts.filter((e) => e.participantId === excerpt.participantId).length;

  return (
    <section id="reader" aria-label="Transcript" className="flex min-h-0 flex-col">
      <div className="flex gap-1 overflow-x-auto border-b border-rule px-3 py-2.5 scroll-ledger" role="tablist" aria-label="Interviews">
        {analysis.excerpts.map((e, i) => {
          const on = e.id === excerpt.id;
          return (
            <button
              key={e.id}
              type="button"
              role="tab"
              aria-selected={on}
              onClick={() => setExcerptId(e.id)}
              className={cn("h-8 shrink-0 rounded-md px-2.5 text-[13px] font-semibold transition-colors", on ? "bg-ink text-white" : "text-ink-soft hover:bg-vellum")}
            >
              Interview {i + 1} · {e.participantId}
            </button>
          );
        })}
      </div>
      <div className="flex items-center justify-between gap-3 border-b border-rule px-5 py-2.5">
        <p className="truncate text-[14px] font-semibold">{excerpt.participantLabel}</p>
        {sameCount > 1 && <span className="shrink-0 rounded bg-yolk-soft px-2 py-0.5 text-[12px] font-semibold text-yolk-ink">Same person in {sameCount} interviews</span>}
      </div>
      <div ref={scrollRef} className="relative min-h-0 flex-1 overflow-y-auto py-3 scroll-ledger max-lg:max-h-[60vh]">
        {lines.map((segments, li) => (
          <div key={`${excerpt.id}-${li}`} className="grid grid-cols-[3rem_1fr] pr-5 text-[15px] leading-[1.9]">
            <span className="select-none pr-3 text-right font-mono text-[12px] leading-[2.4] text-graphite tnum">{li + 1}</span>
            <span className="whitespace-pre-wrap break-words text-ink-soft">
              {segments.length === 0 && "\u00a0"}
              {segments.map((seg, i) =>
                seg.quote ? (
                  <mark
                    key={i}
                    data-quote-id={seg.quote.id}
                    tabIndex={0}
                    role="button"
                    aria-pressed={seg.quote.id === activeQuoteId}
                    aria-label={`Quote #${String(indexOf.get(seg.quote.id) ?? 0).padStart(2, "0")}: select in quote list`}
                    onClick={() => onSelectQuote(seg.quote!.id)}
                    onKeyDown={(ev) => {
                      if (ev.key === "Enter" || ev.key === " ") {
                        ev.preventDefault();
                        onSelectQuote(seg.quote!.id);
                      }
                    }}
                    title={`Quote #${String(indexOf.get(seg.quote.id) ?? 0).padStart(2, "0")}, ${GRADE_META[overrides.get(seg.quote.id)?.newGrade ?? seg.quote.grade].label}`}
                    className={cn(
                      "mark-span cursor-pointer bg-transparent text-ink",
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
      </div>
      <div className="flex flex-wrap items-center gap-4 border-t border-rule px-5 py-2.5 text-[13px] text-graphite">
        <span className="flex items-center gap-1.5">
          <span className="h-2.5 w-4 rounded-sm bg-teal/40" /> Hard evidence
        </span>
        <span className="flex items-center gap-1.5">
          <span className="h-2.5 w-4 rounded-sm bg-fog" /> Soft noise
        </span>
        <span className="flex items-center gap-1.5">
          <span className="h-2.5 w-4 rounded-sm bg-yolk" /> Selected
        </span>
        <span className="ml-auto">{analysis.piiRedactionSummary.redactedCount} personal details hidden</span>
      </div>
    </section>
  );
}
