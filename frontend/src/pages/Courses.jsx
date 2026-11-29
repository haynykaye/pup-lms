import { useEffect, useState } from "react";
import { useAuth } from "../context/AuthContext";
import { useCourses } from "../context/CoursesContext";
import CourseCard from "../components/CourseCard";
import { CreateClassModal, JoinClassModal } from "../components/ClassModals";
import { EmptyState, Icon, Spinner, btnPrimary } from "../components/ui";
import { CATEGORY_LABELS } from "../lib/format";
import { go } from "../lib/useHashRoute";

export default function Courses() {
  const { user } = useAuth();
  const { courses, reload } = useCourses();
  const isFaculty = user.role === "FACULTY";
  const [query, setQuery] = useState("");
  const [category, setCategory] = useState("ALL");
  const [modal, setModal] = useState(null);

  useEffect(() => {
    reload();
  }, [reload]);

  const q = query.trim().toLowerCase();
  const shown = (courses ?? []).filter(
    (c) => (category === "ALL" || c.category === category) && (!q || [c.code, c.title, c.faculty.name].some((v) => v.toLowerCase().includes(q)))
  );
  const actionLabel = isFaculty ? "Create class" : "Join class";
  const chips = [["ALL", "All"], ...Object.entries(CATEGORY_LABELS)];

  return (
    <main className="mx-auto max-w-6xl px-4 py-8 sm:px-8">
      <header className="mb-6 flex flex-wrap items-center justify-between gap-4">
        <h1 className="text-3xl font-extrabold tracking-tight text-ink">Courses</h1>
        <button onClick={() => setModal(isFaculty ? "create" : "join")} className={btnPrimary}>
          <Icon name="plus" className="h-5 w-5" />
          {actionLabel}
        </button>
      </header>

      <div className="mb-6 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div role="group" aria-label="Filter by category" className="flex flex-wrap gap-2">
          {chips.map(([key, label]) => (
            <button
              key={key}
              onClick={() => setCategory(key)}
              aria-pressed={category === key}
              className={`rounded-full border px-4 py-1.5 text-sm font-semibold transition focus:outline-none focus-visible:ring-2 focus-visible:ring-pup-gold ${category === key ? "border-pup-maroon bg-pup-maroon text-white" : "border-line bg-surface text-muted hover:text-ink"}`}
            >
              {label}
            </button>
          ))}
        </div>
        <div className="relative sm:w-72">
          <Icon name="search" className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-muted" />
          <input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search courses"
            aria-label="Search courses"
            className="w-full rounded-lg border-[1.5px] border-muted/40 bg-surface py-2.5 pl-10 pr-4 text-sm text-ink placeholder:text-muted/70 outline-none transition focus:border-pup-maroon focus:shadow-[0_0_0_3px_rgba(128,0,0,0.15)] dark:focus:border-pup-gold dark:focus:shadow-[0_0_0_3px_rgba(242,183,5,0.25)]"
          />
        </div>
      </div>

      {courses === null ? (
        <Spinner label="Loading courses" />
      ) : courses.length === 0 ? (
        <EmptyState icon="book" title={isFaculty ? "No classes yet" : "You have not joined any classes"} action={<button onClick={() => setModal(isFaculty ? "create" : "join")} className={btnPrimary}>{actionLabel}</button>}>
          {isFaculty ? "Create your first class, then share its class code with your students." : "Ask your Faculty for a class code, then use Join class to get started."}
        </EmptyState>
      ) : shown.length === 0 ? (
        <EmptyState icon="search" title="No matching courses">Try a different category, course code, title or Faculty name.</EmptyState>
      ) : (
        <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {shown.map((c) => (
            <CourseCard key={c.id} course={c} isFaculty={isFaculty} />
          ))}
        </div>
      )}

      {modal === "join" && <JoinClassModal onClose={() => setModal(null)} onJoined={(c) => { setModal(null); reload().then(() => go(`/c/${c.id}/overview`)); }} />}
      {modal === "create" && <CreateClassModal onClose={() => setModal(null)} onCreated={() => { setModal(null); reload(); }} />}
    </main>
  );
}
