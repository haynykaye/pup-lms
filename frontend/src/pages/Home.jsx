import { useEffect, useState } from "react";
import { api } from "../api/client";
import { useAuth } from "../context/AuthContext";
import { useCourses } from "../context/CoursesContext";
import CourseCard from "../components/CourseCard";
import Pomodoro from "../components/Pomodoro";
import { CreateClassModal, JoinClassModal } from "../components/ClassModals";
import { EmptyState, Icon, ProgressRing, Spinner, btnPrimary, card } from "../components/ui";
import { dueIn } from "../lib/format";
import { go } from "../lib/useHashRoute";

const HOUR = 3600000;
const greeting = () => {
  const h = new Date().getHours();
  return h < 12 ? "Good morning" : h < 18 ? "Good afternoon" : "Good evening";
};
const today = new Intl.DateTimeFormat("en-PH", { weekday: "long", month: "long", day: "numeric" }).format(new Date());

function Panel({ title, icon, children, className = "" }) {
  return (
    <section className={`${card} flex flex-col p-6 ${className}`}>
      <h2 className="mb-4 flex items-center gap-2 text-sm font-semibold text-ink">
        <Icon name={icon} className="h-4 w-4 text-accent" />
        {title}
      </h2>
      {children}
    </section>
  );
}

// Student: deadlines in the next 48 hours. Faculty: work waiting to be graded.
function FocusCard({ items, isFaculty }) {
  const [now] = useState(() => Date.now());
  let rows;
  if (isFaculty) {
    rows = items
      .filter((i) => i.stats.turnedIn - i.stats.graded > 0)
      .sort((a, b) => b.stats.turnedIn - b.stats.graded - (a.stats.turnedIn - a.stats.graded))
      .slice(0, 4)
      .map((i) => ({ key: i.assignment.id, title: i.assignment.title, course: i.course, href: `#/c/${i.course.id}/work/${i.assignment.id}`, tag: `${i.stats.turnedIn - i.stats.graded} to grade`, hot: false }));
  } else {
    rows = items
      .filter((i) => !i.submission && i.assignment.dueDate && new Date(i.assignment.dueDate).getTime() <= now + 48 * HOUR)
      .sort((a, b) => new Date(a.assignment.dueDate) - new Date(b.assignment.dueDate))
      .slice(0, 4)
      .map((i) => {
        const late = new Date(i.assignment.dueDate).getTime() < now;
        return { key: i.assignment.id, title: i.assignment.title, course: i.course, href: `#/c/${i.course.id}/work/${i.assignment.id}`, tag: late ? "Overdue" : dueIn(i.assignment.dueDate, now), hot: late };
      });
  }

  return (
    <Panel title={isFaculty ? "Needs your attention" : "Today's focus"} icon="target">
      {rows.length === 0 ? (
        <p className="my-auto py-6 text-center text-sm leading-relaxed text-muted">{isFaculty ? "Nothing is waiting to be graded." : "Nothing due in the next 48 hours."}</p>
      ) : (
        <ul className="space-y-1">
          {rows.map((r) => (
            <li key={r.key}>
              <a href={r.href} className="-mx-2 flex items-center gap-3 rounded-lg px-2 py-2 hover:bg-surface-2 focus:outline-none focus-visible:ring-2 focus-visible:ring-pup-gold">
                <span className="min-w-0 flex-1">
                  <span className="block truncate text-sm font-semibold text-ink">{r.title}</span>
                  <span className="block text-xs text-muted">{r.course.code}</span>
                </span>
                <span className={`shrink-0 rounded-full px-2.5 py-1 text-xs font-semibold ${r.hot ? "bg-red-100 text-red-800 dark:bg-red-900/40 dark:text-red-200" : "bg-pup-maroon/10 text-accent"}`}>{r.tag}</span>
              </a>
            </li>
          ))}
        </ul>
      )}
    </Panel>
  );
}

function TermCard({ items, isFaculty }) {
  const [now] = useState(() => Date.now());
  let done, pending, flagged, flagLabel, label;
  if (isFaculty) {
    const turned = items.reduce((n, i) => n + i.stats.turnedIn, 0);
    done = items.reduce((n, i) => n + i.stats.graded, 0);
    pending = turned - done;
    flagged = 0;
    label = "Graded";
  } else {
    done = items.filter((i) => i.submission).length;
    const open = items.filter((i) => !i.submission);
    flagged = open.filter((i) => i.assignment.dueDate && new Date(i.assignment.dueDate).getTime() < now).length;
    pending = open.length - flagged;
    flagLabel = "Missing";
    label = "Done";
  }
  const total = done + pending + flagged;
  const percent = total ? Math.round((done / total) * 100) : null;

  return (
    <Panel title={isFaculty ? "Grading progress" : "Term progress"} icon="chart">
      <div className="flex items-center gap-5">
        <ProgressRing value={percent} size={96} stroke={9} label={total ? `${percent}% complete` : "Nothing to track yet"} />
        <dl className="space-y-1.5 text-sm">
          <div className="flex items-center justify-between gap-6"><dt className="text-muted">{label}</dt><dd className="font-bold tabular-nums text-ink">{done}</dd></div>
          <div className="flex items-center justify-between gap-6"><dt className="text-muted">{isFaculty ? "To grade" : "To do"}</dt><dd className="font-bold tabular-nums text-ink">{pending}</dd></div>
          {!isFaculty && <div className="flex items-center justify-between gap-6"><dt className="text-muted">{flagLabel}</dt><dd className={`font-bold tabular-nums ${flagged ? "text-red-700 dark:text-red-400" : "text-ink"}`}>{flagged}</dd></div>}
        </dl>
      </div>
      <p className="mt-4 text-xs text-muted">{total ? (isFaculty ? "Submissions graded across all your classes." : "Assignments turned in across all your classes.") : "Progress appears once assignments are posted."}</p>
    </Panel>
  );
}

export default function Home() {
  const { user } = useAuth();
  const { courses, reload } = useCourses();
  const isFaculty = user.role === "FACULTY";
  const [todo, setTodo] = useState(null);
  const [modal, setModal] = useState(null);

  useEffect(() => {
    reload();
    api("/todo").then(setTodo).catch(() => setTodo({ items: [] }));
  }, [reload]);

  const sorted = courses
    ? [...courses].sort((a, b) => (a.nextDue ? new Date(a.nextDue.dueDate).getTime() : Infinity) - (b.nextDue ? new Date(b.nextDue.dueDate).getTime() : Infinity))
    : null;
  const actionLabel = isFaculty ? "Create class" : "Join class";

  return (
    <main className="mx-auto max-w-6xl px-4 py-8 sm:px-8">
      <header className="mb-8 flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-sm font-medium text-muted">{today}</p>
          <h1 className="mt-1 text-3xl font-extrabold tracking-tight text-ink">
            {greeting()}, {user.name.split(" ")[0]}
          </h1>
        </div>
        <button onClick={() => setModal(isFaculty ? "create" : "join")} className={btnPrimary}>
          <Icon name="plus" className="h-5 w-5" />
          {actionLabel}
        </button>
      </header>

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
        {todo === null ? (
          <>
            <div className={`${card} flex min-h-52 items-center justify-center`}><Spinner label="Loading focus" /></div>
            <div className={`${card} flex min-h-52 items-center justify-center`}><Spinner label="Loading progress" /></div>
          </>
        ) : (
          <>
            <FocusCard items={todo.items} isFaculty={isFaculty} />
            <TermCard items={todo.items} isFaculty={isFaculty} />
          </>
        )}
        <Pomodoro />
      </div>

      <div className="mb-5 mt-10 flex items-center justify-between gap-4">
        <h2 className="text-xl font-bold tracking-tight text-ink">{isFaculty ? "Your classes" : "Continue learning"}</h2>
        {courses && courses.length > 0 && (
          <a href="#/courses" className="inline-flex items-center gap-1 rounded-lg py-1 text-sm font-semibold text-accent hover:underline focus:outline-none focus-visible:ring-2 focus-visible:ring-pup-gold">
            View all courses
            <Icon name="chevright" className="h-4 w-4" />
          </a>
        )}
      </div>

      {sorted === null ? (
        <Spinner label="Loading classes" />
      ) : sorted.length === 0 ? (
        <EmptyState icon="book" title={isFaculty ? "No classes yet" : "You have not joined any classes"} action={<button onClick={() => setModal(isFaculty ? "create" : "join")} className={btnPrimary}>{actionLabel}</button>}>
          {isFaculty ? "Create your first class, then share its class code with your students." : "Ask your Faculty for a class code, then use Join class to get started."}
        </EmptyState>
      ) : (
        <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {sorted.slice(0, 6).map((c) => (
            <CourseCard key={c.id} course={c} isFaculty={isFaculty} />
          ))}
        </div>
      )}

      {modal === "join" && <JoinClassModal onClose={() => setModal(null)} onJoined={(c) => { setModal(null); reload().then(() => go(`/c/${c.id}/overview`)); }} />}
      {modal === "create" && <CreateClassModal onClose={() => setModal(null)} onCreated={() => { setModal(null); reload(); }} />}
    </main>
  );
}
