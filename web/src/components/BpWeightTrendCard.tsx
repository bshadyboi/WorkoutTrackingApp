"use client";

import { useEffect, useMemo, useState } from "react";
import { createClient } from "@/lib/supabase/client";
import { dateKey } from "@/lib/protocol";

type TrendRow = {
  date: string;
  weight: number;
  systolic: number;
};

function avgBp(sys1: number, sys2: number, dia1: number, dia2: number) {
  const sys: number[] = [];
  const dia: number[] = [];
  if (sys1 > 0 && dia1 > 0) {
    sys.push(sys1);
    dia.push(dia1);
  }
  if (sys2 > 0 && dia2 > 0) {
    sys.push(sys2);
    dia.push(dia2);
  }
  if (!sys.length) return 0;
  return Math.round(sys.reduce((a, b) => a + b, 0) / sys.length);
}

function coords(
  values: number[],
  w: number,
  h: number,
  pad: number
): string {
  const min = Math.min(...values);
  const max = Math.max(...values);
  const span = max - min || 1;
  return values
    .map((v, i) => {
      const x = pad + (i / Math.max(1, values.length - 1)) * (w - pad * 2);
      const y = pad + (1 - (v - min) / span) * (h - pad * 2);
      return `${x},${y}`;
    })
    .join(" ");
}

function DualTrendChart({ rows }: { rows: TrendRow[] }) {
  const w = 140;
  const h = 36;
  const pad = 4;

  const weightPoints = rows.filter((r) => r.weight > 0).map((r) => r.weight);
  const bpPoints = rows.filter((r) => r.systolic > 0).map((r) => r.systolic);
  const lastWeight = weightPoints[weightPoints.length - 1];
  const firstWeight = weightPoints[0];
  const lastBp = bpPoints[bpPoints.length - 1];
  const firstBp = bpPoints[0];
  const wDelta = lastWeight && firstWeight ? lastWeight - firstWeight : null;
  const bDelta = lastBp && firstBp ? lastBp - firstBp : null;

  return (
    <div className="grid grid-cols-2 gap-2.5">
      <div className="precision-card space-y-2 p-3">
        <div className="flex items-center justify-between gap-1">
          <span className="text-[11px] font-semibold text-[var(--muted)]">Weight</span>
          {wDelta !== null ? (
            <span className="font-mono text-[10.5px] font-bold text-[#6ee7b7]">
              {wDelta > 0.05 ? "+" : ""}{wDelta.toFixed(1)}
            </span>
          ) : null}
        </div>
        <p className="font-mono text-lg font-extrabold tabular-nums">
          {lastWeight ? lastWeight.toFixed(1) : "—"} <span className="text-[11px] font-semibold text-[var(--dim)]">lb</span>
        </p>
        {weightPoints.length >= 2 ? (
          <svg viewBox={`0 0 ${w} ${h}`} className="h-9 w-full" preserveAspectRatio="none" aria-hidden>
            <polyline points={coords(weightPoints, w, h, pad)} fill="none" stroke="var(--blue)" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" vectorEffect="non-scaling-stroke" />
          </svg>
        ) : <p className="text-[10px] text-[var(--dim)]">Need 2+ entries</p>}
      </div>
      <div className="precision-card space-y-2 p-3">
        <div className="flex items-center justify-between gap-1">
          <span className="text-[11px] font-semibold text-[var(--muted)]">BP (sys)</span>
          {bDelta !== null ? (
            <span className="font-mono text-[10.5px] font-bold text-[#6ee7b7]">
              {bDelta > 0 ? "+" : ""}{bDelta}
            </span>
          ) : null}
        </div>
        <p className="font-mono text-lg font-extrabold tabular-nums">
          {lastBp ? lastBp : "—"} <span className="text-[11px] font-semibold text-[var(--dim)]">mmHg</span>
        </p>
        {bpPoints.length >= 2 ? (
          <svg viewBox={`0 0 ${w} ${h}`} className="h-9 w-full" preserveAspectRatio="none" aria-hidden>
            <polyline points={coords(bpPoints, w, h, pad)} fill="none" stroke="var(--green)" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" vectorEffect="non-scaling-stroke" />
          </svg>
        ) : <p className="text-[10px] text-[var(--dim)]">Need 2+ entries</p>}
      </div>
      <p className="col-span-2 text-right font-mono text-[10px] text-[var(--dim)]">
        {rows[0]?.date.slice(5)} → {rows[rows.length - 1]?.date.slice(5)}
      </p>
    </div>
  );
}

export function BpWeightTrendCard() {
  const [rows, setRows] = useState<TrendRow[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let cancelled = false;
    void (async () => {
      const supabase = createClient();
      const {
        data: { session },
      } = await supabase.auth.getSession();
      const user = session?.user;
      if (!user || cancelled) {
        setLoading(false);
        return;
      }

      const since = new Date();
      since.setDate(since.getDate() - 30);

      const sinceKey = dateKey(since);
      const { data, error } = await supabase
        .from("daily_logs")
        .select(
          "date, morning_weight, bp1_systolic, bp1_diastolic, bp2_systolic, bp2_diastolic"
        )
        .eq("user_id", user.id)
        .gte("date", sinceKey)
        .order("date", { ascending: true });

      if (cancelled) return;
      if (error) {
        setLoading(false);
        return;
      }

      const built: TrendRow[] = (data ?? [])
        .map((r) => ({
          date: String(r.date),
          weight: Number(r.morning_weight) || 0,
          systolic: avgBp(
            Number(r.bp1_systolic) || 0,
            Number(r.bp2_systolic) || 0,
            Number(r.bp1_diastolic) || 0,
            Number(r.bp2_diastolic) || 0
          ),
        }))
        .filter((r) => r.weight > 0 || r.systolic > 0);

      setRows(built);
      setLoading(false);
    })();
    return () => {
      cancelled = true;
    };
  }, []);

  const chartable = useMemo(() => {
    const weightCount = rows.filter((r) => r.weight > 0).length;
    const bpCount = rows.filter((r) => r.systolic > 0).length;
    return weightCount >= 2 || bpCount >= 2;
  }, [rows]);

  if (loading) {
    return <div className="h-40 animate-pulse rounded-md bg-[var(--card-2)]" />;
  }

  if (!rows.length) {
    return (
      <div className="card space-y-1">
        <p className="text-sm font-semibold">Weight & BP trends</p>
        <p className="text-xs text-[var(--muted)]">
          Log morning weight and fasted BP to see trends here.
        </p>
      </div>
    );
  }

  return (
    <div className="card space-y-2">
      <div>
        <p className="text-sm font-semibold">Weight & BP trends</p>
        <p className="text-[11px] text-[var(--muted)]">Last 30 days</p>
      </div>
      {chartable ? (
        <DualTrendChart rows={rows} />
      ) : (
        <p className="text-xs text-[var(--muted)]">
          Log at least 2 days of weight or BP to see the trend line.
        </p>
      )}
    </div>
  );
}
