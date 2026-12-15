"use client";

import { AnimatePresence, motion } from "framer-motion";
import { RotateCcw, X } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import type { AnalyzeResponse, PipelineStepTrace, RunMode } from "@/lib/types";
import type { HealthInfo } from "./app-types";
import { Button, cn, EASE_IN, EASE_OUT } from "./ui";

const STATUS: Record<PipelineStepTrace["status"], { label: string; cls: string }> = {
  ok: { label: "Done", cls: "bg-teal-soft text-teal-ink" },
  deterministic: { label: "Code", cls: "bg-vellum text-ink" },
  fallback: { label: "Backup used", cls: "bg-yolk-soft text-yolk-ink" },
  skipped: { label: "Skipped", cls: "bg-fog-soft text-fog-ink" },
};

export function TraceDrawer({
  open,
  onClose,
  analysis,
  health,
  onReset,
  mode,
  onModeChange,
  modeLocked,
}: {
  mode: RunMode;
  onModeChange: (m: RunMode) => void;
  modeLocked: boolean;
  open: boolean;
  onClose: () => void;
  analysis: AnalyzeResponse | null;
  health: HealthInfo | null;
  onReset: () => void;
}) {
  const closeRef = useRef<HTMLButtonElement>(null);
  const panelRef = useRef<HTMLElement>(null);
  const [confirmReset, setConfirmReset] = useState(false);

  useEffect(() => {
    if (!open) return;
    const opener = document.activeElement as HTMLElement | null;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        onClose();
        return;
      }
      if (e.key !== "Tab" || !panelRef.current) return;
      // Focus trap: keep Tab and Shift+Tab inside the drawer.
      const items = [...panelRef.current.querySelectorAll<HTMLElement>('button:not([disabled]), a[href], input:not([disabled]), [tabindex]:not([tabindex="-1"])')];
      if (!items.length) return;
      const first = items[0];
      const last = items[items.length - 1];
      if (e.shiftKey && document.activeElement === first) {
        e.preventDefault();
        last.focus();
      } else if (!e.shiftKey && document.activeElement === last) {
        e.preventDefault();
        first.focus();
      }
    };
    window.addEventListener("keydown", onKey);
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const t = window.setTimeout(() => closeRef.current?.focus(), 50);
    return () => {
      window.removeEventListener("keydown", onKey);
      document.body.style.overflow = prev;
      window.clearTimeout(t);
      setConfirmReset(false);
      opener?.focus?.();
    };
  }, [open, onClose]);

  const usage = analysis?.usage;
  const keys = health?.runtimeProviders;

  return (
    <AnimatePresence>
      {open && (
        <div className="fixed inset-0 z-[70]">
          <motion.div
            className="absolute inset-0 bg-ink/50"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1, transition: { duration: 0.2 } }}
            exit={{ opacity: 0, transition: { duration: 0.12 } }}
            onClick={onClose}
            aria-hidden="true"
          />
          <motion.aside
            ref={panelRef}
            role="dialog"
            aria-modal="true"
            aria-labelledby="trace-title"
            className="absolute inset-y-0 right-0 flex w-full max-w-[520px] flex-col bg-sheet shadow-2xl"
            initial={{ x: "100%" }}
            animate={{ x: 0, transition: { duration: 0.26, ease: EASE_OUT } }}
            exit={{ x: "100%", transition: { duration: 0.15, ease: EASE_IN } }}
          >
            <div className="flex items-start justify-between border-b border-rule px-6 py-5">
              <div>
                <h2 id="trace-title" className="text-[20px] font-semibold">
                  How this was checked
                </h2>
                <p className="mt-0.5 text-[14px] text-graphite">Every step of the analysis, which AI models were used, and what it cost.</p>
              </div>
              <button ref={closeRef} type="button" onClick={onClose} aria-label="Close" className="grid h-9 w-9 shrink-0 place-items-center rounded-md hover:bg-vellum">
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="scroll-ledger flex-1 overflow-y-auto px-6 py-5">
              <div className="mb-5 flex flex-wrap items-center justify-between gap-3 rounded-md border border-rule px-4 py-3">
                <span>
                  <span className="block text-[14px] font-semibold">Data source</span>
                  <span className="block text-[13px] text-graphite">{modeLocked ? "Locked for this run. Start over to change it." : "Sample uses recorded runs. Live AI uses free models."}</span>
                </span>
                <span role="radiogroup" aria-label="Data source" className="flex rounded-md border border-rule-strong p-0.5">
                  {(["replay", "live"] as RunMode[]).map((m) => (
                    <button
                      key={m}
                      type="button"
                      role="radio"
                      aria-checked={mode === m}
                      disabled={modeLocked}
                      onClick={() => onModeChange(m)}
                      className={cn("h-9 rounded px-3 text-[13px] font-semibold disabled:cursor-not-allowed", mode === m ? "bg-ink text-white" : "text-ink-soft hover:bg-vellum")}
                    >
                      {m === "replay" ? "Sample" : "Live AI"}
                    </button>
                  ))}
                </span>
              </div>
              {analysis ? (
                <>
                  <p className="text-[14px]">
                    <span className={cn("mr-2 rounded px-2 py-0.5 text-[13px] font-semibold", analysis.isRecordedReplay ? "bg-yolk-soft text-yolk-ink" : "bg-teal-soft text-teal-ink")}>
                      {analysis.isRecordedReplay ? "Sample data" : "Live AI run"}
                    </span>
                    <span className="font-mono text-[12px] text-graphite">{analysis.runId}</span>
                  </p>

                  <dl className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-4">
                    {[
                      ["AI calls", String(usage?.totalLlmCalls ?? 0)],
                      ["Tokens in", (usage?.totalInputTokens ?? 0).toLocaleString()],
                      ["Tokens out", (usage?.totalOutputTokens ?? 0).toLocaleString()],
                      ["Cost", "$0.00"],
                    ].map(([k, v]) => (
                      <div key={k} className={cn("rounded-md border border-rule px-3 py-2.5", k === "Cost" && "bg-teal-soft")}>
                        <dt className="text-[13px] text-graphite">{k}</dt>
                        <dd className={cn("text-[18px] font-semibold tnum", k === "Cost" && "text-teal-ink")}>{v}</dd>
                      </div>
                    ))}
                  </dl>

                  <h3 className="mt-6 text-[16px] font-semibold">Steps</h3>
                  <ol className="mt-2 divide-y divide-rule">
                    {analysis.trace.map((t, i) => (
                      <li key={`${t.step}-${i}`} className="py-3">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="text-[13px] font-semibold text-graphite tnum">{i + 1}.</span>
                          <span className="text-[15px] font-semibold">{t.label}</span>
                          <span className={cn("rounded px-2 py-0.5 text-[12px] font-semibold", STATUS[t.status].cls)}>{STATUS[t.status].label}</span>
                        </div>
                        <p className="mt-1 text-[13px] text-graphite">
                          {t.provider}
                          {t.modelId ? `, ${t.modelId}` : ""}, {t.durationMs} ms, {t.inputTokens} in / {t.outputTokens} out tokens
                        </p>
                        {t.note && <p className="mt-1 text-[14px] leading-relaxed text-ink-soft">{t.note}</p>}
                      </li>
                    ))}
                  </ol>

                  <h3 className="mt-6 text-[16px] font-semibold">Privacy</h3>
                  <p className="mt-1 text-[14px] leading-relaxed text-ink-soft">
                    {analysis.piiRedactionSummary.redactedCount} personal detail(s) were hidden before any AI call
                    {analysis.piiRedactionSummary.categories.length ? ` (${analysis.piiRedactionSummary.categories.join(", ")})` : ""}. Your session is saved only in this
                    browser.
                  </p>
                  {analysis.warnings.length > 0 && (
                    <ul className="mt-3 grid list-disc gap-1.5 pl-5 text-[14px] leading-relaxed text-ink-soft">
                      {analysis.warnings.map((w) => (
                        <li key={w}>{w}</li>
                      ))}
                    </ul>
                  )}
                </>
              ) : (
                <p className="rounded-md border border-dashed border-rule-strong p-6 text-center text-[14px] text-graphite">Run an analysis to see each step here.</p>
              )}

              <h3 className="mt-6 text-[16px] font-semibold">Free AI policy</h3>
              <ul className="mt-2 grid list-disc gap-1.5 pl-5 text-[14px] leading-relaxed text-ink-soft">
                <li>Only free AI models are used: Groq free tier and OpenRouter free models. No paid APIs.</li>
                <li>
                  Quote finder: <span className="font-mono text-[13px] text-ink">{health?.models?.extractor ?? "openai/gpt-oss-20b"}</span>. Counter-argument:{" "}
                  <span className="font-mono text-[13px] text-ink">{health?.models?.critic ?? "openai/gpt-oss-120b"}</span>. Backup:{" "}
                  <span className="font-mono text-[13px] text-ink">{health?.models?.fallback ?? "google/gemma-4-31b-it:free"}</span>.
                </li>
                <li>
                  On this server: Groq key {keys?.groqConfigured ? "set" : "not set"}, OpenRouter key {keys?.openrouterConfigured ? "set" : "not set"}. Without keys, the sample
                  sets run from clearly labelled recordings.
                </li>
                <li>Quote checking, person counting, the comparison and the export lock are plain code, not AI.</li>
              </ul>
            </div>

            <div className="flex items-center justify-between gap-3 border-t border-rule px-6 py-4">
              <span className="text-[13px] text-graphite">Press Esc or click outside to close</span>
              <Button
                size="sm"
                variant="quiet"
                className={cn(confirmReset && "text-vermilion-ink")}
                onClick={() => {
                  if (confirmReset) {
                    onReset();
                    onClose();
                  } else {
                    setConfirmReset(true);
                  }
                }}
              >
                <RotateCcw className="h-4 w-4" /> {confirmReset ? "Confirm start over" : "Start over"}
              </Button>
            </div>
          </motion.aside>
        </div>
      )}
    </AnimatePresence>
  );
}
