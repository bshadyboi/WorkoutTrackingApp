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
