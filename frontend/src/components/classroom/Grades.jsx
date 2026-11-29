import { useEffect, useState } from "react";
import { api } from "../../api/client";
import { useToast } from "../Toast";
import { EmptyState, Icon, Spinner, StatusChip, btnSecondary } from "../ui";
import { TYPE_LABELS, formatDateTime, formatPup } from "../../lib/format";

const pct = (n) => (n == null ? "–" : `${n}%`);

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

function FacultyBook({ data }) {
  const { course, assignments, rows } = data;
  return (
    <>
      <div className="mb-4 flex items-center justify-between gap-4">
        <p className="text-sm text-muted">Overall is points earned out of points possible on graded work.</p>
        <button onClick={() => exportCsv(data)} disabled={rows.length === 0} className={btnSecondary}>
          <Icon name="download" className="h-4 w-4" />
          Export CSV
        </button>
      </div>
      {rows.length === 0 ? (
        <EmptyState icon="users" title="No students yet">Grades will appear here once students join and their work is graded.</EmptyState>
      ) : assignments.length === 0 ? (
        <EmptyState icon="clipboard" title="No assignments yet">Create an assignment in Classwork to start the gradebook.</EmptyState>
      ) : (
        <div className="relative overflow-x-auto rounded-2xl border border-line bg-surface shadow-sm">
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
                  {r.cells.map((c, i) => (
                    <td key={assignments[i].id} className="px-4 py-3"><Cell cell={c} points={assignments[i].points} /></td>
                  ))}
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

function StudentBook({ data }) {
  const { course, assignments, me } = data;
  const sum = me.summary;
  return (
    <>
      <div className="mb-6 grid gap-4 sm:grid-cols-3">
        <div className="rounded-2xl bg-pup-maroon p-5 text-white shadow-md">
          <p className="text-xs font-semibold uppercase tracking-[0.14em] text-white/80">PUP grade</p>
          <p className="mt-2 text-4xl font-bold tabular-nums text-pup-gold">{formatPup(sum.pup)}</p>
          <p className="mt-1 text-xs text-white/80">{sum.percent == null ? "No graded work yet" : `Based on ${sum.percent}% overall`}</p>
        </div>
        <div className="rounded-2xl border border-line bg-surface p-5 shadow-sm">
          <p className="text-xs font-semibold uppercase tracking-[0.14em] text-muted">Points</p>
          <p className="mt-2 text-3xl font-bold tabular-nums text-ink">{sum.earned}<span className="text-lg text-muted"> / {sum.possible}</span></p>
          <p className="mt-1 text-xs text-muted">{sum.gradedCount} graded assignment{sum.gradedCount === 1 ? "" : "s"}</p>
        </div>
        <div className="rounded-2xl border border-line bg-surface p-5 shadow-sm">
          <p className="text-xs font-semibold uppercase tracking-[0.14em] text-muted">Missing work</p>
          <p className={`mt-2 text-3xl font-bold tabular-nums ${sum.missing > 0 ? "text-red-700 dark:text-red-400" : "text-ink"}`}>{sum.missing}</p>
          <p className="mt-1 text-xs text-muted">Past due and not turned in</p>
        </div>
      </div>
      {assignments.length === 0 ? (
        <EmptyState icon="clipboard" title="No assignments yet">Your grades will show up here as work is graded.</EmptyState>
      ) : (
        <ul className="divide-y divide-line overflow-hidden rounded-2xl border border-line bg-surface shadow-sm">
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
                  <span className="text-right">
                    <span className="font-semibold text-ink">{c.score}<span className="font-normal text-muted"> / {a.points}</span></span>
                    <span className="ml-3 text-sm text-muted">{Math.round((c.score / a.points) * 1000) / 10}%</span>
                  </span>
                ) : (
                  <StatusChip kind={kind}>{{ turned_in: "Turned in", missing: "Missing", assigned: "Assigned" }[c.status]}</StatusChip>
                )}
              </li>
            );
          })}
        </ul>
      )}
    </>
  );
}

export default function Grades({ courseId, isFaculty }) {
  const toast = useToast();
  const [data, setData] = useState(null);

  useEffect(() => {
    api(`/courses/${courseId}/grades`).then(setData).catch((err) => toast(err.message));
  }, [courseId, toast]);

  return (
    <div>
      <h2 className="mb-5 font-display text-2xl font-bold tracking-wide text-accent">{isFaculty ? "Gradebook" : "My grades"}</h2>
      {!data ? <Spinner label="Loading grades" /> : isFaculty ? <FacultyBook data={data} /> : <StudentBook data={data} />}
      <p className="mt-5 text-xs leading-relaxed text-muted">The PUP grade is worked out from the overall percentage, rounded to a whole number.</p>
    </div>
  );
}
