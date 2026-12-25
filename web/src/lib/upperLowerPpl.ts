import type { WorkoutTemplate } from "@/lib/workouts";
import { SHOULDER_SAFE_ULPPL_WORKOUTS } from "@/lib/shoulderSafeUlppl";
import { EMPTY_SLOTS, type ScheduleSlots } from "@/lib/schedule";

const UPPER_DAY = SHOULDER_SAFE_ULPPL_WORKOUTS.find((w) => w.name === "Upper")!;
const LOWER_A_DAY = SHOULDER_SAFE_ULPPL_WORKOUTS.find((w) => w.name === "Lower A")!;

function working(
  name: string,
  muscle: string,
  sets: number,
  workingRepRange: string,
  notes: string,
): WorkoutTemplate["exercises"][number] {
  return {
    name,
    muscle,
    defaultSets: sets,
    hasCrownSet: false,
    crownRepRange: "",
    workingRepRange,
    notes,
  };
}

function withFeeder(
  name: string,
  muscle: string,
  sets: number,
  workingRepRange: string,
  feederNote: string,
  notes: string,
): WorkoutTemplate["exercises"][number] {
  return {
    name,
    muscle,
    defaultSets: sets,
    hasCrownSet: true,
    crownRepRange: "feeder",
    workingRepRange,
    notes: `${feederNote} · ${notes}`,
  };
}

export const UPPER_LOWER_PPL_WEEKLY_LABELS = [
  "Sun · Rest",
  "Mon · Upper",
  "Tue · Lower A",
  "Wed · Rest",
  "Thu · Push",
  "Fri · Pull",
  "Sat · Legs",
] as const;

export const UPPER_LOWER_PPL_TIP =
  "Mon/Tue keep your Upper & Lower A from Shoulder-Safe ULPPL. Thu–Sat run your customized Aesthetics Blueprint Push / Pull / Legs days (3–4 min rest on compounds, 1–2 min on isolations).";

export const UPPER_LOWER_PPL_WORKOUTS: WorkoutTemplate[] = [
  {
    ...UPPER_DAY,
    name: "ULPPL · Upper",
    subtitle: "Upper/Lower PPL Program",
  },
  {
    ...LOWER_A_DAY,
    name: "ULPPL · Lower A",
    subtitle: "Upper/Lower PPL Program",
  },
  {
    name: "ULPPL · Push",
    subtitle: "Upper/Lower PPL Program",
    exercises: [
      withFeeder(
        "Incline Chest Press",
        "Chest",
        2,
        "10-12 · RPE 9",
        "1 feeder set",
        "30–45° incline. Wrists stacked over elbows, slight arc up and inward, scapula retracted.",
      ),
      working(
        "Pec Deck Fly",
        "Chest",
        2,
        "10-12 · Failure + partials",
        "Moderate weight, control stretch and squeeze with a soft elbow bend. Full reps then controlled partials.",
      ),
      withFeeder(
        "Dumbbell Lateral Raises",
        "Side Delts",
        2,
        "10-12 · Failure + partials",
        "1 feeder set",
        "Slight forward lean, lead with elbows, no momentum until partials. Don't go above parallel.",
      ),
      working(
        "Single-Arm Cable Lateral Raise (/ arm)",
        "Side Delts",
        2,
        "10-12 · Failure + partials",
        "Cable just below hip height, lean slightly away, pause 1s at parallel, slow negative.",
      ),
      working(
        "Straight Bar Tricep Pushdown",
        "Triceps",
        2,
        "10-12 · Failure + partials",
        "Elbows glued to sides, full lockout, stop before stack resets for constant tension.",
      ),
    ],
  },
  {
    name: "ULPPL · Pull",
    subtitle: "Upper/Lower PPL Program",
    exercises: [
      withFeeder(
        "Barbell Row",
        "Back",
        2,
        "6-8 · RPE 8.5–9",
        "3 feeder sets",
        "Hip hinge, neutral spine, row bar into lower ribs. Strict form, squeeze shoulder blades hard.",
      ),
      withFeeder(
        "Lat Pulldown (Close Neutral Grip)",
        "Lats",
        2,
        "6-8 · Failure + partials",
        "1 feeder set",
        "Close neutral grip, lean back slightly, drive elbows down and in with full stretch at top.",
      ),
      working(
        "Seated Neutral-Grip Chest-Supported Row",
        "Back",
        2,
        "6-8 · Failure + partials",
        "Chest pressed into pad, drive elbows into back pockets, full stretch and contraction.",
      ),
      working(
        "Single-Hand Cable Lat Pulldown JPG Style (/ arm)",
        "Lats",
        2,
        "8-10 · Failure + partials",
        "Locked-in staple. Full lat stretch at top, drive elbow down and in toward side pocket, hold squeeze.",
      ),
      working(
        "Cable Rear Delt Flyes (45° Downward)",
        "Rear Delts",
        2,
        "8-10 · Failure + partials",
        "Cables above head height, cross handles, pull down and out at 45° leading with elbows.",
      ),
      working(
        "Machine Preacher Curl",
        "Biceps",
        2,
        "10-12 · Failure + partials",
        "Upper arms flat on pad, pause 1s at top, slow negative. Use single-arm if imbalanced.",
      ),
      working(
        "Alternating Standing DB Curls (/ arm)",
        "Biceps",
        2,
        "6-8 · Failure + partials",
        "Strict elbows pinned, supinate pinky up hard at top, slow negatives.",
      ),
      working(
        "Bicep Supination (Optional)",
        "Biceps",
        1,
        "AMRAP · To failure",
        "Optional finisher: 1 set to failure focusing on strict supination and controlled lowering.",
      ),
    ],
  },
  {
    name: "ULPPL · Legs",
    subtitle: "Upper/Lower PPL Program",
    exercises: [
      withFeeder(
        "Dumbbell Romanian Deadlift w/ Straps",
        "Hamstrings",
        2,
        "8-10 · RPE 9",
        "3 feeder sets",
        "Soft knee bend, push hips back with neutral spine, keep weights close, squeeze glutes at top.",
      ),
      withFeeder(
        "Leg Press",
        "Quads",
        2,
        "6-8 · RPE 9.5",
        "1 feeder set",
        "Back flat on pad, controlled descent, drive through midfoot, keep constant tension.",
      ),
      working(
        "Seated Hamstring Curl",
        "Hamstrings",
        2,
        "6-8 · Failure + partials",
        "Lock leg pad tight, drive heels under seat, squeeze hard at bottom, slow controlled return.",
      ),
      working(
        "Hip Abduction + Adduction Superset",
        "Glutes",
        2,
        "8-10 each · Failure",
        "2 back-to-back rounds to failure: abduction first (outer glute squeeze), then immediately adduction.",
      ),
      working(
        "Standing / Leg Press Calf Raise",
        "Calves",
        2,
        "8-12 · Failure + partials",
        "Full stretch at bottom, pause 1–2s at top, no bouncing. Finish with controlled partials.",
      ),
    ],
  },
];

export function seedUpperLowerPplSlots(days: { id: string; name: string }[]): ScheduleSlots {
  const slots: ScheduleSlots = [...EMPTY_SLOTS];
  const byName = (target: string) =>
    days.find((d) => d.name.trim().toLowerCase() === target.toLowerCase())?.id ?? null;
  // 0=Sun, 1=Mon, 2=Tue, 3=Wed, 4=Thu, 5=Fri, 6=Sat
  slots[1] = byName("ULPPL · Upper");
  slots[2] = byName("ULPPL · Lower A");
  slots[4] = byName("ULPPL · Push");
  slots[5] = byName("ULPPL · Pull");
  slots[6] = byName("ULPPL · Legs");
  return slots;
}
