import { Assignment, Submission } from "@prisma/client";
import { repo } from "../config/repository";
import { TokenPayload } from "../models/Account";
import { requireCourseMember } from "./classroomService";
import { GradeItem, PUP_FAILING_GRADE, PUP_SCALE, parseWeights, summarizeGrades } from "./gradeService";

type CellStatus = GradeItem["status"];
interface Cell {
  status: CellStatus;
  score: number | null;
}

function cellFor(a: Assignment, sub: Submission | undefined, now: number): Cell {
  if (sub?.score != null) return { status: "graded", score: sub.score };
  if (sub) return { status: "turned_in", score: null };
  const overdue = a.dueDate !== null && a.dueDate.getTime() < now;
  return { status: overdue ? "missing" : "assigned", score: null };
}

const toItems = (assignments: Assignment[], cells: Cell[]): GradeItem[] =>
  cells.map((c, i) => ({ type: assignments[i].assessmentType, points: assignments[i].points, score: c.score, status: c.status }));

export async function getGradebook(user: TokenPayload, courseId: string) {
  const course = await requireCourseMember(user, courseId);
  const isFaculty = user.role === "FACULTY";
  const weights = parseWeights(course.gradingWeights);
  const [assignments, roster, subs] = await Promise.all([
    repo.getAssignments(courseId, false),
    repo.getRoster(courseId),
    repo.getSubmissionsForCourse(courseId, isFaculty ? undefined : user.sub),
  ]);

  const ordered = [...assignments].sort((a, b) => a.createdAt.getTime() - b.createdAt.getTime());
  const now = Date.now();
  const cellsFor = (studentId: string) =>
    ordered.map((a) => cellFor(a, subs.find((s) => s.assignmentId === a.id && s.studentId === studentId), now));

  const base = {
    course: { id: course.id, code: course.code, title: course.title },
    weights,
    // The browser's "what-if" calculator uses the same scale, so it can never disagree with the server
    scale: { rows: PUP_SCALE, failing: PUP_FAILING_GRADE },
    assignments: ordered.map((a) => ({
      id: a.id,
      title: a.title,
      points: a.points,
      dueDate: a.dueDate,
      assessmentType: a.assessmentType,
    })),
  };

  if (!isFaculty) {
    const cells = cellsFor(user.sub);
    return { ...base, me: { cells, summary: summarizeGrades(toItems(ordered, cells), weights) } };
  }

  return {
    ...base,
    rows: roster.map((r) => {
      const cells = cellsFor(r.student.id);
      return {
        student: { ...r.student, section: r.section },
        cells,
        summary: summarizeGrades(toItems(ordered, cells), weights),
      };
    }),
  };
}

// One line per class for the sidebar's Gradebook page
export async function getGradeOverview(user: TokenPayload) {
  const courses = await repo.getCoursesForUser(user.sub, user.role);
  const items = [];
  for (const c of courses) {
    const gb = await getGradebook(user, c.id);
    const course = { id: c.id, code: c.code, title: c.title, category: c.category };
    if ("me" in gb && gb.me) {
      const s = gb.me.summary;
      items.push({
        course,
        percent: s.percent,
        pup: s.pup,
        gradedCount: s.gradedCount,
        missing: s.missing,
        assignmentCount: gb.assignments.length,
      });
    } else if ("rows" in gb && gb.rows) {
      const percents = gb.rows.map((r) => r.summary.percent).filter((p): p is number => p !== null);
      items.push({
        course,
        students: gb.rows.length,
        toGrade: gb.rows.reduce((n, r) => n + r.cells.filter((x) => x.status === "turned_in").length, 0),
        averagePercent: percents.length ? Math.round((percents.reduce((a, b) => a + b, 0) / percents.length) * 10) / 10 : null,
        assignmentCount: gb.assignments.length,
      });
    }
  }
  return { role: user.role, items };
}

// Student: all work across classes. Faculty: what is waiting to be reviewed across classes.
export async function getTodo(user: TokenPayload) {
  const courses = await repo.getCoursesForUser(user.sub, user.role);
  if (courses.length === 0) return { role: user.role, items: [] };

  const ids = courses.map((c) => c.id);
  const isFaculty = user.role === "FACULTY";
  const [assignments, subs] = await Promise.all([
    repo.getAssignmentsForCourses(ids, false),
    repo.getSubmissionsForCourses(ids, isFaculty ? undefined : user.sub),
  ]);

  const items = assignments.map((a) => {
    const c = courses.find((x) => x.id === a.courseId)!;
    const base = {
      assignment: {
        id: a.id,
        title: a.title,
        points: a.points,
        dueDate: a.dueDate,
        assessmentType: a.assessmentType,
        createdAt: a.createdAt,
        courseId: a.courseId,
      },
      course: { id: c.id, code: c.code, title: c.title, category: c.category },
    };
    const mine = subs.filter((s) => s.assignmentId === a.id);
    return isFaculty
      ? { ...base, stats: { total: c._count.enrollments, turnedIn: mine.length, graded: mine.filter((s) => s.score !== null).length } }
      : { ...base, submission: mine[0] ?? null };
  });

  return { role: user.role, items };
}
