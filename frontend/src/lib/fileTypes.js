// Allowed upload types (the backend enforces the same lists)
export const CODE_TYPES = [".js", ".ts", ".jsx", ".py", ".java", ".c", ".cpp", ".cs", ".css", ".json", ".md", ".sql", ".php"];
export const IMAGE_TYPES = [".png", ".jpg", ".jpeg"];
export const WORK_TYPES = [".pdf", ".doc", ".docx", ".ppt", ".pptx", ".xls", ".xlsx", ".txt", ".png", ".jpg", ".jpeg", ".zip", ...CODE_TYPES];
export const MATERIAL_TYPES = [".ppt", ".pptx", ".pdf"];

export const extOf = (name = "") => (name.includes(".") ? "." + name.split(".").pop().toLowerCase() : "");

// What the built-in previewer can show: PDF, pictures, or text and code
export function previewKind(name) {
  const ext = extOf(name);
  if (ext === ".pdf") return "pdf";
  if (IMAGE_TYPES.includes(ext)) return "image";
  if (ext === ".txt" || CODE_TYPES.includes(ext)) return "text";
  return "none";
}
