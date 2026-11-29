const dateTime = new Intl.DateTimeFormat("en-PH", { month: "short", day: "numeric", hour: "numeric", minute: "2-digit" });
const dateOnly = new Intl.DateTimeFormat("en-PH", { month: "short", day: "numeric", year: "numeric" });

export const formatDateTime = (d) => dateTime.format(new Date(d));
export const formatDate = (d) => dateOnly.format(new Date(d));

export function timeAgo(d) {
  const diff = Date.now() - new Date(d).getTime();
  const min = Math.round(diff / 60000);
  if (min < 1) return "Just now";
  if (min < 60) return `${min} min ago`;
  const hr = Math.round(min / 60);
  if (hr < 24) return `${hr} hr ago`;
  const day = Math.round(hr / 24);
  if (day < 7) return `${day} day${day === 1 ? "" : "s"} ago`;
  return formatDate(d);
}

export const initials = (name = "") =>
  name.split(/\s+/).filter(Boolean).slice(0, 2).map((p) => p[0].toUpperCase()).join("") || "?";

export const CATEGORY_LABELS = {
  CCIS_CORE: "CCIS Core Subjects",
  GENERAL_EDUCATION: "General Education",
  ELECTIVE: "Electives",
};

export function formatBytes(n) {
  if (n < 1024) return `${n} B`;
  if (n < 1024 * 1024) return `${(n / 1024).toFixed(0)} KB`;
  return `${(n / 1024 / 1024).toFixed(1)} MB`;
}

// Banner colours for class cards, picked from the course code so a class always looks the same
export const THEMES = [
  ["#800000", "#4a0508"], // PUP maroon
  ["#8a5a12", "#5a3a08"], // bronze
  ["#2f5d3a", "#1b3a24"], // campus green
  ["#2b5d6b", "#183842"], // teal
  ["#6b2d5c", "#411a38"], // plum
  ["#2f3e6b", "#1a2547"], // navy
];
export function courseColors(code = "") {
  let h = 0;
  for (const ch of code) h = (h * 31 + ch.charCodeAt(0)) >>> 0;
  return THEMES[h % THEMES.length];
}
export function courseTheme(code = "") {
  const [a, b] = courseColors(code);
  return { background: `linear-gradient(135deg, ${a}, ${b})` };
}

// What a student sees for one assignment: Assigned / Missing / Turned in / Turned in late / Graded
export function workStatus(assignment, submission) {
  const due = assignment.dueDate ? new Date(assignment.dueDate) : null;
  if (submission?.score != null) return { key: "graded", label: `Graded ${submission.score}/${assignment.points}` };
  if (submission) {
    const late = due && new Date(submission.submittedAt) > due;
    return late ? { key: "late", label: "Turned in late" } : { key: "done", label: "Turned in" };
  }
  if (due && due < new Date()) return { key: "missing", label: "Missing" };
  return { key: "assigned", label: "Assigned" };
}

export const TYPE_LABELS = { ACTIVITY: "Activity", QUIZ: "Quiz", EXAM: "Exam", PROJECT: "Project" };
export const TYPE_PLURALS = { ACTIVITY: "Activities", QUIZ: "Quizzes", EXAM: "Exams", PROJECT: "Projects" };
export const formatPup = (n) => (n == null ? "–" : Number(n).toFixed(2));

// "2026-11-20T14:30" for <input type="datetime-local">, in the browser's own time zone
export function toLocalInput(iso) {
  if (!iso) return "";
  const d = new Date(iso);
  const pad = (n) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
}

// "15 min", "1 h", "1 h 30 min"
export function formatMinutes(n) {
  if (!n) return "";
  const h = Math.floor(n / 60);
  const m = n % 60;
  return h ? (m ? `${h} h ${m} min` : `${h} h`) : `${m} min`;
}

// Short, friendly deadline text for the dashboard: "in 5 hr", "in 2 days", or the date
export function dueIn(iso, now = Date.now()) {
  const diff = new Date(iso).getTime() - now;
  if (diff < 0) return "Overdue";
  const min = Math.round(diff / 60000);
  if (min < 60) return `in ${Math.max(min, 1)} min`;
  const hr = Math.round(min / 60);
  if (hr < 24) return `in ${hr} hr`;
  const day = Math.round(hr / 24);
  return day <= 7 ? `in ${day} day${day === 1 ? "" : "s"}` : formatDate(iso);
}
