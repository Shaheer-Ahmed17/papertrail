import { NextResponse } from "next/server";
import { getUser } from "@/lib/supabase/server";

type Context = { params: Promise<{ id: string }> };

const UUID_RE =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

const json = (body: object, status = 200) =>
  NextResponse.json(body, { status });

// Surface our own friendly DB messages, hide anything else.
function dbError(message: string) {
  const known = [
    "Only the owner",
    "No user found",
    "You already own",
    "Invalid permission",
  ];
  const friendly = known.some((k) => message.startsWith(k));
  return json(
    { error: friendly ? message : "Sharing failed. Please try again." },
    friendly ? 400 : 500
  );
}

export async function GET(_req: Request, { params }: Context) {
  const { id } = await params;
  if (!UUID_RE.test(id)) return json({ error: "Invalid document id." }, 400);

  const { supabase, user } = await getUser();
  if (!user) return json({ error: "Unauthorized" }, 401);

  const { data, error } = await supabase.rpc("list_document_shares", {
    p_document_id: id,
  });
  if (error) return dbError(error.message);
  return json({ shares: data ?? [] });
}

export async function POST(request: Request, { params }: Context) {
  const { id } = await params;
  if (!UUID_RE.test(id)) return json({ error: "Invalid document id." }, 400);

  const { supabase, user } = await getUser();
  if (!user) return json({ error: "Unauthorized" }, 401);

  let body: { email?: unknown; permission?: unknown };
  try {
    body = await request.json();
  } catch {
    return json({ error: "Invalid JSON body." }, 400);
  }

  const email = typeof body.email === "string" ? body.email.trim() : "";
  const permission = body.permission;

  if (!EMAIL_RE.test(email)) return json({ error: "Enter a valid email." }, 400);
  if (permission !== "viewer" && permission !== "editor") {
    return json({ error: "Permission must be viewer or editor." }, 400);
  }

  const { error } = await supabase.rpc("share_document", {
    p_document_id: id,
    p_email: email,
    p_permission: permission,
  });
  if (error) return dbError(error.message);
  return json({ ok: true });
}

export async function DELETE(request: Request, { params }: Context) {
  const { id } = await params;
  if (!UUID_RE.test(id)) return json({ error: "Invalid document id." }, 400);

  const { supabase, user } = await getUser();
  if (!user) return json({ error: "Unauthorized" }, 401);

  const userId = new URL(request.url).searchParams.get("userId") ?? "";
  if (!UUID_RE.test(userId)) return json({ error: "Invalid user id." }, 400);

  const { error } = await supabase.rpc("unshare_document", {
    p_document_id: id,
    p_user_id: userId,
  });
  if (error) return dbError(error.message);
  return json({ ok: true });
}