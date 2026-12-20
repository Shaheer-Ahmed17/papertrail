import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";

export async function GET() {
  const supabase = await createClient();

  const {
    data: { user },
    error: authError,
  } = await supabase.auth.getUser();

  if (authError || !user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  // RLS returns only documents the user owns or that were shared with them.
  const { data, error } = await supabase
    .from("documents")
    .select("id, title, updated_at, owner_id")
    .order("updated_at", { ascending: false });

  if (error) {
    console.error("DOCUMENT FETCH ERROR:", error);
    return NextResponse.json({ error: "Could not load documents." }, { status: 500 });
  }

  // Permission per shared doc (falls back to null if RLS hides it).
  const { data: shares } = await supabase
    .from("document_shares")
    .select("document_id, permission")
    .eq("user_id", user.id);

  const permissionByDoc = new Map(
    (shares ?? []).map((s) => [s.document_id as string, s.permission as string])
  );

  const result = (data ?? []).map((d) => ({
    ...d,
    is_owner: d.owner_id === user.id,
    permission: d.owner_id === user.id ? "owner" : permissionByDoc.get(d.id) ?? null,
  }));

  return NextResponse.json(result);
}

export async function POST(request: Request) {
  const supabase = await createClient();

  const {
    data: { user },
    error: authError,
  } = await supabase.auth.getUser();

  if (authError || !user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  let body: { title?: unknown };
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON request body." }, { status: 400 });
  }

  const title = typeof body.title === "string" ? body.title.trim() : "";
  if (!title || title.length > 120) {
    return NextResponse.json(
      { error: "Title must contain 1–120 characters." },
      { status: 400 }
    );
  }

  const { data, error } = await supabase
    .from("documents")
    .insert({ title, owner_id: user.id })
    .select("id, title, owner_id")
    .single();

  if (error) {
    console.error("SUPABASE INSERT ERROR:", error);
    return NextResponse.json({ error: "Could not create document." }, { status: 500 });
  }

  return NextResponse.json(data, { status: 201 });
}