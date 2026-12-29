"use client";

import { motion } from "motion/react";
import { formatRestClock } from "@/lib/restPrefs";

export function FloatingRestBar({
  label,
  secondsLeft,
  totalSeconds,
  onAdjust,
  onSkip,
}: {
  label: string;
  secondsLeft: number;
  totalSeconds: number;
  onAdjust: (delta: number) => void;
  onSkip: () => void;
}) {
  if (secondsLeft <= 0) return null;
  const pct = totalSeconds > 0 ? Math.max(0, Math.min(100, Math.round((secondsLeft / totalSeconds) * 100))) : 0;

  return (
    <motion.div
      initial={{ opacity: 0, y: 18, scale: 0.98 }}
      animate={{ opacity: 1, y: 0, scale: 1 }}
      transition={{ type: "spring", stiffness: 420, damping: 32 }}
      className="rest-dock-float fixed inset-x-3 z-[45] mx-auto max-w-lg px-4 py-3 backdrop-blur-xl"
      style={{ bottom: "max(12px, env(safe-area-inset-bottom, 0px))" }}
      role="status"
      aria-live="polite"
    >
      <div className="flex items-center gap-3">
        <div className="min-w-0 flex-1 space-y-1">
          <div className="flex items-center justify-between gap-2">
            <span className="font-mono text-[10px] font-bold uppercase tracking-[0.1em] text-[#60a5fa]">
              Rest timer
            </span>
            <span className="font-mono text-[15px] font-bold tabular-nums text-[var(--text)]">
              {formatRestClock(secondsLeft)}
            </span>
          </div>
          <div className="h-[3px] w-full overflow-hidden rounded-full bg-[var(--raised)]">
            <div
              className="h-full rounded-full bg-[var(--blue)] transition-[width] duration-200"
              style={{ width: `${pct}%` }}
            />
          </div>
          <p className="truncate text-[11px] text-[var(--muted)]">{label}</p>
        </div>
        <div className="flex shrink-0 items-center gap-1">
          <button
            type="button"
            onClick={() => onAdjust(-15)}
            className="rounded-lg bg-[var(--raised)] px-2.5 py-1.5 text-[11.5px] font-bold text-[var(--muted)] active:scale-[0.98] hover:text-[var(--text)]"
          >
            −15
          </button>
          <button
            type="button"
            onClick={() => onAdjust(15)}
            className="rounded-lg bg-[var(--raised)] px-2.5 py-1.5 text-[11.5px] font-bold text-[var(--muted)] active:scale-[0.98] hover:text-[var(--text)]"
          >
            +15
          </button>
          <button
            type="button"
            onClick={onSkip}
            className="rounded-lg bg-[var(--blue-dim)] px-2.5 py-1.5 text-[11.5px] font-bold text-[#93c5fd] active:scale-[0.98]"
          >
            Skip
          </button>
        </div>
      </div>
    </motion.div>
  );
}
