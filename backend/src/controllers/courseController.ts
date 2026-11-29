import { Request, Response, NextFunction } from "express";
import { z } from "zod";
import { createCourseFor, listCoursesFor } from "../services/classroomService";

const createCourseSchema = z.object({
  code: z.string().trim().min(1, "Course code is required."),
  title: z.string().trim().min(1, "Course title is required."),
  category: z.enum(["CCIS_CORE", "GENERAL_EDUCATION", "ELECTIVE"], {
    message: "Invalid course category.",
  }),
});

export async function listCourses(req: Request, res: Response, next: NextFunction) {
  try {
    const courses = await listCoursesFor(req.user!);
    res.json({ courses, report: `Total courses: ${courses.length}` });
  } catch (err) {
    next(err);
  }
}

export async function createCourse(req: Request, res: Response, next: NextFunction) {
  try {
    const input = createCourseSchema.parse(req.body);
    res.status(201).json(await createCourseFor(req.user!, input));
  } catch (err) {
    next(err);
  }
}
