import { useState } from "react";
import { api, fileHref } from "../../api/client";
import { useToast } from "../Toast";
import { ActionMenu, EmptyState, Icon, StatusChip, btnPrimary, btnSecondary } from "../ui";
import { AssignmentModal, MaterialModal, TopicModal } from "./WorkModals";
import { TYPE_LABELS, formatBytes, formatDate, formatDateTime, workStatus } from "../../lib/format";

function Row({ icon, title, meta, href, external, right, dim }) {
  const Tag = href ? "a" : "div";
  return (
    <div className={`flex items-center gap-4 rounded-2xl border border-line bg-surface p-4 shadow-sm sm:px-6 ${dim ? "opacity-70" : ""}`}>
      <Tag
        href={href}
        target={external ? "_blank" : undefined}
        rel={external ? "noreferrer" : undefined}
        className="flex min-w-0 flex-1 items-center gap-4 rounded-lg focus:outline-none focus-visible:ring-2 focus-visible:ring-pup-gold"
      >
        <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-pup-maroon text-white">
          <Icon name={icon} />
        </span>
        <span className="min-w-0 leading-tight">
          <span className="block truncate text-[15px] font-semibold text-ink">{title}</span>
          <span className="mt-1 block text-xs text-muted">{meta}</span>
        </span>
      </Tag>
      {right && <div className="flex shrink-0 items-center gap-2">{right}</div>}
    </div>
  );
}

function SectionTitle({ children, count, action }) {
  return (
    <h3 className="mb-3 mt-8 flex items-center gap-3 border-b-2 border-pup-gold/70 pb-2 font-display text-lg font-bold tracking-wide text-accent">
      {children}
      {count != null && <span className="font-sans text-sm font-semibold text-muted">{count}</span>}
      {action && <span className="ml-auto font-sans">{action}</span>}
    </h3>
  );
}

export default function Classwork({ data, reload }) {
  const toast = useToast();
  const isFaculty = data.role === "FACULTY";
  const courseId = data.course.id;
  const [menu, setMenu] = useState(false);
  const [modal, setModal] = useState(null); // { kind: "assignment" | "material" | "topic", item? }
  const [showArchived, setShowArchived] = useState(false);

  const topics = data.topics;
  const active = data.assignments.filter((a) => !a.isArchived);
  const archived = data.assignments.filter((a) => a.isArchived);
  const topicKey = new Set(topics.map((t) => t.name.toLowerCase()));

  // Sections: assignments with no topic, then each topic (its assignments + same-named materials), then other modules
  const sections = topics.map((t) => ({
    key: t.id,
    topic: t,
    title: t.name,
    assignments: active.filter((a) => a.topicId === t.id),
    materials: data.materials.filter((m) => m.moduleTitle.toLowerCase() === t.name.toLowerCase()),
  }));
  const modules = [];
  for (const m of data.materials) {
    if (topicKey.has(m.moduleTitle.toLowerCase())) continue;
    let g = modules.find((x) => x.title === m.moduleTitle);
    if (!g) modules.push((g = { key: `mod-${m.moduleTitle}`, title: m.moduleTitle, assignments: [], materials: [] }));
    g.materials.push(m);
  }
  const loose = active.filter((a) => !a.topicId);
  const moduleNames = [...new Set([...topics.map((t) => t.name), ...modules.map((g) => g.title)])];

  async function archive(a, value) {
    try {
      const res = await api(`/assignments/${a.id}/archive`, { method: "PATCH", body: { archived: value } });
      toast(res.report, "success");
      reload();
    } catch (err) {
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

  const assignmentRow = (a, isArchived = false) => {
    const due = a.dueDate ? `Due ${formatDateTime(a.dueDate)}` : "No due date";
    const status = !isFaculty ? workStatus(a, a.submission) : null;
    return (
      <Row
        key={a.id}
        icon="clipboard"
        title={a.title}
        dim={isArchived}
        meta={`${TYPE_LABELS[a.assessmentType]} · ${due} · ${a.points} points${a.editedAt ? " · Edited" : ""}`}
        href={`#/c/${courseId}/work/${a.id}`}
        right={
          isFaculty ? (
            <>
              <span className="mr-1 text-right text-xs leading-tight text-muted">
                <span className="block text-sm font-semibold text-ink">{a.stats.turnedIn} of {a.stats.total}</span>
                turned in
              </span>
              {isArchived ? (
                <button onClick={() => archive(a, false)} className={`${btnSecondary} !px-3 !py-2`}>
                  <Icon name="restore" className="h-4 w-4" />
                  Restore
                </button>
              ) : (
                <ActionMenu
                  label={`Options for ${a.title}`}
                  items={[
                    { label: "Edit", icon: "edit", onClick: () => setModal({ kind: "assignment", item: a }) },
                    { label: "Archive", icon: "archive", onClick: () => archive(a, true) },
                  ]}
                />
              )}
            </>
          ) : (
            <StatusChip kind={status.key}>{status.label}</StatusChip>
          )
        }
      />
    );
  };

  const materialRow = (m) => (
    <Row
      key={m.id}
      icon="file"
      title={m.title}
      dim={!m.isVisibleToStudents}
      meta={`${m.fileType} · ${formatBytes(m.fileSizeBytes)} · Posted ${formatDate(m.uploadDate)}${m.targetSection ? ` · ${m.targetSection}` : ""}`}
      href={fileHref(m.fileUrl)}
      external
      right={
        isFaculty ? (
          <>
            {!m.isVisibleToStudents && <StatusChip kind="hidden">Hidden</StatusChip>}
            <button
              onClick={() => toggleVisibility(m)}
              aria-label={m.isVisibleToStudents ? `Hide ${m.title} from students` : `Show ${m.title} to students`}
              title={m.isVisibleToStudents ? "Hide from students" : "Show to students"}
              className="inline-flex h-10 w-10 items-center justify-center rounded-lg text-muted transition hover:bg-surface-2 hover:text-ink focus:outline-none focus-visible:ring-2 focus-visible:ring-pup-gold"
            >
              <Icon name={m.isVisibleToStudents ? "eye" : "eyeoff"} />
            </button>
          </>
        ) : (
          <Icon name="download" className="h-5 w-5 text-muted" />
        )
      }
    />
  );

  const visibleSections = [...sections, ...modules].filter((g) => isFaculty || g.assignments.length + g.materials.length > 0);
  const empty = data.assignments.length === 0 && data.materials.length === 0 && topics.length === 0;

  return (
    <div>
      <div className="mb-2 flex items-center justify-between gap-4">
        <h2 className="font-display text-2xl font-bold tracking-wide text-accent">Classwork</h2>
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
                <div role="menu" className="absolute right-0 z-20 mt-2 w-56 overflow-hidden rounded-xl border border-line bg-surface py-1 shadow-xl">
                  {[
                    ["assignment", "clipboard", "Assignment"],
                    ["material", "upload", "Material (PPT, PDF)"],
                    ["topic", "book", "Topic"],
                  ].map(([kind, icon, label]) => (
                    <button key={kind} role="menuitem" onClick={() => { setMenu(false); setModal({ kind }); }} className="flex w-full items-center gap-3 px-4 py-3 text-left text-sm font-medium text-ink hover:bg-surface-2 focus:bg-surface-2 focus:outline-none">
                      <Icon name={icon} className="h-5 w-5 text-accent" />
                      {label}
                    </button>
                  ))}
                </div>
              </>
            )}
          </div>
        )}
      </div>

      {empty ? (
        <EmptyState icon="clipboard" title="No classwork yet">
          {isFaculty ? "Use Create to add an assignment, upload a material or make a topic." : "Your Faculty has not posted any classwork yet."}
        </EmptyState>
      ) : (
        <>
          {loose.length > 0 && (
            <>
              <SectionTitle count={loose.length}>Assignments</SectionTitle>
              <div className="space-y-3">{loose.map((a) => assignmentRow(a))}</div>
            </>
          )}

          {visibleSections.map((g) => (
            <div key={g.key}>
              <SectionTitle
                count={g.assignments.length + g.materials.length}
                action={
                  isFaculty && g.topic ? (
                    <button
                      onClick={() => setModal({ kind: "topic", item: g.topic })}
                      aria-label={`Rename topic ${g.title}`}
                      title="Rename topic"
                      className="inline-flex h-9 w-9 items-center justify-center rounded-lg text-muted transition hover:bg-surface-2 hover:text-ink focus:outline-none focus-visible:ring-2 focus-visible:ring-pup-gold"
                    >
                      <Icon name="edit" className="h-4 w-4" />
                    </button>
                  ) : null
                }
              >
                {g.title}
              </SectionTitle>
              {g.assignments.length + g.materials.length === 0 ? (
                <p className="rounded-2xl border border-dashed border-line bg-surface px-6 py-6 text-center text-sm text-muted">Nothing in this topic yet.</p>
              ) : (
                <div className="space-y-3">
                  {g.assignments.map((a) => assignmentRow(a))}
                  {g.materials.map((m) => materialRow(m))}
                </div>
              )}
            </div>
          ))}

          {isFaculty && archived.length > 0 && (
            <div className="mt-10">
              <button onClick={() => setShowArchived((v) => !v)} aria-expanded={showArchived} className="flex w-full items-center justify-between rounded-xl border border-line bg-surface px-5 py-3 text-left text-sm font-semibold text-muted transition hover:text-ink focus:outline-none focus-visible:ring-2 focus-visible:ring-pup-gold">
                <span className="flex items-center gap-2"><Icon name="archive" className="h-4 w-4" />Archived assignments ({archived.length})</span>
                <Icon name="chevdown" className={`h-4 w-4 transition-transform ${showArchived ? "rotate-180" : ""}`} />
              </button>
              {showArchived && <div className="mt-3 space-y-3">{archived.map((a) => assignmentRow(a, true))}</div>}
            </div>
          )}
        </>
      )}

      {modal?.kind === "assignment" && (
        <AssignmentModal courseId={courseId} topics={topics} assignment={modal.item} onClose={() => setModal(null)} onSaved={() => { setModal(null); reload(); }} />
      )}
      {modal?.kind === "material" && (
        <MaterialModal courseId={courseId} modules={moduleNames} onClose={() => setModal(null)} onCreated={() => { setModal(null); reload(); }} />
      )}
      {modal?.kind === "topic" && (
        <TopicModal courseId={courseId} topic={modal.item} onClose={() => setModal(null)} onSaved={() => { setModal(null); reload(); }} />
      )}
    </div>
  );
}
