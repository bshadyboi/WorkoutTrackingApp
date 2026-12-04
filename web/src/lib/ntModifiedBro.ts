import type { WorkoutTemplate } from "@/lib/workouts";
import type { ScheduleSlots } from "@/lib/schedule";

export const NT_BRO_ID = "nt-modified-bro" as const;
export const NT_BRO_PREFIX = "NT Bro · ";
const DAYS: [string, [string, string][]][] = [
  [
    "Shoulders & Calves",
    [
      [
        "Machine Shoulder Press",
        "Shoulders"
      ],
      [
        "Dumbbell Lateral Raises",
        "Side Delts"
      ],
      [
        "One-Arm Cable Rear Delt Fly",
        "Rear Delts"
      ],
      [
        "One-Arm Cable Lateral Raise",
        "Side Delts"
      ],
      [
        "Reverse Pec Deck",
        "Rear Delts"
      ],
      [
        "Seated Calf Raise",
        "Calves"
      ],
      [
        "Standing Calf Raises",
        "Calves"
      ]
    ]
  ],
  [
    "Back",
    [
      [
        "Chest-Supported Machine Row w/ D-Handles",
        "Back"
      ],
      [
        "Lat Pulldown (Wide Grip)",
        "Lats"
      ],
      [
        "Single-Arm Pulldown",
        "Lats"
      ],
      [
        "Straight-Arm Pulldowns",
        "Lats"
      ]
    ]
  ],
  [
    "Chest",
    [
      [
        "Incline Chest Press",
        "Upper Chest"
      ],
      [
        "Single-Arm Neutral-Grip Machine Chest Press (/ arm)",
        "Chest"
      ],
      [
        "Pec Deck",
        "Chest"
      ],
      [
        "Single-Arm Mid-Chest Cable Fly (/ arm)",
        "Chest"
      ]
    ]
  ],
  [
    "Legs & Abs",
    [
      [
        "Barbell Back Squat",
        "Quads"
      ],
      [
        "Hack Squat",
        "Quads"
      ],
      [
        "Romanian Deadlift",
        "Hamstrings"
      ],
      [
        "Leg Extension",
        "Quads"
      ],
      [
        "Lying Leg Curl",
        "Hamstrings"
      ],
      [
        "Hip Abduction + Adduction Superset",
        "Glutes"
      ],
      [
        "Seated Calf Raise",
        "Calves"
      ],
      [
        "Standing Calf Raises",
        "Calves"
      ],
      [
        "Cable Ab Crunch",
        "Core"
      ]
    ]
  ],
  [
    "Shoulders & Back",
    [
      [
        "Dumbbell Lateral Raises",
        "Side Delts"
      ],
      [
        "One-Arm Cable Lateral Raise",
        "Side Delts"
      ],
      [
        "One-Arm Cable Rear Delt Fly",
        "Rear Delts"
      ],
      [
        "Reverse Pec Deck",
        "Rear Delts"
      ],
      [
        "Lat Pulldown (Close Neutral Grip)",
        "Lats"
      ],
      [
        "Single-Arm Pulldown",
        "Lats"
      ]
    ]
  ],
  [
    "Arms & Chest",
    [
      [
        "Preacher Curl",
        "Biceps"
      ],
      [
        "Single-Arm Dumbbell Supinating Curl (/ arm)",
        "Biceps"
      ],
      [
        "Single Arm Tricep Pushdown",
        "Triceps"
      ],
      [
        "Single-Arm Cross-Body Cable Tricep Extension (/ arm)",
        "Triceps"
      ],
      [
        "Pec Deck",
        "Chest"
      ],
      [
        "Single-Arm Mid-Chest Cable Fly (/ arm)",
        "Chest"
      ]
    ]
  ]
];

export const NT_BRO_WORKOUTS: WorkoutTemplate[] = DAYS.map(([name, exercises]) => ({
  name: NT_BRO_PREFIX + name,
  subtitle: name + " · 2 working sets · 10–15 reps",
  exercises: exercises.map(([name, muscle]) => ({
    name, muscle, defaultSets: 2, hasCrownSet: false,
    crownRepRange: "", workingRepRange: "2×10–15",
  })),
}));

export const NT_BRO_WEEKLY_LABELS = ["Sun · Rest", ...DAYS.map(([name], i) =>
  ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat"][i] + " · " + name)];
export const NT_BRO_TIP = "72 planned working sets. First working set is the top set; second can stay at the same load or be a back-off. Warm-ups do not count. After recovery aim for 1–2 RIR; never force failure, partials or drop sets. Rest 2–4 min on compounds and 1–2 min on isolation. During recovery skip or swap painful movements and do not force load progression.";
export function seedNtBroSlots(days: {id: string; name: string}[]): ScheduleSlots {
  return [null, ...NT_BRO_WORKOUTS.map(w => days.find(d => d.name === w.name)?.id ?? null)];
}
export function ntBroRestSeconds(name: string): number {
  return /press|row|pulldown|squat|deadlift/i.test(name) && !/pushdown|straight.arm|fly|calf/i.test(name) ? 180 : 90;
}
