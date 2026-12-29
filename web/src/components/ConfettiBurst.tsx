"use client";

import { motion } from "motion/react";

const SPARKS = [
  { x: -72, y: -56, c: "#34d399", r: -24 },
  { x: -48, y: -82, c: "#60a5fa", r: 18 },
  { x: -20, y: -92, c: "#93c5fd", r: -12 },
  { x: 14, y: -96, c: "#34d399", r: 30 },
  { x: 46, y: -80, c: "#3b82f6", r: -20 },
  { x: 74, y: -54, c: "#6ee7b7", r: 22 },
  { x: -84, y: -18, c: "#38bdf8", r: 40 },
  { x: 86, y: -16, c: "#fbbf24", r: -36 },
  { x: -58, y: 12, c: "#3b82f6", r: 15 },
  { x: 60, y: 16, c: "#34d399", r: -18 },
  { x: -30, y: -44, c: "#fbbf24", r: 28 },
  { x: 32, y: -42, c: "#93c5fd", r: -28 },
];

export function ConfettiBurst({ active = true }: { active?: boolean }) {
  if (!active) return null;
  return (
    <div
      className="pointer-events-none absolute left-1/2 top-1/2 z-50 h-0 w-0"
      aria-hidden
    >
      {SPARKS.map((s, i) => (
        <motion.span
          key={i}
          initial={{ x: 0, y: 0, scale: 0, opacity: 1, rotate: 0 }}
          animate={{ x: s.x, y: s.y, scale: [0, 1.15, 0.8], opacity: [1, 1, 0], rotate: s.r * 3 }}
          transition={{ duration: 0.9, ease: [0.22, 1, 0.36, 1], delay: (i % 4) * 0.03 }}
          className="absolute block h-2 w-2 rounded-[2px]"
          style={{ background: s.c }}
        />
      ))}
    </div>
  );
}
