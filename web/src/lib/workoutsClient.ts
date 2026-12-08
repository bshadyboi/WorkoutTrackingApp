import { createClient } from "@/lib/supabase/client";
import type { WorkoutTemplate } from "@/lib/workouts";
import {
  DEFAULT_PROGRAM_ID,
  getProgram,
  isProgramId,
  type ProgramId,
} from "@/lib/programs";
import { parseSlots, type ScheduleSlots } from "@/lib/schedule";
import { NT_BRO_RENAMES } from "@/lib/ntModifiedBro";

const FLAG = "fittrack-lib-synced-v18b-derrick-dedupe";

async function upsertTemplateDay(
  userId: string,
  template: WorkoutTemplate,
  sortOrder: number
) {
  const supabase = createClient();
  const { data: existingRows, error: existingError } = await supabase
    .from("workout_days")
    .select("id")
    .eq("user_id", userId)
    .eq("name", template.name)
    .order("sort_order");

  if (existingError) throw existingError;
  const rows = existingRows ?? [];
  let dayId = rows[0]?.id as string | undefined;

  // Existing days may contain saved substitutions or in-progress drafts.
  // Never replace their exercise IDs or delete their templates when switching.
  if (dayId) {
    await updateNtBroDayNames(dayId, template.name);
    return dayId;
  }

  const { data: inserted, error: insertError } = await supabase
    .from("workout_days")
    .insert({
      user_id: userId,
      name: template.name,
      subtitle: template.subtitle,
      sort_order: sortOrder,
    })
    .select("id")
    .single();
  dayId = inserted?.id;

  if (insertError || !dayId) throw new Error(insertError?.message ?? "Could not create workout day");

  const { error: exerciseError } = await supabase.from("workout_exercises").insert(
    template.exercises.map((ex, i) => ({
      workout_day_id: dayId!,
      name: ex.name,
      muscle: ex.muscle,
      default_sets: ex.defaultSets,
      has_crown_set: ex.hasCrownSet,
      crown_rep_range: ex.crownRepRange,
      working_rep_range: ex.workingRepRange,
      sort_order: i,
    }))
  );
  if (exerciseError) {
    // Only roll back the empty, newly created template; never existing data.
    await supabase.from("workout_days").delete().eq("id", dayId).eq("user_id", userId);
    throw new Error(exerciseError.message);
  }
  return dayId;
}

/** Update only original NT Bro template names, leaving existing swaps and history intact. */
async function updateNtBroDayNames(dayId: string, dayName: string) {
  const renames = NT_BRO_RENAMES[dayName];
  if (!renames) return;
  const supabase = createClient();
  for (const [from, to] of Object.entries(renames)) {
    const changes = from.includes("Mid-Chest Cable Fly") ? { name: to, unilateral: false } : { name: to };
    const { error } = await supabase.from("workout_exercises").update(changes).eq("workout_day_id", dayId).eq("name", from);
    if (error) throw new Error(error.message);
  }
}

async function syncNtBroNames() {
  const supabase = createClient();
  const { data: auth } = await supabase.auth.getUser();
  if (!auth.user) return;
  const key = `ft-nt-bro-blueprint-v2:${auth.user.id}`;
  if (localStorage.getItem(key) === "1") return;
  const { data: days, error } = await supabase.from("workout_days").select("id,name")
    .eq("user_id", auth.user.id).in("name", Object.keys(NT_BRO_RENAMES));
  if (error) return;
  try {
    for (const day of days ?? []) await updateNtBroDayNames(day.id, day.name);
    localStorage.setItem(key, "1");
    sessionStorage.removeItem("ft-tab:train");
    sessionStorage.removeItem("ft-tab:dashboard");
  } catch (cause) {
    console.error("Could not update NT Bro template names", cause);
  }
}

async function applyWeeklySlots(
  userId: string,
  programId: ProgramId,
  days: { id: string; name: string }[],
  clearOverrides: boolean
) {
  const supabase = createClient();
  const program = getProgram(programId);
  const slots: ScheduleSlots = program.seedSlots(days);
  const { data: sched } = await supabase
    .from("training_schedules")
    .select("date_overrides")
    .eq("user_id", userId)
    .maybeSingle();

  const { error: scheduleError } = await supabase.from("training_schedules").upsert({
    user_id: userId,
    day_ids: slots,
    date_overrides: clearOverrides ? {} : (sched?.date_overrides ?? {}),
    updated_at: new Date().toISOString(),
    updated_by: userId,
  });
  if (scheduleError) throw new Error(scheduleError.message);
}

async function setActiveProgram(userId: string, programId: ProgramId) {
  const supabase = createClient();
  const { error } = await supabase
    .from("profiles")
    .update({ active_program: programId })
    .eq("id", userId);

  // Column may not exist yet — ignore so apply still works
  if (error) {
    throw new Error(error.message);
  }
}

export async function getActiveProgramId(): Promise<ProgramId> {
  const supabase = createClient();
  const {
    data: { session },
  } = await supabase.auth.getSession();
  const user = session?.user;
  if (!user) return DEFAULT_PROGRAM_ID;

  const { data } = await supabase
    .from("profiles")
    .select("active_program")
    .eq("id", user.id)
    .maybeSingle();

  return isProgramId(data?.active_program)
    ? data.active_program
    : DEFAULT_PROGRAM_ID;
}

/**
 * Switch training program.
 * Templates are always retained; replace=true only clears calendar overrides.
 */
export async function applyProgram(
  programId: ProgramId,
  opts: { replace?: boolean } = {}
): Promise<{ ok: true } | { ok: false; error: string }> {
  const replace = opts.replace === true;
  const supabase = createClient();
  const {
    data: { session },
  } = await supabase.auth.getSession();
  const user = session?.user;
  if (!user) return { ok: false, error: "Sign in required" };

  const program = getProgram(programId);

  try {
    // All program changes retain existing templates, customizations and logs.
    const dayIds: { id: string; name: string }[] = [];
    for (const [i, template] of program.workouts.entries()) {
      const id = await upsertTemplateDay(user.id, template, i);
      if (id) dayIds.push({ id, name: template.name });
    }

    // Re-fetch all days so seedSlots can resolve IDs
    const { data: allDays, error: allDaysError } = await supabase
      .from("workout_days")
      .select("id, name")
      .eq("user_id", user.id);
    if (allDaysError) throw new Error(allDaysError.message);
    const days = (allDays ?? []).map((d) => ({ id: d.id, name: d.name }));

    await applyWeeklySlots(user.id, programId, days, replace);
    await setActiveProgram(user.id, programId);

    try {
      sessionStorage.removeItem("ft-tab:train");
      sessionStorage.removeItem("ft-tab:dashboard");
      localStorage.setItem(FLAG, "1");
      localStorage.setItem("fittrack-active-program", programId);
    } catch {
      /* ignore */
    }

    return { ok: true };
  } catch (e) {
    return {
      ok: false,
      error: e instanceof Error ? e.message : "Could not switch program",
    };
  }
}

/** Targeted NT plan edit: preserve exercise IDs, swaps, and completed history. */
async function updateNTTwoSetPlan() {
  const supabase = createClient();
  const { data: auth } = await supabase.auth.getUser();
  if (!auth.user) return;
  const key = `ft-nt-two-sets-v1:${auth.user.id}`;
  if (localStorage.getItem(key) === "1") return;
  const { data: days, error } = await supabase.from("workout_days").select("id, name")
    .eq("user_id", auth.user.id).like("name", "NT %");
  if (error || !days?.length) return;
  for (const day of days.filter(d => !d.name.startsWith("NT Bro · "))) {
    const { data: exercises, error: readError } = await supabase.from("workout_exercises")
      .select("id, name, muscle, working_rep_range").eq("workout_day_id", day.id);
    if (readError) return;
    for (const ex of exercises ?? []) {
      if (/hanging leg raises?/i.test(ex.name)) {
        const { error } = await supabase.from("workout_exercises").delete().eq("id", ex.id).eq("workout_day_id", day.id);
        if (error) return;
      } else if (ex.muscle !== "Cardio" && !/warm[\s-]?up|stairmaster/i.test(ex.name)) {
        const range = (ex.working_rep_range ?? "").replace(/^\s*\d+\s*[×x]\s*/, "");
        const { error } = await supabase.from("workout_exercises").update({ default_sets: 2,
          working_rep_range: range ? `2×${range}` : "", has_crown_set: false, crown_rep_range: "" })
          .eq("id", ex.id).eq("workout_day_id", day.id);
        if (error) return;
      }
    }
  }
  localStorage.setItem(key, "1");
  sessionStorage.removeItem("ft-tab:train");
  sessionStorage.removeItem("ft-tab:dashboard");
}

/**
 * One-time sync: ensure current (or default) program templates exist.
 * Does not wipe other programs unless never synced.
 */
export async function syncWorkoutLibraryOnce() {
  if (typeof window === "undefined") return;

  await syncNtBroNames();
  await updateNTTwoSetPlan();
  // Respect account-selected programs on every device. Never auto-switch to
  // Derrick or rewrite existing exercise templates on first visit.
  const active = await getActiveProgramId();
  if (active === "nt-coaching" || active === "nt-modified-bro") return;

  if (localStorage.getItem(FLAG) === "1") return;

  const supabase = createClient();
  const {
    data: { session },
  } = await supabase.auth.getSession();
  const user = session?.user;
  if (!user) return;

  const programId = await getActiveProgramId();
  // Soft sync — upsert active program days + slots, keep other days
  const res = await applyProgram(programId, { replace: false });
  if (res.ok) {
    localStorage.setItem(FLAG, "1");
  }
}

/** Force re-sync of the active program (no full replace). */
export async function forceSyncWorkoutLibrary() {
  if (typeof window === "undefined") return;
  localStorage.removeItem(FLAG);
  await syncWorkoutLibraryOnce();
}

/** Log a Rest day. */
export async function markRestDayComplete(): Promise<
  { ok: true } | { ok: false; error: string }
> {
  const supabase = createClient();
  const {
    data: { session },
  } = await supabase.auth.getSession();
  const user = session?.user;
  if (!user) return { ok: false, error: "Sign in required" };

  const now = new Date().toISOString();
  const { error } = await supabase.from("workout_sessions").insert({
    user_id: user.id,
    day_name: "Rest",
    started_at: now,
    ended_at: now,
    duration_seconds: 0,
    notes: "Scheduled rest day",
  });

  if (error) return { ok: false, error: error.message };

  try {
    sessionStorage.removeItem("ft-tab:train");
    sessionStorage.removeItem("ft-tab:dashboard");
  } catch {
    /* ignore */
  }
  return { ok: true };
}

/** Read weekly slots for UI (client). */
export async function loadScheduleSlots(): Promise<ScheduleSlots | null> {
  const supabase = createClient();
  const {
    data: { session },
  } = await supabase.auth.getSession();
  const user = session?.user;
  if (!user) return null;

  const { data } = await supabase
    .from("training_schedules")
    .select("day_ids")
    .eq("user_id", user.id)
    .maybeSingle();

  return data?.day_ids ? parseSlots(data.day_ids) : null;
}

/** Toggle Elevate Week A vs Week B schedule (even-week days). */
export async function setElevateWeek(
  week: "A" | "B"
): Promise<{ ok: true } | { ok: false; error: string }> {
  const supabase = createClient();
  const {
    data: { session },
  } = await supabase.auth.getSession();
  const user = session?.user;
  if (!user) return { ok: false, error: "Sign in required" };

  const { data: days } = await supabase
    .from("workout_days")
    .select("id, name")
    .eq("user_id", user.id);

  const { seedElevateChallengeSlots } = await import("@/lib/schedule");
  const slots = seedElevateChallengeSlots(days ?? [], week);
  const { data: sched } = await supabase
    .from("training_schedules")
    .select("date_overrides")
    .eq("user_id", user.id)
    .maybeSingle();

  const { error } = await supabase.from("training_schedules").upsert({
    user_id: user.id,
    day_ids: slots,
    date_overrides: sched?.date_overrides ?? {},
    updated_at: new Date().toISOString(),
    updated_by: user.id,
  });

  if (error) return { ok: false, error: error.message };

  try {
    localStorage.setItem("fittrack-elevate-week", week);
    sessionStorage.removeItem("ft-tab:train");
    sessionStorage.removeItem("ft-tab:dashboard");
  } catch {
    /* ignore */
  }
  return { ok: true };
}

