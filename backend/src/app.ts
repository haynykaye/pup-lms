import express from "express";
import cors from "cors";
import authRoutes from "./routes/authRoutes";
import courseRoutes from "./routes/courseRoutes";
import classroomRoutes from "./routes/classroomRoutes";
import { UPLOAD_DIR } from "./middleware/upload";
import { errorHandler } from "./middleware/errorHandler";

const app = express();

// Configured with a fallback to your Vite frontend port (5173) if CLIENT_ORIGIN is not set
app.use(
  cors({
    origin: process.env.CLIENT_ORIGIN || "http://localhost:5173",
    credentials: true,
  })
);

app.use(express.json());

app.get("/api/health", (_req, res) => res.json({ status: "ok" }));
app.use("/api/auth", authRoutes);
app.use("/api/courses", courseRoutes);
app.use("/api", classroomRoutes);

// Uploaded files have random names, so only people who were shown the link can open them
app.use("/uploads", express.static(UPLOAD_DIR, { setHeaders: (res) => res.setHeader("X-Content-Type-Options", "nosniff") }));

app.use(errorHandler);

export default app;