import { useEffect, useState } from "react";
import { api } from "../api/client";
import { useAuth } from "../context/AuthContext";
import { useToast } from "../components/Toast";
import { EmptyState, Icon, Spinner, SubjectBadge, card, cardHover } from "../components/ui";
import { formatPup } from "../lib/format";

function StudentCard({ item }) {
  const { course } = item;
  return (
    <a href={`#/c/${course.id}/performance`} className={`${card} ${cardHover} flex flex-col p-6 focus:outline-none focus-visible:ring-2 focus-visible:ring-pup-gold`}>
      <div className="flex items-start gap-4">
        <SubjectBadge course={course} />
        <div className="min-w-0">
          <h2 className="truncate text-base font-bold tracking-tight text-ink">{course.title}</h2>
          <p className="text-sm text-muted">{course.code}</p>
        </div>
      </div>
      <div className="mt-6 flex items-end justify-between gap-4">
        <div>
          <p className="text-xs font-semibold uppercase tracking-[0.12em] text-muted">PUP grade</p>
          <p className="mt-1 text-4xl font-extrabold tabular-nums tracking-tight text-accent">{formatPup(item.pup)}</p>
        </div>
        <div className="text-right text-sm text-muted">
          <p className="text-lg font-bold tabular-nums text-ink">{item.percent == null ? "–" : `${item.percent}%`}</p>
          <p>{item.gradedCount} of {item.assignmentCount} graded</p>
        </div>
      </div>
      {item.missing > 0 && (
        <p className="mt-4 inline-flex w-fit items-center gap-1.5 rounded-full bg-red-100 px-3 py-1 text-xs font-semibold text-red-800 dark:bg-red-900/40 dark:text-red-200">
          <Icon name="alert" className="h-3.5 w-3.5" />
          {item.missing} missing
        </p>
      )}
    </a>
  );
}

function FacultyCard({ item }) {
  const { course } = item;
  return (
    <a href={`#/c/${course.id}/performance`} className={`${card} ${cardHover} flex flex-col p-6 focus:outline-none focus-visible:ring-2 focus-visible:ring-pup-gold`}>
      <div className="flex items-start gap-4">
        <SubjectBadge course={course} />
        <div className="min-w-0">
          <h2 className="truncate text-base font-bold tracking-tight text-ink">{course.title}</h2>
          <p className="text-sm text-muted">{course.code}</p>
        </div>
      </div>
      <dl className="mt-6 grid grid-cols-3 gap-3 text-center">
        {[["Students", item.students], ["To grade", item.toGrade], ["Class avg.", item.averagePercent == null ? "–" : `${item.averagePercent}%`]].map(([label, value]) => (
          <div key={label}>
            <dd className={`text-2xl font-extrabold tabular-nums ${label === "To grade" && item.toGrade > 0 ? "text-accent" : "text-ink"}`}>{value}</dd>
            <dt className="mt-1 text-xs text-muted">{label}</dt>
          </div>
        ))}
      </dl>
    </a>
  );
}

export default function GradebookOverview() {
  const { user } = useAuth();
  const toast = useToast();
  const [data, setData] = useState(null);
  const isFaculty = user.role === "FACULTY";

  useEffect(() => {
    api("/grades/overview").then(setData).catch((err) => {
      toast(err.message);
      setData({ items: [] });
    });
  }, [toast]);

  return (
    <main className="mx-auto max-w-6xl px-4 py-8 sm:px-8">
      <h1 className="text-3xl font-extrabold tracking-tight text-ink">Gradebook</h1>
      <p className="mb-6 mt-1 text-sm text-muted">{isFaculty ? "Grading status for each of your classes. Open one for its full gradebook." : "Your PUP grade in each class. Open one to see the breakdown and try what-if scores."}</p>
      {!data ? (
        <Spinner label="Loading grades" />
      ) : data.items.length === 0 ? (
        <EmptyState icon="chart" title="No grades yet">{isFaculty ? "Create a class to start grading." : "Join a class and your grades will appear here."}</EmptyState>
      ) : (
        <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {data.items.map((i) => (isFaculty ? <FacultyCard key={i.course.id} item={i} /> : <StudentCard key={i.course.id} item={i} />))}
        </div>
      )}
    </main>
  );
}
