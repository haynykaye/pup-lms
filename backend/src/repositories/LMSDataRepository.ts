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
  PrivateComment,
  Submission,
  SubmissionVersion,
  Topic,
  User,
} from "@prisma/client";
import { RoleName } from "../models/Account";

export type PersonRef = { id: string; name: string; role: RoleName };
export type CourseWithFaculty = Course & { faculty: { id: string; name: string } };
export type CourseListItem = CourseWithFaculty & { _count: { enrollments: number; assignments: number } };
export type CommentFull = Comment & { author: PersonRef };
export type AnnouncementFull = Announcement & { author: PersonRef; comments: CommentFull[] };
export type PrivateCommentFull = PrivateComment & { author: PersonRef };
export type RosterEntry = { section: string; student: { id: string; name: string; schoolId: string } };

export interface LMSDataRepository {
  // Users
  findUserBySchoolId(schoolId: string): Promise<User | null>;
  findUserById(id: string): Promise<User | null>;

  // Courses
  getCoursesForUser(userId: string, role: RoleName): Promise<CourseListItem[]>;
  getCourseById(id: string): Promise<CourseWithFaculty | null>;
  findCourseByCode(code: string): Promise<Course | null>;
  findCourseByJoinCode(joinCode: string): Promise<Course | null>;
  createCourse(data: {
    code: string;
    title: string;
    category: CourseCategory;
    facultyId: string;
    joinCode: string;
  }): Promise<Course>;
  setCourseJoinCode(courseId: string, joinCode: string): Promise<void>;
  updateCourse(
    courseId: string,
    data: { description?: string | null; officeHours?: string | null; gradingWeights?: Record<string, number> | null }
  ): Promise<Course>;

  // Enrollment
  isEnrolled(studentId: string, courseId: string): Promise<boolean>;
  enrollStudent(studentId: string, courseId: string, section: string): Promise<void>;
  getRoster(courseId: string): Promise<RosterEntry[]>;

  // Announcements and comments
  createAnnouncement(data: { courseId: string; title: string; body: string; authorId: string }): Promise<AnnouncementFull>;
  getAnnouncements(courseId: string, includeArchived?: boolean): Promise<AnnouncementFull[]>;
  updateAnnouncement(id: string, data: { body?: string; isArchived?: boolean; isPinned?: boolean }): Promise<AnnouncementFull>;
  findAnnouncementById(id: string): Promise<Announcement | null>;
  addComment(data: { announcementId: string; authorId: string; body: string }): Promise<CommentFull>;
  findCommentById(id: string): Promise<Comment | null>;
  updateComment(id: string, data: { body?: string; isArchived?: boolean }): Promise<CommentFull>;

  // Assignments and submissions
  createAssignment(data: Prisma.AssignmentUncheckedCreateInput): Promise<Assignment>;
  getAssignments(courseId: string, includeArchived?: boolean): Promise<Assignment[]>;
  getAssignmentsForCourses(courseIds: string[], includeArchived?: boolean): Promise<Assignment[]>;
  updateAssignment(id: string, data: Prisma.AssignmentUncheckedUpdateInput): Promise<Assignment>;
  findAssignmentById(id: string): Promise<Assignment | null>;
  getSubmissionsForCourse(courseId: string, studentId?: string): Promise<Submission[]>;
  getSubmissionsForCourses(courseIds: string[], studentId?: string): Promise<Submission[]>;
  getSubmissionsForAssignment(assignmentId: string): Promise<Submission[]>;
  findSubmission(assignmentId: string, studentId: string): Promise<Submission | null>;
  findSubmissionById(id: string): Promise<Submission | null>;
  upsertSubmission(data: {
    assignmentId: string;
    studentId: string;
    fileUrl: string | null;
    fileName: string | null;
    note: string | null;
  }): Promise<Submission>;
  gradeSubmission(id: string, score: number, feedback: string | null): Promise<Submission>;
  addSubmissionVersion(data: {
    submissionId: string;
    fileUrl: string | null;
    fileName: string | null;
    note: string | null;
  }): Promise<SubmissionVersion>;
  getSubmissionVersions(submissionIds: string[]): Promise<SubmissionVersion[]>;

  // Topics
  getTopics(courseId: string): Promise<Topic[]>;
  createTopic(courseId: string, name: string): Promise<Topic>;
  findTopicById(id: string): Promise<Topic | null>;
  renameTopic(id: string, name: string): Promise<Topic>;
  renameMaterialModule(courseId: string, from: string, to: string): Promise<void>;

  // Private comments (one thread per student per assignment)
  getPrivateComments(assignmentId: string, studentId?: string): Promise<PrivateCommentFull[]>;
  addPrivateComment(data: {
    assignmentId: string;
    studentId: string;
    authorId: string;
    body: string;
  }): Promise<PrivateCommentFull>;

  // Materials (soft delete only)
  saveMaterial(data: Prisma.MaterialUncheckedCreateInput): Promise<Material>;
  deleteMaterial(materialId: string): Promise<void>;
  setMaterialVisibility(materialId: string, visible: boolean): Promise<Material>;
  findMaterialById(materialId: string): Promise<Material | null>;
  getCourseMaterials(courseId: string, includeHidden?: boolean): Promise<Material[]>;
  getMaterialsForCourses(courseIds: string[]): Promise<Material[]>;
  setMaterialProgress(materialId: string, studentId: string, completed: boolean): Promise<void>;
  getCompletedMaterialIds(courseIds: string[], studentId: string): Promise<string[]>;

  // Grades
  updateStudentGrade(data: Prisma.GradeUncheckedCreateInput): Promise<Grade>;
  recordGrade(data: {
    studentId: string;
    courseId: string;
    assignmentId: string;
    assessmentType: AssessmentType;
    score: number;
    maxScore: number;
    pupEquivalentGrade: number;
    gradedById: string;
  }): Promise<void>;

  // Audit
  logAudit(data: Prisma.AuditLogUncheckedCreateInput): Promise<void>;
}
