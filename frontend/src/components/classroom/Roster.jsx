import { Avatar, card } from "../ui";

function Heading({ children, count }) {
  return (
    <h3 className="mb-3 flex items-center justify-between text-sm font-semibold uppercase tracking-[0.12em] text-muted">
      {children}
      {count != null && <span className="text-xs normal-case tracking-normal">{count} student{count === 1 ? "" : "s"}</span>}
    </h3>
  );
}

// Classmates, grouped by section (a section is your group of classmates)
export default function Roster({ data, user }) {
  const isFaculty = data.role === "FACULTY";
  const { faculty, students } = data.people;
  const mine = students.find((s) => s.id === user.id)?.section;

  const sections = [...new Set(students.map((s) => s.section))].sort((a, b) => (a === mine ? -1 : b === mine ? 1 : a.localeCompare(b)));

  return (
    <div className="mx-auto max-w-3xl space-y-10">
      <section>
        <Heading>Faculty</Heading>
        <div className={`${card} flex items-center gap-4 p-4 sm:px-6`}>
          <Avatar name={faculty.name} size="lg" />
          <p className="font-semibold text-ink">{faculty.name}</p>
        </div>
      </section>

      {students.length === 0 ? (
        <p className="rounded-2xl border border-dashed border-line bg-surface px-6 py-10 text-center text-sm text-muted">
          {isFaculty ? "No students have joined yet. Share your class code to invite them." : "You are the first one here."}
        </p>
      ) : (
        sections.map((sec) => {
          const group = students.filter((s) => s.section === sec);
          return (
            <section key={sec} aria-label={`Section ${sec}`}>
              <Heading count={group.length}>{sec}{sec === mine ? " · Your section" : ""}</Heading>
              <ul className={`${card} divide-y divide-line overflow-hidden`}>
                {group.map((s) => (
                  <li key={s.id} className="flex items-center gap-4 px-4 py-3.5 sm:px-6">
                    <Avatar name={s.name} />
                    <div className="min-w-0 flex-1 leading-tight">
                      <p className="truncate text-sm font-semibold text-ink">{s.name}{s.id === user.id && <span className="ml-2 rounded bg-pup-maroon/10 px-1.5 py-0.5 text-[10px] font-bold uppercase tracking-wider text-accent">You</span>}</p>
                      {isFaculty && <p className="mt-0.5 text-xs text-muted">{s.schoolId}</p>}
                    </div>
                  </li>
                ))}
              </ul>
            </section>
          );
        })
      )}
    </div>
  );
}
