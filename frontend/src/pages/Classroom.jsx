import { useAuth } from "../context/AuthContext";
import { useClassroom } from "../lib/useClassroom";
import Overview from "../components/classroom/Overview";
import Modules from "../components/classroom/Modules";
import Assessments from "../components/classroom/Assessments";
import Performance from "../components/classroom/Performance";
import Roster from "../components/classroom/Roster";
import { Avatar, CopyButton, EmptyState, Icon, Spinner, SubjectBadge, btnPrimary, card } from "../components/ui";
import { CATEGORY_LABELS } from "../lib/format";

const TABS = [
  ["overview", "Overview"],
  ["modules", "Modules"],
  ["assessments", "Assessments"],
  ["performance", "Performance"],
  ["roster", "Roster"],
];

export default function Classroom({ route }) {
  const { user } = useAuth();
  const { data, setData, error, reload } = useClassroom(route.courseId);

  if (error) {
    return (
      <main className="mx-auto max-w-2xl px-4 py-16">
        <EmptyState icon="alert" title="We could not open this class" action={<a href="#/courses" className={btnPrimary}>Back to courses</a>}>
          {error}
        </EmptyState>
      </main>
    );
  }
  if (!data) return <Spinner label="Loading class" />;

  const { course } = data;
  const isFaculty = data.role === "FACULTY";

  return (
    <main className="mx-auto max-w-6xl px-4 py-8 sm:px-8">
      <a href="#/courses" className="mb-4 inline-flex items-center gap-2 rounded-lg py-1 text-sm font-semibold text-accent hover:underline focus:outline-none focus-visible:ring-2 focus-visible:ring-pup-gold">
        <Icon name="back" className="h-4 w-4" />
        All courses
      </a>

      <header className={`${card} p-6 sm:p-8`}>
        <div className="flex flex-wrap items-start gap-5">
          <SubjectBadge course={course} size="lg" />
          <div className="min-w-0 flex-1">
            <p className="text-xs font-semibold uppercase tracking-[0.14em] text-muted">{course.code} · {CATEGORY_LABELS[course.category]}</p>
            <h1 className="mt-1 text-2xl font-extrabold leading-tight tracking-tight text-ink sm:text-3xl">{course.title}</h1>
            <div className="mt-4 flex flex-wrap items-center gap-x-6 gap-y-3 text-sm text-muted">
              <span className="inline-flex items-center gap-2">
                <Avatar name={course.faculty.name} size="sm" />
                {course.faculty.name}
              </span>
              {isFaculty && (
                <span className="inline-flex items-center gap-1 rounded-lg bg-surface-2 py-1 pl-3 pr-1">
                  Class code
                  <span className="ml-1 font-mono font-bold tracking-[0.18em] text-accent">{course.joinCode}</span>
                  <CopyButton text={course.joinCode} />
                </span>
              )}
            </div>
          </div>
        </div>
      </header>

      <nav aria-label="Course sections" className="mb-8 mt-6 flex gap-1 overflow-x-auto border-b border-line">
        {TABS.map(([key, label]) => {
          const active = route.tab === key;
          return (
            <a
              key={key}
              href={`#/c/${course.id}/${key}`}
              aria-current={active ? "page" : undefined}
              className={`-mb-px shrink-0 border-b-[3px] px-5 py-3 text-sm font-semibold transition focus:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-pup-gold ${active ? "border-pup-maroon text-accent dark:border-pup-gold" : "border-transparent text-muted hover:text-ink"}`}
            >
              {label}
            </a>
          );
        })}
      </nav>

      {route.tab === "overview" && <Overview data={data} setData={setData} user={user} reload={reload} />}
      {route.tab === "modules" && <Modules data={data} setData={setData} reload={reload} />}
      {route.tab === "assessments" && <Assessments data={data} reload={reload} />}
      {route.tab === "performance" && <Performance course={course} isFaculty={isFaculty} reload={reload} />}
      {route.tab === "roster" && <Roster data={data} user={user} />}
    </main>
  );
}
