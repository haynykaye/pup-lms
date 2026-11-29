import { randomInt } from "crypto";
import { AssessmentType, Course, CourseCategory, Prisma } from "@prisma/client";
import { repo } from "../config/repository";
import { TokenPayload } from "../models/Account";
import { HttpError } from "../models/HttpError";
import { CourseWithFaculty } from "../repositories/LMSDataRepository";
import { processFileUpload, StoredFile, toMaterialType } from "./fileService";
import { parseWeights, processGradeComputation } from "./gradeService";

// ---------- Class codes ----------
const CODE_ALPHABET = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789"; // no 0/O/1/I to avoid typos

function randomCode(length = 6) {
  let code = "";
  for (let i = 0; i < length; i++) code += CODE_ALPHABET[randomInt(CODE_ALPHABET.length)];
  return code;
}

async function uniqueJoinCode() {
  for (let i = 0; i < 10; i++) {
    const code = randomCode();
    if (!(await repo.findCourseByJoinCode(code))) return code;
  }
  throw new HttpError(500, "Could not generate a class code. Please try again.");
}

// Courses created before class codes existed get one the first time Faculty opens them
async function ensureJoinCode(course: Course): Promise<string> {
  if (course.joinCode) return course.joinCode;
  const code = await uniqueJoinCode();
  await repo.setCourseJoinCode(course.id, code);
  return code;
}

// ---------- Access ----------
// Faculty must teach the course; students must be enrolled in it.
export async function requireCourseMember(user: TokenPayload, courseId: string): Promise<CourseWithFaculty> {
  const course = await repo.getCourseById(courseId);
  if (!course) throw new HttpError(404, "Class not found.");
  if (user.role === "FACULTY" && course.facultyId === user.sub) return course;
  if (user.role === "STUDENT" && (await repo.isEnrolled(user.sub, courseId))) return course;
  throw new HttpError(403, "You do not have access to this class.");
}

// ---------- Courses ----------
export async function listCoursesFor(user: TokenPayload) {
  const courses = await repo.getCoursesForUser(user.sub, user.role);
  if (courses.length === 0) return [];
  const isFaculty = user.role === "FACULTY";
  const ids = courses.map((c) => c.id);
  const now = Date.now();

  const [assignments, subs, materials, doneMaterialIds] = await Promise.all([
    repo.getAssignmentsForCourses(ids, false),
    repo.getSubmissionsForCourses(ids, isFaculty ? undefined : user.sub),
    isFaculty ? Promise.resolve([]) : repo.getMaterialsForCourses(ids),
    isFaculty ? Promise.resolve([] as string[]) : repo.getCompletedMaterialIds(ids, user.sub),
  ]);
  const doneMaterials = new Set(doneMaterialIds);

  const result = [];
  for (const c of courses) {
    const mine = assignments.filter((a) => a.courseId === c.id);
    const mySubs = subs.filter((s) => mine.some((a) => a.id === s.assignmentId));

    if (isFaculty) {
      // Only Faculty see the class code
      const joinCode = await ensureJoinCode(c);
      result.push({ ...c, joinCode, toGrade: mySubs.filter((s) => s.score === null).length });
      continue;
    }

    // Progress = assignments turned in + readings marked done, out of everything posted
    const mats = materials.filter((m) => m.courseId === c.id);
    const total = mine.length + mats.length;
    const done = mine.filter((a) => mySubs.some((s) => s.assignmentId === a.id)).length + mats.filter((m) => doneMaterials.has(m.id)).length;
    const open = mine.filter((a) => !mySubs.some((s) => s.assignmentId === a.id));
    const next = open
      .filter((a) => a.dueDate && a.dueDate.getTime() >= now)
      .sort((x, y) => (x.dueDate as Date).getTime() - (y.dueDate as Date).getTime())[0];

    result.push({
      ...c,
      joinCode: undefined,
      progress: { done, total, percent: total ? Math.round((done / total) * 100) : null },
      nextDue: next ? { id: next.id, title: next.title, dueDate: next.dueDate } : null,
      overdue: open.filter((a) => a.dueDate && a.dueDate.getTime() < now).length,
    });
  }
  return result;
}

export async function createCourseFor(
  user: TokenPayload,
  input: { code: string; title: string; category: CourseCategory }
) {
  if (await repo.findCourseByCode(input.code)) {
    throw new HttpError(400, `Course code ${input.code} already exists.`);
  }
  const course = await repo.createCourse({
    ...input,
    facultyId: user.sub,
    joinCode: await uniqueJoinCode(),
  });
  await repo.logAudit({
    userId: user.sub,
    action: "CREATE_COURSE",
    entityType: "Course",
    entityId: course.id,
    details: `${course.code} - ${course.title}`,
  });
  const total = (await repo.getCoursesForUser(user.sub, user.role)).length;
  return { course, report: `Total courses: ${total}` };
}

export async function joinCourse(user: TokenPayload, rawCode: string, section: string) {
  const code = rawCode.trim().toUpperCase().replace(/\s+/g, "");
  const course = await repo.findCourseByJoinCode(code);
  if (!course) throw new HttpError(404, "No class found with that code. Check it and try again.");
  if (await repo.isEnrolled(user.sub, course.id)) {
    throw new HttpError(400, "You are already enrolled in this class.");
  }
  await repo.enrollStudent(user.sub, course.id, section);
  await repo.logAudit({
    userId: user.sub,
    action: "JOIN_COURSE",
    entityType: "Course",
    entityId: course.id,
    details: `${course.code} (${section})`,
  });
  const total = (await repo.getCoursesForUser(user.sub, user.role)).length;
  return { course, report: `Total courses: ${total}` };
}

// Everything the class page needs in one payload
export async function getClassroom(user: TokenPayload, courseId: string) {
  const course = await requireCourseMember(user, courseId);
  const isFaculty = user.role === "FACULTY";

  const [announcements, assignments, materials, roster, submissions, topics] = await Promise.all([
    repo.getAnnouncements(courseId, isFaculty),
    repo.getAssignments(courseId, isFaculty),
    repo.getCourseMaterials(courseId, isFaculty),
    repo.getRoster(courseId),
    repo.getSubmissionsForCourse(courseId, isFaculty ? undefined : user.sub),
    repo.getTopics(courseId),
  ]);

  const joinCode = isFaculty ? await ensureJoinCode(course) : undefined;
  const doneMaterials = new Set(isFaculty ? [] : await repo.getCompletedMaterialIds([courseId], user.sub));

  return {
    course: {
      id: course.id,
      code: course.code,
      title: course.title,
      category: course.category,
      faculty: course.faculty,
      joinCode,
      description: course.description,
      officeHours: course.officeHours,
      gradingWeights: parseWeights(course.gradingWeights),
    },
    role: user.role,
    topics,
    announcements,
    materials: isFaculty ? materials : materials.map((m) => ({ ...m, completed: doneMaterials.has(m.id) })),
    assignments: assignments.map((a) => {
      const mine = submissions.filter((s) => s.assignmentId === a.id);
      return isFaculty
        ? {
            ...a,
            stats: { total: roster.length, turnedIn: mine.length, graded: mine.filter((s) => s.score !== null).length },
          }
        : { ...a, submission: mine[0] ?? null };
    }),
    people: {
      faculty: course.faculty,
      students: roster.map((r) => ({
        id: r.student.id,
        name: r.student.name,
        section: r.section,
        ...(isFaculty ? { schoolId: r.student.schoolId } : {}),
      })),
    },
  };
}

// ---------- Announcements and comments ----------
export async function postAnnouncement(user: TokenPayload, courseId: string, body: string) {
  await requireCourseMember(user, courseId);
  const announcement = await repo.createAnnouncement({
    courseId,
    title: "Announcement",
    body,
    authorId: user.sub,
  });
  await repo.logAudit({
    userId: user.sub,
    action: "POST_ANNOUNCEMENT",
    entityType: "Announcement",
    entityId: announcement.id,
    details: body.slice(0, 80),
  });
  const total = (await repo.getAnnouncements(courseId)).length;
  return { announcement, report: `Total announcements: ${total}` };
}

export async function addComment(user: TokenPayload, announcementId: string, body: string) {
  const announcement = await repo.findAnnouncementById(announcementId);
  if (!announcement) throw new HttpError(404, "Announcement not found.");
  await requireCourseMember(user, announcement.courseId);
  if (announcement.isArchived) throw new HttpError(404, "Announcement not found.");
  return repo.addComment({ announcementId, authorId: user.sub, body });
}

// ---------- Assignments ----------
type AssignmentFields = {
  title: string;
  instructions: string | null;
  dueDate: Date | null;
  points: number;
  assessmentType: AssessmentType;
  topicId: string | null;
  estimatedMinutes: number | null;
  rubric: RubricCriterion[] | null;
};

export interface RubricCriterion {
  title: string;
  points: number;
  description?: string;
}

// Rubric points must add up to the assignment's points so students see a fair checklist
function assertRubricTotal(rubric: RubricCriterion[] | null | undefined, points: number) {
  if (!rubric) return;
  const total = rubric.reduce((n, c) => n + c.points, 0);
  if (total !== points) throw new HttpError(400, `Rubric points add up to ${total}, but the assignment is worth ${points}.`);
}

// A topic must belong to the same class as the assignment
async function assertTopicInCourse(topicId: string | null, courseId: string) {
  if (!topicId) return;
  const topic = await repo.findTopicById(topicId);
  if (!topic || topic.courseId !== courseId) throw new HttpError(400, "That module does not belong to this class.");
}

export async function createAssignment(
  user: TokenPayload,
  courseId: string,
  input: AssignmentFields,
  file?: Express.Multer.File
) {
  await requireCourseMember(user, courseId);
  await assertTopicInCourse(input.topicId, courseId);
  assertRubricTotal(input.rubric, input.points);
  const stored: StoredFile | null = file ? processFileUpload(file) : null;
  const assignment = await repo.createAssignment({
    courseId,
    title: input.title,
    instructions: input.instructions,
    dueDate: input.dueDate,
    points: input.points,
    assessmentType: input.assessmentType,
    topicId: input.topicId,
    estimatedMinutes: input.estimatedMinutes,
    rubric: input.rubric ? (input.rubric as unknown as Prisma.InputJsonValue) : Prisma.DbNull,
    fileUrl: stored?.fileUrl ?? null,
    fileName: stored?.fileName ?? null,
    createdById: user.sub,
  });
  await repo.logAudit({
    userId: user.sub,
    action: "CREATE_ASSIGNMENT",
    entityType: "Assignment",
    entityId: assignment.id,
    details: assignment.title,
  });
  const total = (await repo.getAssignments(courseId)).length;
  return { assignment, report: `Total assignments: ${total}` };
}

// Students never see archived assignments; Faculty can still open and restore them
async function loadAssignmentFor(user: TokenPayload, assignmentId: string) {
  const assignment = await repo.findAssignmentById(assignmentId);
  if (!assignment || (assignment.isArchived && user.role !== "FACULTY")) {
    throw new HttpError(404, "Assignment not found.");
  }
  const course = await requireCourseMember(user, assignment.courseId);
  return { assignment, course };
}

export async function getAssignmentDetail(user: TokenPayload, assignmentId: string) {
  const { assignment, course } = await loadAssignmentFor(user, assignmentId);
  const courseInfo = { id: course.id, code: course.code, title: course.title, faculty: course.faculty };

  if (user.role === "STUDENT") {
    const [submission, privateComments] = await Promise.all([
      repo.findSubmission(assignmentId, user.sub),
      repo.getPrivateComments(assignmentId, user.sub),
    ]);
    const versions = submission ? await repo.getSubmissionVersions([submission.id]) : [];
    return { assignment, course: courseInfo, submission, versions, privateComments };
  }

  const [roster, submissions, threads] = await Promise.all([
    repo.getRoster(course.id),
    repo.getSubmissionsForAssignment(assignmentId),
    repo.getPrivateComments(assignmentId),
  ]);
  const versions = await repo.getSubmissionVersions(submissions.map((s) => s.id));
  return {
    assignment,
    course: courseInfo,
    roster: roster.map((r) => ({
      student: r.student,
      section: r.section,
      submission: submissions.find((s) => s.studentId === r.student.id) ?? null,
      privateComments: threads.filter((c) => c.studentId === r.student.id),
      versions: versions.filter((v) => v.submissionId === submissions.find((s) => s.studentId === r.student.id)?.id),
    })),
  };
}

// ---------- Edit and archive (nothing is ever hard-deleted) ----------
export async function editAnnouncement(user: TokenPayload, announcementId: string, body: string) {
  const a = await repo.findAnnouncementById(announcementId);
  if (!a) throw new HttpError(404, "Announcement not found.");
  await requireCourseMember(user, a.courseId);
  const announcement = await repo.updateAnnouncement(announcementId, { body });
  await repo.logAudit({ userId: user.sub, action: "EDIT_ANNOUNCEMENT", entityType: "Announcement", entityId: a.id, details: body.slice(0, 80) });
  return { announcement, report: "Announcement updated." };
}

export async function archiveAnnouncement(user: TokenPayload, announcementId: string, archived: boolean) {
  const a = await repo.findAnnouncementById(announcementId);
  if (!a) throw new HttpError(404, "Announcement not found.");
  await requireCourseMember(user, a.courseId);
  const announcement = await repo.updateAnnouncement(announcementId, { isArchived: archived });
  await repo.logAudit({ userId: user.sub, action: archived ? "ARCHIVE_ANNOUNCEMENT" : "RESTORE_ANNOUNCEMENT", entityType: "Announcement", entityId: a.id });
  return { announcement, report: archived ? "Announcement archived." : "Announcement restored." };
}

// Comments: the author may edit or remove their own; the class Faculty may remove any
async function loadCommentFor(user: TokenPayload, commentId: string) {
  const comment = await repo.findCommentById(commentId);
  if (!comment || comment.isArchived) throw new HttpError(404, "Comment not found.");
  const announcement = await repo.findAnnouncementById(comment.announcementId);
  if (!announcement) throw new HttpError(404, "Comment not found.");
  await requireCourseMember(user, announcement.courseId);
  return comment;
}

export async function editComment(user: TokenPayload, commentId: string, body: string) {
  const comment = await loadCommentFor(user, commentId);
  if (comment.authorId !== user.sub) throw new HttpError(403, "You can only edit your own comments.");
  return { comment: await repo.updateComment(commentId, { body }) };
}

export async function removeComment(user: TokenPayload, commentId: string) {
  const comment = await loadCommentFor(user, commentId);
  if (comment.authorId !== user.sub && user.role !== "FACULTY") {
    throw new HttpError(403, "You can only remove your own comments.");
  }
  await repo.updateComment(commentId, { isArchived: true });
  await repo.logAudit({ userId: user.sub, action: "REMOVE_COMMENT", entityType: "Comment", entityId: commentId });
  return { report: "Comment removed." };
}

export async function editAssignment(user: TokenPayload, assignmentId: string, input: Partial<AssignmentFields>) {
  const { assignment } = await loadAssignmentFor(user, assignmentId);
  if (input.topicId !== undefined) await assertTopicInCourse(input.topicId, assignment.courseId);

  // Do not allow points below a score that was already given
  if (input.points !== undefined && input.points < assignment.points) {
    const graded = (await repo.getSubmissionsForAssignment(assignmentId)).filter((s) => s.score !== null);
    const top = Math.max(0, ...graded.map((s) => s.score as number));
    if (top > input.points) {
      throw new HttpError(400, `A student already scored ${top}. Points cannot be lower than that.`);
    }
  }

  // The rubric (new or existing) must still add up to the points
  const newPoints = input.points ?? assignment.points;
  const nextRubric = input.rubric !== undefined ? input.rubric : (assignment.rubric as RubricCriterion[] | null);
  assertRubricTotal(nextRubric, newPoints);

  const { rubric, ...rest } = input;
  const updated = await repo.updateAssignment(assignmentId, {
    ...rest,
    ...(rubric === undefined ? {} : { rubric: rubric === null ? Prisma.DbNull : (rubric as unknown as Prisma.InputJsonValue) }),
    editedAt: new Date(),
  });
  await repo.logAudit({ userId: user.sub, action: "EDIT_ASSIGNMENT", entityType: "Assignment", entityId: assignmentId, details: updated.title });
  return { assignment: updated, report: "Assignment updated." };
}

export async function archiveAssignment(user: TokenPayload, assignmentId: string, archived: boolean) {
  const { assignment } = await loadAssignmentFor(user, assignmentId);
  const updated = await repo.updateAssignment(assignmentId, { isArchived: archived });
  await repo.logAudit({ userId: user.sub, action: archived ? "ARCHIVE_ASSIGNMENT" : "RESTORE_ASSIGNMENT", entityType: "Assignment", entityId: assignment.id, details: assignment.title });
  return { assignment: updated, report: archived ? "Assignment archived. Students can no longer see it." : "Assignment restored." };
}

// ---------- Topics ----------
export async function createTopic(user: TokenPayload, courseId: string, name: string) {
  await requireCourseMember(user, courseId);
  const existing = await repo.getTopics(courseId);
  if (existing.some((t) => t.name.toLowerCase() === name.toLowerCase())) {
    throw new HttpError(400, `A module named "${name}" already exists.`);
  }
  const topic = await repo.createTopic(courseId, name);
  await repo.logAudit({ userId: user.sub, action: "CREATE_TOPIC", entityType: "Topic", entityId: topic.id, details: name });
  return { topic, report: `Module "${name}" created.` };
}

export async function renameTopic(user: TokenPayload, topicId: string, name: string) {
  const topic = await repo.findTopicById(topicId);
  if (!topic) throw new HttpError(404, "Module not found.");
  await requireCourseMember(user, topic.courseId);
  const others = (await repo.getTopics(topic.courseId)).filter((t) => t.id !== topicId);
  if (others.some((t) => t.name.toLowerCase() === name.toLowerCase())) {
    throw new HttpError(400, `A module named "${name}" already exists.`);
  }
  const oldName = topic.name;
  const renamed = await repo.renameTopic(topicId, name);
  await repo.renameMaterialModule(topic.courseId, oldName, name);
  await repo.logAudit({ userId: user.sub, action: "RENAME_TOPIC", entityType: "Topic", entityId: topicId, details: `${oldName} -> ${name}` });
  return { topic: renamed, report: "Module renamed." };
}

// ---------- Private comments (one thread per student per assignment) ----------
export async function addPrivateComment(
  user: TokenPayload,
  assignmentId: string,
  body: string,
  studentId?: string
) {
  const { assignment } = await loadAssignmentFor(user, assignmentId);
  let threadOwner = user.sub;
  if (user.role === "FACULTY") {
    if (!studentId) throw new HttpError(400, "Choose which student this comment is for.");
    if (!(await repo.isEnrolled(studentId, assignment.courseId))) {
      throw new HttpError(400, "That student is not enrolled in this class.");
    }
    threadOwner = studentId;
  }
  const comment = await repo.addPrivateComment({ assignmentId, studentId: threadOwner, authorId: user.sub, body });
  return { comment };
}

// ---------- Materials ----------
export async function uploadMaterial(
  user: TokenPayload,
  courseId: string,
  input: { title: string; moduleTitle: string; targetSection: string | null; estimatedMinutes: number | null },
  file: Express.Multer.File | undefined
) {
  await requireCourseMember(user, courseId);
  const stored = processFileUpload(file);
  const material = await repo.saveMaterial({
    courseId,
    moduleTitle: input.moduleTitle,
    title: input.title,
    targetSection: input.targetSection,
    fileUrl: stored.fileUrl,
    fileType: toMaterialType(stored.ext),
    fileSizeBytes: stored.fileSizeBytes,
    estimatedMinutes: input.estimatedMinutes,
    uploadedById: user.sub,
  });
  await repo.logAudit({
    userId: user.sub,
    action: "UPLOAD_MATERIAL",
    entityType: "Material",
    entityId: material.id,
    details: `${material.moduleTitle}: ${material.title}`,
  });
  const total = (await repo.getCourseMaterials(courseId, true)).length;
  return { material, report: `Total uploaded modules: ${total}` };
}

export async function setMaterialVisibility(user: TokenPayload, materialId: string, visible: boolean) {
  const material = await repo.findMaterialById(materialId);
  if (!material) throw new HttpError(404, "Material not found.");
  await requireCourseMember(user, material.courseId);
  const updated = await repo.setMaterialVisibility(materialId, visible);
  await repo.logAudit({
    userId: user.sub,
    action: visible ? "SHOW_MATERIAL" : "HIDE_MATERIAL",
    entityType: "Material",
    entityId: materialId,
    details: material.title,
  });
  return { material: updated, report: visible ? "Material is visible to students." : "Material hidden from students." };
}

// ---------- Student work ----------
export async function submitWork(
  user: TokenPayload,
  assignmentId: string,
  note: string | null,
  file?: Express.Multer.File
) {
  const { assignment } = await loadAssignmentFor(user, assignmentId);

  const existing = await repo.findSubmission(assignmentId, user.sub);
  if (existing && existing.score !== null) {
    throw new HttpError(400, "This work has already been graded and can no longer be changed.");
  }

  const stored = file ? processFileUpload(file) : null;
  const fileUrl = stored?.fileUrl ?? existing?.fileUrl ?? null;
  const fileName = stored?.fileName ?? existing?.fileName ?? null;
  if (!fileUrl && !note) {
    throw new HttpError(400, "Attach a file or write a note before turning in.");
  }

  const submission = await repo.upsertSubmission({ assignmentId, studentId: user.sub, fileUrl, fileName, note });
  await repo.addSubmissionVersion({ submissionId: submission.id, fileUrl, fileName, note });
  await repo.logAudit({
    userId: user.sub,
    action: "SUBMIT_WORK",
    entityType: "Submission",
    entityId: submission.id,
    details: assignment.title,
  });
  return { submission, report: "Your work was turned in." };
}

export async function gradeWork(
  user: TokenPayload,
  submissionId: string,
  score: number,
  feedback: string | null
) {
  const submission = await repo.findSubmissionById(submissionId);
  if (!submission) throw new HttpError(404, "Submission not found.");
  const { assignment } = await loadAssignmentFor(user, submission.assignmentId);

  const result = processGradeComputation(score, assignment.points);
  const updated = await repo.gradeSubmission(submissionId, score, feedback);
  await repo.recordGrade({
    studentId: submission.studentId,
    courseId: assignment.courseId,
    assignmentId: assignment.id,
    assessmentType: assignment.assessmentType,
    score,
    maxScore: assignment.points,
    pupEquivalentGrade: result.pupEquivalent,
    gradedById: user.sub,
  });
  await repo.logAudit({
    userId: user.sub,
    action: "SUBMIT_GRADE",
    entityType: "Submission",
    entityId: submissionId,
    details: `${assignment.title}: ${score}/${assignment.points}`,
  });

  const all = await repo.getSubmissionsForAssignment(assignment.id);
  const graded = all.filter((s) => s.score !== null).length;
  return {
    submission: updated,
    percent: result.percent,
    pupEquivalent: result.pupEquivalent,
    report: `Graded ${graded} of ${all.length} turned-in submissions`,
  };
}

// ---------- Syllabus (overview page) ----------
export async function updateSyllabus(
  user: TokenPayload,
  courseId: string,
  input: { description?: string | null; officeHours?: string | null; gradingWeights?: Record<string, number> | null }
) {
  await requireCourseMember(user, courseId);
  const course = await repo.updateCourse(courseId, input);
  await repo.logAudit({ userId: user.sub, action: "EDIT_SYLLABUS", entityType: "Course", entityId: courseId, details: course.code });
  return {
    course: {
      id: course.id,
      description: course.description,
      officeHours: course.officeHours,
      gradingWeights: parseWeights(course.gradingWeights),
    },
    report: "Syllabus updated.",
  };
}

export async function pinAnnouncement(user: TokenPayload, announcementId: string, pinned: boolean) {
  const a = await repo.findAnnouncementById(announcementId);
  if (!a) throw new HttpError(404, "Announcement not found.");
  await requireCourseMember(user, a.courseId);
  const announcement = await repo.updateAnnouncement(announcementId, { isPinned: pinned });
  await repo.logAudit({ userId: user.sub, action: pinned ? "PIN_ANNOUNCEMENT" : "UNPIN_ANNOUNCEMENT", entityType: "Announcement", entityId: a.id });
  return { announcement, report: pinned ? "Announcement pinned." : "Announcement unpinned." };
}

// ---------- Module progress: a student's own "done" tick on a reading ----------
export async function setMaterialProgress(user: TokenPayload, materialId: string, completed: boolean) {
  const material = await repo.findMaterialById(materialId);
  if (!material || !material.isVisibleToStudents) throw new HttpError(404, "Material not found.");
  await requireCourseMember(user, material.courseId);
  await repo.setMaterialProgress(materialId, user.sub, completed);
  return { completed };
}
