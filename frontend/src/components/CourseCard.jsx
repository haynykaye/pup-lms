import { Icon, ProgressRing, SubjectBadge, card, cardHover } from "./ui";
import { CATEGORY_LABELS, formatDateTime } from "../lib/format";

// A course as a vertical card: progress, the next deadline, and (for Faculty) who needs attention
export default function CourseCard({ course, isFaculty }) {
  const p = course.progress;
  const next = course.nextDue;

  return (
    <a
      href={`#/c/${course.id}/overview`}
      className={`${card} ${cardHover} group flex flex-col p-6 focus:outline-none focus-visible:ring-2 focus-visible:ring-pup-gold`}
    >
      <div className="flex items-start justify-between gap-3">
        <SubjectBadge course={course} size="lg" />
        <span className="rounded-full bg-surface-2 px-3 py-1 text-xs font-semibold text-muted">{CATEGORY_LABELS[course.category]}</span>
      </div>

      <h3 className="mt-4 line-clamp-2 text-lg font-bold leading-snug tracking-tight text-ink">{course.title}</h3>
      <p className="mt-1 text-sm text-muted">
        {course.code} · {course.faculty.name}
      </p>

      <div className="mt-5 flex-1 border-t border-line pt-5">
        {isFaculty ? (
          <div className="flex items-center justify-between gap-3 text-sm">
            <div className="text-muted">
              <p>
                <span className="font-semibold text-ink">{course._count.enrollments}</span> student{course._count.enrollments === 1 ? "" : "s"}
              </p>
              <p>
                <span className="font-semibold text-ink">{course._count.assignments}</span> assignment{course._count.assignments === 1 ? "" : "s"}
              </p>
            </div>
            <div className="text-right">
              {course.toGrade > 0 && <span className="mb-2 inline-block rounded-full bg-pup-maroon/10 px-3 py-1 text-xs font-semibold text-accent">{course.toGrade} to grade</span>}
              {course.joinCode && <p className="font-mono text-xs font-semibold tracking-wider text-muted">Code {course.joinCode}</p>}
            </div>
          </div>
        ) : (
          <>
            <div className="flex items-center gap-4">
              <ProgressRing value={p?.percent ?? null} label={p?.total ? `${p.percent}% of this course completed` : "Nothing posted yet"} />
              <div>
                <p className="text-sm font-semibold text-ink">{p?.total ? `${p.done} of ${p.total} done` : "Nothing posted yet"}</p>
                <p className="text-xs text-muted">Assignments and readings</p>
              </div>
            </div>
            <p className="mt-4 flex items-start gap-2 text-sm">
              <Icon name="calendar" className="mt-0.5 h-4 w-4 shrink-0 text-muted" />
              {next ? (
                <span className="min-w-0">
                  <span className="text-muted">Next: </span>
                  <span className="font-semibold text-ink">{next.title}</span>
                  <span className="block text-xs text-muted">Due {formatDateTime(next.dueDate)}</span>
                </span>
              ) : (
                <span className="text-muted">No upcoming deadlines</span>
              )}
            </p>
            {course.overdue > 0 && (
              <p className="mt-2 inline-flex items-center gap-1.5 rounded-full bg-red-100 px-3 py-1 text-xs font-semibold text-red-800 dark:bg-red-900/40 dark:text-red-200">
                <Icon name="alert" className="h-3.5 w-3.5" />
                {course.overdue} overdue
              </p>
            )}
          </>
        )}
      </div>
    </a>
  );
}
