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
        "Chest-Supported Machine Row (Neutral Grip)",
        "Back"
      ],
      [
        "Lat Pulldown (Wide Grip)",
        "Lats"
      ],
      [
        "Single-Arm Lat Pulldown (JPG Style)",
        "Lats"
      ],
      [
        "Cable Rope Lat Pullover",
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
        "Low-to-Mid Cable Fly",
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
        "Single-Arm Lat Pulldown (JPG Style)",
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
        "Low-to-Mid Cable Fly",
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

/** Adam Yu's Blueprint alternatives, plus a few explicitly marked user-requested or program-specific options. */
const ADAM_SWAPS: Record<string, readonly string[]> = {
  "Machine Shoulder Press": [
    "Plate Loaded Overhead Press",
    "Dumbbell Overhead Press",
    "Smith Machine Overhead Press"
  ],
  "Dumbbell Lateral Raises": [
    "One-Arm Cable Lateral Raise",
    "Single-Arm Machine Lateral Raise"
  ],
  "One-Arm Cable Rear Delt Fly": [
    "Reverse Pec Deck",
    "Bent-Over Lateral Raises"
  ],
  "One-Arm Cable Lateral Raise": [
    "Dumbbell Lateral Raises",
    "Single-Arm Machine Lateral Raise"
  ],
  "Reverse Pec Deck": [
    "Cable Rear Delt Fly",
    "Seated Dumbbell Rear Raises"
  ],
  "Seated Calf Raise": [
    "Machine Leg Press Calf Raises"
  ],
  "Standing Calf Raises": [
    "Kettlebell Tibia Raises",
    "Smith Machine Calf Raises"
  ],
  "Chest-Supported Machine Row (Neutral Grip)": [
    "Seated Cable Row",
    "Plate Loaded Row",
    "Chest-Supported Machine Row w/ D-Handles"
  ],
  "Lat Pulldown (Wide Grip)": [
    "Single-Arm Lat Pulldown (JPG Style)",
    "Cable Rope Lat Pullover"
  ],
  "Single-Arm Lat Pulldown (JPG Style)": [],
  "Cable Rope Lat Pullover": [],
  "Incline Chest Press": [
    "Incline Smith Machine Press"
  ],
  "Single-Arm Neutral-Grip Machine Chest Press (/ arm)": [
    "Machine Flat Press",
    "Flat Dumbbell Press"
  ],
  "Pec Deck": [
    "Mid-Cable Flyes",
    "Incline Low-to-High Cable Flyes"
  ],
  "Low-to-Mid Cable Fly": [
    "Incline Dumbbell Flyes",
    "Mid-Cable Flyes"
  ],
  "Barbell Back Squat": [
    "Smith Machine Squat",
    "Heel-Elevated Barbell Squat"
  ],
  "Hack Squat": [
    "Dumbbell Bulgarian Split Squat",
    "Leg Press"
  ],
  "Romanian Deadlift": [
    "Barbell Romanian Deadlift",
    "Barbell Good Morning"
  ],
  "Leg Extension": [],
  "Lying Leg Curl": [
    "Standing Single-Leg Hamstring Curl",
    "Seated Hamstring Curl",
    "Back Extension"
  ],
  "Hip Abduction + Adduction Superset": [
    "Cable Abduction and Adduction"
  ],
  "Cable Ab Crunch": [
    "Machine Ab Crunch",
    "Weighted Cable Crunch"
  ],
  "Lat Pulldown (Close Neutral Grip)": [
    "Wide-Grip Lat Pulldown",
    "MAG Grip Lat Pulldown"
  ],
  "Preacher Curl": [
    "Dumbbell Preacher Curl",
    "Seated Incline Curl",
    "EZ-Bar Preacher Curl"
  ],
  "Single-Arm Dumbbell Supinating Curl (/ arm)": [
    "Cable Straight Bar Curl",
    "Single-Arm D-Grip Cable Curl"
  ],
  "Single Arm Tricep Pushdown": [
    "Reverse-Grip Single Rope Pushdown",
    "Single-Arm Cross-Body Cable Tricep Extension (/ arm)"
  ],
  "Single-Arm Cross-Body Cable Tricep Extension (/ arm)": [
    "Overhead Cable Tricep Extension",
    "Flat Bench Dumbbell Skull Crusher",
    "Rope Overhead Extension",
    "Incline Bench Skull Crusher"
  ]
};
export const NT_BRO_RENAMES: Record<string, Record<string,string>> = {
  "NT Bro · Back": {
    "Chest-Supported Machine Row w/ D-Handles": "Chest-Supported Machine Row (Neutral Grip)",
    "Single-Arm Pulldown": "Single-Arm Lat Pulldown (JPG Style)",
    "Straight-Arm Pulldowns": "Cable Rope Lat Pullover"
  },
  "NT Bro · Shoulders & Back": {
    "Single-Arm Pulldown": "Single-Arm Lat Pulldown (JPG Style)"
  },
  "NT Bro · Chest": {
    "Single-Arm Mid-Chest Cable Fly (/ arm)": "Low-to-Mid Cable Fly"
  },
  "NT Bro · Arms & Chest": {
    "Single-Arm Mid-Chest Cable Fly (/ arm)": "Low-to-Mid Cable Fly"
  }
};
export function adamYuSwapNames(name: string, dayName: string): readonly string[] | undefined {
  if (!dayName.startsWith(NT_BRO_PREFIX)) return undefined;
  const canonical = NT_BRO_RENAMES[dayName]?.[name] ?? name;
  if (canonical === "One-Arm Cable Lateral Raise" && dayName === NT_BRO_PREFIX + "Shoulders & Calves") return ["Reverse Pec Deck", "Bent-Over Lateral Raises"];
  return ADAM_SWAPS[canonical];
}
export function adamYuSwapSource(name: string, alternative: string): "blueprint" | "program" {
  if (name === "Cable Ab Crunch" || name === "Incline Chest Press" || alternative === "Chest-Supported Machine Row w/ D-Handles" || alternative === "Smith Machine Overhead Press" || alternative === "Incline Bench Skull Crusher") return "program";
  return "blueprint";
}
