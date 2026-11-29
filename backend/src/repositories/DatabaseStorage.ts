import {
  Announcement,
  AssessmentType,
  Assignment,
  Comment,
  Course,
  CourseCategory,
  Material,
  Grade,
  Prisma,
  Submission,
  SubmissionVersion,
  Topic,
  User,
} from "@prisma/client";
import { prisma } from "../config/prisma";
import { RoleName } from "../models/Account";
import {
  AnnouncementFull,
  CommentFull,
  CourseListItem,
  CourseWithFaculty,
  LMSDataRepository,
  PrivateCommentFull,
  RosterEntry,
} from "./LMSDataRepository";

const personSelect = { id: true, name: true, role: true } as const;

export class DatabaseStorage implements LMSDataRepository {
  // ---------- Users ----------
  findUserBySchoolId(schoolId: string): Promise<User | null> {
    return prisma.user.findUnique({ where: { schoolId } });
  }

  findUserById(id: string): Promise<User | null> {
    return prisma.user.findUnique({ where: { id } });
  }

  // ---------- Courses ----------
  async getCoursesForUser(userId: string, role: RoleName): Promise<CourseListItem[]> {
    let where: Prisma.CourseWhereInput = {};
    if (role === "FACULTY") where = { facultyId: userId };
    if (role === "STUDENT") where = { enrollments: { some: { studentId: userId } } };

    return prisma.course.findMany({
      where,
      include: {
        faculty: { select: { id: true, name: true } },
        _count: { select: { enrollments: true, assignments: true } },
      },
      orderBy: { code: "asc" },
    });
  }

  getCourseById(id: string): Promise<CourseWithFaculty | null> {
    return prisma.course.findUnique({
      where: { id },
      include: { faculty: { select: { id: true, name: true } } },
    });
  }

  findCourseByCode(code: string): Promise<Course | null> {
    return prisma.course.findUnique({ where: { code } });
  }

  findCourseByJoinCode(joinCode: string): Promise<Course | null> {
    return prisma.course.findUnique({ where: { joinCode } });
  }

  createCourse(data: {
    code: string;
    title: string;
    category: CourseCategory;
    facultyId: string;
    joinCode: string;
  }): Promise<Course> {
    return prisma.course.create({ data });
  }

  async setCourseJoinCode(courseId: string, joinCode: string): Promise<void> {
    await prisma.course.update({ where: { id: courseId }, data: { joinCode } });
  }

  updateCourse(
    courseId: string,
    data: { description?: string | null; officeHours?: string | null; gradingWeights?: Record<string, number> | null }
  ): Promise<Course> {
    const { gradingWeights, ...rest } = data;
    return prisma.course.update({
      where: { id: courseId },
      data: {
        ...rest,
        // a Json column needs DbNull (not plain null) to be cleared
        ...(gradingWeights === undefined ? {} : { gradingWeights: gradingWeights === null ? Prisma.DbNull : gradingWeights }),
      },
    });
  }

  // ---------- Enrollment ----------
  async isEnrolled(studentId: string, courseId: string): Promise<boolean> {
    const row = await prisma.enrollment.findUnique({
      where: { studentId_courseId: { studentId, courseId } },
    });
    return row !== null;
  }

  async enrollStudent(studentId: string, courseId: string, section: string): Promise<void> {
    await prisma.enrollment.create({ data: { studentId, courseId, section } });
  }

  async getRoster(courseId: string): Promise<RosterEntry[]> {
    const rows = await prisma.enrollment.findMany({
      where: { courseId },
      select: { section: true, student: { select: { id: true, name: true, schoolId: true } } },
      orderBy: { student: { name: "asc" } },
    });
    return rows;
  }

  // ---------- Announcements and comments ----------
  createAnnouncement(data: {
    courseId: string;
    title: string;
    body: string;
    authorId: string;
  }): Promise<AnnouncementFull> {
    return prisma.announcement.create({
      data,
      include: { author: { select: personSelect }, comments: { include: { author: { select: personSelect } } } },
    });
  }

  getAnnouncements(courseId: string, includeArchived = false): Promise<AnnouncementFull[]> {
    return prisma.announcement.findMany({
      where: { courseId, ...(includeArchived ? {} : { isArchived: false }) },
      include: {
        author: { select: personSelect },
        // Removed (archived) comments stay in the database but are never shown
        comments: {
          where: { isArchived: false },
          include: { author: { select: personSelect } },
          orderBy: { createdAt: "asc" },
        },
      },
      orderBy: { createdAt: "desc" },
    });
  }

  updateAnnouncement(id: string, data: { body?: string; isArchived?: boolean; isPinned?: boolean }): Promise<AnnouncementFull> {
    return prisma.announcement.update({
      where: { id },
      data: { ...data, ...(data.body !== undefined ? { editedAt: new Date() } : {}) },
      include: {
        author: { select: personSelect },
        comments: { where: { isArchived: false }, include: { author: { select: personSelect } }, orderBy: { createdAt: "asc" } },
      },
    });
  }

  findAnnouncementById(id: string): Promise<Announcement | null> {
    return prisma.announcement.findUnique({ where: { id } });
  }

  addComment(data: { announcementId: string; authorId: string; body: string }): Promise<CommentFull> {
    return prisma.comment.create({ data, include: { author: { select: personSelect } } });
  }

  findCommentById(id: string): Promise<Comment | null> {
    return prisma.comment.findUnique({ where: { id } });
  }

  updateComment(id: string, data: { body?: string; isArchived?: boolean }): Promise<CommentFull> {
    return prisma.comment.update({
      where: { id },
      data: { ...data, ...(data.body !== undefined ? { editedAt: new Date() } : {}) },
      include: { author: { select: personSelect } },
    });
  }

  // ---------- Assignments and submissions ----------
  createAssignment(data: Prisma.AssignmentUncheckedCreateInput): Promise<Assignment> {
    return prisma.assignment.create({ data });
  }

  getAssignments(courseId: string, includeArchived = false): Promise<Assignment[]> {
    return prisma.assignment.findMany({
      where: { courseId, ...(includeArchived ? {} : { isArchived: false }) },
      orderBy: { createdAt: "desc" },
    });
  }

  getAssignmentsForCourses(courseIds: string[], includeArchived = false): Promise<Assignment[]> {
    return prisma.assignment.findMany({
      where: { courseId: { in: courseIds }, ...(includeArchived ? {} : { isArchived: false }) },
      orderBy: { createdAt: "desc" },
    });
  }

  updateAssignment(id: string, data: Prisma.AssignmentUncheckedUpdateInput): Promise<Assignment> {
    return prisma.assignment.update({ where: { id }, data });
  }

  findAssignmentById(id: string): Promise<Assignment | null> {
    return prisma.assignment.findUnique({ where: { id } });
  }

  getSubmissionsForCourse(courseId: string, studentId?: string): Promise<Submission[]> {
    return prisma.submission.findMany({
      where: { assignment: { courseId }, ...(studentId ? { studentId } : {}) },
    });
  }

  getSubmissionsForCourses(courseIds: string[], studentId?: string): Promise<Submission[]> {
    return prisma.submission.findMany({
      where: { assignment: { courseId: { in: courseIds } }, ...(studentId ? { studentId } : {}) },
    });
  }

  getSubmissionsForAssignment(assignmentId: string): Promise<Submission[]> {
    return prisma.submission.findMany({ where: { assignmentId } });
  }

  findSubmission(assignmentId: string, studentId: string): Promise<Submission | null> {
    return prisma.submission.findUnique({ where: { assignmentId_studentId: { assignmentId, studentId } } });
  }

  findSubmissionById(id: string): Promise<Submission | null> {
    return prisma.submission.findUnique({ where: { id } });
  }

  upsertSubmission(data: {
    assignmentId: string;
    studentId: string;
    fileUrl: string | null;
    fileName: string | null;
    note: string | null;
  }): Promise<Submission> {
    const { assignmentId, studentId, ...fields } = data;
    return prisma.submission.upsert({
      where: { assignmentId_studentId: { assignmentId, studentId } },
      create: { assignmentId, studentId, ...fields },
      update: { ...fields, submittedAt: new Date() },
    });
  }

  gradeSubmission(id: string, score: number, feedback: string | null): Promise<Submission> {
    return prisma.submission.update({ where: { id }, data: { score, feedback, gradedAt: new Date() } });
  }

  // ---------- Topics ----------
  getTopics(courseId: string): Promise<Topic[]> {
    return prisma.topic.findMany({ where: { courseId }, orderBy: { createdAt: "asc" } });
  }

  createTopic(courseId: string, name: string): Promise<Topic> {
    return prisma.topic.create({ data: { courseId, name } });
  }

  findTopicById(id: string): Promise<Topic | null> {
    return prisma.topic.findUnique({ where: { id } });
  }

  renameTopic(id: string, name: string): Promise<Topic> {
    return prisma.topic.update({ where: { id }, data: { name } });
  }

  // Materials are grouped by module title, so a renamed topic renames its matching module too
  async renameMaterialModule(courseId: string, from: string, to: string): Promise<void> {
    await prisma.material.updateMany({
      where: { courseId, moduleTitle: { equals: from, mode: "insensitive" } },
      data: { moduleTitle: to },
    });
  }

  // ---------- Private comments ----------
  getPrivateComments(assignmentId: string, studentId?: string): Promise<PrivateCommentFull[]> {
    return prisma.privateComment.findMany({
      where: { assignmentId, ...(studentId ? { studentId } : {}) },
      include: { author: { select: personSelect } },
      orderBy: { createdAt: "asc" },
    });
  }

  addPrivateComment(data: {
    assignmentId: string;
    studentId: string;
    authorId: string;
    body: string;
  }): Promise<PrivateCommentFull> {
    return prisma.privateComment.create({ data, include: { author: { select: personSelect } } });
  }

  addSubmissionVersion(data: {
    submissionId: string;
    fileUrl: string | null;
    fileName: string | null;
    note: string | null;
  }): Promise<SubmissionVersion> {
    return prisma.submissionVersion.create({ data });
  }

  getSubmissionVersions(submissionIds: string[]): Promise<SubmissionVersion[]> {
    return prisma.submissionVersion.findMany({
      where: { submissionId: { in: submissionIds } },
      orderBy: { createdAt: "desc" },
    });
  }

  // ---------- Materials ----------
  saveMaterial(data: Prisma.MaterialUncheckedCreateInput): Promise<Material> {
    return prisma.material.create({ data });
  }

  // SOFT DELETE: hide the material instead of removing the row
  async deleteMaterial(materialId: string): Promise<void> {
    await prisma.material.update({
      where: { id: materialId },
      data: { isVisibleToStudents: false },
    });
  }

  setMaterialVisibility(materialId: string, visible: boolean): Promise<Material> {
    return prisma.material.update({ where: { id: materialId }, data: { isVisibleToStudents: visible } });
  }

  findMaterialById(materialId: string): Promise<Material | null> {
    return prisma.material.findUnique({ where: { id: materialId } });
  }

  getCourseMaterials(courseId: string, includeHidden = false): Promise<Material[]> {
    return prisma.material.findMany({
      where: { courseId, ...(includeHidden ? {} : { isVisibleToStudents: true }) },
      orderBy: { uploadDate: "desc" },
    });
  }

  getMaterialsForCourses(courseIds: string[]): Promise<Material[]> {
    return prisma.material.findMany({
      where: { courseId: { in: courseIds }, isVisibleToStudents: true },
      orderBy: { uploadDate: "desc" },
    });
  }

  async setMaterialProgress(materialId: string, studentId: string, completed: boolean): Promise<void> {
    if (completed) {
      await prisma.materialProgress.upsert({
        where: { materialId_studentId: { materialId, studentId } },
        create: { materialId, studentId },
        update: {},
      });
    } else {
      // Progress marks are the student's own tick-boxes, so un-ticking removes the mark
      await prisma.materialProgress.deleteMany({ where: { materialId, studentId } });
    }
  }

  async getCompletedMaterialIds(courseIds: string[], studentId: string): Promise<string[]> {
    const rows = await prisma.materialProgress.findMany({
      where: { studentId, material: { courseId: { in: courseIds } } },
      select: { materialId: true },
    });
    return rows.map((r) => r.materialId);
  }

  // ---------- Grades ----------
  updateStudentGrade(data: Prisma.GradeUncheckedCreateInput): Promise<Grade> {
    return prisma.grade.create({ data });
  }

  // One official record per student per assignment; grading again updates it
  async recordGrade(data: {
    studentId: string;
    courseId: string;
    assignmentId: string;
    assessmentType: AssessmentType;
    score: number;
    maxScore: number;
    pupEquivalentGrade: number;
    gradedById: string;
  }): Promise<void> {
    const { studentId, assignmentId, ...fields } = data;
    await prisma.grade.upsert({
      where: { studentId_assignmentId: { studentId, assignmentId } },
      create: { studentId, assignmentId, ...fields },
      update: fields,
    });
  }

  // ---------- Audit ----------
  async logAudit(data: Prisma.AuditLogUncheckedCreateInput): Promise<void> {
    await prisma.auditLog.create({ data });
  }
}
