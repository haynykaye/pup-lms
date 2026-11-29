import { Router } from "express";
import * as c from "../controllers/classroomController";
import { verifyToken, requireRole } from "../middleware/auth";
import { materialUpload, workUpload } from "../middleware/upload";

// Mounted at /api. Every route needs a valid token.
const router = Router();

router.post("/courses/join", verifyToken, requireRole("STUDENT"), c.joinCourse);
router.get("/courses/:courseId", verifyToken, requireRole("STUDENT", "FACULTY"), c.getClassroom);

router.post("/courses/:courseId/announcements", verifyToken, requireRole("FACULTY"), c.postAnnouncement);
router.post("/announcements/:announcementId/comments", verifyToken, requireRole("STUDENT", "FACULTY"), c.addComment);

router.post("/courses/:courseId/assignments", verifyToken, requireRole("FACULTY"), workUpload, c.createAssignment);
router.get("/assignments/:assignmentId", verifyToken, requireRole("STUDENT", "FACULTY"), c.getAssignment);
router.put("/assignments/:assignmentId/submission", verifyToken, requireRole("STUDENT"), workUpload, c.submitWork);
router.put("/submissions/:submissionId/grade", verifyToken, requireRole("FACULTY"), c.gradeSubmission);

router.post("/courses/:courseId/materials", verifyToken, requireRole("FACULTY"), materialUpload, c.uploadMaterial);
router.patch("/materials/:materialId/visibility", verifyToken, requireRole("FACULTY"), c.setMaterialVisibility);

// Edit and archive (soft delete: rows are kept, just hidden)
router.patch("/announcements/:announcementId", verifyToken, requireRole("FACULTY"), c.editAnnouncement);
router.patch("/announcements/:announcementId/archive", verifyToken, requireRole("FACULTY"), c.archiveAnnouncement);
router.patch("/comments/:commentId", verifyToken, requireRole("STUDENT", "FACULTY"), c.editComment);
router.delete("/comments/:commentId", verifyToken, requireRole("STUDENT", "FACULTY"), c.removeComment);
router.patch("/assignments/:assignmentId", verifyToken, requireRole("FACULTY"), c.editAssignment);
router.patch("/assignments/:assignmentId/archive", verifyToken, requireRole("FACULTY"), c.archiveAssignment);

router.patch("/announcements/:announcementId/pin", verifyToken, requireRole("FACULTY"), c.pinAnnouncement);

// Syllabus, module progress, grade overview
router.patch("/courses/:courseId/syllabus", verifyToken, requireRole("FACULTY"), c.updateSyllabus);
router.put("/materials/:materialId/progress", verifyToken, requireRole("STUDENT"), c.setMaterialProgress);
router.get("/grades/overview", verifyToken, requireRole("STUDENT", "FACULTY"), c.getGradeOverview);

// Topics
router.post("/courses/:courseId/topics", verifyToken, requireRole("FACULTY"), c.createTopic);
router.patch("/topics/:topicId", verifyToken, requireRole("FACULTY"), c.renameTopic);

// Private comments between a student and their Faculty
router.post("/assignments/:assignmentId/private-comments", verifyToken, requireRole("STUDENT", "FACULTY"), c.addPrivateComment);

// Gradebook and To-do
router.get("/courses/:courseId/grades", verifyToken, requireRole("STUDENT", "FACULTY"), c.getGradebook);
router.get("/todo", verifyToken, requireRole("STUDENT", "FACULTY"), c.getTodo);

export default router;
