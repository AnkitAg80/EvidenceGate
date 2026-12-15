"use client";

import { motion, useReducedMotion } from "framer-motion";
import { useRef, useState, type KeyboardEvent, type PointerEvent } from "react";
import { playTick } from "./sound";
import { cn, confidenceLabel, Odometer } from "./ui";

const W = 340;
const H = 166;
const CX = W / 2;
const CY = 148;
const R = 118;

function polar(value: number, radius: number) {
  const angle = Math.PI - (value / 100) * Math.PI;
  return { x: CX + radius * Math.cos(angle), y: CY - radius * Math.sin(angle) };
}

const ARC = `M ${CX - R} ${CY} A ${R} ${R} 0 0 1 ${CX + R} ${CY}`;

/**
 * Tactile pre-commitment dial: drag the needle, click anywhere on the arc, or use arrow keys.
 * While dragging the needle follows the pointer 1:1 (UX #21); springs only run on discrete changes.
 */
export function ConfidenceDial({
  value,
  onChange,
  disabled,
  soundEnabled,
}: {
  value: number;
  onChange: (value: number) => void;
  disabled?: boolean;
  soundEnabled: boolean;
}) {
  const svgRef = useRef<SVGSVGElement>(null);
  const [dragging, setDragging] = useState(false);
  const reduce = useReducedMotion();
  const lastDecade = useRef(Math.floor(value / 10));

  const commit = (next: number) => {
    const v = Math.max(0, Math.min(100, Math.round(next)));
    const decade = Math.floor(v / 10);
    if (decade !== lastDecade.current) {
      lastDecade.current = decade;
      playTick(soundEnabled);
    }
    onChange(v);
  };

  const fromPointer = (event: PointerEvent<SVGSVGElement>) => {
    const svg = svgRef.current;
    if (!svg) return;
    const rect = svg.getBoundingClientRect();
    const x = ((event.clientX - rect.left) / rect.width) * W;
    const y = ((event.clientY - rect.top) / rect.height) * H;
    let deg = (Math.atan2(CY - y, x - CX) * 180) / Math.PI;
    if (deg < 0) deg = x < CX ? 180 : 0;
    commit(((180 - deg) / 180) * 100);
  };

  const onKey = (event: KeyboardEvent<SVGSVGElement>) => {
    if (disabled) return;
    const step = event.shiftKey ? 10 : 1;
    if (event.key === "ArrowRight" || event.key === "ArrowUp") commit(value + step);
    else if (event.key === "ArrowLeft" || event.key === "ArrowDown") commit(value - step);
    else if (event.key === "Home") commit(0);
    else if (event.key === "End") commit(100);
    else return;
    event.preventDefault();
  };

  const needleTransition = dragging || reduce ? { duration: 0 } : { type: "spring" as const, stiffness: 260, damping: 22 };
  const ticks = Array.from({ length: 21 }, (_, i) => i * 5);

  return (
    <div className="relative select-none">
      <svg
        ref={svgRef}
        viewBox={`0 0 ${W} ${H}`}
        className={cn("w-full touch-none", disabled ? "cursor-not-allowed" : "cursor-grab active:cursor-grabbing")}
        role="slider"
        aria-label="Confidence in your prediction"
        aria-valuemin={0}
        aria-valuemax={100}
        aria-valuenow={value}
        aria-valuetext={`${value}% · ${confidenceLabel(value)}`}
        aria-disabled={disabled}
        tabIndex={disabled ? -1 : 0}
        onKeyDown={onKey}
        onPointerDown={(e) => {
          if (disabled) return;
          e.currentTarget.setPointerCapture(e.pointerId);
          setDragging(true);
          fromPointer(e);
        }}
        onPointerMove={(e) => {
          if (dragging && !disabled) fromPointer(e);
        }}
        onPointerUp={() => setDragging(false)}
        onPointerCancel={() => setDragging(false)}
        style={{ outline: "none" }}
      >
        {/* halftone fill under the arc */}
        <defs>
          <pattern id="dial-dots" width="6" height="6" patternUnits="userSpaceOnUse">
            <circle cx="1.5" cy="1.5" r="0.9" fill="#253122" opacity="0.24" />
          </pattern>
          <clipPath id="dial-wedge">
            <path d={`M ${CX} ${CY} L ${CX - R + 16} ${CY} A ${R - 16} ${R - 16} 0 0 1 ${CX + R - 16} ${CY} Z`} />
          </clipPath>
        </defs>
        <rect x="0" y="0" width={W} height={H} fill="url(#dial-dots)" clipPath="url(#dial-wedge)" opacity="0.55" />

        {/* ticks */}
        {ticks.map((t) => {
          const major = t % 25 === 0;
          const a = polar(t, R + 4);
          const b = polar(t, R + (major ? 14 : 9));
          return <line key={t} x1={a.x} y1={a.y} x2={b.x} y2={b.y} stroke="#253122" strokeWidth={major ? 1.4 : 0.8} opacity={major ? 0.85 : 0.4} />;
        })}
        {[0, 25, 50, 75, 100].map((t) => {
          const p = polar(t, R + 24);
          return (
            <text key={t} x={p.x} y={p.y + 4} textAnchor="middle" className="fill-graphite font-mono" fontSize="10">
              {t}
            </text>
          );
        })}

        {/* track + value arc (Surveyor's Riso: ink outline + yolk fill) */}
        <path d={ARC} fill="none" stroke="#253122" strokeOpacity="0.14" strokeWidth="10" />
        <motion.path
          d={ARC}
          fill="none"
          stroke="#253122"
          strokeWidth="12"
          initial={false}
          animate={{ pathLength: Math.max(value / 100, 0.0001) }}
          transition={needleTransition}
        />
        <motion.path
          d={ARC}
          fill="none"
          stroke="#ffdd00"
          strokeWidth="9"
          initial={false}
          animate={{ pathLength: Math.max(value / 100, 0.0001) }}
          transition={needleTransition}
        />

        {/* needle */}
        <motion.g
          initial={false}
          animate={{ rotate: -90 + value * 1.8 }}
          transition={needleTransition}
          style={{ originX: `${CX}px`, originY: `${CY}px`, transformBox: "view-box" }}
        >
          <line x1={CX} y1={CY} x2={CX} y2={CY - R + 12} stroke="#253122" strokeWidth="2.2" />
          <rect x={CX - 4.5} y={CY - R + 6} width="9" height="9" fill="#f15a30" />
        </motion.g>
        <circle cx={CX} cy={CY} r="8" fill="#253122" />
        <circle cx={CX} cy={CY} r="3" fill="#ffdd00" />
      </svg>

      <div className="mt-1 flex items-end justify-between gap-3 border-t border-rule pt-2.5">
        <div>
          <span className="font-display block text-[46px] leading-[0.85] text-ink">
            <Odometer value={value} suffix="%" />
          </span>
          <span className="mt-1 block font-mono text-[11px] uppercase tracking-[0.1em] text-graphite">Drag, click or arrow keys</span>
        </div>
        <motion.span key={confidenceLabel(value)} initial={{ opacity: 0, y: 3 }} animate={{ opacity: 1, y: 0 }} className="pb-0.5 font-mono text-[11.5px] font-semibold uppercase tracking-[0.12em] text-yolk-ink">
          {confidenceLabel(value)}
        </motion.span>
      </div>
    </div>
  );
}
