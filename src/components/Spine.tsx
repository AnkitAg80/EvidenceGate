"use client";

import { motion } from "framer-motion";
import { Lock, Volume2, VolumeX } from "lucide-react";
import type { RunMode } from "@/lib/types";
import { STAGES, type HealthInfo, type StageId } from "./app-types";
import { cn, SPRING } from "./ui";

export interface SpineProps {
  stage: StageId;
  hasAnalysis: boolean;
  captions: Record<StageId, string>;
  done: Record<StageId, boolean>;
  onNavigate: (stage: StageId) => void;
  mode: RunMode;
  onModeChange: (mode: RunMode) => void;
  modeLocked: boolean;
  health: HealthInfo | null;
  soundEnabled: boolean;
  onToggleSound: () => void;
  onOpenTrace: () => void;
  dossierId: string;
  isRecordedReplay?: boolean;
  llmCalls?: number;
}

function Mark() {
  return (
    <span className="relative grid h-10 w-10 shrink-0 place-items-center border-[1.5px] border-paper">
      <span className="absolute inset-[5px] border border-paper/50" />
      <span className="h-3 w-3 bg-yolk" />
    </span>
  );
}

/** Left editorial spine on desktop, compact ink strip on mobile. */
export function Spine(props: SpineProps) {
  const { stage, hasAnalysis, captions, done, onNavigate, mode, onModeChange, modeLocked, health, soundEnabled, onToggleSound, onOpenTrace, dossierId, isRecordedReplay, llmCalls } = props;
  const liveReady = Boolean(health?.runtimeProviders?.groqConfigured || health?.runtimeProviders?.openrouterConfigured);

  return (
    <>
      {/* ------------------------------------------------ desktop spine */}
      <aside className="sticky top-0 z-40 hidden h-[100dvh] w-[272px] shrink-0 flex-col bg-ink text-paper lg:flex">
        <button
          type="button"
          onClick={() => onNavigate("predict")}
          aria-label="Evidence Gate, go to Predict"
          className="flex items-center gap-3 border-b border-paper/15 px-6 py-6 text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-yolk"
        >
          <Mark />
          <span>
            <span className="font-display block text-[28px] uppercase leading-[0.85] tracking-[-0.01em]">Evidence Gate</span>
            <span className="mt-1.5 block font-mono font-mono-narrow text-[11px] uppercase tracking-[0.08em] text-paper/70">Dossier {dossierId}</span>
          </span>
        </button>

        <nav aria-label="Workflow stages" className="flex-1 overflow-y-auto py-4">
          <ol>
            {STAGES.map((item, index) => {
              const reachable = index === 0 || hasAnalysis;
              const active = item.id === stage;
              return (
                <li key={item.id}>
                  <button
                    type="button"
                    disabled={!reachable}
                    onClick={() => onNavigate(item.id)}
                    aria-current={active ? "step" : undefined}
                    className={cn(
                      "group relative grid w-full grid-cols-[64px_1fr] items-center gap-1 px-6 py-3.5 text-left transition-colors",
                      "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-yolk",
                      reachable ? "hover:bg-paper/[0.05]" : "cursor-not-allowed",
                    )}
                  >
                    {active && <motion.span layoutId="spine-active" transition={SPRING} className="absolute inset-y-1 left-0 w-[5px] bg-yolk" />}
                    <span
                      className={cn(
                        "font-display text-[46px] leading-none tnum transition-colors",
                        active ? "text-yolk" : done[item.id] ? "text-teal" : reachable ? "text-paper/70 group-hover:text-paper/85" : "text-paper/55",
                      )}
                    >
                      {item.index}
                    </span>
                    <span>
                      <span className={cn("flex items-center gap-1.5 text-[15px] font-semibold", reachable ? "text-paper" : "text-paper/65")}>
                        {item.label}
                        {!reachable && <Lock className="h-3 w-3" strokeWidth={2} />}
                      </span>
                      <span className={cn("mt-0.5 block font-mono font-mono-narrow text-[11px] uppercase leading-snug tracking-[0.1em]", active ? "text-paper/75" : "text-paper/65")}>
                        {captions[item.id]}
                      </span>
                    </span>
                  </button>
                </li>
              );
            })}
          </ol>
        </nav>

        <div className="halftone h-6 opacity-40 invert" aria-hidden="true" />
        <div className="grid gap-3 border-t border-paper/15 px-6 py-5">
          <div className="flex items-center justify-between">
            <span className="font-mono font-mono-narrow text-[11px] uppercase tracking-[0.08em] text-paper/65">Run mode</span>
            <div role="radiogroup" aria-label="Run mode" className="flex border border-paper/30" title={modeLocked ? "Locked for this run" : liveReady ? "Free key detected" : "No free key: live falls back to replay"}>
              {(["replay", "live"] as RunMode[]).map((m) => {
                const active = m === mode;
                return (
                  <button
                    key={m}
                    type="button"
                    role="radio"
                    aria-checked={active}
                    disabled={modeLocked}
                    onClick={() => onModeChange(m)}
                    className={cn(
                      "relative h-7 px-2.5 font-mono text-[11px] font-semibold uppercase tracking-[0.08em] transition-colors disabled:cursor-not-allowed",
                      active ? "text-ink" : "text-paper/60 hover:text-paper",
                    )}
                  >
                    {active && <motion.span layoutId="spine-mode" transition={SPRING} className="absolute inset-0 bg-paper" />}
                    <span className="relative flex items-center gap-1">
                      {m === "live" && <span className={cn("h-1.5 w-1.5", liveReady ? "bg-teal" : "bg-current opacity-40")} />}
                      {m}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>
          <div className="flex items-center justify-between border-t border-paper/15 pt-2.5 font-mono font-mono-narrow text-[11px] uppercase tracking-[0.06em] text-paper/70 tnum">
            <span>$0.00 · {llmCalls !== undefined ? `${llmCalls} call${llmCalls === 1 ? "" : "s"}` : "2-call max"}</span>
            {isRecordedReplay && <span className="bg-yolk px-1.5 py-0.5 text-[10.5px] font-bold text-ink">Replay</span>}
          </div>
          <div className="flex gap-2">
            <button
              type="button"
              onClick={onOpenTrace}
              aria-label="Open the pipeline trace and AI disclosure"
              className="h-9 flex-1 border border-paper/40 font-mono text-[11.5px] font-semibold uppercase tracking-[0.08em] transition-colors hover:bg-paper hover:text-ink focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-yolk"
            >
              AI trace
            </button>
            <button
              type="button"
              onClick={onToggleSound}
              aria-pressed={soundEnabled}
              aria-label={soundEnabled ? "Turn off sound and haptics" : "Turn on sound and haptics"}
              title={soundEnabled ? "Sound and haptics on" : "Sound and haptics off"}
              className="grid h-9 w-9 place-items-center border border-paper/40 transition-colors hover:bg-paper hover:text-ink focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-yolk"
            >
              {soundEnabled ? <Volume2 className="h-4 w-4" strokeWidth={1.6} /> : <VolumeX className="h-4 w-4" strokeWidth={1.6} />}
            </button>
          </div>
        </div>
      </aside>

      {/* ------------------------------------------------ mobile strip */}
      <header className="sticky top-0 z-40 flex h-14 items-center justify-between gap-2 bg-ink px-3 text-paper lg:hidden">
        <button type="button" onClick={() => onNavigate("predict")} aria-label="Evidence Gate, go to Predict" className="flex items-center gap-2">
          <span className="scale-75">
            <Mark />
          </span>
        </button>
        <ol className="flex items-center">
          {STAGES.map((item, index) => {
            const reachable = index === 0 || hasAnalysis;
            const active = item.id === stage;
            return (
              <li key={item.id}>
                <button
                  type="button"
                  disabled={!reachable}
                  onClick={() => onNavigate(item.id)}
                  aria-label={item.label}
                  aria-current={active ? "step" : undefined}
                  className={cn(
                    "relative h-14 px-2.5 font-display text-[22px] tnum",
                    active ? "text-yolk" : done[item.id] ? "text-teal" : reachable ? "text-paper/75" : "text-paper/55",
                  )}
                >
                  {item.index}
                  {active && <motion.span layoutId="strip-active" transition={SPRING} className="absolute inset-x-1.5 bottom-0 h-[3px] bg-yolk" />}
                </button>
              </li>
            );
          })}
        </ol>
        <div className="flex items-center gap-1">
          <button type="button" onClick={onToggleSound} aria-label={soundEnabled ? "Turn off sound and haptics" : "Turn on sound and haptics"} className="grid h-9 w-9 place-items-center">
            {soundEnabled ? <Volume2 className="h-4 w-4" strokeWidth={1.6} /> : <VolumeX className="h-4 w-4" strokeWidth={1.6} />}
          </button>
          <button type="button" onClick={onOpenTrace} className="h-8 border border-paper/40 px-2 font-mono text-[11px] font-semibold uppercase tracking-[0.08em]">
            Trace
          </button>
        </div>
      </header>
    </>
  );
}
