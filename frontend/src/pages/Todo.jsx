import { useEffect, useState } from "react";
import { api } from "../api/client";
import { useAuth } from "../context/AuthContext";
import { useToast } from "../components/Toast";
import { EmptyState, Icon, Spinner, StatusChip, card } from "../components/ui";
import { TYPE_LABELS, formatDateTime, workStatus } from "../lib/format";
import { useCourseColor } from "../context/CoursesContext";
import { go } from "../lib/useHashRoute";

const DAY = 24 * 60 * 60 * 1000;
const time = new Intl.DateTimeFormat("en-PH", { hour: "numeric", minute: "2-digit" });
const monthDay = new Intl.DateTimeFormat("en-PH", { month: "short", day: "numeric" });
const weekday = new Intl.DateTimeFormat("en-PH", { weekday: "short" });

function Item({ item, right }) {
  const { assignment: a, course } = item;
  return (
    <a
      href={`#/c/${course.id}/work/${a.id}`}
      className={`${card} flex items-center gap-4 p-4 transition hover:border-pup-maroon/40 hover:shadow-md focus:outline-none focus-visible:ring-2 focus-visible:ring-pup-gold sm:px-6 dark:hover:border-pup-gold/40`}
    >
      <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-pup-maroon/10 text-accent">
        <Icon name="clipboard" />
      </span>
      <span className="min-w-0 flex-1">
        <span className="block break-words text-[15px] font-semibold leading-snug text-ink">{a.title}</span>
        <span className="mt-1 block text-xs text-muted">
          {course.code} · {TYPE_LABELS[a.assessmentType]} · {a.dueDate ? `Due ${formatDateTime(a.dueDate)}` : "No due date"} · {a.points} points
        </span>
      </span>
      <span className="shrink-0">{right}</span>
    </a>
  );
}

function Group({ title, children }) {
  return (
    <section className="mb-8">
      <h2 className="mb-3 text-sm font-semibold uppercase tracking-[0.12em] text-muted">{title}</h2>
      <div className="space-y-3">{children}</div>
    </section>
  );
}

function Tabs({ tabs, value, onChange }) {
  return (
    <div role="tablist" className="inline-flex gap-1 rounded-xl border border-line bg-surface p-1">
      {tabs.map(([key, label, count]) => (
        <button
          key={key}
          role="tab"
          aria-selected={value === key}
          onClick={() => onChange(key)}
          className={`rounded-lg px-4 py-2 text-sm font-semibold transition focus:outline-none focus-visible:ring-2 focus-visible:ring-pup-gold ${value === key ? "bg-pup-maroon text-white" : "text-muted hover:text-ink"}`}
        >
          {label} <span className={value === key ? "text-white/80" : "text-muted"}>{count}</span>
        </button>
      ))}
    </div>
  );
}

function StudentList({ items }) {
  const [tab, setTab] = useState("assigned");
  const [courseId, setCourseId] = useState("");
  const [now] = useState(() => Date.now());

  const courses = [...new Map(items.map((i) => [i.course.id, i.course])).values()];
  const mine = items.filter((i) => !courseId || i.course.id === courseId).map((i) => ({ ...i, status: workStatus(i.assignment, i.submission) }));
  const lists = { assigned: [], missing: [], done: [] };
  mine.forEach((i) => lists[i.status.key === "assigned" ? "assigned" : i.status.key === "missing" ? "missing" : "done"].push(i));
  const dueMs = (i) => (i.assignment.dueDate ? new Date(i.assignment.dueDate).getTime() : null);
  const byDue = (a, b) => (dueMs(a) ?? Infinity) - (dueMs(b) ?? Infinity);
  lists.assigned.sort(byDue);
  lists.missing.sort((a, b) => byDue(b, a));
  lists.done.sort((a, b) => new Date(b.submission.submittedAt) - new Date(a.submission.submittedAt));

  const sections =
    tab === "assigned"
      ? [
          ["Due this week", lists.assigned.filter((i) => dueMs(i) !== null && dueMs(i) - now <= 7 * DAY)],
          ["Later", lists.assigned.filter((i) => dueMs(i) !== null && dueMs(i) - now > 7 * DAY)],
          ["No due date", lists.assigned.filter((i) => dueMs(i) === null)],
        ]
      : [["", lists[tab]]];
  const empty = {
    assigned: ["You are all caught up", "No work is waiting for you right now."],
    missing: ["Nothing is missing", "Great job staying on top of your deadlines."],
    done: ["Nothing turned in yet", "Work you turn in will appear here."],
  }[tab];

  return (
    <>
      <div className="mb-6 flex flex-wrap items-center justify-between gap-4">
        <Tabs tabs={[["assigned", "Assigned", lists.assigned.length], ["missing", "Missing", lists.missing.length], ["done", "Done", lists.done.length]]} value={tab} onChange={setTab} />
        {courses.length > 1 && (
          <select aria-label="Filter by class" value={courseId} onChange={(e) => setCourseId(e.target.value)} className="rounded-lg border-[1.5px] border-muted/40 bg-surface px-3 py-2 text-sm text-ink outline-none focus:border-pup-maroon focus:shadow-[0_0_0_3px_rgba(128,0,0,0.15)] dark:focus:border-pup-gold">
            <option value="">All classes</option>
            {courses.map((c) => <option key={c.id} value={c.id}>{c.code} · {c.title}</option>)}
          </select>
        )}
      </div>
      {lists[tab].length === 0 ? (
        <EmptyState icon="todo" title={empty[0]}>{empty[1]}</EmptyState>
      ) : (
        sections.filter(([, list]) => list.length > 0).map(([title, list]) => {
          const rows = list.map((i) => <Item key={i.assignment.id} item={i} right={<StatusChip kind={i.status.key}>{i.status.label}</StatusChip>} />);
          return title ? <Group key={title} title={title}>{rows}</Group> : <div key="all" className="space-y-3">{rows}</div>;
        })
      )}
    </>
  );
}

function FacultyList({ items }) {
  const [tab, setTab] = useState("review");
  const toGrade = (i) => i.stats.turnedIn - i.stats.graded;
  const review = items.filter((i) => toGrade(i) > 0).sort((a, b) => toGrade(b) - toGrade(a));
  const reviewed = items.filter((i) => i.stats.turnedIn > 0 && toGrade(i) === 0);
  const list = tab === "review" ? review : reviewed;

  return (
    <>
      <div className="mb-6"><Tabs tabs={[["review", "To review", review.length], ["reviewed", "Reviewed", reviewed.length]]} value={tab} onChange={setTab} /></div>
      {list.length === 0 ? (
        <EmptyState icon="todo" title={tab === "review" ? "Nothing to review" : "Nothing reviewed yet"}>
          {tab === "review" ? "When students turn in work, it will appear here." : "Assignments you have finished grading will appear here."}
        </EmptyState>
      ) : (
        <div className="space-y-3">
          {list.map((i) => <Item key={i.assignment.id} item={i} right={toGrade(i) > 0 ? <StatusChip kind="review">{toGrade(i)} to grade</StatusChip> : <StatusChip kind="graded">All graded</StatusChip>} />)}
        </div>
      )}
    </>
  );
}

// ---------- Weekly timeline: seven day columns, each class in its own colour ----------
function startOfWeek(d) {
  const x = new Date(d);
  x.setHours(0, 0, 0, 0);
  x.setDate(x.getDate() - ((x.getDay() + 6) % 7)); // Monday
  return x;
}

function WeekView({ items, isFaculty }) {
  const colorFor = useCourseColor();
  const [offset, setOffset] = useState(0);
  const [base] = useState(() => startOfWeek(new Date()));
  const [todayKey] = useState(() => new Date().toDateString());
  const start = new Date(base.getTime() + offset * 7 * DAY);
  const days = Array.from({ length: 7 }, (_, i) => new Date(start.getTime() + i * DAY));

  const dated = items.filter((i) => i.assignment.dueDate);
  const inDay = (day) => dated.filter((i) => new Date(i.assignment.dueDate).toDateString() === day.toDateString()).sort((a, b) => new Date(a.assignment.dueDate) - new Date(b.assignment.dueDate));
  const courses = [...new Map(items.map((i) => [i.course.id, i.course])).values()];
  const end = days[6];

  return (
    <>
      <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
        <h2 className="text-lg font-bold tracking-tight text-ink">{monthDay.format(start)} to {monthDay.format(end)}, {end.getFullYear()}</h2>
        <div className="flex items-center gap-2">
          <button onClick={() => setOffset((o) => o - 1)} aria-label="Previous week" className="inline-flex h-10 w-10 items-center justify-center rounded-lg border border-line bg-surface text-ink hover:bg-surface-2 focus:outline-none focus-visible:ring-2 focus-visible:ring-pup-gold"><Icon name="chevleft" /></button>
          <button onClick={() => setOffset(0)} className="rounded-lg border border-line bg-surface px-4 py-2 text-sm font-semibold text-ink hover:bg-surface-2 focus:outline-none focus-visible:ring-2 focus-visible:ring-pup-gold">This week</button>
          <button onClick={() => setOffset((o) => o + 1)} aria-label="Next week" className="inline-flex h-10 w-10 items-center justify-center rounded-lg border border-line bg-surface text-ink hover:bg-surface-2 focus:outline-none focus-visible:ring-2 focus-visible:ring-pup-gold"><Icon name="chevright" /></button>
        </div>
      </div>

      <div className="grid gap-3 md:grid-cols-7" role="list" aria-label="Week timeline">
        {days.map((day) => {
          const list = inDay(day);
          const isToday = day.toDateString() === todayKey;
          return (
            <section key={day.toISOString()} role="listitem" aria-label={`${weekday.format(day)} ${monthDay.format(day)}`} className={`${card} min-h-32 p-3 ${isToday ? "border-pup-maroon ring-1 ring-pup-maroon/30 dark:border-pup-gold dark:ring-pup-gold/30" : ""}`}>
              <h3 className="mb-2 flex items-baseline gap-2">
                <span className="text-xs font-semibold uppercase tracking-wider text-muted">{weekday.format(day)}</span>
                <span className={`text-lg font-bold tabular-nums ${isToday ? "text-accent" : "text-ink"}`}>{day.getDate()}</span>
              </h3>
              {list.length === 0 ? (
                <p className="text-xs text-muted/70">–</p>
              ) : (
                <ul className="space-y-2">
                  {list.map((i) => {
                    const done = !isFaculty && Boolean(i.submission);
                    return (
                      <li key={i.assignment.id}>
                        <a
                          href={`#/c/${i.course.id}/work/${i.assignment.id}`}
                          style={{ background: colorFor(i.course) }}
                          title={`${i.course.code}: ${i.assignment.title}`}
                          className={`block rounded-lg px-2.5 py-2 text-white focus:outline-none focus-visible:ring-2 focus-visible:ring-pup-gold focus-visible:ring-offset-1 ${done ? "opacity-60" : ""}`}
                        >
                          <span className="flex items-center gap-1 text-[11px] font-semibold text-white/85">
                            {done && <Icon name="check" className="h-3 w-3" />}
                            {time.format(new Date(i.assignment.dueDate))} · {i.course.code}
                          </span>
                          <span className={`mt-0.5 block text-xs font-semibold leading-snug ${done ? "line-through" : ""}`}>{i.assignment.title}</span>
                        </a>
                      </li>
                    );
                  })}
                </ul>
              )}
            </section>
          );
        })}
      </div>

      <ul className="mt-6 flex flex-wrap gap-x-5 gap-y-2" aria-label="Class colours">
        {courses.map((c) => (
          <li key={c.id} className="flex items-center gap-2 text-xs text-muted">
            <span className="h-3 w-3 rounded-sm" style={{ background: colorFor(c) }} aria-hidden="true" />
            {c.code} · {c.title}
          </li>
        ))}
      </ul>
    </>
  );
}

export default function Todo({ view }) {
  const { user } = useAuth();
  const toast = useToast();
  const [data, setData] = useState(null);
  const isFaculty = user.role === "FACULTY";

  useEffect(() => {
    api("/todo").then(setData).catch((err) => {
      toast(err.message);
      setData({ items: [] });
    });
  }, [toast]);

  const title = view === "week" ? "Calendar" : isFaculty ? "To review" : "To-do";
  const toggle = [["list", "List", "list", "#/todo"], ["week", "Week", "calendar", "#/calendar"]];

  return (
    <main className="mx-auto max-w-6xl px-4 py-8 sm:px-8">
      <header className="mb-6 flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-3xl font-extrabold tracking-tight text-ink">{title}</h1>
          <p className="mt-1 text-sm text-muted">{view === "week" ? "Due dates across all your classes, by week." : isFaculty ? "Student work waiting for you across all your classes." : "Your work across all your classes."}</p>
        </div>
        <div role="group" aria-label="View" className="inline-flex gap-1 rounded-xl border border-line bg-surface p-1">
          {toggle.map(([key, label, icon, href]) => (
            <button key={key} aria-pressed={view === key} onClick={() => go(href.slice(1))} className={`inline-flex items-center gap-2 rounded-lg px-4 py-2 text-sm font-semibold transition focus:outline-none focus-visible:ring-2 focus-visible:ring-pup-gold ${view === key ? "bg-pup-maroon text-white" : "text-muted hover:text-ink"}`}>
              <Icon name={icon} className="h-4 w-4" />
              {label}
            </button>
          ))}
        </div>
      </header>
      {!data ? <Spinner label="Loading" /> : view === "week" ? <WeekView items={data.items} isFaculty={isFaculty} /> : isFaculty ? <FacultyList items={data.items} /> : <StudentList items={data.items} />}
    </main>
  );
}
