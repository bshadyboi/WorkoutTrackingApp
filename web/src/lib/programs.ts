import type { WorkoutTemplate } from "@/lib/workouts";
import { BUILT_IN_WORKOUTS } from "@/lib/workouts";
import {
  ELEVATE_ALL_WORKOUTS,
  ELEVATE_PROGRESSION_NOTE,
  ELEVATE_WEEKLY_LABELS,
} from "@/lib/elevateChallenge";
import {
  DERRICK_RECOMP_TIP,
  DERRICK_RECOMP_WEEKLY_LABELS,
  DERRICK_RECOMP_WORKOUTS,
} from "@/lib/derrickRecomp";
import {
  seedDerrickRecompSlots,
  seedNtCoachingSlots,
  seedElevateChallengeSlots,
  seedPplAestheticsSlots,
  seedShoulderSafeUlpplSlots,
  type ScheduleSlots,
} from "@/lib/schedule";
import { NT_TIP, NT_WEEKLY_LABELS, NT_WORKOUTS } from "@/lib/ntCoaching";
import { PPL_WEEKLY_LABELS } from "@/lib/weekdaySchedule";
import { SHOULDER_SAFE_ULPPL_WORKOUTS } from "@/lib/shoulderSafeUlppl";

import { NT_BRO_WORKOUTS, NT_BRO_WEEKLY_LABELS, NT_BRO_TIP, seedNtBroSlots } from "@/lib/ntModifiedBro";
import {
  UPPER_LOWER_PPL_TIP,
  UPPER_LOWER_PPL_WEEKLY_LABELS,
  UPPER_LOWER_PPL_WORKOUTS,
  seedUpperLowerPplSlots,
} from "@/lib/upperLowerPpl";

export type ProgramId =
  | "upper-lower-ppl"
  | "nt-modified-bro"
  | "shoulder-safe-ulppl"
  | "ppl-aesthetics"
  | "elevate-challenge"
  | "derrick-recomp"
  | "nt-coaching";

export type ProgramDef = {
  id: ProgramId;
  name: string;
  shortName: string;
  description: string;
  /** Weekly layout lines for Schedule UI */
  weeklyLabels: readonly string[];
  tip?: string;
  workouts: WorkoutTemplate[];
  /** Day names that belong to this program (for replace cleanup) */
  dayNames: string[];
  seedSlots: (days: { id: string; name: string }[]) => ScheduleSlots;
};

export const PROGRAMS: Record<ProgramId, ProgramDef> = {
  "upper-lower-ppl": {
    id: "upper-lower-ppl",
    name: "Upper/Lower PPL Program",
    shortName: "Upper/Lower PPL",
    description:
      "Mon Upper & Tue Lower A (Shoulder-Safe ULPPL), Wed Rest, Thu–Sat customized Aesthetics Blueprint Push / Pull / Legs, Sun Rest.",
    weeklyLabels: UPPER_LOWER_PPL_WEEKLY_LABELS,
    tip: UPPER_LOWER_PPL_TIP,
    workouts: UPPER_LOWER_PPL_WORKOUTS,
    dayNames: UPPER_LOWER_PPL_WORKOUTS.map((w) => w.name),
    seedSlots: seedUpperLowerPplSlots,
  },
  "nt-modified-bro": {
    id: "nt-modified-bro",
    name: "NT Modified Bro Split — Aesthetics Edition",
    shortName: "NT Modified Bro",
    description: "Six lifting days, Sunday rest. 36 exercise slots, 72 planned working sets, 10–15 reps.",
    weeklyLabels: NT_BRO_WEEKLY_LABELS,
    tip: NT_BRO_TIP,
    workouts: NT_BRO_WORKOUTS,
    dayNames: NT_BRO_WORKOUTS.map(w => w.name),
    seedSlots: seedNtBroSlots,
  },
  "shoulder-safe-ulppl": {
    id: "shoulder-safe-ulppl",
    name: "5-Day Shoulder-Safe ULPPL",
    shortName: "Shoulder-Safe ULPPL",
    description:
      "Upper Monday, Lower A Tuesday, Push Thursday, Pull Friday, and Legs B Saturday. Two 10–12-rep working sets per exercise.",
    weeklyLabels: [
      "Sun · Rest",
      "Mon · Upper",
      "Tue · Lower A",
      "Wed · Rest",
      "Thu · Push",
      "Fri · Pull",
      "Sat · Legs B",
    ],
    tip: "Each day's first compound opener includes a 5-rep feeder set.",
    workouts: SHOULDER_SAFE_ULPPL_WORKOUTS,
    dayNames: SHOULDER_SAFE_ULPPL_WORKOUTS.map((w) => w.name),
    seedSlots: seedShoulderSafeUlpplSlots,
  },
  "nt-coaching": {
    id: "nt-coaching",
    name: "NT Coaching Split",
    shortName: "NT Coaching",
    description:
      "6-day upper/lower from NT Coaching, starting Mon Sep 21. Three identical upper days, two identical lower days, Wednesday off, Sunday stairmaster.",
    weeklyLabels: NT_WEEKLY_LABELS,
    tip: NT_TIP,
    workouts: NT_WORKOUTS,
    dayNames: NT_WORKOUTS.map((w) => w.name),
    seedSlots: seedNtCoachingSlots,
  },
  "derrick-recomp": {
    id: "derrick-recomp",
    name: "Shoulder-Safe Aesthetics",
    shortName: "Shoulder-Safe Aesthetics",
    description:
      "5-day push/pull/legs from Adam Yu's Aesthetics Blueprint under Derrick's shoulder rules. Mon Sep 14 → Nov 8. Weekly calorie rules from Week 3.",
    weeklyLabels: DERRICK_RECOMP_WEEKLY_LABELS,
    tip: DERRICK_RECOMP_TIP,
    workouts: DERRICK_RECOMP_WORKOUTS,
    dayNames: DERRICK_RECOMP_WORKOUTS.map((w) => w.name),
    seedSlots: seedDerrickRecompSlots,
  },
  "ppl-aesthetics": {
    id: "ppl-aesthetics",
    name: "PPL: Aesthetics Blueprint",
    shortName: "PPL Aesthetics",
    description:
      "5-day push/pull/legs split with feeder sets — Push A/B, Pull A/B, hybrid Wednesday legs.",
    weeklyLabels: PPL_WEEKLY_LABELS,
    tip: "Wed = Legs hybrid. Thu Push B · Fri Pull B · Sat/Sun Rest.",
    workouts: BUILT_IN_WORKOUTS,
    dayNames: BUILT_IN_WORKOUTS.map((w) => w.name),
    seedSlots: seedPplAestheticsSlots,
  },
  "elevate-challenge": {
    id: "elevate-challenge",
    name: "Elevate Challenge",
    shortName: "Elevate",
    description:
      "Chris Bumstead 6-week hypertrophy challenge. Friday = Day 1. Day 4 and Day 7 are rest.",
    weeklyLabels: ELEVATE_WEEKLY_LABELS,
    tip: ELEVATE_PROGRESSION_NOTE,
    workouts: ELEVATE_ALL_WORKOUTS,
    dayNames: ELEVATE_ALL_WORKOUTS.map((w) => w.name),
    seedSlots: seedElevateChallengeSlots,
  },
};

export const DEFAULT_PROGRAM_ID: ProgramId = "derrick-recomp";

export function isProgramId(v: unknown): v is ProgramId {
  return (
    v === "upper-lower-ppl" ||
    v === "nt-modified-bro" ||
    v === "shoulder-safe-ulppl" ||
    v === "ppl-aesthetics" ||
    v === "elevate-challenge" ||
    v === "derrick-recomp" ||
    v === "nt-coaching"
  );
}

export function getProgram(id: ProgramId | string | null | undefined): ProgramDef {
  if (isProgramId(id)) return PROGRAMS[id];
  return PROGRAMS[DEFAULT_PROGRAM_ID];
}

export function allProgramDayNames(): string[] {
  return Object.values(PROGRAMS).flatMap((p) => p.dayNames);
}
