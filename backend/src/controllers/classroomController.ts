import { NextFunction, Request, Response } from "express";
import { z } from "zod";
import * as classroom from "../services/classroomService";
import * as gradebook from "../services/gradebookService";
import { discardUpload } from "../services/fileService";

// Runs a handler, removes any uploaded file if it fails, and forwards errors to errorHandler
type Handler = (req: Request, res: Response) => Promise<unknown>;
const wrap = (fn: Handler) => (req: Request, res: Response, next: NextFunction) => {
  fn(req, res).catch((err) => {
    discardUpload(req.file);
    next(err);
  });
};

const optionalText = (max: number) =>
  z
    .string()
    .trim()
    .max(max, `Text must be at most ${max} characters.`)
    .optional()
    .transform((v) => (v ? v : null));

const joinSchema = z.object({
  code: z.string().trim().min(1, "Class code is required."),
  section: z.string().trim().min(1, "Section is required.").max(30, "Section is too long."),
});
const announcementSchema = z.object({
  body: z.string().trim().min(1, "Announcement cannot be empty.").max(5000, "Announcement is too long."),
});
const commentSchema = z.object({
  body: z.string().trim().min(1, "Comment cannot be empty.").max(2000, "Comment is too long."),
});
const minutesNumber = z
  .number({ message: "Estimated time must be a number." })
  .int("Estimated time must be whole minutes.")
  .min(1, "Estimated time must be at least 1 minute.")
  .max(600, "Estimated time cannot be more than 600 minutes.");

const rubricSchema = z
  .array(
    z.object({
      title: z.string().trim().min(1, "Each rubric criterion needs a title.").max(80, "A criterion title is too long."),
      points: z
        .number({ message: "Criterion points must be a number." })
        .int("Criterion points must be whole numbers.")
        .min(1, "Criterion points must be at least 1.")
        .max(1000, "Criterion points cannot be more than 1000."),
      description: z.string().trim().max(200, "A criterion description is too long.").optional(),
    })
  )
  .min(1, "Add at least one rubric criterion.")
  .max(10, "A rubric can have at most 10 criteria.");

const weightField = z
  .number({ message: "Each grading weight must be a number." })
  .int("Grading weights must be whole numbers.")
  .min(0, "Grading weights cannot be negative.")
  .max(100, "A grading weight cannot be more than 100.");
const weightsSchema = z
  .object({ ACTIVITY: weightField, QUIZ: weightField, EXAM: weightField, PROJECT: weightField })
  .refine((w) => w.ACTIVITY + w.QUIZ + w.EXAM + w.PROJECT === 100, "Grading weights must add up to 100.");
const longText = (max: number) =>
  z
    .string()
    .trim()
    .max(max, `Text must be at most ${max} characters.`)
    .nullable()
    .optional()
    .transform((v) => (v === undefined ? undefined : v ? v : null));
const syllabusSchema = z.object({
  description: longText(3000),
  officeHours: longText(300),
  gradingWeights: weightsSchema.nullable().optional(),
});
const pinSchema = z.object({ pinned: z.boolean({ message: "Pinned must be true or false." }) });
const progressSchema = z.object({ completed: z.boolean({ message: "Completed must be true or false." }) });

const assessmentTypeSchema = z.enum(["ACTIVITY", "QUIZ", "EXAM", "PROJECT"], { message: "Invalid assignment type." });
const assignmentSchema = z.object({
  title: z.string().trim().min(1, "Assignment title is required.").max(150, "Title is too long."),
  instructions: optionalText(5000),
  dueDate: z
    .string()
    .optional()
    .refine((v) => !v || !Number.isNaN(Date.parse(v)), "Due date is invalid.")
    .transform((v) => (v ? new Date(v) : null)),
  points: z
    .string()
    .optional()
    .transform((v) => (v ? Number(v) : 100))
    .pipe(z.number().int("Points must be a whole number.").min(1, "Points must be at least 1.").max(1000, "Points cannot be more than 1000.")),
  assessmentType: assessmentTypeSchema.default("ACTIVITY"),
  topicId: z
    .string()
    .optional()
    .transform((v) => (v ? v : null)),
  estimatedMinutes: z
    .string()
    .optional()
    .transform((v) => (v ? Number(v) : null))
    .pipe(minutesNumber.nullable()),
  rubric: z
    .string()
    .optional()
    .transform((v, ctx) => {
      if (!v) return null;
      try {
        return JSON.parse(v);
      } catch {
        ctx.addIssue({ code: "custom", message: "Rubric is invalid." });
        return z.NEVER;
      }
    })
    .pipe(rubricSchema.nullable()),
});
const validDate = (v: string | null | undefined) => !v || !Number.isNaN(Date.parse(v));
const editAssignmentSchema = z.object({
  title: z.string().trim().min(1, "Assignment title is required.").max(150, "Title is too long.").optional(),
  instructions: z
    .string()
    .trim()
    .max(5000, "Instructions are too long.")
    .nullable()
    .optional()
    .transform((v) => (v === undefined ? undefined : v ? v : null)),
  dueDate: z
    .string()
    .nullable()
    .optional()
    .refine(validDate, "Due date is invalid.")
    .transform((v) => (v === undefined ? undefined : v ? new Date(v) : null)),
  points: z
    .number({ message: "Points must be a number." })
    .int("Points must be a whole number.")
    .min(1, "Points must be at least 1.")
    .max(1000, "Points cannot be more than 1000.")
    .optional(),
  assessmentType: assessmentTypeSchema.optional(),
  topicId: z.string().nullable().optional(),
  estimatedMinutes: minutesNumber.nullable().optional(),
  rubric: rubricSchema.nullable().optional(),
});
const archiveSchema = z.object({ archived: z.boolean({ message: "Archived must be true or false." }) });
const topicSchema = z.object({
  name: z.string().trim().min(1, "Module name is required.").max(60, "Module name is too long."),
});
const privateCommentSchema = z.object({
  body: z.string().trim().min(1, "Comment cannot be empty.").max(2000, "Comment is too long."),
  studentId: z.string().optional(),
});
const materialSchema = z.object({
  title: z.string().trim().min(1, "Material title is required.").max(150, "Title is too long."),
  moduleTitle: z.string().trim().min(1, "Module title is required.").max(100, "Module title is too long."),
  targetSection: optionalText(30),
  estimatedMinutes: z
    .string()
    .optional()
    .transform((v) => (v ? Number(v) : null))
    .pipe(minutesNumber.nullable()),
});
const visibilitySchema = z.object({ visible: z.boolean({ message: "Visibility must be true or false." }) });
const submissionSchema = z.object({ note: optionalText(2000) });
const gradeSchema = z.object({
  score: z.number({ message: "Score must be a number." }),
  feedback: optionalText(1000),
});

export const joinCourse = wrap(async (req, res) => {
  const { code, section } = joinSchema.parse(req.body);
  res.status(201).json(await classroom.joinCourse(req.user!, code, section));
});

export const getClassroom = wrap(async (req, res) => {
  res.json(await classroom.getClassroom(req.user!, req.params.courseId));
});

export const postAnnouncement = wrap(async (req, res) => {
  const { body } = announcementSchema.parse(req.body);
  res.status(201).json(await classroom.postAnnouncement(req.user!, req.params.courseId, body));
});

export const addComment = wrap(async (req, res) => {
  const { body } = commentSchema.parse(req.body);
  const comment = await classroom.addComment(req.user!, req.params.announcementId, body);
  res.status(201).json({ comment });
});

export const createAssignment = wrap(async (req, res) => {
  const input = assignmentSchema.parse(req.body);
  res.status(201).json(await classroom.createAssignment(req.user!, req.params.courseId, input, req.file));
});

export const getAssignment = wrap(async (req, res) => {
  res.json(await classroom.getAssignmentDetail(req.user!, req.params.assignmentId));
});

export const uploadMaterial = wrap(async (req, res) => {
  const input = materialSchema.parse(req.body);
  res.status(201).json(await classroom.uploadMaterial(req.user!, req.params.courseId, input, req.file));
});

export const setMaterialVisibility = wrap(async (req, res) => {
  const { visible } = visibilitySchema.parse(req.body);
  res.json(await classroom.setMaterialVisibility(req.user!, req.params.materialId, visible));
});

export const submitWork = wrap(async (req, res) => {
  const { note } = submissionSchema.parse(req.body);
  res.json(await classroom.submitWork(req.user!, req.params.assignmentId, note, req.file));
});

export const gradeSubmission = wrap(async (req, res) => {
  const { score, feedback } = gradeSchema.parse(req.body);
  res.json(await classroom.gradeWork(req.user!, req.params.submissionId, score, feedback));
});

export const editAnnouncement = wrap(async (req, res) => {
  const { body } = announcementSchema.parse(req.body);
  res.json(await classroom.editAnnouncement(req.user!, req.params.announcementId, body));
});

export const archiveAnnouncement = wrap(async (req, res) => {
  const { archived } = archiveSchema.parse(req.body);
  res.json(await classroom.archiveAnnouncement(req.user!, req.params.announcementId, archived));
});

export const editComment = wrap(async (req, res) => {
  const { body } = commentSchema.parse(req.body);
  res.json(await classroom.editComment(req.user!, req.params.commentId, body));
});

export const removeComment = wrap(async (req, res) => {
  res.json(await classroom.removeComment(req.user!, req.params.commentId));
});

export const editAssignment = wrap(async (req, res) => {
  const input = editAssignmentSchema.parse(req.body);
  res.json(await classroom.editAssignment(req.user!, req.params.assignmentId, input));
});

export const archiveAssignment = wrap(async (req, res) => {
  const { archived } = archiveSchema.parse(req.body);
  res.json(await classroom.archiveAssignment(req.user!, req.params.assignmentId, archived));
});

export const createTopic = wrap(async (req, res) => {
  const { name } = topicSchema.parse(req.body);
  res.status(201).json(await classroom.createTopic(req.user!, req.params.courseId, name));
});

export const renameTopic = wrap(async (req, res) => {
  const { name } = topicSchema.parse(req.body);
  res.json(await classroom.renameTopic(req.user!, req.params.topicId, name));
});

export const addPrivateComment = wrap(async (req, res) => {
  const { body, studentId } = privateCommentSchema.parse(req.body);
  res.status(201).json(await classroom.addPrivateComment(req.user!, req.params.assignmentId, body, studentId));
});

export const getGradebook = wrap(async (req, res) => {
  res.json(await gradebook.getGradebook(req.user!, req.params.courseId));
});

export const getTodo = wrap(async (req, res) => {
  res.json(await gradebook.getTodo(req.user!));
});

export const updateSyllabus = wrap(async (req, res) => {
  const input = syllabusSchema.parse(req.body);
  res.json(await classroom.updateSyllabus(req.user!, req.params.courseId, input));
});

export const pinAnnouncement = wrap(async (req, res) => {
  const { pinned } = pinSchema.parse(req.body);
  res.json(await classroom.pinAnnouncement(req.user!, req.params.announcementId, pinned));
});

export const setMaterialProgress = wrap(async (req, res) => {
  const { completed } = progressSchema.parse(req.body);
  res.json(await classroom.setMaterialProgress(req.user!, req.params.materialId, completed));
});

export const getGradeOverview = wrap(async (req, res) => {
  res.json(await gradebook.getGradeOverview(req.user!));
});
