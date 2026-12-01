import type { WorkoutTemplate } from "@/lib/workouts";

function exercise(
  name: string,
  muscle: string,
  opener = false
): WorkoutTemplate["exercises"][number] {
  return {
    name,
    muscle,
    defaultSets: opener ? 3 : 2,
    hasCrownSet: opener,
    crownRepRange: opener ? "5" : "",
    workingRepRange: "10-12",
  };
}

export const SHOULDER_SAFE_ULPPL_WORKOUTS: WorkoutTemplate[] = [
  {
    name: "Upper",
    subtitle: "5-Day Shoulder-Safe ULPPL",
    exercises: [
      exercise("Single-Arm Neutral-Grip Machine Chest Press (/ arm)", "Chest", true),
      exercise("Chest-Supported Machine Row w/ D-Handles", "Back"),
      exercise("Pec Deck Fly", "Chest"),
      exercise("Single-Hand Cable Lat Pulldown (/ arm)", "Lats"),
      exercise("Single-Arm Machine Lateral Raise (/ arm)", "Side Delts"),
      exercise("Single-Arm Cable Tricep Pushdown (/ arm)", "Triceps"),
      exercise("Machine Preacher Curl", "Biceps"),
    ],
  },
  {
    name: "Lower A",
    subtitle: "5-Day Shoulder-Safe ULPPL",
    exercises: [
      exercise("Hack Squat", "Quads", true),
      exercise("Leg Extension", "Quads"),
      exercise("Lying Hamstring Curl", "Hamstrings"),
      exercise("Hip Abductor Machine", "Glutes"),
      exercise("Seated Calf Raise", "Calves"),
    ],
  },
  {
    name: "Push",
    subtitle: "5-Day Shoulder-Safe ULPPL",
    exercises: [
      exercise("Single-Arm Low-Incline (15°) Hammer Strength Press (/ arm)", "Chest", true),
      exercise("Pec Deck Fly", "Chest"),
      exercise("Single-Arm Mid-Chest Cable Fly (/ arm)", "Chest"),
      exercise("Single-Arm Cable Lateral Raise (/ arm)", "Side Delts"),
      exercise("Single-Arm Machine Lateral Raise (/ arm)", "Side Delts"),
      exercise("Single-Arm Cable Tricep Pushdown (/ arm)", "Triceps"),
      exercise("Single-Arm Cross-Body Cable Tricep Extension (/ arm)", "Triceps"),
    ],
  },
  {
    name: "Pull",
    subtitle: "5-Day Shoulder-Safe ULPPL",
    exercises: [
      exercise("Single-Hand Cable Lat Pulldown JPG Style (/ arm)", "Lats", true),
      exercise("Chest-Supported T-Bar Row Machine w/ D-Handles", "Back"),
      exercise("Seated Cable Row w/ Triangle V-Grip", "Back"),
      exercise("Reverse Pec Deck", "Rear Delts"),
      exercise("Single-Arm Cable Rear Delt Fly 45° (/ arm)", "Rear Delts"),
      exercise("Machine Preacher Curl", "Biceps"),
      exercise("Single-Arm Dumbbell Supinating Curl (/ arm)", "Biceps"),
    ],
  },
  {
    name: "Legs B",
    subtitle: "5-Day Shoulder-Safe ULPPL",
    exercises: [
      exercise("Dumbbell Romanian Deadlift w/ Straps", "Hamstrings", true),
      exercise("Leg Press (High & Wide)", "Quads"),
      exercise("Seated Hamstring Curl", "Hamstrings"),
      exercise("Hip Abduction + Adduction Superset", "Glutes"),
      exercise("Standing/Leg Press Calf Raise", "Calves"),
    ],
  },
];
