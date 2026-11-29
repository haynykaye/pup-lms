// Mirrors backend/src/services/gradeService.ts (summarizeGrades) so the "what-if" calculator
// gives the same answer the server would. The server sends the PUP scale, so it is never copied here.
export const TYPES = ["ACTIVITY", "QUIZ", "EXAM", "PROJECT"];
const round1 = (n) => Math.round(n * 10) / 10;

export function pupFromPercent(percent, scale) {
  const rounded = Math.round(percent);
  const row = scale.rows.find((r) => rounded >= r.min);
  return row ? row.grade : scale.failing;
}

// items: [{ type, points, score|null, status }]   weights: {ACTIVITY,...} or null
export function summarize(items, weights, scale) {
  const graded = items.filter((i) => i.status === "graded");
  const earned = graded.reduce((n, i) => n + (i.score ?? 0), 0);
  const possible = graded.reduce((n, i) => n + i.points, 0);

  const byType = TYPES.map((type) => {
    const mine = items.filter((i) => i.type === type);
    const done = mine.filter((i) => i.status === "graded");
    const e = done.reduce((n, i) => n + (i.score ?? 0), 0);
    const p = done.reduce((n, i) => n + i.points, 0);
    return { type, weight: weights ? weights[type] : null, total: mine.length, gradedCount: done.length, earned: e, possible: p, percent: p > 0 ? round1((e / p) * 100) : null };
  });

  let percent = possible > 0 ? round1((earned / possible) * 100) : null;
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
    pup: percent === null ? null : pupFromPercent(percent, scale),
    weighted,
    byType,
  };
}
