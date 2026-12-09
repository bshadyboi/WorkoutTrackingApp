import { createClient } from "@/lib/supabase/client";
import { clearDraft, loadDraft, type SessionDraft } from "@/lib/sessionDraft";

/** A normal workout is saved with exactly the draft's original start timestamp.
 * Only clear an old draft when the authenticated history confirms the same
 * session, including all its completed sets. Never infer completion from date
 * or workout name alone. Backfills have synthetic timestamps; leave those alone.
 */
export async function verifiedDraft(dayId: string, logDate?: string): Promise<SessionDraft | null> {
  const draft = loadDraft(dayId, logDate);
  if (!draft || logDate || !Number.isFinite(draft.startedAt)) return draft;
  const completed = Object.values(draft.setsByExercise ?? {}).flat().filter(s => s.completed).length;
  if (!completed) return draft;
  try {
    const db = createClient();
    const { data: { user } } = await db.auth.getUser();
    if (!user) return draft;
    const { data, error } = await db.from("workout_sessions")
      .select("id,set_logs(is_completed)")
      .eq("user_id", user.id).eq("day_name", draft.dayName)
      .eq("started_at", new Date(draft.startedAt).toISOString())
      .not("ended_at", "is", null);
    if (error) return draft;
    const saved = (data ?? []).some(session => (session.set_logs ?? []).filter(s => s.is_completed !== false).length >= completed);
    // Another tab may have saved a newer draft while the request was in flight.
    const current = loadDraft(dayId, logDate);
    if (!current) return null;
    if (current.startedAt !== draft.startedAt || current.savedAt !== draft.savedAt) return current;
    if (saved) {
      clearDraft(dayId, logDate);
      return null;
    }
    return current;
  } catch {
    // Offline, storage trouble or API error: preserve the draft.
    return loadDraft(dayId, logDate) ?? draft;
  }
}

export type ResumeDraft = SessionDraft & { logDate?: string };

/** Dashboard must use the same completion check as the workout logger. */
export async function latestVerifiedDraft(ownedDayIds: readonly string[]): Promise<ResumeDraft | null> {
  if (typeof window === "undefined") return null;
  const owned = new Set(ownedDayIds);
  const candidates: { dayId: string; logDate?: string; savedAt: number }[] = [];
  try {
    // Snapshot keys first: verifying a completed draft can remove it.
    const keys = Array.from({length: localStorage.length}, (_, i) => localStorage.key(i));
    for (const key of keys) {
      if (!key?.startsWith("fittrack-draft-")) continue;
      try {
        const draft = JSON.parse(localStorage.getItem(key) ?? "null") as SessionDraft | null;
        if (!draft || !owned.has(draft.dayId) || !draft.setsByExercise || !Number.isFinite(draft.savedAt)) continue;
        const logDate = key.match(/-(\d{4}-\d{2}-\d{2})$/)?.[1];
        const expected = `fittrack-draft-${draft.dayId}${logDate ? "-" + logDate : ""}`;
        if (key !== expected) continue;
        candidates.push({dayId: draft.dayId, logDate, savedAt: draft.savedAt});
      } catch { /* Ignore malformed local entries, never delete them. */ }
    }
  } catch { return null; }
  const checked = await Promise.all(candidates.map(async candidate => {
    const draft = await verifiedDraft(candidate.dayId, candidate.logDate);
    return draft ? {...draft, logDate: candidate.logDate} : null;
  }));
  return checked.filter((draft): draft is NonNullable<typeof draft> => draft !== null)
    .sort((a,b) => b.savedAt - a.savedAt)[0] ?? null;
}
