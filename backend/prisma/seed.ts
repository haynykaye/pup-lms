import { PrismaClient, Role, CourseCategory } from "@prisma/client";
import bcrypt from "bcryptjs";

const prisma = new PrismaClient();

async function main() {
  const passwordHash = await bcrypt.hash("Password123!", 10);

  // 1. Test accounts. Log in with the school number + Password123!
  //    Student: 2023-00003-SP-0   Faculty: 2026-00002-FAC
  const faculty = await prisma.user.upsert({
    where: { email: "faculty@pup.edu.ph" },
    update: {},
    create: { schoolId: "2026-00002-FAC", name: "Test Faculty", email: "faculty@pup.edu.ph", passwordHash, role: Role.FACULTY },
  });

  const student = await prisma.user.upsert({
    where: { email: "student@pup.edu.ph" },
    update: {},
    create: { schoolId: "2023-00003-SP-0", name: "Test Student", email: "student@pup.edu.ph", passwordHash, role: Role.STUDENT },
  });

  // 2. BSIT 3rd year courses
  const courses = [
    { code: "COMP 016", title: "Web Development", category: CourseCategory.CCIS_CORE },
    { code: "INTE 301", title: "Systems Integration and Architecture", category: CourseCategory.CCIS_CORE },
    { code: "COMP 034", title: "Introduction to Data Science", category: CourseCategory.CCIS_CORE },
    { code: "COMP 018", title: "Introduction to Database Management", category: CourseCategory.CCIS_CORE },
    { code: "COMP 017", title: "Multimedia Systems", category: CourseCategory.ELECTIVE },
  ];

  // Not enrolled by default: use its class code (COMP020) to try "Join class"
  const joinable = { code: "COMP 020", title: "Application Development and Emerging Technologies", category: CourseCategory.CCIS_CORE };

  for (const c of courses) {
    // Class code = course code without spaces (e.g. COMP016). New classes made in the app get random codes.
    const joinCode = c.code.replace(/\s+/g, "");
    const course = await prisma.course.upsert({
      where: { code: c.code },
      update: { joinCode },
      create: { ...c, facultyId: faculty.id, joinCode },
    });

    if (!course.description) {
      await prisma.course.update({
        where: { id: course.id },
        data: {
          description: `${c.title}: lectures, hands-on activities and a final project. Read each module, then complete the activities before their due dates.`,
          officeHours: "Mondays and Wednesdays, 1:00 to 3:00 PM, CCIS Faculty Room",
          gradingWeights: { ACTIVITY: 30, QUIZ: 20, EXAM: 30, PROJECT: 20 },
        },
      });
    }

    await prisma.enrollment.upsert({
      where: { studentId_courseId: { studentId: student.id, courseId: course.id } },
      update: {},
      create: { studentId: student.id, courseId: course.id, section: "BSIT 3-1" },
    });

    // Sample data: only add once so re-running the seed doesn't duplicate rows
    const hasMaterial = await prisma.material.findFirst({ where: { courseId: course.id } });
    if (!hasMaterial) {
      await prisma.material.create({
        data: {
          courseId: course.id,
          moduleTitle: "Module 1",
          title: `${c.title} - Overview`,
          targetSection: null,
          fileUrl: `https://example.com/slides/${c.code.replace(" ", "").toLowerCase()}-mod1.pdf`,
          fileType: "PDF",
          fileSizeBytes: 1024 * 1024,
          estimatedMinutes: 15,
          uploadedById: faculty.id,
        },
      });
    }

    let announcement = await prisma.announcement.findFirst({ where: { courseId: course.id } });
    if (!announcement) {
      announcement = await prisma.announcement.create({
        data: {
          courseId: course.id,
          title: "Announcement",
          body: `Welcome to ${c.title}! Check Modules for Module 1 and Assessments for your first activity.`,
          authorId: faculty.id,
          isPinned: true,
        },
      });
    }

    const hasComment = await prisma.comment.findFirst({ where: { announcementId: announcement.id } });
    if (!hasComment) {
      await prisma.comment.create({
        data: { announcementId: announcement.id, authorId: student.id, body: "Thank you, ma'am! Excited for this class." },
      });
    }

    // "Module 1" topic: sample materials use the same name, so they group together in Classwork
    const topic = await prisma.topic.upsert({
      where: { courseId_name: { courseId: course.id, name: "Module 1" } },
      update: {},
      create: { courseId: course.id, name: "Module 1" },
    });

    const hasAssignment = await prisma.assignment.findFirst({ where: { courseId: course.id } });
    if (!hasAssignment) {
      await prisma.assignment.create({
        data: {
          courseId: course.id,
          title: "Activity 1",
          instructions: "Read Module 1, then submit a short write-up (PDF or Word) of what you learned.",
          dueDate: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000),
          points: 20,
          estimatedMinutes: 45,
          rubric: [
            { title: "Understanding of the module", points: 10, description: "Explains the key ideas in your own words" },
            { title: "Clarity and organization", points: 6 },
            { title: "Format and submission", points: 4, description: "PDF or Word, named correctly" },
          ],
          assessmentType: "ACTIVITY",
          topicId: topic.id,
          createdById: faculty.id,
        },
      });
    } else if (!hasAssignment.topicId) {
      await prisma.assignment.update({ where: { id: hasAssignment.id }, data: { topicId: topic.id } });
    }
  }

  await prisma.course.upsert({
    where: { code: joinable.code },
    update: { joinCode: "COMP020" },
    create: { ...joinable, facultyId: faculty.id, joinCode: "COMP020" },
  });

  await prisma.auditLog.create({
    data: { userId: faculty.id, action: "SEED_DATABASE", entityType: "System", details: "Initial seed" },
  });

  console.log("PUP LMS database seeded.");
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(() => prisma.$disconnect());
