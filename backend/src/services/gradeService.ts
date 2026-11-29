import { HttpError } from "../models/HttpError";

// PUP grade equivalents. This is the ONLY place the scale lives, so it is easy to correct.
// Rule: round the percentage to a whole number, then take the first row it reaches.
// ASSUMPTION to verify against the official PUP grading system before real use.
export const PUP_SCALE: { min: number; grade: number }[] = [
  { min: 97, grade: 1.0 },
  { min: 94, grade: 1.25 },
  { min: 91, grade: 1.5 },
  { min: 88, grade: 1.75 },
  { min: 85, grade: 2.0 },
  { min: 82, grade: 2.25 },
  { min: 79, grade: 2.5 },
  { min: 76, grade: 2.75 },
  { min: 75, grade: 3.0 },
];
export const PUP_FAILING_GRADE = 5.0;

export function pupEquivalent(percent: number): number {
  const rounded = Math.round(percent);
  return PUP_SCALE.find((row) => rounded >= row.min)?.grade ?? PUP_FAILING_GRADE;
}

// Validates a score against the assignment's points and returns the percentage and PUP equivalent.
export function processGradeComputation(score: number, maxScore: number) {
  if (Number.isNaN(score) || score < 0 || score > maxScore) {
    throw new HttpError(400, `Score must be between 0 and ${maxScore}.`);
  }
  const percent = Math.round((score / maxScore) * 1000) / 10;
  return { score, maxScore, percent, pupEquivalent: pupEquivalent(percent) };
}

// ---------- Overall grade (shared by the gradebook, course list and what-if maths) ----------
export const ASSESSMENT_TYPES = ["ACTIVITY", "QUIZ", "EXAM", "PROJECT"] as const;
export type AssessmentKey = (typeof ASSESSMENT_TYPES)[number];
export type GradeWeights = Record<AssessmentKey, number>;
export interface GradeItem {
  type: AssessmentKey;
  points: number;
  score: number | null; // null = not graded yet
  status: "graded" | "turned_in" | "missing" | "assigned";
}

const round1 = (n: number) => Math.round(n * 10) / 10;

// Weights are stored as JSON on the course; ignore anything that is not four whole numbers adding up to 100
export function parseWeights(raw: unknown): GradeWeights | null {
  if (!raw || typeof raw !== "object") return null;
  const w = raw as Record<string, unknown>;
  const out = {} as GradeWeights;
  let sum = 0;
  for (const t of ASSESSMENT_TYPES) {
    const v = w[t];
    if (typeof v !== "number" || !Number.isFinite(v) || v < 0) return null;
    out[t] = v;
    sum += v;
  }
  return sum === 100 ? out : null;
}

// Without weights: points earned / points possible on graded work.
// With weights: each type's percentage is weighted; types with no graded work yet are left out and the rest re-balanced.
export function summarizeGrades(items: GradeItem[], weights: GradeWeights | null) {
  const graded = items.filter((i) => i.status === "graded");
  const earned = graded.reduce((n, i) => n + (i.score ?? 0), 0);
  const possible = graded.reduce((n, i) => n + i.points, 0);

  const byType = ASSESSMENT_TYPES.map((type) => {
    const mine = items.filter((i) => i.type === type);
    const done = mine.filter((i) => i.status === "graded");
    const e = done.reduce((n, i) => n + (i.score ?? 0), 0);
    const p = done.reduce((n, i) => n + i.points, 0);
    return {
      type,
      weight: weights ? weights[type] : null,
      total: mine.length,
      gradedCount: done.length,
      earned: e,
      possible: p,
      percent: p > 0 ? round1((e / p) * 100) : null,
    };
  });

  let percent: number | null = possible > 0 ? round1((earned / possible) * 100) : null;
  let weighted = false;
  if (weights) {
    const used = byType.filter((t) => t.percent !== null && (t.weight ?? 0) > 0);
    const weightSum = used.reduce((n, t) => n + (t.weight ?? 0), 0);
    if (weightSum > 0) {
      percent = round1(used.reduce((n, t) => n + (t.weight ?? 0) * (t.percent ?? 0), 0) / weightSum);
      weighted = true;
    }
  }

  return {
    earned,
    possible,
    gradedCount: graded.length,
    missing: items.filter((i) => i.status === "missing").length,
    percent,
    pup: percent === null ? null : pupEquivalent(percent),
    weighted,
    byType,
  };
}
