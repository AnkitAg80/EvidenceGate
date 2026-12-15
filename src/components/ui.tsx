"use client";

import { motion, useReducedMotion } from "framer-motion";
import { forwardRef, type ButtonHTMLAttributes, type HTMLAttributes, type ReactNode } from "react";
import type { CalibrationAssessment, EvidenceGrade, EvidenceStance, PreCommitmentPrediction } from "@/lib/types";

export function cn(...parts: Array<string | false | null | undefined>): string {
  return parts.filter(Boolean).join(" ");
}

export const EASE_OUT = [0.16, 1, 0.3, 1] as const;
export const EASE_IN = [0.7, 0, 0.84, 0] as const;
export const SPRING = { type: "spring", stiffness: 500, damping: 40, mass: 0.7 } as const;

// ---------------------------------------------------------------------------
// Semantic metadata
// ---------------------------------------------------------------------------
export const GRADE_META: Record<EvidenceGrade, { label: string; hard: boolean; short: string }> = {
  past_behaviour: { label: "Past behaviour", hard: true, short: "Past behaviour" },
  workaround: { label: "Workaround", hard: true, short: "Workaround" },
  commitment: { label: "Commitment", hard: true, short: "Commitment" },
  opinion: { label: "Opinion", hard: false, short: "Opinion" },
  compliment: { label: "Compliment", hard: false, short: "Compliment" },
  hypothetical: { label: "Hypothetical", hard: false, short: "Hypothetical" },
};

export const GRADE_ORDER: EvidenceGrade[] = ["past_behaviour", "workaround", "commitment", "opinion", "compliment", "hypothetical"];

export const STANCE_LABEL: Record<EvidenceStance, string> = {
  supports: "Supports",
  contradicts: "Contradicts",
  neutral: "Neutral",
};

export const PREDICTION_LABEL: Record<PreCommitmentPrediction, string> = {
  survived: "Supported",
  inconclusive: "Unclear",
  invalidated: "Not supported",
};

export const SIGNAL_META: Record<CalibrationAssessment["evidenceSignal"], { label: string; text: string; bg: string; summary: string }> = {
  strong: { label: "Strong", text: "text-teal-ink", bg: "bg-teal-soft", summary: "Several people show real behaviour that supports the hypothesis." },
  weak: { label: "Weak", text: "text-yolk-ink", bg: "bg-yolk-soft", summary: "Some real support, but it is narrow or contested." },
  contradicted: { label: "Contradicted", text: "text-vermilion-ink", bg: "bg-vermilion-soft", summary: "The only hard evidence points against the hypothesis." },
  insufficient: { label: "Insufficient", text: "text-graphite", bg: "bg-vellum", summary: "There is not enough hard evidence to judge yet." },
};

export function confidenceLabel(value: number): string {
  if (value <= 20) return "Doubtful";
  if (value <= 40) return "Leaning no";
  if (value <= 60) return "Unsure";
  if (value <= 80) return "Fairly sure";
  return "Very sure";
}

// ---------------------------------------------------------------------------
// Primitives
// ---------------------------------------------------------------------------
type Variant = "ink" | "outline" | "quiet" | "yolk" | "vermilion";

export const Button = forwardRef<
  HTMLButtonElement,
  ButtonHTMLAttributes<HTMLButtonElement> & { variant?: Variant; size?: "sm" | "md" | "lg" }
>(function Button({ variant = "outline", size = "md", className, ...props }, ref) {
  const variants: Record<Variant, string> = {
    ink: "bg-ink text-white hover:bg-[#33432f] disabled:bg-ink/30",
    yolk: "bg-yolk text-ink shadow-[inset_0_0_0_1px_rgb(37_49_34_/_0.35)] hover:bg-[#ffe53d] disabled:bg-yolk/40 disabled:text-ink/45",
    vermilion: "bg-vermilion-ink text-white hover:bg-[#9c2e0f] disabled:bg-vermilion-ink/30",
    outline: "border border-rule-strong bg-sheet text-ink hover:border-ink hover:bg-vellum disabled:text-ink/35 disabled:hover:bg-sheet",
    quiet: "text-ink-soft hover:bg-vellum hover:text-ink disabled:text-ink/30",
  };
  const sizes = { sm: "h-9 px-3 text-[13px] gap-1.5", md: "h-10 px-4 text-[14px] gap-2", lg: "h-12 px-5 text-[15px] gap-2" };
  return (
    <button
      ref={ref}
      className={cn(
        "inline-flex shrink-0 select-none items-center justify-center whitespace-nowrap rounded-md font-semibold",
        "transition-[background-color,color,border-color,transform] duration-150 active:translate-y-px",
        "disabled:cursor-not-allowed disabled:active:translate-y-0",
        variants[variant],
        sizes[size],
        className,
      )}
      {...props}
    />
  );
});

/** Small section label in sentence case. */
export function Meta({ children, className }: { children: ReactNode; className?: string }) {
  return <span className={cn("text-[13px] font-semibold text-graphite", className)}>{children}</span>;
}

export function Panel({ className, children, ...rest }: HTMLAttributes<HTMLDivElement> & { children: ReactNode }) {
  return (
    <div className={cn("rounded-md border border-rule bg-sheet", className)} {...rest}>
      {children}
    </div>
  );
}

export function SectionTitle({ children, hint, id }: { children: ReactNode; hint?: ReactNode; id?: string }) {
  return (
    <div className="flex items-baseline justify-between gap-3">
      <h2 id={id} className="text-[18px] font-semibold leading-tight text-ink">
        {children}
      </h2>
      {hint && <span className="text-[13px] text-graphite">{hint}</span>}
    </div>
  );
}

export function FieldLabel({ htmlFor, children, hint }: { htmlFor?: string; children: ReactNode; hint?: ReactNode }) {
  return (
    <div className="mb-1.5 flex items-baseline justify-between gap-3">
      <label htmlFor={htmlFor} className="text-[14px] font-semibold text-ink">
        {children}
      </label>
      {hint && <span className="text-[13px] text-graphite">{hint}</span>}
    </div>
  );
}

export const inputClass =
  "w-full rounded-md border border-rule-strong bg-sheet px-3 py-2.5 text-[15px] text-ink placeholder:text-graphite " +
  "transition-[border-color,box-shadow] duration-150 focus:border-ink focus:outline-none " +
  "disabled:cursor-not-allowed disabled:bg-vellum disabled:text-ink-soft";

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
    <button type="button" role="switch" aria-checked={checked} onClick={() => onChange(!checked)} className="flex w-full items-center justify-between gap-4 rounded-md text-left">
      <span>
        <span className="block text-[14px] font-semibold">{label}</span>
        {description && <span className="mt-0.5 block text-[13px] leading-snug text-graphite">{description}</span>}
      </span>
      <span className={cn("relative flex h-6 w-11 shrink-0 items-center rounded-full p-[3px] transition-colors", checked ? "bg-ink" : "bg-rule-strong")}>
        <motion.span layout transition={SPRING} className={cn("h-[18px] w-[18px] rounded-full bg-white shadow", checked ? "ml-auto" : "ml-0")} />
      </span>
    </button>
  );
}

// ---------------------------------------------------------------------------
// Animated number (subtle digit roll, off under reduced motion)
// ---------------------------------------------------------------------------
function Digit({ digit, order, reduce }: { digit: number; order: number; reduce: boolean }) {
  return (
    <span className="relative inline-block h-[1.05em] w-[0.6em] overflow-hidden">
      <motion.span
        className="absolute inset-x-0 top-0 flex flex-col"
        initial={reduce ? false : { y: "0%" }}
        animate={{ y: `${-digit * 10}%` }}
        transition={reduce ? { duration: 0 } : { type: "spring", stiffness: 160, damping: 22, delay: order * 0.03 }}
      >
        {Array.from({ length: 10 }, (_, n) => (
          <span key={n} className="block h-[1.05em] text-center leading-[1.05em]">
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
      {suffix && <span aria-hidden="true">{suffix}</span>}
    </span>
  );
}

/** Plain heading text with a gentle fade-in. Asterisks from older copy are stripped. */
export function MaskRise({ text, className }: { text: string; className?: string; delay?: number }) {
  const reduce = useReducedMotion();
  return (
    <motion.span className={className} initial={reduce ? false : { opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.3, ease: EASE_OUT }}>
      {text.replace(/\*/g, "")}
    </motion.span>
  );
}

export function GradeTag({ grade, edited }: { grade: EvidenceGrade; edited?: boolean }) {
  const meta = GRADE_META[grade];
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1.5 rounded px-2 py-0.5 text-[12px] font-semibold",
        meta.hard ? "bg-teal-soft text-teal-ink" : "bg-fog-soft text-fog-ink",
      )}
    >
      <span className={cn("h-1.5 w-1.5 rounded-full", meta.hard ? "bg-teal-ink" : "bg-fog-ink")} />
      {meta.label}
      {meta.hard ? " · hard" : " · soft"}
      {edited && <span className="font-medium text-yolk-ink"> · edited by you</span>}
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
