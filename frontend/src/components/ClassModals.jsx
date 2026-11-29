import { useState } from "react";
import { api } from "../api/client";
import { useToast } from "./Toast";
import { Alert, Field, Modal, btnPrimary, btnSecondary } from "./ui";

// Students enter the class code their Faculty shared, plus their section
export function JoinClassModal({ onClose, onJoined }) {
  const toast = useToast();
  const [code, setCode] = useState("");
  const [section, setSection] = useState("");
  const [errors, setErrors] = useState({});
  const [formError, setFormError] = useState("");
  const [busy, setBusy] = useState(false);

  async function submit(e) {
    e.preventDefault();
    const next = {};
    if (!code.trim()) next.code = "Class code is required.";
    if (!section.trim()) next.section = "Section is required.";
    setErrors(next);
    setFormError("");
    if (Object.keys(next).length) return;

    setBusy(true);
    try {
      const data = await api("/courses/join", { method: "POST", body: { code, section } });
      toast(data.report, "success");
      onJoined(data.course);
    } catch (err) {
      setFormError(err.message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <Modal title="Join class" onClose={onClose}>
      <form onSubmit={submit} noValidate>
        <p className="mb-5 text-sm leading-relaxed text-muted">Ask your Faculty for the class code, then enter it here.</p>
        {formError && <Alert>{formError}</Alert>}
        <Field id="join-code" label="Class code" value={code} onChange={(e) => setCode(e.target.value)} error={errors.code} placeholder="e.g. COMP016" autoFocus autoComplete="off" className="uppercase" />
        <Field id="join-section" label="Section" value={section} onChange={(e) => setSection(e.target.value)} error={errors.section} placeholder="e.g. BSIT 3-1" autoComplete="off" />
        <div className="mt-6 flex justify-end gap-3">
          <button type="button" onClick={onClose} className={btnSecondary}>Cancel</button>
          <button type="submit" disabled={busy} className={btnPrimary}>{busy ? "Joining..." : "Join"}</button>
        </div>
      </form>
    </Modal>
  );
}

// Faculty create a class; the app generates the class code
export function CreateClassModal({ onClose, onCreated }) {
  const toast = useToast();
  const [form, setForm] = useState({ code: "", title: "", category: "CCIS_CORE" });
  const [errors, setErrors] = useState({});
  const [formError, setFormError] = useState("");
  const [busy, setBusy] = useState(false);
  const set = (k) => (e) => setForm((f) => ({ ...f, [k]: e.target.value }));

  async function submit(e) {
    e.preventDefault();
    const next = {};
    if (!form.code.trim()) next.code = "Course code is required.";
    if (!form.title.trim()) next.title = "Course title is required.";
    setErrors(next);
    setFormError("");
    if (Object.keys(next).length) return;

    setBusy(true);
    try {
      const data = await api("/courses", { method: "POST", body: form });
      toast(data.report, "success");
      onCreated(data.course);
    } catch (err) {
      setFormError(err.message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <Modal title="Create class" onClose={onClose}>
      <form onSubmit={submit} noValidate>
        {formError && <Alert>{formError}</Alert>}
        <Field id="cc-code" label="Course code" value={form.code} onChange={set("code")} error={errors.code} placeholder="e.g. COMP 016" autoFocus autoComplete="off" />
        <Field id="cc-title" label="Course title" value={form.title} onChange={set("title")} error={errors.title} placeholder="e.g. Web Development" autoComplete="off" />
        <Field id="cc-cat" as="select" label="Category" value={form.category} onChange={set("category")}>
          <option value="CCIS_CORE">CCIS Core Subjects</option>
          <option value="GENERAL_EDUCATION">General Education</option>
          <option value="ELECTIVE">Electives</option>
        </Field>
        <p className="text-xs text-muted">A class code will be generated for you to share with your students.</p>
        <div className="mt-6 flex justify-end gap-3">
          <button type="button" onClick={onClose} className={btnSecondary}>Cancel</button>
          <button type="submit" disabled={busy} className={btnPrimary}>{busy ? "Creating..." : "Create"}</button>
        </div>
      </form>
    </Modal>
  );
}
