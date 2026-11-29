import { useState } from "react";
import { api } from "../../api/client";
import { useToast } from "../Toast";
import { usePreview } from "../FilePreview";
import { EmptyState, Icon, ProgressRing, StatusChip, btnPrimary, card } from "../ui";
import { MaterialModal, TopicModal } from "./WorkModals";
import { TYPE_LABELS, formatBytes, formatDateTime, formatMinutes, workStatus } from "../../lib/format";
import { extOf } from "../../lib/fileTypes";

const totalMinutes = (items) => items.reduce((n, i) => n + (i.estimatedMinutes ?? 0), 0);
const fileLabel = (m) => (m.title.includes(".") ? m.title : `${m.title}${extOf(m.fileUrl)}`);

export default function Modules({ data, setData, reload }) {
  const toast = useToast();
  const preview = usePreview();
  const isFaculty = data.role === "FACULTY";
  const courseId = data.course.id;
  const [closed, setClosed] = useState({});
  const [menu, setMenu] = useState(false);
  const [modal, setModal] = useState(null);

  const topics = data.topics;
  const live = data.assignments.filter((a) => !a.isArchived);
  const topicNames = new Set(topics.map((t) => t.name.toLowerCase()));

  // Units: each module (topic) holds its readings and activities; leftovers get their own unit
  const units = topics.map((t) => ({
    key: `t${t.id}`,
    topic: t,
    title: t.name,
    assignments: live.filter((a) => a.topicId === t.id),
    materials: data.materials.filter((m) => m.moduleTitle.toLowerCase() === t.name.toLowerCase()),
  }));
  for (const m of data.materials) {
    if (topicNames.has(m.moduleTitle.toLowerCase())) continue;
    let u = units.find((x) => x.key === `m${m.moduleTitle}`);
    if (!u) units.push((u = { key: `m${m.moduleTitle}`, title: m.moduleTitle, assignments: [], materials: [] }));
    u.materials.push(m);
  }
  const loose = live.filter((a) => !a.topicId);
  if (loose.length) units.push({ key: "loose", title: "Other assignments", assignments: loose, materials: [] });
  const shown = units.filter((u) => isFaculty || u.assignments.length + u.materials.length > 0);

  const matDone = (m) => Boolean(m.completed);
  const asgDone = (a) => Boolean(a.submission);
  const counts = (u) => {
    const total = u.assignments.length + u.materials.length;
    const done = u.materials.filter(matDone).length + u.assignments.filter(asgDone).length;
    return { total, done };
  };
  const all = shown.reduce((acc, u) => { const c = counts(u); return { total: acc.total + c.total, done: acc.done + c.done }; }, { total: 0, done: 0 });
  const allMinutesLeft = totalMinutes([...shown.flatMap((u) => u.materials.filter((m) => !matDone(m))), ...shown.flatMap((u) => u.assignments.filter((a) => !asgDone(a)))]);

  async function toggleReading(m) {
    const next = !m.completed;
    setData((d) => ({ ...d, materials: d.materials.map((x) => (x.id === m.id ? { ...x, completed: next } : x)) }));
    try {
      await api(`/materials/${m.id}/progress`, { method: "PUT", body: { completed: next } });
    } catch (err) {
      setData((d) => ({ ...d, materials: d.materials.map((x) => (x.id === m.id ? { ...x, completed: !next } : x)) }));
      toast(err.message);
    }
  }

  async function toggleVisibility(m) {
    try {
      const res = await api(`/materials/${m.id}/visibility`, { method: "PATCH", body: { visible: !m.isVisibleToStudents } });
      toast(res.report, "success");
      reload();
    } catch (err) {
      toast(err.message);
    }
  }

  const toggleUnit = (key) => setClosed((c) => ({ ...c, [key]: !c[key] }));
  const allClosed = shown.length > 0 && shown.every((u) => closed[u.key]);
  const moduleNames = units.map((u) => u.title);

  const readingRow = (m) => (
    <li key={m.id} className={`flex items-center gap-3 px-5 py-3.5 ${!m.isVisibleToStudents ? "opacity-60" : ""}`}>
      {!isFaculty && (
        <button
          role="checkbox"
          aria-checked={Boolean(m.completed)}
          aria-label={`Mark ${m.title} as ${m.completed ? "not done" : "done"}`}
          onClick={() => toggleReading(m)}
          className={`inline-flex h-6 w-6 shrink-0 items-center justify-center rounded-md border-2 transition focus:outline-none focus-visible:ring-2 focus-visible:ring-pup-gold ${m.completed ? "border-green-600 bg-green-600 text-white" : "border-muted/50 bg-surface text-transparent hover:border-pup-maroon dark:hover:border-pup-gold"}`}
        >
          <Icon name="check" className="h-4 w-4" />
        </button>
      )}
      <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-surface-2 text-accent"><Icon name="file" /></span>
      <button onClick={() => preview({ url: m.fileUrl, name: fileLabel(m) })} className="min-w-0 flex-1 rounded-lg text-left focus:outline-none focus-visible:ring-2 focus-visible:ring-pup-gold">
        <span className={`block truncate text-[15px] font-semibold text-ink hover:underline ${m.completed ? "text-muted line-through" : ""}`}>{m.title}</span>
        <span className="mt-0.5 block text-xs text-muted">Reading · {m.fileType} · {formatBytes(m.fileSizeBytes)}{m.targetSection ? ` · ${m.targetSection}` : ""}</span>
      </button>
      {m.estimatedMinutes && <span className="hidden shrink-0 items-center gap-1 text-xs text-muted sm:inline-flex"><Icon name="clock" className="h-3.5 w-3.5" />{formatMinutes(m.estimatedMinutes)}</span>}
      {isFaculty && (
        <>
          {!m.isVisibleToStudents && <StatusChip kind="hidden">Hidden</StatusChip>}
          <button onClick={() => toggleVisibility(m)} aria-label={m.isVisibleToStudents ? `Hide ${m.title} from students` : `Show ${m.title} to students`} title={m.isVisibleToStudents ? "Hide from students" : "Show to students"} className="inline-flex h-10 w-10 items-center justify-center rounded-lg text-muted transition hover:bg-surface-2 hover:text-ink focus:outline-none focus-visible:ring-2 focus-visible:ring-pup-gold">
            <Icon name={m.isVisibleToStudents ? "eye" : "eyeoff"} />
          </button>
        </>
      )}
    </li>
  );

  const activityRow = (a) => {
    const done = asgDone(a);
    const st = !isFaculty ? workStatus(a, a.submission) : null;
    return (
      <li key={a.id} className="flex items-center gap-3 px-5 py-3.5">
        {!isFaculty && <Icon name={done ? "checkcircle" : "circle"} className={`h-6 w-6 shrink-0 ${done ? "text-green-600" : "text-muted/50"}`} />}
        <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-pup-maroon/10 text-accent"><Icon name="clipboard" /></span>
        <a href={`#/c/${courseId}/work/${a.id}`} className="min-w-0 flex-1 rounded-lg focus:outline-none focus-visible:ring-2 focus-visible:ring-pup-gold">
          <span className="block truncate text-[15px] font-semibold text-ink hover:underline">{a.title}</span>
          <span className="mt-0.5 block text-xs text-muted">{TYPE_LABELS[a.assessmentType]} · {a.dueDate ? `Due ${formatDateTime(a.dueDate)}` : "No due date"} · {a.points} points</span>
        </a>
        {a.estimatedMinutes && <span className="hidden shrink-0 items-center gap-1 text-xs text-muted sm:inline-flex"><Icon name="clock" className="h-3.5 w-3.5" />{formatMinutes(a.estimatedMinutes)}</span>}
        {isFaculty ? <span className="shrink-0 text-right text-xs text-muted"><span className="block text-sm font-semibold text-ink">{a.stats.turnedIn} of {a.stats.total}</span>turned in</span> : <StatusChip kind={st.key}>{st.label}</StatusChip>}
      </li>
    );
  };

  return (
    <div>
      <div className="mb-6 flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-4">
          {!isFaculty && all.total > 0 && <ProgressRing value={Math.round((all.done / all.total) * 100)} size={60} />}
          <div>
            <h2 className="text-2xl font-bold tracking-tight text-ink">Modules</h2>
            <p className="mt-0.5 text-sm text-muted">
              {isFaculty
                ? "Readings and activities, organized into modules."
                : all.total === 0
                  ? "Nothing has been posted yet."
                  : `${all.done} of ${all.total} completed${allMinutesLeft ? ` · about ${formatMinutes(allMinutesLeft)} left` : ""}`}
            </p>
          </div>
        </div>
        <div className="flex items-center gap-2">
          {shown.length > 1 && (
            <button onClick={() => setClosed(allClosed ? {} : Object.fromEntries(shown.map((u) => [u.key, true])))} className="rounded-lg px-3 py-2 text-sm font-semibold text-accent hover:bg-pup-maroon/10 focus:outline-none focus-visible:ring-2 focus-visible:ring-pup-gold dark:hover:bg-pup-gold/10">
              {allClosed ? "Expand all" : "Collapse all"}
            </button>
          )}
          {isFaculty && (
            <div className="relative">
              <button onClick={() => setMenu((v) => !v)} aria-expanded={menu} aria-haspopup="menu" className={btnPrimary}>
                <Icon name="plus" className="h-5 w-5" />
                Create
                <Icon name="chevdown" className="h-4 w-4" />
              </button>
              {menu && (
                <>
                  <button className="fixed inset-0 z-10 cursor-default" aria-label="Close menu" tabIndex={-1} onClick={() => setMenu(false)} />
                  <div role="menu" className="absolute right-0 z-20 mt-2 w-60 overflow-hidden rounded-xl border border-line bg-surface py-1 shadow-xl">
                    {[["material", "upload", "Reading (PPT, PDF)"], ["topic", "layers", "Module"]].map(([kind, icon, label]) => (
                      <button key={kind} role="menuitem" onClick={() => { setMenu(false); setModal({ kind }); }} className="flex w-full items-center gap-3 px-4 py-3 text-left text-sm font-medium text-ink hover:bg-surface-2 focus:bg-surface-2 focus:outline-none">
                        <Icon name={icon} className="h-5 w-5 text-accent" />
                        {label}
                      </button>
                    ))}
                    <p className="border-t border-line px-4 py-3 text-xs text-muted">Assignments are created in Assessments.</p>
                  </div>
                </>
              )}
            </div>
          )}
        </div>
      </div>

      {shown.length === 0 ? (
        <EmptyState icon="layers" title="No modules yet">{isFaculty ? "Create a module, then upload readings and add assignments to it." : "Your Faculty has not posted any modules yet."}</EmptyState>
      ) : (
        <div className="space-y-4">
          {shown.map((u, idx) => {
            const { total, done } = counts(u);
            const minutes = totalMinutes([...u.materials, ...u.assignments]);
            const open = !closed[u.key];
            const complete = !isFaculty && total > 0 && done === total;
            return (
              <section key={u.key} className={`${card} overflow-hidden`}>
                <div className="flex items-center">
                  <button onClick={() => toggleUnit(u.key)} aria-expanded={open} className="flex min-w-0 flex-1 items-center gap-4 px-5 py-4 text-left focus:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-pup-gold">
                    <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-surface-2 text-sm font-bold tabular-nums text-accent">{idx + 1}</span>
                    <span className="min-w-0 flex-1">
                      <span className="block truncate text-base font-bold tracking-tight text-ink">{u.title}</span>
                      <span className="mt-0.5 block text-xs text-muted">{total} item{total === 1 ? "" : "s"}{minutes ? ` · about ${formatMinutes(minutes)}` : ""}</span>
                    </span>
                    {!isFaculty && total > 0 && (complete ? <StatusChip kind="done">Complete</StatusChip> : <span className="shrink-0 text-xs font-semibold tabular-nums text-muted">{done}/{total}</span>)}
                    <Icon name="chevright" className={`h-5 w-5 shrink-0 text-muted transition-transform ${open ? "rotate-90" : ""}`} />
                  </button>
                  {isFaculty && u.topic && (
                    <button onClick={() => setModal({ kind: "topic", item: u.topic })} aria-label={`Rename module ${u.title}`} title="Rename module" className="mr-3 inline-flex h-9 w-9 items-center justify-center rounded-lg text-muted transition hover:bg-surface-2 hover:text-ink focus:outline-none focus-visible:ring-2 focus-visible:ring-pup-gold">
                      <Icon name="edit" className="h-4 w-4" />
                    </button>
                  )}
                </div>
                {open && (
                  total === 0 ? (
                    <p className="border-t border-line px-5 py-6 text-center text-sm text-muted">Nothing in this module yet.</p>
                  ) : (
                    <ul className="divide-y divide-line border-t border-line">
                      {u.materials.map(readingRow)}
                      {u.assignments.map(activityRow)}
                    </ul>
                  )
                )}
              </section>
            );
          })}
        </div>
      )}

      {modal?.kind === "material" && <MaterialModal courseId={courseId} modules={moduleNames} onClose={() => setModal(null)} onCreated={() => { setModal(null); reload(); }} />}
      {modal?.kind === "topic" && <TopicModal courseId={courseId} topic={modal.item} onClose={() => setModal(null)} onSaved={() => { setModal(null); reload(); }} />}
    </div>
  );
}

