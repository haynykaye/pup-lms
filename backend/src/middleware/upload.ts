import fs from "fs";
import path from "path";
import { randomUUID } from "crypto";
import multer from "multer";
import { HttpError } from "../models/HttpError";

// Files are stored on disk for now. services/fileService.ts is the only place that knows this,
// so it can be swapped for Supabase Storage later without touching controllers or routes.
export const UPLOAD_DIR = path.resolve(__dirname, "../../uploads");
fs.mkdirSync(UPLOAD_DIR, { recursive: true });

function makeUploader(allowed: string[], maxMb: number, message: string) {
  return multer({
    storage: multer.diskStorage({
      destination: UPLOAD_DIR,
      filename: (_req, file, cb) => cb(null, randomUUID() + path.extname(file.originalname).toLowerCase()),
    }),
    limits: { fileSize: maxMb * 1024 * 1024, files: 1 },
    fileFilter: (_req, file, cb) => {
      const ext = path.extname(file.originalname).toLowerCase();
      if (allowed.includes(ext)) cb(null, true);
      else cb(new HttpError(400, message));
    },
  }).single("file");
}

// Course materials: .ppt, .pptx, .pdf up to 50 MB
export const materialUpload = makeUploader(
  [".ppt", ".pptx", ".pdf"],
  50,
  "Only .ppt, .pptx and .pdf files are allowed."
);

// Assignment attachments and student work up to 25 MB
const WORK_TYPES = [
  ".pdf", ".doc", ".docx", ".ppt", ".pptx", ".xls", ".xlsx", ".txt", ".png", ".jpg", ".jpeg", ".zip",
  // code and text, so they can be previewed in the browser (never .html or .svg, which can run scripts)
  ".js", ".ts", ".jsx", ".py", ".java", ".c", ".cpp", ".cs", ".css", ".json", ".md", ".sql", ".php",
];
export const workUpload = makeUploader(
  WORK_TYPES,
  25,
  "That file type is not allowed. Use PDF, Word, PowerPoint, Excel, text, code, image or ZIP files."
);
