import { useEffect, useState } from "react";
import { api } from "../api/client";
import { useAuth } from "../context/AuthContext";
import { useToast } from "../components/Toast";
import { usePreview } from "../components/FilePreview";
import PrivateComments from "../components/classroom/PrivateComments";
import { Avatar, EmptyState, Field, FileDrop, Icon, Spinner, StatusChip, btnPrimary, btnSecondary, card } from "../components/ui";
import { WORK_TYPES, extOf, previewKind } from "../lib/fileTypes";
import { TYPE_LABELS, formatBytes, formatDateTime, formatMinutes, workStatus } from "../lib/format";

const STATUS_TEXT = { graded: "text-green-700 dark:text-green-300", done: "text-green-700 dark:text-green-300", late: "text-amber-700 dark:text-amber-300", missing: "text-red-700 dark:text-red-300", assigned: "text-muted" };

// A file as a row that opens the built-in previewer
function FileChip({ name, url }) {
  const preview = usePreview();
  return (
    <button type="button" onClick={() => preview({ url, name: name || `Attachment${extOf(url)}` })} className="flex w-full items-center gap-3 rounded-xl border border-line bg-surface-2 px-4 py-3 text-left transition hover:border-pup-maroon/50 focus:outline-none focus-visible:ring-2 focus-visible:ring-pup-gold dark:hover:border-pup-gold/50">
      <Icon name="file" className="h-5 w-5 shrink-0 text-accent" />
      <span className="min-w-0 flex-1 truncate text-sm font-medium text-ink">{name || "Attachment"}</span>
      <Icon name="eye" className="h-4 w-4 shrink-0 text-muted" />
    </button>
  );
}

// Preview of a file the student just picked, before anything is uploaded
function LocalPreview({ file }) {
  const kind = previewKind(file.name);
  const [url] = useState(() => URL.createObjectURL(file));
  const [text, setText] = useState("");
  useEffect(() => () => URL.revokeObjectURL(url), [url]);
  useEffect(() => {
    if (kind === "text") file.slice(0, 4000).text().then(setText);
  }, [kind, file]);

  return (
    <div className="mt-3 overflow-hidden rounded-xl border border-line bg-surface-2" aria-label={`Preview of ${file.name}`}>
      {kind === "image" && <img src={url} alt={file.name} className="max-h-52 w-full object-contain" />}
      {kind === "pdf" && <iframe src={url} title={`Preview of ${file.name}`} className="h-56 w-full" />}
      {kind === "text" && <pre className="max-h-52 overflow-auto p-3 font-mono text-xs leading-5 text-ink">{text || " "}</pre>}
      {kind === "none" && (
        <p className="flex items-center gap-3 px-4 py-4 text-sm text-muted">
          <Icon name="file" className="h-5 w-5 shrink-0" />
          No preview for {extOf(file.name).slice(1).toUpperCase()} files. {formatBytes(file.size)} ready to turn in.
        </p>
      )}
    </div>
  );
}

// Criteria the student can tick off before turning in (kept on this device only)
function RubricChecklist({ rubric, storageKey }) {
  const [checks, setChecks] = useState(() => {
    try {
      const saved = JSON.parse(localStorage.getItem(storageKey));
      return Array.isArray(saved) ? saved : [];
    } catch {
      return [];
    }
  });
  const toggle = (i) => {
    const next = rubric.map((_, idx) => (idx === i ? !checks[idx] : Boolean(checks[idx])));
    setChecks(next);
    try {
      localStorage.setItem(storageKey, JSON.stringify(next));
    } catch {
      /* storage unavailable: the ticks just will not be remembered */
    }
  };
  const done = rubric.filter((_, i) => checks[i]).length;
  return (
    <fieldset className="mt-5 rounded-xl border border-line p-4">
      <legend className="px-1 text-sm font-semibold text-ink">Before you turn in</legend>
      <ul className="space-y-2">
        {rubric.map((c, i) => (
          <li key={i}>
            <label className="flex cursor-pointer items-start gap-3 text-sm text-ink">
              <input type="checkbox" checked={Boolean(checks[i])} onChange={() => toggle(i)} className="mt-0.5 h-4 w-4 shrink-0 accent-[#800000]" />
              <span><span className={checks[i] ? "text-muted line-through" : ""}>{c.title}</span> <span className="text-xs text-muted">({c.points} pts)</span></span>
            </label>
          </li>
        ))}
      </ul>
      <p className="mt-3 text-xs text-muted" aria-live="polite">{done} of {rubric.length} checked</p>
    </fieldset>
  );
}

function Rubric({ rubric }) {
  const total = rubric.reduce((n, c) => n + c.points, 0);
  return (
    <section className={`${card} p-6 sm:p-8`}>
      <div className="flex items-baseline justify-between gap-3">
        <h2 className="text-lg font-bold tracking-tight text-ink">Rubric</h2>
        <span className="text-sm font-semibold tabular-nums text-muted">{total} points</span>
      </div>
      <ul className="mt-4 divide-y divide-line">
        {rubric.map((c, i) => (
          <li key={i} className="flex items-start justify-between gap-4 py-3">
            <div className="min-w-0">
              <p className="text-sm font-semibold text-ink">{c.title}</p>
              {c.description && <p className="mt-0.5 text-sm leading-relaxed text-muted">{c.description}</p>}
            </div>
            <span className="shrink-0 rounded-full bg-surface-2 px-3 py-1 text-xs font-bold tabular-nums text-ink">{c.points} pts</span>
          </li>
        ))}
      </ul>
    </section>
  );
}

// ---------- Student drawer ----------
function Drawer({ assignment, submission, versions, privateComments, onSaved }) {
  const { user } = useAuth();
  const toast = useToast();
  const [tab, setTab] = useState("submit");
  const [editing, setEditing] = useState(!submission);
  const [file, setFile] = useState(null);
  const [note, setNote] = useState(submission?.note ?? "");
  const [busy, setBusy] = useState(false);
  const status = workStatus(assignment, submission);
  const graded = submission?.score != null;

  async function turnIn(e) {
    e.preventDefault();
    if (!file && !note.trim() && !submission?.fileUrl) {
      toast("Attach a file or write a note before turning in.");
      return;
    }
    const fd = new FormData();
    if (note.trim()) fd.append("note", note);
    if (file) fd.append("file", file);
    setBusy(true);
    try {
      const res = await api(`/assignments/${assignment.id}/submission`, { method: "PUT", body: fd });
      toast(res.report, "success");
      setFile(null);
      setEditing(false);
      onSaved();
    } catch (err) {
      toast(err.message);
    } finally {
      setBusy(false);
    }
  }

  const tabs = [["submit", "Submit"], ["history", `History (${versions.length})`], ["comments", `Comments (${privateComments.length})`]];

  return (
    <section className={`${card} flex flex-col lg:max-h-[calc(100vh-3rem)]`} aria-label="Your submission">
      <header className="flex items-center justify-between gap-3 border-b border-line px-5 py-4">
        <h2 className="text-base font-bold tracking-tight text-ink">Your submission</h2>
        <span className={`text-sm font-semibold ${STATUS_TEXT[status.key]}`}>{status.label}</span>
      </header>
      <div role="tablist" aria-label="Submission sections" className="flex gap-1 border-b border-line px-3">
        {tabs.map(([key, label]) => (
          <button key={key} role="tab" aria-selected={tab === key} onClick={() => setTab(key)} className={`-mb-px border-b-[3px] px-3 py-3 text-sm font-semibold transition focus:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-pup-gold ${tab === key ? "border-pup-maroon text-accent dark:border-pup-gold" : "border-transparent text-muted hover:text-ink"}`}>
            {label}
          </button>
        ))}
      </div>

      <div className="min-h-0 flex-1 overflow-y-auto p-5">
        {tab === "submit" && (
          <>
            {graded && (
              <div className="mb-5 rounded-xl bg-green-50 p-4 dark:bg-green-900/20">
                <p className="text-3xl font-extrabold tabular-nums text-green-800 dark:text-green-200">{submission.score}<span className="text-lg font-bold text-green-700/80 dark:text-green-300/80"> / {assignment.points}</span></p>
                {submission.feedback && <p className="mt-2 whitespace-pre-wrap text-sm leading-relaxed text-ink">{submission.feedback}</p>}
              </div>
            )}

            {submission && !editing && (
              <div className="space-y-3">
                {submission.fileUrl && <FileChip name={submission.fileName} url={submission.fileUrl} />}
                {submission.note && <p className="whitespace-pre-wrap rounded-lg bg-surface-2 px-4 py-3 text-sm leading-relaxed text-ink">{submission.note}</p>}
                <p className="text-xs text-muted">Turned in {formatDateTime(submission.submittedAt)}</p>
                {!graded && <button onClick={() => setEditing(true)} className={`${btnSecondary} w-full`}>Edit submission</button>}
              </div>
            )}

            {editing && !graded && (
              <form onSubmit={turnIn}>
                {submission?.fileUrl && !file && (
                  <div className="mb-3">
                    <p className="mb-1.5 text-xs font-medium text-muted">Current file (choose a new one to replace it)</p>
                    <FileChip name={submission.fileName} url={submission.fileUrl} />
                  </div>
                )}
                <FileDrop file={file} onFile={setFile} accept={WORK_TYPES} maxMb={25} typesLabel="PDF, Word, PowerPoint, Excel, text, code, image or ZIP files" hint="Drop a file here · up to 25 MB" onError={(m) => toast(m)} />
                {file && <LocalPreview file={file} />}
                <div className="mt-4">
                  <Field id="note" as="textarea" rows={3} label="Note to Faculty (optional)" value={note} onChange={(e) => setNote(e.target.value)} placeholder="Add a private note" />
                </div>
                {assignment.rubric && <RubricChecklist rubric={assignment.rubric} storageKey={`scholaris:rubric:${user.id}:${assignment.id}`} />}
                <div className="mt-5 flex gap-3">
                  {submission && <button type="button" onClick={() => { setEditing(false); setFile(null); setNote(submission.note ?? ""); }} className={`${btnSecondary} flex-1`}>Cancel</button>}
                  <button type="submit" disabled={busy} className={`${btnPrimary} flex-1`}>{busy ? "Turning in..." : submission ? "Resubmit" : "Turn in"}</button>
                </div>
              </form>
            )}
          </>
        )}

        {tab === "history" &&
          (versions.length === 0 ? (
            <p className="py-8 text-center text-sm text-muted">Nothing turned in yet. Each time you turn in, a version is saved here.</p>
          ) : (
            <ol className="space-y-4" aria-label="Submission versions">
              {versions.map((v, i) => (
                <li key={v.id} className="rounded-xl border border-line p-4">
                  <div className="mb-2 flex items-center justify-between gap-3">
                    <p className="text-sm font-bold text-ink">Version {versions.length - i}</p>
                    {i === 0 && <StatusChip kind="done">Latest</StatusChip>}
                  </div>
                  <p className="mb-3 text-xs text-muted">{formatDateTime(v.createdAt)}</p>
                  {v.fileUrl ? <FileChip name={v.fileName} url={v.fileUrl} /> : <p className="text-sm text-muted">No file in this version.</p>}
                  {v.note && <p className="mt-3 whitespace-pre-wrap rounded-lg bg-surface-2 px-3 py-2 text-sm text-ink">{v.note}</p>}
                </li>
              ))}
            </ol>
          ))}

        {tab === "comments" && (
          <>
            <PrivateComments assignmentId={assignment.id} comments={privateComments} />
            <p className="mt-4 text-xs text-muted">Only you and your Faculty can see these comments.</p>
          </>
        )}
      </div>
    </section>
  );
}

// ---------- Faculty: one student's work ----------
function GradeRow({ entry, assignment, onGraded }) {
  const toast = useToast();
  const sub = entry.submission;
  const [score, setScore] = useState(sub?.score ?? "");
  const [feedback, setFeedback] = useState(sub?.feedback ?? "");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  async function save(e) {
    e.preventDefault();
    const n = Number(score);
    if (score === "" || Number.isNaN(n) || n < 0 || n > assignment.points) {
      setError(`Enter a score from 0 to ${assignment.points}.`);
      return;
    }
    setError("");
    setBusy(true);
    try {
      const res = await api(`/submissions/${sub.id}/grade`, { method: "PUT", body: { score: n, feedback } });
      toast(res.report, "success");
      onGraded(entry.student.id, res.submission);
    } catch (err) {
      toast(err.message);
    } finally {
      setBusy(false);
    }
  }

  const late = sub && assignment.dueDate && new Date(sub.submittedAt) > new Date(assignment.dueDate);
  const inputCls = "w-full rounded-lg border-[1.5px] bg-surface px-3 py-2 text-sm text-ink outline-none transition";
  const okCls = "border-muted/40 focus:border-pup-maroon focus:shadow-[0_0_0_3px_rgba(128,0,0,0.15)] dark:focus:border-pup-gold dark:focus:shadow-[0_0_0_3px_rgba(242,183,5,0.25)]";

  return (
    <li className="p-4 sm:px-6">
      <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
        <Avatar name={entry.student.name} />
        <div className="min-w-0 flex-1 leading-tight">
          <p className="truncate text-sm font-semibold text-ink">{entry.student.name}</p>
          <p className="mt-0.5 text-xs text-muted">{entry.student.schoolId} · {entry.section}</p>
        </div>
        {sub ? (
          <span className={`text-xs font-semibold ${sub.score != null ? STATUS_TEXT.graded : late ? STATUS_TEXT.late : STATUS_TEXT.done}`}>
            {sub.score != null ? "Graded" : late ? "Turned in late" : "Turned in"}
            {entry.versions.length > 1 && <span className="ml-2 font-normal text-muted">· {entry.versions.length} versions</span>}
          </span>
        ) : (
          <span className="text-xs font-semibold text-muted">Not turned in</span>
        )}
      </div>

      {sub && (
        <form onSubmit={save} noValidate className="mt-4 space-y-3 sm:pl-14">
          {sub.fileUrl && <FileChip name={sub.fileName} url={sub.fileUrl} />}
          {sub.note && <p className="whitespace-pre-wrap rounded-lg bg-surface-2 px-4 py-3 text-sm leading-relaxed text-ink">{sub.note}</p>}
          <div className="flex flex-wrap items-start gap-3">
            <div className="w-28">
              <label htmlFor={`score-${sub.id}`} className="mb-1 block text-xs font-medium text-muted">Score / {assignment.points}</label>
              <input id={`score-${sub.id}`} type="number" min="0" max={assignment.points} step="any" value={score} onChange={(e) => setScore(e.target.value)} aria-invalid={Boolean(error)} className={`${inputCls} ${error ? "border-red-600" : okCls}`} />
            </div>
            <div className="min-w-[12rem] flex-1">
              <label htmlFor={`fb-${sub.id}`} className="mb-1 block text-xs font-medium text-muted">Feedback (optional)</label>
              <input id={`fb-${sub.id}`} value={feedback} onChange={(e) => setFeedback(e.target.value)} className={`${inputCls} ${okCls}`} />
            </div>
            <button type="submit" disabled={busy} className={`${btnPrimary} mt-5`}>{busy ? "Saving..." : sub.score != null ? "Update grade" : "Save grade"}</button>
          </div>
          {error && <p className="flex items-center gap-1.5 text-sm text-red-600 dark:text-red-400"><Icon name="alert" className="h-4 w-4" />{error}</p>}
        </form>
      )}

      <div className="mt-3 border-t border-line pt-3 sm:pl-14">
        <PrivateComments collapsible assignmentId={assignment.id} studentId={entry.student.id} comments={entry.privateComments} />
      </div>
    </li>
  );
}

export default function Assignment({ route }) {
  const { user } = useAuth();
  const toast = useToast();
  const [data, setData] = useState(null);
  const [error, setError] = useState(null);
  const isFaculty = user.role === "FACULTY";

  const load = () => api(`/assignments/${route.assignmentId}`).then(setData).catch((err) => setError(err.message));
  // App.jsx remounts this page (key) for each assignment, so state starts fresh
  useEffect(() => {
    load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [route.assignmentId]);

  if (error) {
    return (
      <main className="mx-auto max-w-2xl px-4 py-16">
        <EmptyState icon="alert" title="We could not open this assignment" action={<a href={`#/c/${route.courseId}/assessments`} className={btnPrimary}>Back to assessments</a>}>{error}</EmptyState>
      </main>
    );
  }
  if (!data) return <Spinner label="Loading assignment" />;

  const { assignment, course } = data;
  const roster = data.roster ?? [];
  const stats = { turnedIn: roster.filter((r) => r.submission).length, graded: roster.filter((r) => r.submission?.score != null).length };
  const status = !isFaculty ? workStatus(assignment, data.submission) : null;

  async function restore() {
    try {
      const res = await api(`/assignments/${assignment.id}/archive`, { method: "PATCH", body: { archived: false } });
      setData((d) => ({ ...d, assignment: res.assignment }));
      toast(res.report, "success");
    } catch (err) {
      toast(err.message);
    }
  }
  const onGraded = (studentId, submission) => setData((d) => ({ ...d, roster: d.roster.map((r) => (r.student.id === studentId ? { ...r, submission } : r)) }));

  return (
    <main className="mx-auto max-w-6xl px-4 py-8 sm:px-8">
      <a href={`#/c/${course.id}/assessments`} className="mb-5 inline-flex items-center gap-2 rounded-lg py-1 text-sm font-semibold text-accent hover:underline focus:outline-none focus-visible:ring-2 focus-visible:ring-pup-gold">
        <Icon name="back" className="h-4 w-4" />
        {course.code} · {course.title}
      </a>

      {isFaculty && assignment.isArchived && (
        <div role="status" className="mb-6 flex flex-wrap items-center gap-3 rounded-xl border border-line bg-surface-2 px-5 py-4 text-sm text-ink">
          <Icon name="archive" className="h-5 w-5 shrink-0 text-accent" />
          <span className="min-w-0 flex-1">This assignment is archived. Students cannot see it.</span>
          <button onClick={restore} className={btnSecondary}><Icon name="restore" className="h-4 w-4" />Restore</button>
        </div>
      )}

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-[minmax(0,1fr)_25rem]">
        <div className="min-w-0 space-y-6">
          <article className={`${card} p-6 sm:p-8`}>
            <div className="flex flex-wrap items-center gap-2 text-xs font-semibold">
              <span className="rounded bg-surface-2 px-2 py-1 text-muted">{TYPE_LABELS[assignment.assessmentType]}</span>
              {status && <StatusChip kind={status.key}>{status.label}</StatusChip>}
            </div>
            <h1 className="mt-3 text-2xl font-extrabold leading-snug tracking-tight text-ink sm:text-3xl">{assignment.title}</h1>
            <p className="mt-2 text-sm text-muted">{course.faculty.name} · Posted {formatDateTime(assignment.createdAt)}{assignment.editedAt ? " · Edited" : ""}</p>
            <dl className="mt-6 flex flex-wrap gap-x-8 gap-y-3 border-y border-line py-4 text-sm">
              <div><dt className="sr-only">Points</dt><dd><span className="font-bold tabular-nums text-ink">{assignment.points}</span> <span className="text-muted">points</span></dd></div>
              <div><dt className="sr-only">Due</dt><dd className="flex items-center gap-1.5 text-muted"><Icon name="clock" className="h-4 w-4" />{assignment.dueDate ? `Due ${formatDateTime(assignment.dueDate)}` : "No due date"}</dd></div>
              {assignment.estimatedMinutes && <div><dt className="sr-only">Estimated time</dt><dd className="flex items-center gap-1.5 text-muted"><Icon name="timer" className="h-4 w-4" />About {formatMinutes(assignment.estimatedMinutes)}</dd></div>}
            </dl>
            <h2 className="mt-6 text-sm font-semibold uppercase tracking-[0.12em] text-muted">Instructions</h2>
            <p className="mt-2 whitespace-pre-wrap text-[15px] leading-relaxed text-ink">{assignment.instructions || "No instructions were added."}</p>
            {assignment.fileUrl && (
              <div className="mt-6 max-w-md">
                <p className="mb-2 text-xs font-semibold uppercase tracking-wider text-muted">Attachment</p>
                <FileChip name={assignment.fileName} url={assignment.fileUrl} />
              </div>
            )}
          </article>

          {assignment.rubric && <Rubric rubric={assignment.rubric} />}

          {isFaculty && (
            <section>
              <h2 className="mb-3 text-lg font-bold tracking-tight text-ink">Student work</h2>
              {roster.length === 0 ? (
                <p className="rounded-2xl border border-dashed border-line bg-surface px-6 py-10 text-center text-sm text-muted">No students have joined this class yet.</p>
              ) : (
                <ul className={`${card} divide-y divide-line overflow-hidden`}>
                  {roster.map((r) => <GradeRow key={r.student.id + (r.submission?.submittedAt ?? "")} entry={r} assignment={assignment} onGraded={onGraded} />)}
                </ul>
              )}
            </section>
          )}
        </div>

        {isFaculty ? (
          <aside className={`${card} grid h-fit grid-cols-3 gap-3 p-5 text-center lg:sticky lg:top-6`}>
            {[[stats.turnedIn, "Turned in"], [roster.length - stats.turnedIn, "Assigned"], [stats.graded, "Graded"]].map(([n, label]) => (
              <div key={label}>
                <p className="text-3xl font-extrabold tabular-nums text-accent">{n}</p>
                <p className="mt-1 text-xs font-medium text-muted">{label}</p>
              </div>
            ))}
          </aside>
        ) : (
          <div className="h-fit lg:sticky lg:top-6">
            <Drawer key={data.submission?.submittedAt ?? "new"} assignment={assignment} submission={data.submission} versions={data.versions} privateComments={data.privateComments} onSaved={load} />
          </div>
        )}
      </div>
    </main>
  );
}
