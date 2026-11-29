import { Request, Response, NextFunction } from "express";
import bcrypt from "bcryptjs";
import { z } from "zod";
import { repo } from "../config/repository";
import { createAccount } from "../models/createAccount";

const loginSchema = z.object({
  schoolId: z.string().trim().min(1, "Student or faculty number is required."),
  password: z.string().min(1, "Password is required."),
  role: z.enum(["STUDENT", "FACULTY"], { message: "Invalid portal." }),
});

export async function login(req: Request, res: Response, next: NextFunction) {
  try {
    const { schoolId, password, role } = loginSchema.parse(req.body);
    const user = await repo.findUserBySchoolId(schoolId);

    // Same message for every failure so attackers can't tell which numbers exist.
    // A student number only works in the Student portal, a faculty number in the Faculty portal.
    const label = role === "STUDENT" ? "student" : "faculty";
    if (!user || user.role !== role || !(await bcrypt.compare(password, user.passwordHash))) {
      return res.status(401).json({ error: `Incorrect ${label} number or password.` });
    }

    const account = createAccount(user);
    res.json({ token: account.signToken(), user: account, profile: account.toString() });
  } catch (err) {
    next(err);
  }
}

export async function me(req: Request, res: Response, next: NextFunction) {
  try {
    const user = await repo.findUserById(req.user!.sub);
    if (!user) return res.status(401).json({ error: "User no longer exists." });
    const account = createAccount(user);
    res.json({ user: account, permissions: account.getPermissions() });
  } catch (err) {
    next(err);
  }
}