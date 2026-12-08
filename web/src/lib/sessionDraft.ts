export type DraftSet = {
  setNumber: number;
  weight: string;
  reps: string;
  completed: boolean;
  previous?: string;
  /** Warm-up / feeder — ignored for prev working loads & progress */
  isWarmup?: boolean;
  /** Reps in reserve the lifter tapped after the set; 4 stands for "4+". */
  rir?: number;
  /** One-sided exercises: `rir` is the left arm, this the right. */
  rirR?: number;
  /** One-sided exercises: weight / reps are the left side, these the right. */
  weightR?: string;
  repsR?: string;
  previousR?: string;
};

/** Named warm-up exercises (e.g. "Hamstring Curl (Warm-up)") */
export function isWarmupExerciseName(name: string) {
  return /warm[\s-]?up/i.test(name);
}

export type SessionDraft = {
  dayId: string;
  dayName: string;
  startedAt: number;
  savedAt: number;
  setsByExercise: Record<string, DraftSet[]>;
  notes: Record<string, string>;
  /** Original exercise id → current display name (after swaps / rename) */
  nameOverrides: Record<string, string>;
  /** Per-exercise rest seconds between sets */
  restByExercise?: Record<string, number>;
  /** Movements added mid-session that aren't in the day's plan. */
  addedExercises?: AddedExercise[];
};

export type AddedExercise = {
  id: string;
  name: string;
  muscle: string;
  default_sets: number;
  has_crown_set: boolean;
  crown_rep_range: string;
  working_rep_range: string;
  sort_order: number;
  unilateral?: boolean | null;
};

function key(dayId: string, logDate?: string) {
  return logDate ? `fittrack-draft-${dayId}-${logDate}` : `fittrack-draft-${dayId}`;
}

export function loadDraft(dayId: string, logDate?: string): SessionDraft | null {
  if (typeof window === "undefined") return null;
  try {
    const raw = localStorage.getItem(key(dayId, logDate));
    if (!raw) return null;
    return JSON.parse(raw) as SessionDraft;
  } catch {
    return null;
  }
}

export function saveDraft(draft: SessionDraft, logDate?: string): boolean {
  if (typeof window === "undefined") return false;
  try {
    localStorage.setItem(
      key(draft.dayId, logDate),
      JSON.stringify({ ...draft, savedAt: Date.now() })
    );
    return true;
  } catch {
    // A workout must remain usable even if private browsing or a full device
    // temporarily makes localStorage unavailable.
    return false;
  }
}

export function clearDraft(dayId: string, logDate?: string) {
  if (typeof window === "undefined") return;
  try { localStorage.removeItem(key(dayId, logDate)); } catch { /* Storage unavailable; keep workout usable. */ }
}
