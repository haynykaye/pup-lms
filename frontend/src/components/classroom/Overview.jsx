import { useState } from "react";
import AnnouncementsFeed from "./Announcements";
import { SyllabusModal } from "./WorkModals";
import { Avatar, Icon, btnSecondary, card } from "../ui";
import { TYPE_PLURALS, formatDateTime } from "../../lib/format";

const TYPE_COLORS = { ACTIVITY: "#800000", QUIZ: "#f2b705", EXAM: "#2f3e6b", PROJECT: "#2f5d3a" };

function Side({ title, icon, action, children }) {
  return (
    <section className={`${card} p-5`}>
      <div className="mb-3 flex items-center justify-between gap-3">
        <h2 className="flex items-center gap-2 text-sm font-semibold text-ink">
          <Icon name={icon} className="h-4 w-4 text-accent" />
          {title}
        </h2>
        {action}
      </div>
      {children}
    </section>
  );
}

function GradingBreakdown({ weights }) {
  if (!weights) {
    return <p className="text-sm leading-relaxed text-muted">The grade is the total points you earn out of the total points possible on graded work.</p>;
  }
  const used = Object.entries(weights).filter(([, w]) => w > 0);
  return (
    <>
      <div className="flex h-3 overflow-hidden rounded-full bg-line" role="img" aria-label={`Grading breakdown: ${used.map(([t, w]) => `${TYPE_PLURALS[t]} ${w}%`).join(", ")}`}>
        {used.map(([t, w]) => (
          <span key={t} style={{ width: `${w}%`, background: TYPE_COLORS[t] }} />
        ))}
      </div>
      <ul className="mt-4 space-y-2 text-sm">
        {used.map(([t, w]) => (
          <li key={t} className="flex items-center justify-between gap-3">
            <span className="flex items-center gap-2 text-muted">
              <span className="h-3 w-3 rounded-sm" style={{ background: TYPE_COLORS[t] }} aria-hidden="true" />
              {TYPE_PLURALS[t]}
            </span>
            <span className="font-bold tabular-nums text-ink">{w}%</span>
          </li>
        ))}
      </ul>
    </>
  );
}

export default function Overview({ data, setData, user, reload }) {
  const isFaculty = data.role === "FACULTY";
  const c = data.course;
  const [editing, setEditing] = useState(false);
  const [now] = useState(() => Date.now());

  const upcoming = data.assignments
    .filter((a) => !isFaculty && !a.isArchived && !a.submission && a.dueDate && new Date(a.dueDate).getTime() > now)
    .sort((x, y) => new Date(x.dueDate) - new Date(y.dueDate))
    .slice(0, 3);
  const toGrade = data.assignments.reduce((n, a) => n + (a.stats && !a.isArchived ? a.stats.turnedIn - a.stats.graded : 0), 0);

  const editBtn = isFaculty ? (
    <button onClick={() => setEditing(true)} className={`${btnSecondary} !px-3 !py-1.5 !text-xs`}>
      <Icon name="edit" className="h-3.5 w-3.5" />
      Edit syllabus
    </button>
  ) : null;

  return (
    <div className="grid grid-cols-1 gap-6 lg:grid-cols-[minmax(0,1fr)_21rem]">
      <aside className="min-w-0 space-y-5 lg:order-2">
        <Side title="About this course" icon="book" action={editBtn}>
          {c.description ? (
            <p className="whitespace-pre-wrap text-sm leading-relaxed text-ink">{c.description}</p>
          ) : (
            <p className="text-sm leading-relaxed text-muted">{isFaculty ? "Add a description so students know what to expect." : "Your Faculty has not added a description yet."}</p>
          )}
        </Side>

        <Side title="Faculty and office hours" icon="clock">
          <div className="flex items-center gap-3">
            <Avatar name={c.faculty.name} />
            <p className="text-sm font-semibold text-ink">{c.faculty.name}</p>
          </div>
          <p className="mt-3 text-sm leading-relaxed text-muted">{c.officeHours || "Office hours have not been set."}</p>
        </Side>

        <Side title="Grading breakdown" icon="chart">
          <GradingBreakdown weights={c.gradingWeights} />
        </Side>

        {isFaculty ? (
          <Side title="Class overview" icon="users">
            <dl className="space-y-3 text-sm">
              {[["Students", data.people.students.length], ["Assignments", data.assignments.filter((a) => !a.isArchived).length], ["Waiting to be graded", toGrade]].map(([label, n]) => (
                <div key={label} className="flex items-center justify-between">
                  <dt className="text-muted">{label}</dt>
                  <dd className={`text-xl font-bold tabular-nums ${label.startsWith("Waiting") && n > 0 ? "text-accent" : "text-ink"}`}>{n}</dd>
                </div>
              ))}
            </dl>
          </Side>
        ) : (
          <Side title="Upcoming" icon="calendar">
            {upcoming.length === 0 ? (
              <p className="text-sm text-muted">No work due soon.</p>
            ) : (
              <ul className="space-y-3">
                {upcoming.map((a) => (
                  <li key={a.id}>
                    <a href={`#/c/${c.id}/work/${a.id}`} className="-mx-2 block rounded-lg px-2 py-1.5 hover:bg-surface-2 focus:outline-none focus-visible:ring-2 focus-visible:ring-pup-gold">
                      <p className="truncate text-sm font-semibold text-ink">{a.title}</p>
                      <p className="mt-0.5 flex items-center gap-1.5 text-xs text-muted">
                        <Icon name="clock" className="h-3.5 w-3.5" />
                        Due {formatDateTime(a.dueDate)}
                      </p>
                    </a>
                  </li>
                ))}
              </ul>
            )}
          </Side>
        )}
      </aside>

      <div className="min-w-0 lg:order-1">
        <AnnouncementsFeed data={data} setData={setData} user={user} />
      </div>

      {editing && <SyllabusModal course={c} onClose={() => setEditing(false)} onSaved={() => { setEditing(false); reload(); }} />}
    </div>
  );
}
