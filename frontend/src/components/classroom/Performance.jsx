import { useCallback, useEffect, useState } from "react";
import { api } from "../../api/client";
import { useToast } from "../Toast";
import { EmptyState, Icon, ProgressBar, Spinner, StatusChip, btnSecondary, card } from "../ui";
import { SyllabusModal } from "./WorkModals";
import { TYPE_LABELS, TYPE_PLURALS, formatDateTime, formatPup } from "../../lib/format";
import { summarize } from "../../lib/grading";

const pct = (n) => (n == null ? "–" : `${n}%`);

// How many more percentage points reach the next better PUP grade
function nextStep(percent, scale) {
  if (percent == null) return null;
  const r = Math.round(percent);
  const better = scale.rows.filter((x) => r < x.min).at(-1);
  return better ? { need: better.min - r, grade: better.grade } : null;
}

// ---------- Faculty: class gradebook ----------
function Cell({ cell, points }) {
  if (cell.status === "graded")
    return (
      <span>
        <span className="font-semibold text-ink">{cell.score}</span>
        <span className="text-muted">/{points}</span>
      </span>
    );
  if (cell.status === "turned_in") return <span className="text-xs font-medium text-muted">Turned in</span>;
  if (cell.status === "missing") return <span className="text-xs font-semibold text-red-700 dark:text-red-400">Missing</span>;
  return (
    <span className="text-muted" title="Assigned">
      –<span className="sr-only">Assigned</span>
    </span>
  );
}

const csvCell = (v) => `"${String(v ?? "").replace(/"/g, '""')}"`;

function exportCsv(data) {
  const head = ["Student Number", "Name", "Section", ...data.assignments.map((a) => `${a.title} (${a.points})`), "Overall %", "PUP Grade"];
  const lines = data.rows.map((r) =>
    [
      r.student.schoolId,
      r.student.name,
      r.student.section,
      ...r.cells.map((c) => (c.status === "graded" ? c.score : c.status === "missing" ? "Missing" : c.status === "turned_in" ? "Turned in" : "")),
      r.summary.percent ?? "",
      r.summary.pup == null ? "" : r.summary.pup.toFixed(2),
    ].map(csvCell).join(",")
  );
  const blob = new Blob(["\ufeff" + [head.map(csvCell).join(","), ...lines].join("\r\n")], { type: "text/csv;charset=utf-8" });
  const a = document.createElement("a");
  a.href = URL.createObjectURL(blob);
  a.download = `${data.course.code.replace(/\s+/g, "")}-grades.csv`;
  a.click();
  URL.revokeObjectURL(a.href);
}

function FacultyBook({ data, course, onEditWeights }) {
  const { assignments, rows, weights } = data;
  return (
    <>
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
        <p className="text-sm text-muted">
          {weights ? "Overall is weighted by assessment type (see the syllabus)." : "Overall is points earned out of points possible on graded work."}
        </p>
        <div className="flex gap-2">
          <button onClick={onEditWeights} className={btnSecondary}><Icon name="edit" className="h-4 w-4" />Grading weights</button>
          <button onClick={() => exportCsv(data)} disabled={rows.length === 0} className={btnSecondary}><Icon name="download" className="h-4 w-4" />Export CSV</button>
        </div>
      </div>
      {rows.length === 0 ? (
        <EmptyState icon="users" title="No students yet">Grades will appear here once students join and their work is graded.</EmptyState>
      ) : assignments.length === 0 ? (
        <EmptyState icon="clipboard" title="No assignments yet">Create an assignment in Assessments to start the gradebook.</EmptyState>
      ) : (
        <div className={`${card} relative overflow-x-auto`}>
          <table className="min-w-full text-sm">
            <thead>
              <tr className="border-b border-line bg-surface-2 text-left">
                <th scope="col" className="sticky left-0 z-10 min-w-[11rem] bg-surface-2 px-4 py-3 font-semibold text-ink">Student</th>
                {assignments.map((a) => (
                  <th key={a.id} scope="col" className="min-w-[8.5rem] px-4 py-3 align-bottom font-normal">
                    <a href={`#/c/${course.id}/work/${a.id}`} className="line-clamp-2 font-semibold text-ink hover:underline focus:outline-none focus-visible:ring-2 focus-visible:ring-pup-gold" title={a.title}>{a.title}</a>
                    <span className="mt-0.5 block text-xs text-muted">{TYPE_LABELS[a.assessmentType]} · /{a.points}</span>
                  </th>
                ))}
                <th scope="col" className="min-w-[6rem] px-4 py-3 font-semibold text-ink">Overall</th>
                <th scope="col" className="min-w-[6rem] px-4 py-3 font-semibold text-ink">PUP grade</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-line">
              {rows.map((r) => (
                <tr key={r.student.id}>
                  <th scope="row" className="sticky left-0 z-10 bg-surface px-4 py-3 text-left font-normal">
                    <span className="block font-semibold text-ink">{r.student.name}</span>
                    <span className="text-xs text-muted">{r.student.section}</span>
                  </th>
                  {r.cells.map((c, i) => <td key={assignments[i].id} className="px-4 py-3"><Cell cell={c} points={assignments[i].points} /></td>)}
                  <td className="px-4 py-3 font-semibold text-ink">{pct(r.summary.percent)}</td>
                  <td className="px-4 py-3 text-base font-bold tabular-nums text-accent">{formatPup(r.summary.pup)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </>
  );
}

// ---------- Student: PUP grade, breakdown, per-assignment scores, what-if ----------
function WhatIf({ data }) {
  const { assignments, me, weights, scale } = data;
  const [guess, setGuess] = useState({});
  const open = assignments.map((a, i) => ({ a, i })).filter(({ i }) => me.cells[i].status !== "graded");

  const items = assignments.map((a, i) => {
    const c = me.cells[i];
    const g = guess[a.id];
    if (c.status !== "graded" && g !== undefined && g !== "" && !Number.isNaN(Number(g))) {
      return { type: a.assessmentType, points: a.points, score: Math.min(Math.max(Number(g), 0), a.points), status: "graded" };
    }
    return { type: a.assessmentType, points: a.points, score: c.score, status: c.status };
  });
  const projected = summarize(items, weights, scale);
  const current = me.summary;
  const tried = Object.values(guess).some((v) => v !== "" && v !== undefined);
  const delta = current.pup !== null && projected.pup !== null ? Math.round((current.pup - projected.pup) * 100) / 100 : null;

  return (
    <section className={`${card} mt-8 p-6`} aria-labelledby="whatif-title">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h3 id="whatif-title" className="flex items-center gap-2 text-lg font-bold tracking-tight text-ink"><Icon name="target" className="h-5 w-5 text-accent" />What-if calculator</h3>
          <p className="mt-1 text-sm text-muted">Type a score you might get on work that is not graded yet to see how your PUP grade could change. Nothing is saved.</p>
        </div>
        {tried && <button onClick={() => setGuess({})} className={`${btnSecondary} !px-3 !py-2`}><Icon name="restore" className="h-4 w-4" />Reset</button>}
      </div>

      {open.length === 0 ? (
        <p className="mt-5 rounded-lg bg-surface-2 px-4 py-6 text-center text-sm text-muted">Everything in this class is graded.</p>
      ) : (
        <div className="mt-5 grid gap-6 lg:grid-cols-[minmax(0,1fr)_17rem]">
          <ul className="divide-y divide-line rounded-xl border border-line">
            {open.map(({ a }) => (
              <li key={a.id} className="flex items-center gap-4 px-4 py-3">
                <div className="min-w-0 flex-1">
                  <label htmlFor={`wi-${a.id}`} className="block truncate text-sm font-semibold text-ink">{a.title}</label>
                  <span className="text-xs text-muted">{TYPE_LABELS[a.assessmentType]}</span>
                </div>
                <div className="flex shrink-0 items-center gap-2 text-sm text-muted">
                  <input
                    id={`wi-${a.id}`}
                    type="number"
                    inputMode="decimal"
                    min="0"
                    max={a.points}
                    step="any"
                    value={guess[a.id] ?? ""}
                    onChange={(e) => setGuess((g) => ({ ...g, [a.id]: e.target.value }))}
                    placeholder="–"
                    className="w-20 rounded-lg border-[1.5px] border-muted/40 bg-surface px-3 py-2 text-right text-sm tabular-nums text-ink outline-none focus:border-pup-maroon focus:shadow-[0_0_0_3px_rgba(128,0,0,0.15)] dark:focus:border-pup-gold"
                  />
                  <span className="tabular-nums">/ {a.points}</span>
                </div>
              </li>
            ))}
          </ul>

          <div className="rounded-xl bg-surface-2 p-5" aria-live="polite">
            <p className="text-xs font-semibold uppercase tracking-[0.12em] text-muted">Projected PUP grade</p>
            <p data-testid="whatif-pup" className="mt-1 text-4xl font-extrabold tabular-nums tracking-tight text-accent">{formatPup(projected.pup)}</p>
            <p className="mt-1 text-sm text-muted">{pct(projected.percent)} overall</p>
            <div className="mt-4 border-t border-line pt-4 text-sm">
              <p className="text-muted">Now: <span className="font-semibold text-ink">{formatPup(current.pup)}</span> ({pct(current.percent)})</p>
              {tried && delta !== null && (
                <p className={`mt-2 font-semibold ${delta > 0 ? "text-green-700 dark:text-green-300" : delta < 0 ? "text-red-700 dark:text-red-400" : "text-muted"}`}>
                  {delta > 0 ? `Better by ${delta.toFixed(2)}` : delta < 0 ? `Lower by ${Math.abs(delta).toFixed(2)}` : "No change in your PUP grade"}
                </p>
              )}
              {tried && current.pup === null && projected.pup !== null && <p className="mt-2 font-semibold text-ink">This would be your first graded work.</p>}
            </div>
          </div>
        </div>
      )}
    </section>
  );
}

function StudentView({ data }) {
  const { course, assignments, me, scale } = data;
  const sum = me.summary;
  const step = nextStep(sum.percent, scale);
  const standing = sum.pup === null ? "No graded work yet" : sum.pup <= 3 ? "Passing" : "Below passing";
  const breakdown = sum.byType.filter((t) => t.total > 0 || (t.weight ?? 0) > 0);

  return (
    <>
      <div className="grid gap-4 md:grid-cols-3">
        <div className={`${card} border-l-4 border-l-pup-maroon p-6 dark:border-l-pup-gold`}>
          <p className="text-xs font-semibold uppercase tracking-[0.12em] text-muted">PUP grade</p>
          <div className="mt-2 flex items-end gap-3">
            <p className="text-5xl font-extrabold tabular-nums tracking-tight text-accent">{formatPup(sum.pup)}</p>
            {sum.pup !== null && <StatusChip kind={sum.pup <= 3 ? "done" : "missing"}>{standing}</StatusChip>}
          </div>
          <p className="mt-2 text-sm text-muted">
            {sum.percent === null ? "Your grade will appear once work is graded." : `${sum.percent}% overall${sum.weighted ? ", weighted by type" : ", by total points"}`}
          </p>
          {step && <p className="mt-3 text-sm text-ink">About <span className="font-semibold">{step.need} more point{step.need === 1 ? "" : "s"}</span> would reach <span className="font-semibold tabular-nums">{formatPup(step.grade)}</span>.</p>}
        </div>
        <div className={`${card} p-6`}>
          <p className="text-xs font-semibold uppercase tracking-[0.12em] text-muted">Points</p>
          <p className="mt-2 text-3xl font-extrabold tabular-nums tracking-tight text-ink">{sum.earned}<span className="text-lg font-bold text-muted"> / {sum.possible}</span></p>
          <p className="mt-2 text-sm text-muted">{sum.gradedCount} graded assignment{sum.gradedCount === 1 ? "" : "s"}</p>
        </div>
        <div className={`${card} p-6`}>
          <p className="text-xs font-semibold uppercase tracking-[0.12em] text-muted">Missing work</p>
          <p className={`mt-2 text-3xl font-extrabold tabular-nums tracking-tight ${sum.missing > 0 ? "text-red-700 dark:text-red-400" : "text-ink"}`}>{sum.missing}</p>
          <p className="mt-2 text-sm text-muted">Past due and not turned in</p>
        </div>
      </div>

      {breakdown.length > 0 && (
        <section className={`${card} mt-6 p-6`} aria-labelledby="breakdown-title">
          <h3 id="breakdown-title" className="text-lg font-bold tracking-tight text-ink">Grade breakdown</h3>
          <ul className="mt-4 space-y-5">
            {breakdown.map((t) => (
              <li key={t.type}>
                <div className="mb-2 flex flex-wrap items-baseline justify-between gap-2 text-sm">
                  <span className="font-semibold text-ink">{TYPE_PLURALS[t.type]}{t.weight ? <span className="ml-2 font-normal text-muted">{t.weight}% of grade</span> : null}</span>
                  <span className="tabular-nums text-muted">{t.possible > 0 ? <><span className="font-semibold text-ink">{t.earned}/{t.possible}</span> · {t.percent}%</> : "Nothing graded yet"} · {t.gradedCount}/{t.total} graded</span>
                </div>
                <ProgressBar value={t.percent} />
              </li>
            ))}
          </ul>
        </section>
      )}

      {assignments.length === 0 ? (
        <div className="mt-6"><EmptyState icon="clipboard" title="No assignments yet">Your grades will show up here as work is graded.</EmptyState></div>
      ) : (
        <ul className={`${card} mt-6 divide-y divide-line overflow-hidden`}>
          {assignments.map((a, i) => {
            const c = me.cells[i];
            const kind = { graded: "graded", turned_in: "done", missing: "missing", assigned: "assigned" }[c.status];
            return (
              <li key={a.id} className="flex flex-wrap items-center gap-x-4 gap-y-2 px-4 py-4 sm:px-6">
                <a href={`#/c/${course.id}/work/${a.id}`} className="min-w-0 flex-1 rounded-lg focus:outline-none focus-visible:ring-2 focus-visible:ring-pup-gold">
                  <span className="block truncate text-[15px] font-semibold text-ink hover:underline">{a.title}</span>
                  <span className="mt-0.5 block text-xs text-muted">{TYPE_LABELS[a.assessmentType]} · {a.dueDate ? `Due ${formatDateTime(a.dueDate)}` : "No due date"}</span>
                </a>
                {c.status === "graded" ? (
                  <span className="text-right tabular-nums"><span className="font-semibold text-ink">{c.score}<span className="font-normal text-muted"> / {a.points}</span></span><span className="ml-3 text-sm text-muted">{Math.round((c.score / a.points) * 1000) / 10}%</span></span>
                ) : (
                  <StatusChip kind={kind}>{{ turned_in: "Turned in", missing: "Missing", assigned: "Assigned" }[c.status]}</StatusChip>
                )}
              </li>
            );
          })}
        </ul>
      )}

      <WhatIf data={data} />
      <p className="mt-5 text-xs leading-relaxed text-muted">The PUP grade is worked out from the overall percentage, rounded to a whole number.</p>
    </>
  );
}

export default function Performance({ course, isFaculty, reload }) {
  const toast = useToast();
  const [data, setData] = useState(null);
  const [editing, setEditing] = useState(false);

  const load = useCallback(() => {
    api(`/courses/${course.id}/grades`).then(setData).catch((err) => toast(err.message));
  }, [course.id, toast]);
  useEffect(() => {
    load();
  }, [load]);

  return (
    <div>
      <h2 className="mb-5 text-2xl font-bold tracking-tight text-ink">{isFaculty ? "Performance" : "My performance"}</h2>
      {!data ? <Spinner label="Loading grades" /> : isFaculty ? <FacultyBook data={data} course={course} onEditWeights={() => setEditing(true)} /> : <StudentView data={data} />}
      {editing && <SyllabusModal course={course} onClose={() => setEditing(false)} onSaved={() => { setEditing(false); load(); reload(); }} />}
    </div>
  );
}

