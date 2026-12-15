"use client";

import { motion, useReducedMotion } from "framer-motion";
import { useRef, useState, type KeyboardEvent, type PointerEvent } from "react";
import { playTick } from "./sound";
import { cn, confidenceLabel, Odometer } from "./ui";

const W = 340;
const H = 196;
const CX = W / 2;
const CY = 176;
const R = 140;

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
            <circle cx="1.5" cy="1.5" r="0.9" fill="#1b2a4e" opacity="0.28" />
          </pattern>
          <clipPath id="dial-wedge">
            <path d={`M ${CX} ${CY} L ${CX - R + 18} ${CY} A ${R - 18} ${R - 18} 0 0 1 ${CX + R - 18} ${CY} Z`} />
          </clipPath>
        </defs>
        <rect x="0" y="0" width={W} height={H} fill="url(#dial-dots)" clipPath="url(#dial-wedge)" opacity="0.6" />

        {/* ticks */}
        {ticks.map((t) => {
          const major = t % 25 === 0;
          const a = polar(t, R + 4);
          const b = polar(t, R + (major ? 16 : 10));
          return <line key={t} x1={a.x} y1={a.y} x2={b.x} y2={b.y} stroke="#1b2a4e" strokeWidth={major ? 1.4 : 0.8} opacity={major ? 0.85 : 0.4} />;
        })}
        {[0, 25, 50, 75, 100].map((t) => {
          const p = polar(t, R + 28);
          return (
            <text key={t} x={p.x} y={p.y + 4} textAnchor="middle" className="fill-graphite font-mono" fontSize="10">
              {t}
            </text>
          );
        })}

        {/* track + value arc */}
        <path d={ARC} fill="none" stroke="#1b2a4e" strokeOpacity="0.16" strokeWidth="10" />
        <motion.path
          d={ARC}
          fill="none"
          stroke="#b8860b"
          strokeWidth="10"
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
          <line x1={CX} y1={CY} x2={CX} y2={CY - R + 14} stroke="#1b2a4e" strokeWidth="2.2" />
          <rect x={CX - 5} y={CY - R + 8} width="10" height="10" fill="#9a2a2a" />
        </motion.g>
        <circle cx={CX} cy={CY} r="9" fill="#1b2a4e" />
        <circle cx={CX} cy={CY} r="3" fill="#f4eee0" />
      </svg>

      <div className="pointer-events-none absolute inset-x-0 bottom-9 flex flex-col items-center">
        <span className="font-display text-[64px] leading-none text-ink">
          <Odometer value={value} suffix="%" />
        </span>
      </div>
      <div className="mt-1 flex items-center justify-between font-mono text-[11px] uppercase tracking-[0.14em]">
        <span className="text-graphite">Drag, click or use arrow keys</span>
        <motion.span key={confidenceLabel(value)} initial={{ opacity: 0, y: 3 }} animate={{ opacity: 1, y: 0 }} className="font-semibold text-gold">
          {confidenceLabel(value)}
        </motion.span>
      </div>
    </div>
  );
}
