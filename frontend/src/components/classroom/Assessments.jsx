import { useState } from "react";
import { api } from "../../api/client";
import { useToast } from "../Toast";
import { ActionMenu, EmptyState, Icon, StatusChip, btnPrimary, btnSecondary, card } from "../ui";
import { AssignmentModal } from "./WorkModals";
import { TYPE_LABELS, TYPE_PLURALS, formatDateTime, formatMinutes, workStatus } from "../../lib/format";

const STUDENT_STATUS = [["all", "All statuses"], ["assigned", "To do"], ["missing", "Missing"], ["done", "Turned in"], ["graded", "Graded"]];
const FACULTY_STATUS = [["all", "All statuses"], ["review", "Needs grading"], ["finished", "All graded"], ["empty", "No submissions yet"]];

const selectCls = "rounded-lg border-[1.5px] border-muted/40 bg-surface px-3 py-2 text-sm text-ink outline-none focus:border-pup-maroon focus:shadow-[0_0_0_3px_rgba(128,0,0,0.15)] dark:focus:border-pup-gold";

export default function Assessments({ data, reload }) {
  const toast = useToast();
  const isFaculty = data.role === "FACULTY";
  const courseId = data.course.id;
  const [type, setType] = useState("ALL");
  const [status, setStatus] = useState("all");
  const [modal, setModal] = useState(null); // { item? }
  const [showArchived, setShowArchived] = useState(false);

  const active = data.assignments.filter((a) => !a.isArchived);
  const archived = data.assignments.filter((a) => a.isArchived);

  const statusKey = (a) => {
    if (isFaculty) {
      const { turnedIn, graded } = a.stats;
      return turnedIn === 0 ? "empty" : graded === turnedIn ? "finished" : "review";
    }
    const k = workStatus(a, a.submission).key;
    return k === "late" ? "done" : k;
  };

  const due = (a) => (a.dueDate ? new Date(a.dueDate).getTime() : Infinity);
  const shown = active
    .filter((a) => (type === "ALL" || a.assessmentType === type) && (status === "all" || statusKey(a) === status))
    .sort((x, y) => due(x) - due(y) || new Date(y.createdAt) - new Date(x.createdAt));

  async function archive(a, value) {
    try {
      const res = await api(`/assignments/${a.id}/archive`, { method: "PATCH", body: { archived: value } });
      toast(res.report, "success");
      reload();
    } catch (err) {
      toast(err.message);
    }
  }

  const row = (a, isArchived = false) => {
    const st = !isFaculty ? workStatus(a, a.submission) : null;
    return (
      <li key={a.id} className={`${card} flex items-center gap-4 p-4 sm:px-6 ${isArchived ? "opacity-70" : ""}`}>
        <a href={`#/c/${courseId}/work/${a.id}`} className="flex min-w-0 flex-1 items-center gap-4 rounded-lg focus:outline-none focus-visible:ring-2 focus-visible:ring-pup-gold">
          <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-pup-maroon/10 text-accent"><Icon name="clipboard" /></span>
          <span className="min-w-0">
            <span className="block truncate text-[15px] font-semibold text-ink hover:underline">{a.title}</span>
            <span className="mt-1 flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-muted">
              <span className="rounded bg-surface-2 px-2 py-0.5 font-semibold">{TYPE_LABELS[a.assessmentType]}</span>
              <span>{a.dueDate ? `Due ${formatDateTime(a.dueDate)}` : "No due date"}</span>
              <span>· {a.points} points</span>
              {a.estimatedMinutes && <span>· about {formatMinutes(a.estimatedMinutes)}</span>}
              {a.editedAt && <span>· Edited</span>}
            </span>
          </span>
        </a>
        <div className="flex shrink-0 items-center gap-2">
          {isFaculty ? (
            <>
              <span className="mr-1 text-right text-xs leading-tight text-muted"><span className="block text-sm font-semibold text-ink">{a.stats.turnedIn} of {a.stats.total}</span>turned in</span>
              {isArchived ? (
                <button onClick={() => archive(a, false)} className={`${btnSecondary} !px-3 !py-2`}><Icon name="restore" className="h-4 w-4" />Restore</button>
              ) : (
                <ActionMenu label={`Options for ${a.title}`} items={[{ label: "Edit", icon: "edit", onClick: () => setModal({ item: a }) }, { label: "Archive", icon: "archive", onClick: () => archive(a, true) }]} />
              )}
            </>
          ) : (
            <StatusChip kind={st.key}>{st.label}</StatusChip>
          )}
        </div>
      </li>
    );
  };

  const typeChips = [["ALL", "All", active.length], ...Object.keys(TYPE_LABELS).map((k) => [k, TYPE_PLURALS[k], active.filter((a) => a.assessmentType === k).length])];

  return (
    <div>
      <div className="mb-5 flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 className="text-2xl font-bold tracking-tight text-ink">Assessments</h2>
          <p className="mt-0.5 text-sm text-muted">Quizzes, activities, exams and projects.</p>
        </div>
        {isFaculty && (
          <button onClick={() => setModal({})} className={btnPrimary}>
            <Icon name="plus" className="h-5 w-5" />
            Create assignment
          </button>
        )}
      </div>

      {active.length > 0 && (
        <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
          <div role="group" aria-label="Filter by type" className="flex flex-wrap gap-2">
            {typeChips.map(([key, label, count]) => (
              <button key={key} aria-pressed={type === key} onClick={() => setType(key)} className={`rounded-full border px-4 py-1.5 text-sm font-semibold transition focus:outline-none focus-visible:ring-2 focus-visible:ring-pup-gold ${type === key ? "border-pup-maroon bg-pup-maroon text-white" : "border-line bg-surface text-muted hover:text-ink"}`}>
                {label} <span className={type === key ? "text-white/80" : "text-muted/80"}>{count}</span>
              </button>
            ))}
          </div>
          <select aria-label="Filter by status" value={status} onChange={(e) => setStatus(e.target.value)} className={selectCls}>
            {(isFaculty ? FACULTY_STATUS : STUDENT_STATUS).map(([k, l]) => <option key={k} value={k}>{l}</option>)}
          </select>
        </div>
      )}

      {active.length === 0 ? (
        <EmptyState icon="clipboard" title="No assessments yet">{isFaculty ? "Use Create assignment to post the first one." : "Your Faculty has not posted any assessments yet."}</EmptyState>
      ) : shown.length === 0 ? (
        <EmptyState icon="search" title="Nothing matches these filters">Try a different type or status.</EmptyState>
      ) : (
        <ul className="space-y-3">{shown.map((a) => row(a))}</ul>
      )}

      {isFaculty && archived.length > 0 && (
        <div className="mt-10">
          <button onClick={() => setShowArchived((v) => !v)} aria-expanded={showArchived} className="flex w-full items-center justify-between rounded-xl border border-line bg-surface px-5 py-3 text-left text-sm font-semibold text-muted transition hover:text-ink focus:outline-none focus-visible:ring-2 focus-visible:ring-pup-gold">
            <span className="flex items-center gap-2"><Icon name="archive" className="h-4 w-4" />Archived assignments ({archived.length})</span>
            <Icon name="chevdown" className={`h-4 w-4 transition-transform ${showArchived ? "rotate-180" : ""}`} />
          </button>
          {showArchived && <ul className="mt-3 space-y-3">{archived.map((a) => row(a, true))}</ul>}
        </div>
      )}

      {modal && <AssignmentModal courseId={courseId} topics={data.topics} assignment={modal.item} onClose={() => setModal(null)} onSaved={() => { setModal(null); reload(); }} />}
    </div>
  );
}
