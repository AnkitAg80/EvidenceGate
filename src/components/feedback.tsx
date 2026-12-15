"use client";

import { AnimatePresence, motion } from "framer-motion";
import { useEffect, useRef, useState } from "react";
import { haptic } from "./sound";
import { cn, EASE_IN, EASE_OUT } from "./ui";

/**
 * Action feedback (UX #28 Doherty, #36 change blindness, #37 exaggerated feedback):
 * every meaningful press reports WHAT changed and WHERE, through four channels at once:
 *   1. a short haptic tap (Vibration API, where supported),
 *   2. a status ticker at the bottom of the workspace,
 *   3. a one-time pulse ring on the region that changed (scrolled into view if off screen),
 *   4. a polite aria-live announcement for screen readers.
 */
export type FeedbackTone = "neutral" | "hard" | "alert" | "belief";

export interface FeedbackOptions {
  /** DOM id of the region that changed. It gets one pulse and is scrolled into view if hidden. */
  target?: string;
  /** Plain-language location shown in the ticker, e.g. "Ledger" or "Seal checklist". */
  where?: string;
  tone?: FeedbackTone;
  /** Deprecated: scrolling is now opt-in. Kept so older calls still type-check. */
  noScroll?: boolean;
  /** Scroll the target into view if it is off screen. Off by default so the page never jumps. */
  scroll?: boolean;
}

interface Detail extends FeedbackOptions {
  message: string;
}

const EVENT = "evidence-gate:feedback";

export function notify(message: string, options: FeedbackOptions = {}): void {
  if (typeof window === "undefined") return;
  window.dispatchEvent(new CustomEvent<Detail>(EVENT, { detail: { message, ...options } }));
}

const TONE_BAR: Record<FeedbackTone, string> = {
  neutral: "bg-white/60",
  hard: "bg-teal",
  alert: "bg-vermilion",
  belief: "bg-yolk",
};

const TONE_HAPTIC: Record<FeedbackTone, number | number[]> = {
  neutral: 8,
  hard: [8, 30, 8],
  alert: [14, 40, 14],
  belief: 16,
};

function pulse(id: string, scroll?: boolean) {
  const el = document.getElementById(id);
  if (!el) return;
  el.classList.remove("flash-target");
  void el.offsetWidth; // restart the animation if it is already running
  el.classList.add("flash-target");
  window.setTimeout(() => el.classList.remove("flash-target"), 950);
  if (!scroll) return;
  const rect = el.getBoundingClientRect();
  const hidden = rect.bottom < 70 || rect.top > window.innerHeight - 40;
  if (hidden) {
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    el.scrollIntoView({ block: "center", behavior: reduce ? "auto" : "smooth" });
  }
}

export function FeedbackLayer({ hapticsEnabled }: { hapticsEnabled: boolean }) {
  const [notice, setNotice] = useState<(Detail & { id: number }) | null>(null);
  const [live, setLive] = useState("");
  const timer = useRef<number | null>(null);
  const enabledRef = useRef(hapticsEnabled);
  enabledRef.current = hapticsEnabled;

  useEffect(() => {
    const onNotify = (event: Event) => {
      const detail = (event as CustomEvent<Detail>).detail;
      const tone = detail.tone ?? "neutral";
      haptic(enabledRef.current, TONE_HAPTIC[tone]);
      setNotice({ ...detail, tone, id: Date.now() + Math.random() });
      setLive("");
      window.requestAnimationFrame(() => setLive(detail.where ? `${detail.message}. ${detail.where}.` : detail.message));
      if (timer.current !== null) window.clearTimeout(timer.current);
      timer.current = window.setTimeout(() => setNotice(null), 2800);
      if (detail.target) {
        // Two frames so the DOM reflects the state change before we pulse it.
        window.requestAnimationFrame(() => window.requestAnimationFrame(() => pulse(detail.target!, detail.scroll)));
      }
    };
    window.addEventListener(EVENT, onNotify);
    return () => {
      window.removeEventListener(EVENT, onNotify);
      if (timer.current !== null) window.clearTimeout(timer.current);
    };
  }, []);

  return (
    <>
      <div aria-live="polite" aria-atomic="true" className="sr-only">
        {live}
      </div>
      <div className="pointer-events-none fixed inset-x-0 bottom-5 z-[65] flex justify-center px-4 lg:pl-[264px]" aria-hidden="true">
        <AnimatePresence mode="popLayout">
          {notice && (
            <motion.div
              key={notice.id}
              initial={{ opacity: 0, y: 14, scale: 0.98 }}
              animate={{ opacity: 1, y: 0, scale: 1, transition: { duration: 0.22, ease: EASE_OUT } }}
              exit={{ opacity: 0, y: 8, transition: { duration: 0.12, ease: EASE_IN } }}
              className="flex max-w-[560px] flex-col items-stretch overflow-hidden rounded-md border border-ink sm:flex-row bg-ink text-paper shadow-[0_8px_24px_-8px_rgb(37_49_34_/_0.35)]"
            >
              <span className={cn("h-1.5 shrink-0 sm:h-auto sm:w-2", TONE_BAR[notice.tone ?? "neutral"])} />
              <span className="px-4 py-3 text-[15px] font-medium leading-snug">{notice.message}</span>
              {notice.where && (
                <span className="flex shrink-0 items-center border-t border-white/20 px-4 pb-2.5 sm:border-t-0 sm:border-l sm:px-3 sm:pb-0 text-[13px] font-semibold text-yolk">
                  → {notice.where}
                </span>
              )}
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </>
  );
}
