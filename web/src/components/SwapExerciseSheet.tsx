"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { scanMachine, verdictFor, type ScanResult } from "@/lib/scanMachine";
import { getRecentExercises, type RecentExercise } from "@/lib/recentExercises";
import { restrictionFor } from "@/lib/contraindicated";
import {
  getSwapRecommendations,
  searchExerciseCatalog,
  youtubeThumb,
  type SwapRecommendation,
} from "@/lib/exerciseCatalog";
import { exercisePhoto } from "@/lib/exercisePhotos";
import { adamYuSwapNames } from "@/lib/ntModifiedBro";

/** How sure the scan was, said plainly — the photo decides, not the app. */
const CONFIDENCE = {
  high: {
    label: "Sure",
    color: "var(--green)",
    hint: "Clear match — the machine or its label gave it away.",
  },
  medium: {
    label: "Fairly sure",
    color: "var(--yellow)",
    hint: "Worth a glance at the name before you use it.",
  },
  low: {
    label: "Guessing",
    color: "var(--red)",
    hint: "This machine could be several lifts — pick the one you mean.",
  },
} as const;

function MusclePills({ muscle }: { muscle?: string }) {
  if (!muscle) return null;
  const tags = muscle
    .split(/[,/]/)
    .map((t) => t.trim())
    .filter(Boolean)
    .slice(0, 2);
  return (
    <div className="mt-1 flex flex-wrap gap-1">
      {tags.map((t) => (
        <span
          key={t}
          className="rounded-md bg-[var(--border-solid)] px-1.5 py-0.5 text-[10px] font-semibold text-[var(--muted)]"
        >
          {t}
        </span>
      ))}
    </div>
  );
}

function SwapRow({
  item,
  selected,
  onSelect,
}: {
  item: SwapRecommendation;
  selected: boolean;
  onSelect: () => void;
}) {
  const thumb = exercisePhoto(item.name) ?? youtubeThumb(item.youtubeUrl);
  return (
    <button
      type="button"
      className={`swap-option flex w-full items-center gap-3 p-2 text-left ${selected ? "selected" : ""}`}
      onClick={onSelect}
      aria-pressed={selected}
    >
      <div className="exercise-image relative h-16 w-[86px]">
        {thumb ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={thumb} alt="" className="h-full w-full object-cover" />
        ) : (
          <div className="flex h-full items-center justify-center text-lg text-[var(--muted)]">
            💪
          </div>
        )}
      </div>
      <div className="min-w-0 flex-1">
        <p className="truncate text-sm font-bold text-[var(--text)]">
          {item.name}
        </p>
        <MusclePills muscle={item.muscle} />
        {item.source && <p className="mt-1 text-[10px] text-[var(--muted)]">{item.source === "blueprint" ? "Adam Yu · Blueprint" : "NT program option"}</p>}
      </div>
      <span
        className={`ml-auto grid h-7 w-7 place-content-center rounded-full border ${selected ? "border-[var(--blue)] bg-[var(--blue)] text-[var(--on-blue)]" : "border-[var(--dim)]"}`}
        aria-hidden
      >
        {selected ? "✓" : ""}
      </span>
    </button>
  );
}

export function SwapExerciseSheet({
  currentName,
  muscle,
  dayName = "",
  onClose,
  onSwapHere,
  onSwapAll,
}: {
  currentName: string;
  muscle: string;
  dayName?: string;
  onClose: () => void;
  onSwapHere: (name: string) => void;
  onSwapAll: (name: string) => void | Promise<void>;
}) {
  const [query, setQuery] = useState("");
  const [selected, setSelected] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [scope, setScope] = useState<"session" | "workout">("session");
  const photoRef = useRef<HTMLInputElement>(null);
  const [scanning, setScanning] = useState(false);
  const [scan, setScan] = useState<ScanResult | null>(null);
  const [scanError, setScanError] = useState("");
  /** Movements this lifter has logged before, catalogued or not. */
  const [mine, setMine] = useState<RecentExercise[]>([]);

  const [historyLoading, setHistoryLoading] = useState(true);
  const [historyError, setHistoryError] = useState("");
  const [historyAttempt, setHistoryAttempt] = useState(0);
  const [visibleRecent, setVisibleRecent] = useState(8);

  useEffect(() => {
    let cancelled = false;
    setHistoryLoading(true);
    setHistoryError("");
    void getRecentExercises().then((list) => {
      if (!cancelled) setMine(list);
    }).catch((error: unknown) => {
      if (!cancelled) setHistoryError(error instanceof Error ? error.message : "Could not load recent exercises.");
    }).finally(() => {
      if (!cancelled) setHistoryLoading(false);
    });
    return () => {
      cancelled = true;
    };
  }, [historyAttempt]);

  async function runScan(file: File) {
    setScanning(true);
    setScanError("");
    setScan(null);
    try {
      setScan(await scanMachine(file));
    } catch (err) {
      setScanError(err instanceof Error ? err.message : "Scan failed");
    } finally {
      setScanning(false);
    }
  }

  const library = useMemo(
    () => getSwapRecommendations(currentName, muscle, dayName),
    [currentName, muscle, dayName],
  );

  const searchHits = useMemo(
    () => searchExerciseCatalog(query, currentName),
    [query, currentName],
  );

  const searching = query.trim().length >= 2;

  const myMatches = useMemo(() => {
    const current = currentName.trim().toLowerCase();
    const q = query.trim().toLowerCase();
    return mine
      .filter((m) => m.name.toLowerCase() !== current)
      .filter((m) => (q ? m.name.toLowerCase().includes(q) : true));
  }, [mine, currentName, query, searching]);
  const recommendations = library.filter((s) => s.recommended);
  const blueprint = adamYuSwapNames(currentName, dayName);
  const preferred = recommendations.filter(s => s.source);
  const blocked = blueprint?.filter(name => restrictionFor(name)) ?? [];
  const similar = library.filter((s) => s.similar && !s.recommended);
  const list = searching ? searchHits : null;

  const customName = query.trim().replace(/\s+/g, " ");
  const exactMatch = [currentName, ...mine.map(m => m.name), ...searchHits.map(m => m.name)]
    .some(name => name.trim().toLowerCase() === customName.toLowerCase());
  const canCreate = customName.length >= 2 && customName.length <= 100 && !exactMatch;
  const chosen = selected;

  return (
    <div
      className="swap-overlay"
      role="dialog"
      aria-modal="true"
      aria-labelledby="swap-title"
    >
      <div className="swap-dialog">
        <div
          className="swap-header flex items-center gap-3 border-b border-[var(--border)] px-4 pb-3"
          style={{ paddingTop: "max(12px, env(safe-area-inset-top, 0px))" }}
        >
          <button
            type="button"
            className="flex h-10 w-10 items-center justify-center rounded-full bg-[var(--raised)] text-lg text-[var(--muted)]"
            onClick={onClose}
            aria-label="Back"
          >
            ←
          </button>
          <div>
            <h1 id="swap-title" className="text-lg font-bold">
              Swap exercise
            </h1>
            <p className="text-xs text-[var(--muted)]">
              Replacing {currentName}
            </p>
          </div>
        </div>

        <div className="swap-search border-b border-[var(--border)] px-4 py-3">
          <p className="mb-2 truncate text-[11px] text-[var(--muted)]">
            Keep the workout. Change one movement.
          </p>
          <div className="flex items-center gap-2">
            <input
              className="field min-w-0 flex-1 !py-2.5"
              placeholder="Search exercises or equipment"
              value={query}
              autoCapitalize="words"
              autoCorrect="off"
              autoComplete="off"
              spellCheck={false}
              onChange={(e) => { setQuery(e.target.value); setSelected(null); setVisibleRecent(8); }}
              maxLength={100}
            />
            <button
              type="button"
              className="shrink-0 rounded-md bg-[var(--raised)] px-3 py-2.5 text-[12.5px] font-bold text-[var(--blue)] disabled:opacity-50"
              disabled={scanning}
              onClick={() => photoRef.current?.click()}
            >
              {scanning ? "Reading…" : "Scan machine"}
            </button>
          </div>
          <input
            ref={photoRef}
            type="file"
            accept="image/*"
            capture="environment"
            className="hidden"
            onChange={(e) => {
              const file = e.target.files?.[0];
              e.target.value = "";
              if (file) void runScan(file);
            }}
          />
          {scanError ? (
            <p className="mt-2 text-[12px] text-[var(--red)]">{scanError}</p>
          ) : null}
        </div>

        <div className="min-h-0 flex-1 overflow-y-auto px-3 pb-4 pt-3">
          {canCreate && <section className="mb-4 rounded-md border border-[var(--blue)]/40 bg-[var(--blue)]/10 p-3">
            <button type="button" className="min-h-11 w-full break-words text-left text-sm font-bold text-[var(--blue)]" aria-pressed={chosen === customName} onClick={() => setSelected(customName)}>
              {chosen === customName ? "✓ Selected" : "+ Use custom exercise"}: {customName}
            </button>
            <p className="mt-1 text-xs text-[var(--muted)]">No separate form needed. Choose where to apply it below. It appears in Recently used after you finish a workout with it logged.</p>
            {restrictionFor(customName) && <p className="mt-2 text-xs text-[var(--yellow)]">{restrictionFor(customName)}</p>}
          </section>}
          {!searching && blueprint !== undefined && <section className="mb-4">
            <p className="px-2 pb-1 text-[11px] font-bold uppercase tracking-wide text-[var(--muted)]">Adam Yu · Recommended swaps</p>
            {preferred.map(item => <SwapRow key={item.name} item={item} selected={chosen === item.name} onSelect={() => setSelected(item.name)} />)}
            {!blueprint.length && <p className="px-2 py-2 text-xs text-[var(--muted)]">Adam Yu lists no substitute for this movement. Other options are below if you need to swap or skip it.</p>}
            {blocked.length > 0 && <p className="px-2 py-2 text-xs text-[var(--yellow)]">Blueprint alternatives excluded by current shoulder restrictions: {blocked.join(", ")}.</p>}
          </section>}
          {historyLoading && <p role="status" className="px-2 py-3 text-sm text-[var(--muted)]">Loading your recent exercises…</p>}
          {historyError && <div role="status" className="px-2 py-3 text-sm text-[var(--muted)]">{historyError} <button type="button" className="min-h-11 px-2 font-bold text-[var(--blue)]" onClick={() => setHistoryAttempt(n => n + 1)}>Retry</button></div>}
          {!historyLoading && !historyError && !myMatches.length && <p className="px-2 py-3 text-sm text-[var(--muted)]">{query.trim() ? "No recent exercises match this search." : "No other exercises in your completed workout history yet."}</p>}
          {myMatches.length ? (
            <section className="mb-4">
              <p className="px-2 pb-1 text-[11px] font-bold uppercase tracking-wide text-[var(--muted)]">
                Recently used · newest first
              </p>
              {myMatches.slice(0, visibleRecent).map((m) => {
                const banned = restrictionFor(m.name);
                const photo = exercisePhoto(m.name);
                return (
                  <button
                    type="button"
                    key={m.name}
                    className={`swap-option flex w-full items-center gap-3 p-2 text-left ${chosen === m.name ? "selected" : ""}`}
                    onClick={() => setSelected(m.name)}
                    aria-pressed={chosen === m.name}
                  >
                    <div className="exercise-image relative h-16 w-[86px] shrink-0">
                      {photo ? (
                        // eslint-disable-next-line @next/next/no-img-element
                        <img
                          src={photo}
                          alt=""
                          className="h-full w-full object-cover"
                        />
                      ) : (
                        <div
                          className="grid h-full place-content-center bg-[var(--raised)] text-xl"
                          aria-hidden
                        >
                          💪
                        </div>
                      )}
                    </div>
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-sm font-bold text-[var(--text)]">
                        {m.name}
                      </p>
                      <p className="text-[11px] text-[var(--muted)]">
                        {new Date(m.lastAt).toLocaleDateString(undefined, { month: "short", day: "numeric", year: "numeric" })} · {m.dayName}
                      </p>
                      {m.lastSets.length > 0 && <p className="mt-1 text-[11px] text-[var(--muted)]">Last set: {m.lastSets.map(s => `${s.side ? s.side + " " : ""}${s.weight} lb × ${s.reps}`).join(" · ")}</p>}
                      {banned && <p className="text-[11px] text-[var(--yellow)]">{banned}</p>}
                    </div>
                    <span
                      className={`grid h-7 w-7 place-content-center rounded-full border ${chosen === m.name ? "border-[var(--blue)] bg-[var(--blue)] text-[var(--on-blue)]" : "border-[var(--dim)]"}`}
                      aria-hidden
                    >
                      {chosen === m.name ? "✓" : ""}
                    </span>
                  </button>
                );
              })}
              {myMatches.length > visibleRecent && <button type="button" className="min-h-11 w-full px-2 py-3 text-sm font-bold text-[var(--blue)]" onClick={() => setVisibleRecent(n => n + 8)}>Show more recent exercises</button>}
            </section>
          ) : null}

          {scan ? (
            <section className="mb-4 rounded-md border border-[var(--border-solid)] bg-[var(--card)] p-3">
              <div className="flex items-start justify-between gap-3">
                <div className="min-w-0">
                  <div className="flex items-center gap-2">
                    <p className="text-[11px] font-bold uppercase tracking-wide text-[var(--muted)]">
                      From your photo
                    </p>
                    {scan.guesses.length ? (
                      <span
                        className="rounded-[3px] px-1.5 py-0.5 text-[10px] font-extrabold uppercase tracking-wide"
                        style={{
                          color: CONFIDENCE[scan.confidence].color,
                          background: `color-mix(in srgb, ${CONFIDENCE[scan.confidence].color} 16%, transparent)`,
                        }}
                      >
                        {CONFIDENCE[scan.confidence].label}
                      </span>
                    ) : null}
                  </div>
                  <p className="mt-0.5 text-[13.5px] font-semibold">
                    {scan.equipment}
                  </p>
                  {scan.label_text ? (
                    <p className="mt-0.5 text-[11.5px] text-[var(--muted)]">
                      Reads “{scan.label_text}”
                    </p>
                  ) : null}
                </div>
                <button
                  type="button"
                  className="shrink-0 text-[12px] font-bold text-[var(--muted)]"
                  onClick={() => setScan(null)}
                >
                  Clear
                </button>
              </div>

              {scan.guesses.length === 0 ? (
                <p className="mt-2 text-[12.5px] text-[var(--muted)]">
                  No gym machine in that shot — try again with the whole station
                  in frame.
                </p>
              ) : (
                <div className="mt-2.5 space-y-1.5">
                  {scan.guesses.map((g) => {
                    const verdict = verdictFor(g.name, currentName, muscle);
                    const color =
                      verdict.tone === "avoid"
                        ? "var(--red)"
                        : verdict.tone === "warn"
                          ? "var(--yellow)"
                          : "var(--green)";
                    return (
                      <div
                        key={g.name}
                        className={`rounded-md bg-[var(--surface)] p-2.5 ${
                          chosen === g.name ? "ring-1 ring-[var(--blue)]" : ""
                        }`}
                      >
                        <button
                          type="button"
                          className="w-full text-left"
                          onClick={() => setSelected(g.name)}
                        >
                          <p className="text-[14px] font-bold">{g.name}</p>
                          <p
                            className="mt-0.5 text-[12px] font-semibold"
                            style={{ color }}
                          >
                            {verdict.line}
                          </p>
                          <p className="mt-0.5 text-[11.5px] text-[var(--muted)]">
                            {g.why}
                          </p>
                        </button>
                        {verdict.tone === "avoid" ? null : (
                          <button
                            type="button"
                            className="mt-2 w-full rounded-[4px] bg-[var(--raised)] py-2 text-[12.5px] font-bold text-[var(--text)]"
                            onClick={() => setSelected(g.name)}
                          >
                            Select replacement
                          </button>
                        )}
                      </div>
                    );
                  })}
                </div>
              )}

              {scan.setup_tip ? (
                <p className="mt-2.5 text-[12px] text-[var(--muted)]">
                  {scan.setup_tip}
                </p>
              ) : null}
              {scan.guesses.length ? (
                <p className="mt-1.5 text-[11.5px] text-[var(--dim)]">
                  {CONFIDENCE[scan.confidence].hint}
                </p>
              ) : null}
            </section>
          ) : null}
          {searching ? (
            <section className="mb-4">
              <p className="px-2 pb-1 text-[11px] font-bold uppercase tracking-wide text-[var(--muted)]">
                Search results
              </p>
              {list && list.length === 0 ? (
                <p className="px-2 py-6 text-sm text-[var(--muted)]">
                  No catalog matches. Use your custom exercise above, or try another name.
                </p>
              ) : (
                list?.map((item) => (
                  <SwapRow
                    key={item.name}
                    item={item}
                    selected={chosen === item.name}
                    onSelect={() => setSelected(item.name)}
                  />
                ))
              )}
            </section>
          ) : (
            <>
              {blueprint === undefined && <section className="mb-4">
                <p className="px-2 pb-1 text-[11px] font-bold uppercase tracking-wide text-[var(--muted)]">
                  Recommendations
                </p>
                {recommendations.length === 0 ? (
                  <p className="px-2 py-3 text-sm text-[var(--muted)]">
                    No curated swaps yet — check Similar below or search.
                  </p>
                ) : (
                  recommendations.map((item) => (
                    <SwapRow
                      key={item.name}
                      item={item}
                      selected={chosen === item.name}
                      onSelect={() => setSelected(item.name)}
                    />
                  ))
                )}
              </section>}
              <section className="mb-4">
                <p className="px-2 pb-1 text-[11px] font-bold uppercase tracking-wide text-[var(--muted)]">
                  Similar exercises
                </p>
                {similar.length === 0 ? (
                  <p className="px-2 py-3 text-sm text-[var(--muted)]">
                    Nothing else in this muscle family.
                  </p>
                ) : (
                  similar.map((item) => (
                    <SwapRow
                      key={item.name}
                      item={item}
                      selected={chosen === item.name}
                      onSelect={() => setSelected(item.name)}
                    />
                  ))
                )}
              </section>
            </>
          )}
        </div>

        <div className="swap-footer">
          <p className="eyebrow mb-1">Apply to</p>
          <div className="mb-3 grid grid-cols-2 gap-1">
            <label>
              <input
                type="radio"
                name="swap-scope"
                checked={scope === "session"}
                onChange={() => setScope("session")}
              />
              <span>
                <strong className="block">This session only</strong>
                <small className="swap-scope-detail text-[var(--muted)]">
                  Use it just for today.
                </small>
              </span>
            </label>
            <label>
              <input
                type="radio"
                name="swap-scope"
                checked={scope === "workout"}
                onChange={() => setScope("workout")}
              />
              <span>
                <strong className="block">Keep in this workout</strong>
                <small className="swap-scope-detail text-[var(--muted)]">
                  Use it next time too.
                </small>
              </span>
            </label>
          </div>
          <button
            type="button"
            disabled={!chosen || busy}
            className="btn-accent w-full disabled:opacity-40"
            onClick={() => {
              if (!chosen) return;
              if (scope === "session") {
                onSwapHere(chosen);
                return;
              }
              setBusy(true);
              void Promise.resolve(onSwapAll(chosen)).finally(() =>
                setBusy(false),
              );
            }}
          >
            {busy
              ? "Saving…"
              : chosen
                ? `Replace with ${chosen}`
                : "Choose a replacement"}
          </button>
        </div>
      </div>
    </div>
  );
}

