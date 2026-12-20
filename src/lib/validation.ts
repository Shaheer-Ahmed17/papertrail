export const UUID_RE =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
export const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export const ALLOWED_IMPORT = ["txt", "md", "docx"];
export const MAX_IMPORT_BYTES = 2 * 1024 * 1024;

export function validateTitle(title: unknown): string | null {
  if (typeof title !== "string" || !title.trim() || title.length > 120) {
    return null;
  }
  return title.trim();
}

export function validatePermission(p: unknown): "viewer" | "editor" | null {
  return p === "viewer" || p === "editor" ? p : null;
}

export function fileExtension(name: string): string {
  return name.split(".").pop()?.toLowerCase() ?? "";
}