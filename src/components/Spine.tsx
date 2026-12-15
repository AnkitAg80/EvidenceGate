"use client";

import { motion } from "framer-motion";
import { Check, FileSearch, Lock, Volume2, VolumeX } from "lucide-react";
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
  /** null before the first run. */
  run: { replay: boolean; calls: number; tokens: number } | null;
}

function Mark() {
  return (
    <span className="grid h-8 w-8 shrink-0 place-items-center rounded-md bg-white/10">
      <span className="h-3 w-3 rounded-sm bg-yolk" />
    </span>
  );
}

/** Left navigation on desktop, compact top bar on mobile. */
export function Spine(props: SpineProps) {
  const { stage, hasAnalysis, captions, done, onNavigate, mode, onModeChange, modeLocked, health, soundEnabled, onToggleSound, onOpenTrace, run } = props;
  const liveReady = Boolean(health?.runtimeProviders?.groqConfigured || health?.runtimeProviders?.openrouterConfigured);

  return (
    <>
      <aside className="sticky top-0 z-40 hidden h-[100dvh] w-[264px] shrink-0 flex-col bg-ink text-white lg:flex">
        <button type="button" onClick={() => onNavigate("predict")} aria-label="Evidence Gate, go to step 1" className="flex items-center gap-3 px-5 py-5 text-left">
          <Mark />
          <span>
            <span className="block text-[17px] font-semibold leading-tight">Evidence Gate</span>
            <span className="block text-[13px] text-white/70">Customer interview review</span>
          </span>
        </button>

        <nav aria-label="Workflow steps" className="flex-1 overflow-y-auto border-t border-white/10 px-3 py-4">
          <ol className="grid gap-1">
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
                      "relative flex w-full items-start gap-3 rounded-md px-3 py-2.5 text-left transition-colors",
                      reachable ? "hover:bg-white/[0.06]" : "cursor-not-allowed",
                    )}
                  >
                    {active && <motion.span layoutId="nav-active" transition={SPRING} className="absolute inset-0 rounded-md bg-white/[0.1]" />}
                    <span
                      className={cn(
                        "relative mt-0.5 grid h-7 w-7 shrink-0 place-items-center rounded-full text-[13px] font-semibold",
                        active ? "bg-yolk text-ink" : done[item.id] ? "bg-teal text-white" : reachable ? "bg-white/15 text-white" : "bg-white/[0.1] text-white/70",
                      )}
                    >
                      {done[item.id] && !active ? <Check className="h-3.5 w-3.5" strokeWidth={3} /> : !reachable ? <Lock className="h-3 w-3" /> : index + 1}
                    </span>
                    <span className="relative">
                      <span className={cn("block text-[15px] font-semibold", reachable ? "text-white" : "text-white/70")}>{item.label}</span>
                      <span className={cn("block text-[13px] leading-snug", active ? "text-white/85" : "text-white/70")}>{captions[item.id]}</span>
                    </span>
                  </button>
                </li>
              );
            })}
          </ol>
        </nav>

        <div className="grid gap-3 border-t border-white/10 px-5 py-4">
          <div className="flex items-center justify-between gap-2">
            <span className="text-[13px] text-white/70">Data source</span>
            <div
              role="radiogroup"
              aria-label="Run mode"
              className="flex rounded-md bg-white/10 p-0.5"
              title={modeLocked ? "Locked for this run. Start a new run to change it." : liveReady ? "Free model key detected" : "No free key configured: live runs fall back to sample data"}
            >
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
                    className={cn("relative h-7 rounded px-2.5 text-[13px] font-semibold disabled:cursor-not-allowed", active ? "text-ink" : "text-white/75 hover:text-white")}
                  >
                    {active && <motion.span layoutId="nav-mode" transition={SPRING} className="absolute inset-0 rounded bg-white" />}
                    <span className="relative">{m === "replay" ? "Sample" : "Live AI"}</span>
                  </button>
                );
              })}
            </div>
          </div>
          <div className="flex gap-2">
            <button
              type="button"
              onClick={onOpenTrace}
              className="flex h-9 flex-1 items-center justify-center gap-2 rounded-md border border-white/25 text-[13px] font-semibold transition-colors hover:bg-white hover:text-ink"
            >
              <FileSearch className="h-4 w-4" /> How this was checked
            </button>
            <button
              type="button"
              onClick={onToggleSound}
              aria-pressed={soundEnabled}
              aria-label={soundEnabled ? "Turn off sound and haptics" : "Turn on sound and haptics"}
              title={soundEnabled ? "Sound and haptics on" : "Sound and haptics off"}
              className="grid h-9 w-9 place-items-center rounded-md border border-white/25 transition-colors hover:bg-white hover:text-ink"
            >
              {soundEnabled ? <Volume2 className="h-4 w-4" /> : <VolumeX className="h-4 w-4" />}
            </button>
          </div>
        </div>
      </aside>

      {/* mobile */}
      <header className="sticky top-0 z-40 flex h-16 items-center justify-between gap-2 bg-ink px-3 text-white lg:hidden">
        <button type="button" onClick={() => onNavigate("predict")} aria-label="Evidence Gate, go to step 1" className="flex items-center gap-2">
          <Mark />
          <span className="hidden text-[15px] font-semibold min-[420px]:inline">Evidence Gate</span>
        </button>
        <ol className="flex items-center gap-0.5">
          {STAGES.map((item, index) => {
            const reachable = index === 0 || hasAnalysis;
            const active = item.id === stage;
            return (
              <li key={item.id}>
                <button
                  type="button"
                  disabled={!reachable}
                  onClick={() => onNavigate(item.id)}
                  aria-label={`Step ${index + 1}: ${item.label}`}
                  aria-current={active ? "step" : undefined}
                  className={cn(
                    "grid h-11 w-11 place-items-center rounded-full text-[14px] font-semibold",
                    active ? "bg-yolk text-ink" : done[item.id] ? "bg-teal text-white" : reachable ? "bg-white/15" : "bg-white/[0.1] text-white/70",
                  )}
                >
                  {index + 1}
                </button>
              </li>
            );
          })}
        </ol>
        <div className="flex items-center gap-1">
          <button type="button" onClick={onToggleSound} aria-label={soundEnabled ? "Turn off sound and haptics" : "Turn on sound and haptics"} className="grid h-11 w-11 place-items-center rounded-md">
            {soundEnabled ? <Volume2 className="h-4 w-4" /> : <VolumeX className="h-4 w-4" />}
          </button>
          <button type="button" onClick={onOpenTrace} aria-label="Data source (Sample or Live) and how this was checked" className="grid h-11 w-11 place-items-center rounded-md border border-white/25">
            <FileSearch className="h-4 w-4" />
          </button>
        </div>
      </header>
    </>
  );
}

/** Always-visible cost and honesty status (Equal Access AI policy). */
export function RunPill({ run, className }: { run: SpineProps["run"]; className?: string }) {
  return (
    <div className={cn("grid gap-1 rounded-md bg-white/[0.07] px-3 py-2.5", className)}>
      <span className="flex flex-wrap items-center gap-1.5">
        <span className="text-[14px] font-semibold text-white">$0.00</span>
        <span className="text-[13px] text-white/80">
          {run ? `· ${run.calls} AI call${run.calls === 1 ? "" : "s"} · ${run.tokens.toLocaleString()} tokens` : "· max 2 free AI calls per run"}
        </span>
      </span>
      {run?.replay && <span className="w-fit rounded bg-yolk px-1.5 py-0.5 text-[12px] font-semibold text-ink">Recorded replay, not live AI</span>}
      {run && !run.replay && <span className="w-fit rounded bg-teal px-1.5 py-0.5 text-[12px] font-semibold text-white">Live AI run</span>}
    </div>
  );
}