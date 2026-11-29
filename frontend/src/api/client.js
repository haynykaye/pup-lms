// VITE_API_URL comes from frontend/.env (falls back to the local backend)
const ORIGIN = import.meta.env.VITE_API_URL || "http://localhost:4000";
const BASE = ORIGIN + "/api";

// Pass a plain object for JSON, or FormData for file uploads
export async function api(path, { method = "GET", body } = {}) {
  const token = localStorage.getItem("token");
  const isForm = body instanceof FormData;
  let res;
  try {
    res = await fetch(BASE + path, {
      method,
      headers: {
        ...(body && !isForm ? { "Content-Type": "application/json" } : {}),
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
      },
      body: body ? (isForm ? body : JSON.stringify(body)) : undefined,
    });
  } catch {
    throw new Error("Cannot reach the server. Is the backend running?");
  }
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    const err = new Error(data.error || "Something went wrong.");
    err.status = res.status;
    throw err;
  }
  return data;
}

// Uploaded files are served by the backend; seeded sample files may be full URLs
export function fileHref(url) {
  if (!url) return "#";
  return url.startsWith("http") ? url : ORIGIN + url;
}
