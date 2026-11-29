import fs from "fs";
import path from "path";
import { HttpError } from "../models/HttpError";

export interface StoredFile {
  fileUrl: string;
  fileName: string;
  fileSizeBytes: number;
  ext: string;
}

// Turns what Multer saved into the values we store in the database.
export function processFileUpload(file: Express.Multer.File | undefined): StoredFile {
  if (!file) throw new HttpError(400, "Please choose a file to upload.");
  return {
    fileUrl: `/uploads/${file.filename}`,
    fileName: file.originalname,
    fileSizeBytes: file.size,
    ext: path.extname(file.originalname).toLowerCase(),
  };
}

export function toMaterialType(ext: string): "PPT" | "PPTX" | "PDF" {
  if (ext === ".ppt") return "PPT";
  if (ext === ".pptx") return "PPTX";
  return "PDF";
}

// Removes a saved file when the request fails after the upload finished
export function discardUpload(file: Express.Multer.File | undefined) {
  if (file) fs.unlink(file.path, () => undefined);
}
