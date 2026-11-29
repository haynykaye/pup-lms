import { Avatar } from "../ui";

function Heading({ children, count }) {
  return (
    <h3 className="mb-3 flex items-center justify-between border-b-2 border-pup-gold/70 pb-2 font-display text-lg font-bold tracking-wide text-accent">
      {children}
      {count != null && <span className="font-sans text-sm font-semibold text-muted">{count} student{count === 1 ? "" : "s"}</span>}
    </h3>
  );
}

export default function People({ data }) {
  const isFaculty = data.role === "FACULTY";
  const { faculty, students } = data.people;
  return (
    <div className="mx-auto max-w-3xl space-y-10">
      <section>
        <Heading>Faculty</Heading>
        <div className="flex items-center gap-4 rounded-2xl border border-line bg-surface p-4 shadow-sm sm:px-6">
          <Avatar name={faculty.name} size="lg" />
          <p className="font-semibold text-ink">{faculty.name}</p>
        </div>
      </section>
      <section>
        <Heading count={students.length}>Classmates</Heading>
        {students.length === 0 ? (
          <p className="rounded-2xl border border-dashed border-line bg-surface px-6 py-10 text-center text-sm text-muted">
            {isFaculty ? "No students have joined yet. Share your class code to invite them." : "You are the first one here."}
          </p>
        ) : (
          <ul className="divide-y divide-line overflow-hidden rounded-2xl border border-line bg-surface shadow-sm">
            {students.map((s) => (
              <li key={s.id} className="flex items-center gap-4 px-4 py-3.5 sm:px-6">
                <Avatar name={s.name} />
                <div className="min-w-0 flex-1 leading-tight">
                  <p className="truncate text-sm font-semibold text-ink">{s.name}</p>
                  {isFaculty && <p className="mt-0.5 text-xs text-muted">{s.schoolId}</p>}
                </div>
                <span className="rounded-full bg-surface-2 px-3 py-1 text-xs font-semibold text-muted">{s.section}</span>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}
