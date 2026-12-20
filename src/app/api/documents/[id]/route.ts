import { NextResponse } from "next/server";
import { getUser } from "@/lib/supabase/server";

type Context = { params: Promise<{ id: string }> };
type Role = "owner" | "editor" | "viewer";

const UUID_RE =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const MAX_CONTENT_BYTES = 1_000_000;

const json = (body: object, status = 200) =>
  NextResponse.json(body, { status });

export async function GET(_request: Request, { params }: Context) {
  const { id } = await params;
  if (!UUID_RE.test(id)) {
    return json({ error: "Document not found or access denied." }, 404);
  }

  const { supabase, user } = await getUser();
  if (!user) return json({ error: "Unauthorized" }, 401);

  // RLS decides whether this user can see the row at all.
  const { data: doc, error } = await supabase
    .from("documents")
    .select("id, title, content, owner_id, updated_at")
    .eq("id", id)
    .maybeSingle();

  if (error || !doc) {
    return json({ error: "Document not found or access denied." }, 404);
  }

  // Safe default: shared users are viewers unless the DB says otherwise.
  let role: Role = doc.owner_id === user.id ? "owner" : "viewer";

  if (role !== "owner") {
    const { data: dbRole } = await supabase.rpc("get_document_role", {
      p_document_id: id,
    });
    if (dbRole === "editor" || dbRole === "viewer") role = dbRole;
  }

  return json({ ...doc, role });
}

export async function PATCH(request: Request, { params }: Context) {
  const { id } = await params;
  if (!UUID_RE.test(id)) return json({ error: "Invalid document id." }, 400);

  const { supabase, user } = await getUser();
  if (!user) return json({ error: "Unauthorized" }, 401);

  let body: { title?: unknown; content?: unknown };
  try {
    body = await request.json();
  } catch {
    return json({ error: "Invalid JSON body." }, 400);
  }

  const { title, content } = body;

  if (
    title !== undefined &&
    (typeof title !== "string" || !title.trim() || title.length > 120)
  ) {
    return json({ error: "Title must be 1-120 characters." }, 400);
  }

  if (
    content !== undefined &&
    (typeof content !== "object" || content === null || Array.isArray(content))
  ) {
    return json({ error: "Invalid document content." }, 400);
  }

  if (content !== undefined && JSON.stringify(content).length > MAX_CONTENT_BYTES) {
    return json({ error: "Document is too large." }, 413);
  }

  const updates: { title?: string; content?: object; updated_at: string } = {
    updated_at: new Date().toISOString(),
  };
  if (typeof title === "string") updates.title = title.trim();
  if (content !== undefined) updates.content = content as object;

  // Only title/content are writable; owner_id can never be changed here.
  // RLS (owner or editor) decides if a row is actually updated.
  const { data, error } = await supabase
    .from("documents")
    .update(updates)
    .eq("id", id)
    .select("id, title, updated_at")
    .maybeSingle();

  if (error) return json({ error: "Could not save document." }, 500);
  if (!data) {
    return json({ error: "You don't have permission to edit this document." }, 403);
  }

  return json(data);
}