import { useState } from "react";
import { api } from "../../api/client";
import { useToast } from "../Toast";
import { Alert, Field, FileDrop, Icon, Modal, btnPrimary, btnSecondary } from "../ui";
import { MATERIAL_TYPES, WORK_TYPES } from "../../lib/fileTypes";
import { TYPE_LABELS, toLocalInput } from "../../lib/format";


function Actions({ onClose, busy, label, busyLabel }) {
  return (
    <div className="mt-6 flex justify-end gap-3">
      <button type="button" onClick={onClose} className={btnSecondary}>Cancel</button>
      <button type="submit" disabled={busy} className={btnPrimary}>{busy ? busyLabel : label}</button>
    </div>
  );
}

const NEW_TOPIC = "__new__";

const minutesError = (v) => {
  if (v === "") return "";
  const n = Number(v);
  return Number.isInteger(n) && n >= 1 && n <= 600 ? "" : "Enter whole minutes from 1 to 600.";
};

// Rubric rows: a title, points and an optional description. They must add up to the assignment's points.
function RubricEditor({ rubric, setRubric, points, error }) {
  const total = rubric.reduce((n, c) => n + (Number(c.points) || 0), 0);
  const set = (i, key, value) => setRubric((r) => r.map((c, idx) => (idx === i ? { ...c, [key]: value } : c)));
  return (
    <fieldset className="mb-4">
      <legend className="mb-1.5 text-sm font-medium text-ink">Rubric (optional)</legend>
      {rubric.length > 0 && (
        <ul className="space-y-3">
          {rubric.map((c, i) => (
            <li key={i} className="rounded-lg border border-line bg-surface-2 p-3">
              <div className="flex gap-2">
                <input aria-label={`Criterion ${i + 1} title`} value={c.title} onChange={(e) => set(i, "title", e.target.value)} placeholder="Criterion, e.g. Layout" className="min-w-0 flex-1 rounded-lg border-[1.5px] border-muted/40 bg-surface px-3 py-2 text-sm text-ink outline-none focus:border-pup-maroon dark:focus:border-pup-gold" />
                <input aria-label={`Criterion ${i + 1} points`} type="number" min="1" value={c.points} onChange={(e) => set(i, "points", e.target.value)} className="w-20 rounded-lg border-[1.5px] border-muted/40 bg-surface px-3 py-2 text-sm text-ink outline-none focus:border-pup-maroon dark:focus:border-pup-gold" />
                <button type="button" onClick={() => setRubric((r) => r.filter((_, idx) => idx !== i))} aria-label={`Remove criterion ${i + 1}`} className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-lg text-muted hover:bg-line/60 hover:text-ink focus:outline-none focus-visible:ring-2 focus-visible:ring-pup-gold">
                  <Icon name="x" className="h-4 w-4" />
                </button>
              </div>
              <input aria-label={`Criterion ${i + 1} description`} value={c.description ?? ""} onChange={(e) => set(i, "description", e.target.value)} placeholder="Description (optional)" className="mt-2 w-full rounded-lg border-[1.5px] border-muted/40 bg-surface px-3 py-2 text-xs text-ink outline-none focus:border-pup-maroon dark:focus:border-pup-gold" />
            </li>
          ))}
        </ul>
      )}
      <div className="mt-3 flex items-center justify-between gap-3">
        <button type="button" onClick={() => setRubric((r) => [...r, { title: "", points: "", description: "" }])} className={`${btnSecondary} !px-3 !py-2`}>
          <Icon name="plus" className="h-4 w-4" />
          Add criterion
        </button>
        {rubric.length > 0 && (
          <span className={`text-sm font-semibold tabular-nums ${total === Number(points) ? "text-green-700 dark:text-green-300" : "text-red-700 dark:text-red-400"}`}>
            {total} of {points || 0} points
          </span>
        )}
      </div>
      {error && <p className="mt-2 flex items-start gap-1.5 text-sm text-red-600 dark:text-red-400"><Icon name="alert" className="mt-0.5 h-4 w-4 shrink-0" />{error}</p>}
    </fieldset>
  );
}

// Create an assignment, or edit one when `assignment` is given (attachments cannot change after posting)
export function AssignmentModal({ courseId, topics, assignment, onClose, onSaved }) {
  const toast = useToast();
  const editing = Boolean(assignment);
  const [form, setForm] = useState({
    title: assignment?.title ?? "",
    assessmentType: assignment?.assessmentType ?? "ACTIVITY",
    topic: assignment?.topicId ?? "",
    newTopic: "",
    instructions: assignment?.instructions ?? "",
    points: String(assignment?.points ?? 100),
    due: toLocalInput(assignment?.dueDate),
    minutes: assignment?.estimatedMinutes ? String(assignment.estimatedMinutes) : "",
  });
  const [rubric, setRubric] = useState(() => (assignment?.rubric ?? []).map((c) => ({ title: c.title, points: String(c.points), description: c.description ?? "" })));
  const [file, setFile] = useState(null);
  const [errors, setErrors] = useState({});
  const [formError, setFormError] = useState("");
  const [busy, setBusy] = useState(false);
  const set = (k) => (e) => setForm((f) => ({ ...f, [k]: e.target.value }));

  async function submit(e) {
    e.preventDefault();
    const next = {};
    const pts = Number(form.points);
    if (!form.title.trim()) next.title = "Assignment title is required.";
    if (!Number.isInteger(pts) || pts < 1 || pts > 1000) next.points = "Enter whole points from 1 to 1000.";
    if (form.due && Number.isNaN(new Date(form.due).getTime())) next.due = "Due date is invalid.";
    if (form.topic === NEW_TOPIC && !form.newTopic.trim()) next.newTopic = "Enter a name for the new topic.";
    if (minutesError(form.minutes)) next.minutes = minutesError(form.minutes);
    if (rubric.length > 0) {
      const bad = rubric.some((c) => !c.title.trim() || !Number.isInteger(Number(c.points)) || Number(c.points) < 1);
      const total = rubric.reduce((n, c) => n + (Number(c.points) || 0), 0);
      if (bad) next.rubric = "Each criterion needs a title and whole points of at least 1.";
      else if (total !== pts) next.rubric = `Rubric points add up to ${total}, but the assignment is worth ${pts}.`;
    }
    setErrors(next);
    setFormError("");
    if (Object.keys(next).length) return;

    const cleanRubric = rubric.map((c) => ({ title: c.title.trim(), points: Number(c.points), ...(c.description?.trim() ? { description: c.description.trim() } : {}) }));
    setBusy(true);
    try {
      let topicId = form.topic === NEW_TOPIC ? null : form.topic || null;
      if (form.topic === NEW_TOPIC) {
        const t = await api(`/courses/${courseId}/topics`, { method: "POST", body: { name: form.newTopic } });
        topicId = t.topic.id;
      }

      let data;
      if (editing) {
        data = await api(`/assignments/${assignment.id}`, {
          method: "PATCH",
          body: {
            title: form.title,
            instructions: form.instructions.trim() || null,
            points: pts,
            assessmentType: form.assessmentType,
            topicId,
            dueDate: form.due ? new Date(form.due).toISOString() : null,
            estimatedMinutes: form.minutes ? Number(form.minutes) : null,
            rubric: cleanRubric.length ? cleanRubric : null,
          },
        });
      } else {
        const fd = new FormData();
        fd.append("title", form.title);
        if (form.instructions.trim()) fd.append("instructions", form.instructions);
        fd.append("points", String(pts));
        fd.append("assessmentType", form.assessmentType);
        if (topicId) fd.append("topicId", topicId);
        if (form.due) fd.append("dueDate", new Date(form.due).toISOString());
        if (form.minutes) fd.append("estimatedMinutes", form.minutes);
        if (cleanRubric.length) fd.append("rubric", JSON.stringify(cleanRubric));
        if (file) fd.append("file", file);
        data = await api(`/courses/${courseId}/assignments`, { method: "POST", body: fd });
      }
      toast(data.report, "success");
      onSaved();
    } catch (err) {
      setFormError(err.message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <Modal title={editing ? "Edit assignment" : "Create assignment"} onClose={onClose}>
      <form onSubmit={submit} noValidate>
        {formError && <Alert>{formError}</Alert>}
        <Field id="as-title" label="Title" value={form.title} onChange={set("title")} error={errors.title} placeholder="e.g. Activity 1" autoFocus autoComplete="off" />
        <div className="grid gap-x-4 sm:grid-cols-2">
          <Field id="as-type" as="select" label="Type" value={form.assessmentType} onChange={set("assessmentType")}>
            {Object.entries(TYPE_LABELS).map(([k, v]) => (
              <option key={k} value={k}>{v}</option>
            ))}
          </Field>
          <Field id="as-topic" as="select" label="Module" value={form.topic} onChange={set("topic")}>
            <option value="">No module</option>
            {topics.map((t) => (
              <option key={t.id} value={t.id}>{t.name}</option>
            ))}
            <option value={NEW_TOPIC}>Create new module...</option>
          </Field>
        </div>
        {form.topic === NEW_TOPIC && (
          <Field id="as-newtopic" label="New module name" value={form.newTopic} onChange={set("newTopic")} error={errors.newTopic} placeholder="e.g. Module 2" autoComplete="off" />
        )}
        <Field id="as-inst" as="textarea" rows={4} label="Instructions (optional)" value={form.instructions} onChange={set("instructions")} placeholder="Tell students what to do" />
        <div className="grid gap-x-4 sm:grid-cols-3">
          <Field id="as-points" type="number" min="1" max="1000" label="Points" value={form.points} onChange={set("points")} error={errors.points} />
          <Field id="as-due" type="datetime-local" label="Due (optional)" value={form.due} onChange={set("due")} error={errors.due} />
          <Field id="as-minutes" type="number" min="1" max="600" label="Est. minutes" value={form.minutes} onChange={set("minutes")} error={errors.minutes} placeholder="e.g. 45" />
        </div>
        <RubricEditor rubric={rubric} setRubric={setRubric} points={form.points} error={errors.rubric} />
        {editing ? (
          <p className="text-xs text-muted">The attachment cannot be changed after posting. Create a new assignment to use a different file.</p>
        ) : (
          <>
            <p className="mb-1.5 text-sm font-medium text-ink">Attachment (optional)</p>
            <FileDrop file={file} onFile={setFile} accept={WORK_TYPES} maxMb={25} typesLabel="PDF, Word, PowerPoint, Excel, text, code, image or ZIP files" hint="PDF, Word, PowerPoint, Excel, text, code, image or ZIP · up to 25 MB" onError={(m) => toast(m)} />
          </>
        )}
        <Actions onClose={onClose} busy={busy} label={editing ? "Save changes" : "Create"} busyLabel={editing ? "Saving..." : "Creating..."} />
      </form>
    </Modal>
  );
}

// Create a topic, or rename one when `topic` is given
export function TopicModal({ courseId, topic, onClose, onSaved }) {
  const toast = useToast();
  const [name, setName] = useState(topic?.name ?? "");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  async function submit(e) {
    e.preventDefault();
    if (!name.trim()) return setError("Module name is required.");
    setError("");
    setBusy(true);
    try {
      const data = topic
        ? await api(`/topics/${topic.id}`, { method: "PATCH", body: { name } })
        : await api(`/courses/${courseId}/topics`, { method: "POST", body: { name } });
      toast(data.report, "success");
      onSaved();
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <Modal title={topic ? "Rename module" : "Create module"} onClose={onClose}>
      <form onSubmit={submit} noValidate>
        <Field id="tp-name" label="Module name" value={name} onChange={(e) => setName(e.target.value)} error={error} placeholder="e.g. Module 2" autoFocus autoComplete="off" />
        <p className="text-xs text-muted">Readings with the same module name are grouped together.</p>
        <Actions onClose={onClose} busy={busy} label={topic ? "Rename" : "Create"} busyLabel="Saving..." />
      </form>
    </Modal>
  );
}

export function MaterialModal({ courseId, modules, onClose, onCreated }) {
  const toast = useToast();
  const [form, setForm] = useState({ title: "", moduleTitle: "", targetSection: "", minutes: "" });
  const [file, setFile] = useState(null);
  const [errors, setErrors] = useState({});
  const [formError, setFormError] = useState("");
  const [busy, setBusy] = useState(false);
  const set = (k) => (e) => setForm((f) => ({ ...f, [k]: e.target.value }));

  async function submit(e) {
    e.preventDefault();
    const next = {};
    if (!form.title.trim()) next.title = "Material title is required.";
    if (!form.moduleTitle.trim()) next.moduleTitle = "Module title is required.";
    if (!file) next.file = "Choose a .ppt, .pptx or .pdf file.";
    if (minutesError(form.minutes)) next.minutes = minutesError(form.minutes);
    setErrors(next);
    setFormError("");
    if (Object.keys(next).length) return;

    const fd = new FormData();
    fd.append("title", form.title);
    fd.append("moduleTitle", form.moduleTitle);
    if (form.targetSection.trim()) fd.append("targetSection", form.targetSection);
    if (form.minutes) fd.append("estimatedMinutes", form.minutes);
    fd.append("file", file);

    setBusy(true);
    try {
      const data = await api(`/courses/${courseId}/materials`, { method: "POST", body: fd });
      toast(data.report, "success");
      onCreated();
    } catch (err) {
      setFormError(err.message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <Modal title="Upload reading" onClose={onClose}>
      <form onSubmit={submit} noValidate>
        {formError && <Alert>{formError}</Alert>}
        <Field id="mt-title" label="Title" value={form.title} onChange={set("title")} error={errors.title} placeholder="e.g. Introduction to HTML" autoFocus autoComplete="off" />
        <Field id="mt-module" label="Module" list="module-list" value={form.moduleTitle} onChange={set("moduleTitle")} error={errors.moduleTitle} placeholder="e.g. Module 1" autoComplete="off" />
        <datalist id="module-list">{modules.map((m) => <option key={m} value={m} />)}</datalist>
        <Field id="mt-sec" label="Section (optional)" value={form.targetSection} onChange={set("targetSection")} hint="Leave blank to share with every section." placeholder="e.g. BSIT 3-1" autoComplete="off" />
        <Field id="mt-min" type="number" min="1" max="600" label="Estimated reading time in minutes (optional)" value={form.minutes} onChange={set("minutes")} error={errors.minutes} placeholder="e.g. 15" />
        <p className="mb-1.5 text-sm font-medium text-ink">File</p>
        <FileDrop file={file} onFile={setFile} accept={MATERIAL_TYPES} maxMb={50} typesLabel=".ppt, .pptx or .pdf files" hint=".ppt, .pptx or .pdf · up to 50 MB" onError={(m) => toast(m)} error={errors.file} />
        {errors.file && <p className="mt-1.5 text-sm text-red-600 dark:text-red-400">{errors.file}</p>}
        <Actions onClose={onClose} busy={busy} label="Upload" busyLabel="Uploading..." />
      </form>
    </Modal>
  );
}

const WEIGHT_TYPES = [["ACTIVITY", "Activities"], ["QUIZ", "Quizzes"], ["EXAM", "Exams"], ["PROJECT", "Projects"]];

// Faculty edit the course description, office hours and how grades are weighted
export function SyllabusModal({ course, onClose, onSaved }) {
  const toast = useToast();
  const [description, setDescription] = useState(course.description ?? "");
  const [officeHours, setOfficeHours] = useState(course.officeHours ?? "");
  const [weighted, setWeighted] = useState(Boolean(course.gradingWeights));
  const [weights, setWeights] = useState(() => Object.fromEntries(WEIGHT_TYPES.map(([k]) => [k, String(course.gradingWeights?.[k] ?? 0)])));
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const total = WEIGHT_TYPES.reduce((n, [k]) => n + (Number(weights[k]) || 0), 0);

  async function submit(e) {
    e.preventDefault();
    if (weighted && total !== 100) return setError(`Grading weights add up to ${total}. They must add up to 100.`);
    setError("");
    setBusy(true);
    try {
      const data = await api(`/courses/${course.id}/syllabus`, {
        method: "PATCH",
        body: {
          description: description.trim() || null,
          officeHours: officeHours.trim() || null,
          gradingWeights: weighted ? Object.fromEntries(WEIGHT_TYPES.map(([k]) => [k, Number(weights[k]) || 0])) : null,
        },
      });
      toast(data.report, "success");
      onSaved();
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <Modal title="Edit syllabus" onClose={onClose}>
      <form onSubmit={submit} noValidate>
        {error && <Alert>{error}</Alert>}
        <Field id="sy-desc" as="textarea" rows={5} label="Course description" value={description} onChange={(e) => setDescription(e.target.value)} placeholder="What will students learn in this course?" />
        <Field id="sy-hours" label="Office hours" value={officeHours} onChange={(e) => setOfficeHours(e.target.value)} placeholder="e.g. Mondays and Wednesdays, 1 to 3 PM, CCIS Room 204" autoComplete="off" />

        <fieldset className="mb-2">
          <legend className="mb-2 text-sm font-medium text-ink">Grading breakdown</legend>
          <label className="mb-3 flex items-center gap-3 text-sm text-ink">
            <input type="checkbox" checked={weighted} onChange={(e) => setWeighted(e.target.checked)} className="h-4 w-4 rounded border-line accent-[#800000]" />
            Weight the grade by assessment type
          </label>
          {weighted && (
            <>
              <div className="grid gap-x-4 sm:grid-cols-2">
                {WEIGHT_TYPES.map(([k, label]) => (
                  <Field key={k} id={`sy-w-${k}`} type="number" min="0" max="100" label={`${label} (%)`} value={weights[k]} onChange={(e) => setWeights((w) => ({ ...w, [k]: e.target.value }))} />
                ))}
              </div>
              <p className={`text-sm font-semibold tabular-nums ${total === 100 ? "text-green-700 dark:text-green-300" : "text-red-700 dark:text-red-400"}`}>Total {total} of 100</p>
              <p className="mt-1 text-xs text-muted">Types with no graded work yet are left out, and the rest are re-balanced.</p>
            </>
          )}
          {!weighted && <p className="text-xs text-muted">Without weights, the grade is total points earned out of total points possible.</p>}
        </fieldset>
        <Actions onClose={onClose} busy={busy} label="Save syllabus" busyLabel="Saving..." />
      </form>
    </Modal>
  );
}
