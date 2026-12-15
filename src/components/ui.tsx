"use client";

import { motion, useReducedMotion } from "framer-motion";
import { forwardRef, type ButtonHTMLAttributes, type ReactNode } from "react";
import type { CalibrationAssessment, EvidenceGrade, EvidenceStance, PreCommitmentPrediction } from "@/lib/types";

export function cn(...parts: Array<string | false | null | undefined>): string {
  return parts.filter(Boolean).join(" ");
}

export const EASE_OUT = [0.16, 1, 0.3, 1] as const;
export const EASE_IN = [0.7, 0, 0.84, 0] as const;
export const SPRING = { type: "spring", stiffness: 460, damping: 36, mass: 0.7 } as const;

// ---------------------------------------------------------------------------
// Semantic metadata
// ---------------------------------------------------------------------------
export const GRADE_META: Record<EvidenceGrade, { label: string; hard: boolean; code: string }> = {
  past_behaviour: { label: "Past behaviour", hard: true, code: "PB" },
  workaround: { label: "Workaround", hard: true, code: "WK" },
  commitment: { label: "Commitment", hard: true, code: "CM" },
  opinion: { label: "Opinion", hard: false, code: "OP" },
  compliment: { label: "Compliment", hard: false, code: "CP" },
  hypothetical: { label: "Hypothetical", hard: false, code: "HY" },
};

export const GRADE_ORDER: EvidenceGrade[] = ["past_behaviour", "workaround", "commitment", "opinion", "compliment", "hypothetical"];

export const STANCE_LABEL: Record<EvidenceStance, string> = {
  supports: "Supports",
  contradicts: "Contradicts",
  neutral: "Neutral",
};

export const PREDICTION_LABEL: Record<PreCommitmentPrediction, string> = {
  survived: "Survived",
  inconclusive: "Inconclusive",
  invalidated: "Invalidated",
};

export const SIGNAL_META: Record<CalibrationAssessment["evidenceSignal"], { label: string; color: string; ink: string }> = {
  strong: { label: "Strong", color: "#00978d", ink: "text-teal-ink" },
  weak: { label: "Weak", color: "#7a6200", ink: "text-yolk-ink" },
  contradicted: { label: "Contradicted", color: "#f15a30", ink: "text-vermilion-ink" },
  insufficient: { label: "Insufficient", color: "#626b60", ink: "text-graphite" },
};

export function confidenceLabel(value: number): string {
  if (value <= 20) return "Doubtful";
  if (value <= 40) return "Leaning no";
  if (value <= 60) return "Coin flip";
  if (value <= 80) return "Fairly sure";
  return "Certain";
}

// ---------------------------------------------------------------------------
// Primitives
// ---------------------------------------------------------------------------
type Variant = "ink" | "outline" | "vermilion" | "yolk" | "quiet";

export const Button = forwardRef<
  HTMLButtonElement,
  ButtonHTMLAttributes<HTMLButtonElement> & { variant?: Variant; size?: "sm" | "md" | "lg" }
>(function Button({ variant = "outline", size = "md", className, ...props }, ref) {
  const variants: Record<Variant, string> = {
    ink: "bg-ink text-sheet hover:bg-[#33432f] disabled:bg-ink/30 disabled:text-sheet/80",
    vermilion: "bg-vermilion-chip text-ink hover:bg-[#f36d47] disabled:bg-vermilion/35",
    yolk: "bg-yolk text-ink shadow-[inset_0_0_0_1.5px_#253122] hover:bg-[#ffe53d] disabled:bg-yolk/40 disabled:text-ink/50",
    outline: "border border-ink/70 text-ink hover:bg-ink hover:text-sheet disabled:border-ink/25 disabled:text-ink/35 disabled:hover:bg-transparent",
    quiet: "text-ink-soft underline-offset-4 hover:text-ink hover:underline disabled:text-ink/30",
  };
  const sizes = { sm: "h-8 px-3 text-[13px] gap-1.5", md: "h-10 px-4 text-[13px] gap-2", lg: "h-12 px-6 text-[14px] gap-2.5" };
  return (
    <button
      ref={ref}
      className={cn(
        "inline-flex shrink-0 select-none items-center justify-center whitespace-nowrap rounded-[2px] font-medium tracking-[0.01em]",
        "transition-[background-color,color,transform,border-color] duration-150 ease-out active:translate-y-px",
        "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-vermilion focus-visible:ring-offset-2 focus-visible:ring-offset-paper",
        "disabled:cursor-not-allowed disabled:active:translate-y-0",
        variants[variant],
        sizes[size],
        className,
      )}
      {...props}
    />
  );
});

export function Meta({ children, className }: { children: ReactNode; className?: string }) {
  return <span className={cn("font-mono font-mono-narrow text-[11.5px] font-medium uppercase tracking-[0.08em] text-graphite", className)}>{children}</span>;
}

export function FieldLabel({ htmlFor, children, hint }: { htmlFor?: string; children: ReactNode; hint?: ReactNode }) {
  return (
    <div className="mb-1.5 flex items-baseline justify-between gap-3">
      <label htmlFor={htmlFor} className="text-[13px] font-semibold text-ink">
        {children}
      </label>
      {hint && <span className="font-mono text-[12px] text-graphite">{hint}</span>}
    </div>
  );
}

export const inputClass =
  "w-full rounded-[2px] border border-rule-strong bg-sheet px-3 py-2.5 text-[14px] text-ink placeholder:text-graphite " +
  "transition-[border-color,box-shadow] duration-150 focus:border-ink focus:outline-none focus:ring-2 focus:ring-yolk/60 " +
  "disabled:cursor-not-allowed disabled:bg-vellum/60 disabled:text-ink-soft";

export function Toggle({
  checked,
  onChange,
  label,
  description,
}: {
  checked: boolean;
  onChange: (next: boolean) => void;
  label: string;
  description?: string;
}) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      onClick={() => onChange(!checked)}
      className="group flex w-full items-center justify-between gap-4 text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-vermilion"
    >
      <span>
        <span className="block text-[13px] font-semibold">{label}</span>
        {description && <span className="mt-0.5 block text-[13px] leading-snug text-graphite">{description}</span>}
      </span>
      <span className={cn("relative flex h-6 w-12 shrink-0 items-center border p-[3px] transition-colors", checked ? "border-ink bg-vermilion" : "border-rule-strong bg-sheet")}>
        <motion.span layout transition={SPRING} className={cn("h-4 w-4", checked ? "ml-auto bg-sheet" : "bg-ink")} />
      </span>
    </button>
  );
}

// ---------------------------------------------------------------------------
// Odometer digits (text-animations #9, UX #34)
// ---------------------------------------------------------------------------
function Digit({ digit, order, reduce }: { digit: number; order: number; reduce: boolean }) {
  return (
    <span
      className="relative inline-block h-[1em] w-[var(--digit-w,0.62em)] overflow-hidden"
      style={{ maskImage: "linear-gradient(transparent, #000 16%, #000 84%, transparent)", WebkitMaskImage: "linear-gradient(transparent, #000 16%, #000 84%, transparent)" }}
    >
      <motion.span
        className="absolute inset-x-0 top-0 flex flex-col"
        initial={reduce ? false : { y: "0%" }}
        animate={{ y: `${-digit * 10}%` }}
        transition={reduce ? { duration: 0 } : { type: "spring", stiffness: 130, damping: 19, delay: order * 0.04 }}
      >
        {Array.from({ length: 10 }, (_, n) => (
          <span key={n} className="block h-[1em] text-center leading-[1em]">
            {n}
          </span>
        ))}
      </motion.span>
    </span>
  );
}

export function Odometer({ value, suffix, className }: { value: number; suffix?: string; className?: string }) {
  const reduce = Boolean(useReducedMotion());
  const text = String(Math.max(0, Math.round(value)));
  return (
    <span className={cn("inline-flex items-baseline tnum", className)} aria-label={`${text}${suffix ?? ""}`}>
      <span aria-hidden="true" className="inline-flex">
        {text.split("").map((char, index) => (
          <Digit key={`${text.length}-${index}`} digit={Number(char)} order={text.length - 1 - index} reduce={reduce} />
        ))}
      </span>
      {suffix && (
        <span aria-hidden="true" className="ml-[0.04em]">
          {suffix}
        </span>
      )}
    </span>
  );
}

// ---------------------------------------------------------------------------
// Mask-rise headline (text-animations #4). Words wrapped in *asterisks* render as a light-weight vermilion contrast word.
// ---------------------------------------------------------------------------
export function MaskRise({ text, className, delay = 0 }: { text: string; className?: string; delay?: number }) {
  const reduce = useReducedMotion();
  const words = text.split(/\s+/).filter(Boolean);
  const stagger = Math.min(0.055, 0.7 / Math.max(words.length, 1));
  const plain = text.replace(/\*/g, "");
  return (
    <span aria-label={plain} role="text" className={className}>
      {words.map((raw, index) => {
        const italic = /^\*.*\*[.,!?]?$/.test(raw);
        const word = raw.replace(/\*/g, "");
        return (
          <span key={`${raw}-${index}`} aria-hidden="true">
            <span className="inline-block overflow-hidden pr-[0.04em] pb-[0.12em] align-bottom -mb-[0.12em]">
              <motion.span
                className={cn("inline-block", italic && "font-display-light text-vermilion-ink")}
                style={{ transformOrigin: "0% 100%" }}
                initial={reduce ? false : { y: "110%", rotate: 6 }}
                animate={{ y: "0%", rotate: 0 }}
                transition={{ duration: 0.64, ease: EASE_OUT, delay: delay + index * stagger }}
              >
                {word}
              </motion.span>
            </span>{" "}
          </span>
        );
      })}
    </span>
  );
}

export function GradeTag({ grade, edited }: { grade: EvidenceGrade; edited?: boolean }) {
  const meta = GRADE_META[grade];
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1.5 border px-1.5 py-[3px] font-mono text-[11.5px] font-semibold uppercase tracking-[0.1em]",
        meta.hard ? "border-teal/60 bg-teal-soft text-teal-ink" : "border-fog-ink/40 bg-fog-soft text-fog-ink",
      )}
    >
      <span className={cn("h-1.5 w-1.5", meta.hard ? "bg-teal" : "bg-fog-ink")} />
      {meta.label}
      {edited && <span className="text-vermilion-ink">· edited</span>}
    </span>
  );
}

export function downloadFile(filename: string, content: string, mime: string) {
  const blob = new Blob([content], { type: mime });
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement("a");
  anchor.href = url;
  anchor.download = filename;
  document.body.appendChild(anchor);
  anchor.click();
  anchor.remove();
  URL.revokeObjectURL(url);
}
