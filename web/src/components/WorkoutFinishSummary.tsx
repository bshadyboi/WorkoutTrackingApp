"use client";

import { motion } from "motion/react";
import type { summarizeLift } from "@/lib/workoutFinish";
import { CountUp } from "@/components/CountUp";
import { ConfettiBurst } from "@/components/ConfettiBurst";

type Lift = ReturnType<typeof summarizeLift> & { name: string };
export function WorkoutFinishSummary({ dayName, minutes, lifts, queued, onContinue }: {
  dayName: string; minutes: number; lifts: Lift[]; queued: boolean; onContinue: () => void;
}) {
  const totalSets = lifts.reduce((n, l) => n + l.sets.length, 0);
  const prCount = lifts.filter(l => l.pr).length;
  const totalVolume = Math.round(
    lifts.reduce((sum, l) => sum + l.sets.reduce((s, set) => s + (Number(set.weight) || 0) * (Number(set.reps) || 0), 0), 0),
  );

  return (
    <div className="fixed inset-0 z-[80] flex items-end justify-center bg-black/80 p-3 backdrop-blur-sm sm:items-center" role="dialog" aria-modal="true" aria-labelledby="workout-finished-title">
      <motion.div
        initial={{ opacity: 0, y: 24, scale: 0.96 }}
        animate={{ opacity: 1, y: 0, scale: 1 }}
        transition={{ type: "spring", stiffness: 380, damping: 28 }}
        className="relative max-h-[90dvh] w-full max-w-md overflow-y-auto overscroll-contain rounded-[24px] border border-[rgba(96,165,250,0.34)] bg-[rgba(12,18,30,0.96)] p-5 pb-[max(1.25rem,env(safe-area-inset-bottom))] shadow-[0_24px_60px_rgba(0,0,0,0.6),0_0_36px_rgba(59,130,246,0.18)] backdrop-blur-xl"
      >
        <div className="relative flex flex-col items-center text-center">
          <ConfettiBurst active={prCount > 0 || totalSets > 0} />
          <motion.span
            initial={{ scale: 0.4, rotate: -14 }}
            animate={{ scale: 1, rotate: 0 }}
            transition={{ type: "spring", stiffness: 460, damping: 16, delay: 0.06 }}
            className="grid h-12 w-12 place-items-center rounded-full bg-[rgba(52,211,153,0.16)] text-2xl shadow-[inset_0_0_0_1px_rgba(52,211,153,0.45)]"
            aria-hidden
          >
            {prCount > 0 ? "🏆" : "✅"}
          </motion.span>
          <p className="mt-2.5 font-mono text-[10.5px] font-bold uppercase tracking-[0.14em] text-[#6ee7b7]">
            {prCount > 0 ? `${prCount} new personal record${prCount === 1 ? "" : "s"}` : "Workout complete"}
          </p>
          <h2 id="workout-finished-title" className="mt-1 text-2xl font-extrabold tracking-tight">{dayName}</h2>
          <p role="status" className="mt-1 text-xs text-[var(--muted)]">{queued ? "Saved on this device · Waiting to sync" : "Saved to your account"}</p>
        </div>

        <div className="mt-4 grid grid-cols-3 gap-2">
          <div className="rounded-2xl border border-[rgba(147,197,253,0.14)] bg-[rgba(255,255,255,0.04)] px-2 py-2.5 text-center">
            <strong className="block font-mono text-lg font-extrabold tabular-nums">
              <CountUp value={totalVolume} />
            </strong>
            <span className="text-[10px] font-semibold uppercase tracking-[0.06em] text-[var(--muted)]">Total lb</span>
          </div>
          <div className="rounded-2xl border border-[rgba(147,197,253,0.14)] bg-[rgba(255,255,255,0.04)] px-2 py-2.5 text-center">
            <strong className="block font-mono text-lg font-extrabold tabular-nums">
              <CountUp value={totalSets} duration={550} />
            </strong>
            <span className="text-[10px] font-semibold uppercase tracking-[0.06em] text-[var(--muted)]">Sets</span>
          </div>
          <div className="rounded-2xl border border-[rgba(52,211,153,0.28)] bg-[rgba(52,211,153,0.08)] px-2 py-2.5 text-center">
            <strong className="block font-mono text-lg font-extrabold tabular-nums text-[#6ee7b7]">
              <CountUp value={prCount} duration={450} />
            </strong>
            <span className="text-[10px] font-semibold uppercase tracking-[0.06em] text-[#6ee7b7]">PRs hit</span>
          </div>
        </div>

        <p className="mt-3 text-center text-xs text-[var(--muted)]">
          {minutes} min · {lifts.length} movements{lifts.some(l => / · [LR]$/.test(l.name)) ? " (each side counted)" : ""}
        </p>
        {queued && <p className="mt-2 text-center text-xs text-[var(--muted)]">Keep this app’s data on your phone. Open the app online to upload this workout.</p>}

        <div className="mt-4 space-y-2.5">
          {lifts.length === 0 && <p className="text-sm text-[var(--muted)]">Your completed warm-up or timed sets are recorded. No working lifts to compare.</p>}
          {lifts.map(lift => (
            <section key={lift.name} className={`rounded-2xl border p-3 ${lift.pr ? "border-[rgba(52,211,153,0.38)] bg-[rgba(52,211,153,0.07)]" : "border-[var(--border)] bg-[var(--card-2)]"}`}>
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h3 className="min-w-0 break-words font-bold">{lift.name}</h3>
                <span className={`rounded-full px-2 py-0.5 font-mono text-[10px] font-bold ${lift.pr ? "bg-[rgba(52,211,153,0.2)] text-[#6ee7b7]" : lift.improved ? "bg-[rgba(59,130,246,0.18)] text-[#93c5fd]" : "bg-[var(--raised)] text-[var(--muted)]"}`}>
                  {lift.pr ? "✨ NEW PR" : lift.improved ? "↑ UP" : "LOGGED"}
                </span>
              </div>
              <p className="mt-1.5 font-mono text-xs text-[var(--muted)] tabular-nums">{lift.sets.map(s => `${s.weight} lb × ${s.reps}${s.rir != null ? ` (${s.rir === 4 ? "4+" : s.rir} RIR)` : ""}`).join(" · ")}</p>
              {lift.next.length > 0 && <details className="mt-2 text-sm"><summary className="min-h-11 cursor-pointer py-2 font-semibold text-[#60a5fa]">Next time · view set targets</summary><ul className="space-y-2.5">{lift.next.map(t => <li key={t.set}><p className="font-semibold">Set {t.set}: {t.label}</p><p className="mt-0.5 text-xs text-[var(--muted)]">{t.detail}</p></li>)}</ul></details>}
            </section>
          ))}
        </div>
        <p className="mt-4 text-xs text-[var(--muted)]">Comparisons use available recorded history. Next targets are editable suggestions; your NT plan stays the same.</p>
        <button autoFocus type="button" className="btn-accent mt-5 min-h-11 w-full" onClick={onContinue}>{queued ? "Done" : "Continue to check-in"}</button>
      </motion.div>
    </div>
  );
}
