"use client";

import { AnimatePresence, motion } from "framer-motion";
import { RotateCcw, X } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import type { AnalyzeResponse, PipelineStepTrace, RunMode } from "@/lib/types";
import type { HealthInfo } from "./app-types";
import { Button, cn, EASE_IN, EASE_OUT, Meta } from "./ui";

const STATUS: Record<PipelineStepTrace["status"], string> = {
  ok: "bg-teal-ink text-sheet",
  deterministic: "bg-ink text-paper",
  fallback: "bg-yolk text-ink",
  skipped: "bg-fog-soft text-fog-ink",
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
  open: boolean;
  onClose: () => void;
  analysis: AnalyzeResponse | null;
  health: HealthInfo | null;
  onReset: () => void;
  mode: RunMode;
  onModeChange: (mode: RunMode) => void;
  modeLocked: boolean;
}) {
  const closeRef = useRef<HTMLButtonElement>(null);
  const panelRef = useRef<HTMLElement>(null);
  const [confirmReset, setConfirmReset] = useState(false);

  useEffect(() => {
    if (!open) return;
    const opener = document.activeElement as HTMLElement | null;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
      if (e.key !== "Tab" || !panelRef.current) return;
      const panel = panelRef.current;
      // Only visible focusables count: the mobile-only Run mode control is display:none on desktop.
      const items = Array.from(
        panel.querySelectorAll<HTMLElement>("button:not([disabled]), [href], input:not([disabled]), [tabindex]:not([tabindex=\"-1\"])"),
      ).filter((el) => el.offsetParent !== null);
      if (!items.length) return;
      const first = items[0];
      const last = items[items.length - 1];
      const active = document.activeElement;
      if (!active || !panel.contains(active)) {
        e.preventDefault();
        (e.shiftKey ? last : first).focus();
      } else if (e.shiftKey && active === first) {
        e.preventDefault();
        last.focus();
      } else if (!e.shiftKey && active === last) {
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
            className="absolute inset-0 bg-ink/60"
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
            className="absolute inset-y-0 right-0 flex w-full max-w-[540px] flex-col border-l-2 border-ink bg-paper"
            initial={{ x: "100%" }}
            animate={{ x: 0, transition: { duration: 0.28, ease: EASE_OUT } }}
            exit={{ x: "100%", transition: { duration: 0.16, ease: EASE_IN } }}
          >
            <div className="flex items-start justify-between border-b-2 border-ink px-6 py-5">
              <div>
                <Meta>Run log</Meta>
                <h2 id="trace-title" className="font-display mt-1 text-[38px] uppercase leading-[0.85]">
                  AI trace
                </h2>
              </div>
              <button
                ref={closeRef}
                type="button"
                onClick={onClose}
                aria-label="Close drawer"
                className="grid h-9 w-9 place-items-center border border-ink transition-colors hover:bg-ink hover:text-paper focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-vermilion"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="scroll-ledger flex-1 overflow-y-auto px-6 py-6">
              {/* Mobile-accessible run mode control */}
              <div className="mb-5 flex items-center justify-between border border-ink bg-sheet px-4 py-3 lg:hidden">
                <Meta className="text-ink">Run mode</Meta>
                <div role="radiogroup" aria-label="Run mode" className="flex border border-ink">
                  {(["replay", "live"] as RunMode[]).map((m) => (
                    <button
                      key={m}
                      type="button"
                      role="radio"
                      aria-checked={m === mode}
                      disabled={modeLocked}
                      onClick={() => onModeChange(m)}
                      className={cn(
                        "h-8 px-3 font-mono text-[11px] font-semibold uppercase tracking-[0.08em] transition-colors disabled:cursor-not-allowed",
                        m === mode ? "bg-ink text-paper" : "bg-sheet text-graphite hover:text-ink",
                      )}
                    >
                      {m}
                    </button>
                  ))}
                </div>
              </div>
              {analysis ? (
                <>
                  <div className="flex flex-wrap items-center gap-2">
                    <span className={cn("px-2 py-1 font-mono text-[11.5px] font-bold uppercase tracking-[0.08em]", analysis.isRecordedReplay ? "bg-yolk text-ink" : "bg-teal-ink text-sheet")}>
                      {analysis.isRecordedReplay ? "Recorded replay" : "Live run"}
                    </span>
                    <span className="truncate font-mono text-[11.5px] text-graphite">{analysis.runId}</span>
                  </div>

                  <dl className="mt-5 grid grid-cols-4 border border-ink">
                    {[
                      ["LLM calls", String(usage?.totalLlmCalls ?? 0)],
                      ["Tokens in", (usage?.totalInputTokens ?? 0).toLocaleString()],
                      ["Tokens out", (usage?.totalOutputTokens ?? 0).toLocaleString()],
                      ["Cost", "$0.00"],
                    ].map(([k, v], i) => (
                      <div key={k} className={cn("px-3 py-3", i > 0 && "border-l border-ink", k === "Cost" && "bg-teal-ink text-sheet")}>
                        <dt className={cn("font-mono text-[11px] uppercase tracking-[0.1em]", k === "Cost" ? "text-sheet/80" : "text-graphite")}>{k}</dt>
                        <dd className="font-display mt-1 text-[26px] leading-none tnum">{v}</dd>
                      </div>
                    ))}
                  </dl>

                  <div className="mt-8 border-b border-ink pb-1">
                    <Meta className="text-ink">Pipeline</Meta>
                  </div>
                  <ol>
                    {analysis.trace.map((t, i) => (
                      <motion.li
                        key={`${t.step}-${i}`}
                        initial={{ opacity: 0, x: 10 }}
                        animate={{ opacity: 1, x: 0 }}
                        transition={{ delay: 0.08 + i * 0.05, duration: 0.22, ease: EASE_OUT }}
                        className="grid grid-cols-[36px_1fr] border-b border-rule py-3"
                      >
                        <span className="font-display text-[26px] leading-none text-graphite tnum">{String(i + 1).padStart(2, "0")}</span>
                        <div>
                          <div className="flex flex-wrap items-center gap-2">
                            <span className="text-[13.5px] font-semibold">{t.label}</span>
                            <span className={cn("px-1.5 py-0.5 font-mono text-[11px] font-semibold uppercase", STATUS[t.status])}>{t.status}</span>
                          </div>
                          <p className="mt-1 font-mono text-[11px] text-graphite">
                            {t.provider}
                            {t.modelId ? ` · ${t.modelId}` : ""} · {t.durationMs} ms · {t.inputTokens}/{t.outputTokens} tok
                          </p>
                          {t.note && <p className="mt-1.5 text-[13.5px] leading-relaxed text-ink-soft">{t.note}</p>}
                        </div>
                      </motion.li>
                    ))}
                  </ol>

                  <div className="mt-8 border-b border-ink pb-1">
                    <Meta className="text-ink">Privacy</Meta>
                  </div>
                  <p className="mt-2 text-[13px] leading-relaxed text-ink-soft">
                    {analysis.piiRedactionSummary.redactedCount} item(s) redacted before any model call
                    {analysis.piiRedactionSummary.categories.length ? ` (${analysis.piiRedactionSummary.categories.join(", ")})` : ""}. The session stays in this
                    browser&apos;s local storage.
                    {analysis.isRecordedReplay &&
                      " This is a recorded replay: no interview text was sent to any external model. Your edits, overrides and ruling stay in this browser’s local storage."}
                  </p>
                  {analysis.warnings.length > 0 && (
                    <ul className="mt-4 grid gap-2">
                      {analysis.warnings.map((w, i) => (
                        <li key={w} className="grid grid-cols-[26px_1fr] text-[13.5px] leading-relaxed text-ink-soft">
                          <span className="font-mono text-[11.5px] font-semibold text-vermilion-ink">{String(i + 1).padStart(2, "0")}</span>
                          {w}
                        </li>
                      ))}
                    </ul>
                  )}
                </>
              ) : (
                <p className="border border-dashed border-ink/40 p-6 text-center text-[13px] text-graphite">Run an evidence audit to see its trace.</p>
              )}

              <div className="mt-8 border-b border-ink pb-1">
                <Meta className="text-ink">Equal Access AI policy</Meta>
              </div>
              <ul className="mt-3 grid gap-2.5 text-[13px] leading-relaxed text-ink-soft">
                <li>Runtime uses free-tier models only: Groq Free and OpenRouter <span className="font-mono text-[12px]">:free</span>. No paid APIs, no purchased credits.</li>
                <li>
                  Extractor <span className="font-mono text-[12px] text-ink">{health?.models?.extractor ?? "openai/gpt-oss-20b"}</span>, critic{" "}
                  <span className="font-mono text-[12px] text-ink">{health?.models?.critic ?? "openai/gpt-oss-120b"}</span>, fallback{" "}
                  <span className="font-mono text-[12px] text-ink">{health?.models?.fallback ?? "google/gemma-4-31b-it:free"}</span>.
                </li>
                <li>
                  Free keys here: Groq {health === null ? "checking…" : keys?.groqConfigured ? "configured" : "not configured"}, OpenRouter{" "}
                  {health === null ? "checking…" : keys?.openrouterConfigured ? "configured" : "not configured"}. Without keys,
                  sample packs run as clearly labelled replays.
                </li>
                <li>Quote verification, voice counting, calibration and the export seal are deterministic code, not model output.</li>
              </ul>
            </div>

            <div className="flex items-center justify-between gap-3 border-t-2 border-ink px-6 py-4">
              <span className="font-mono text-[11px] uppercase tracking-[0.1em] text-graphite">Esc or click outside to close</span>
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
                <RotateCcw className="h-3.5 w-3.5" /> {confirmReset ? "Click again to wipe" : "Reset session"}
              </Button>
            </div>
          </motion.aside>
        </div>
      )}
    </AnimatePresence>
  );
}
