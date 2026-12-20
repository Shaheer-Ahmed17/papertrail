import { NextResponse } from "next/server";
import mammoth from "mammoth";
import { marked } from "marked";
import { generateJSON } from "@tiptap/html/server";
import StarterKit from "@tiptap/starter-kit";
import { getUser } from "@/lib/supabase/server";
import {
  ALLOWED_IMPORT,
  MAX_IMPORT_BYTES,
  fileExtension,
} from "@/lib/validation";

const json = (body: object, status = 200) => NextResponse.json(body, { status });

const escapeHtml = (s: string) =>
  s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");

export async function POST(request: Request) {
  const { supabase, user } = await getUser();
  if (!user) return json({ error: "Unauthorized" }, 401);

  let file: File | null = null;
  try {
    const form = await request.formData();
    const f = form.get("file");
    if (f instanceof File) file = f;
  } catch {
    return json({ error: "Invalid upload." }, 400);
  }

  if (!file) return json({ error: "No file provided." }, 400);
  if (file.size === 0) return json({ error: "File is empty." }, 400);
  if (file.size > MAX_IMPORT_BYTES) {
    return json({ error: "File must be under 2 MB." }, 413);
  }

  const ext = fileExtension(file.name);
  if (!ALLOWED_IMPORT.includes(ext)) {
    return json({ error: "Supported types: .txt, .md, .docx" }, 400);
  }

  let html = "";
  try {
    if (ext === "docx") {
      const buffer = Buffer.from(await file.arrayBuffer());
      html = (await mammoth.convertToHtml({ buffer })).value;
    } else {
      const text = await file.text();
      html =
        ext === "md"
          ? await marked.parse(text)
          : text
              .split(/\n{2,}/)
              .map((p) => `<p>${escapeHtml(p).replace(/\n/g, "<br>")}</p>`)
              .join("");
    }
  } catch {
    return json({ error: "Could not read that file." }, 400);
  }

  if (!html.trim()) {
    return json({ error: "No readable text found in file." }, 400);
  }

  const content = generateJSON(html, [StarterKit]);
  const title =
    file.name.replace(/\.[^.]+$/, "").slice(0, 120) || "Imported document";

  const { data, error } = await supabase
    .from("documents")
    .insert({ title, content, owner_id: user.id })
    .select("id")
    .single();

  if (error) return json({ error: "Could not create document." }, 500);
  return json({ id: data.id }, 201);
}