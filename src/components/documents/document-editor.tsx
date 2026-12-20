"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { useEditor, EditorContent } from "@tiptap/react";
import StarterKit from "@tiptap/starter-kit";
import Placeholder from "@tiptap/extension-placeholder";
import ShareDialog from "./share-dialog";
import {
  ArrowLeft,
  Bold,
  Italic,
  Underline as UnderlineIcon,
  List,
  ListOrdered,
  Heading1,
  Heading2,
  Save,
  Eye,
} from "lucide-react";

type DocumentContent = Record<string, unknown>;
type Role = "owner" | "editor" | "viewer";

type DocumentResponse = {
  id: string;
  title: string;
  content: DocumentContent;
  role?: Role;
  error?: string;
};

const SAVE_DELAY_MS = 1000;

export default function DocumentEditor({ id }: { id: string }) {
  const router = useRouter();

  const [title, setTitle] = useState("");
  const [role, setRole] = useState<Role>("viewer");
  const [loaded, setLoaded] = useState(false);
  const [status, setStatus] = useState("Loading document...");
  const [error, setError] = useState("");

  const readOnly = role === "viewer";

  const titleRef = useRef("");
  const contentRef = useRef<DocumentContent | null>(null);
  const roleRef = useRef<Role>("viewer");
  const dirtyRef = useRef(false);
  const savingRef = useRef(false);
  const timerRef = useRef<number | null>(null);

  const save = useCallback(async (): Promise<boolean> => {
    if (roleRef.current === "viewer" || !contentRef.current) return true;
    if (!dirtyRef.current) return true;
    if (savingRef.current) return false;

    savingRef.current = true;
    dirtyRef.current = false;
    setStatus("Saving...");
    setError("");

    let ok = false;
    try {
      const response = await fetch(`/api/documents/${id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          title: titleRef.current.trim() || "Untitled document",
          content: contentRef.current,
        }),
      });

      const result = await response.json().catch(() => ({}));
      if (!response.ok) {
        throw new Error(result.error || "Could not save document.");
      }

      ok = true;
      setStatus(dirtyRef.current ? "Unsaved changes" : "All changes saved");
    } catch (err) {
      dirtyRef.current = true;
      setError(err instanceof Error ? err.message : "Save failed.");
      setStatus("Save failed");
    } finally {
      savingRef.current = false;
    }

    if (ok && dirtyRef.current) void save();
    return ok;
  }, [id]);

  const markDirty = useCallback(() => {
    dirtyRef.current = true;
    setStatus("Unsaved changes");
    if (timerRef.current) window.clearTimeout(timerRef.current);
    timerRef.current = window.setTimeout(() => void save(), SAVE_DELAY_MS);
  }, [save]);

  const editor = useEditor({
    // StarterKit (Tiptap v3) already includes Underline.
    // If you're on v2, also add: import Underline from "@tiptap/extension-underline"
    extensions: [
      StarterKit,
      Placeholder.configure({ placeholder: "Start writing your document..." }),
    ],
    immediatelyRender: false,
    shouldRerenderOnTransaction: true,
    editorProps: {
      attributes: {
        class:
          "min-h-[60vh] px-8 py-10 outline-none [&_h1]:mb-4 [&_h1]:mt-6 [&_h1]:text-3xl [&_h1]:font-bold [&_h2]:mb-3 [&_h2]:mt-5 [&_h2]:text-2xl [&_h2]:font-semibold [&_p]:my-3 [&_ul]:list-disc [&_ul]:pl-6 [&_ol]:list-decimal [&_ol]:pl-6 [&_li]:my-1 [&_blockquote]:border-l-4 [&_blockquote]:border-slate-300 [&_blockquote]:pl-4 [&_blockquote]:italic",
      },
    },
    onUpdate: ({ editor: e }) => {
      contentRef.current = e.getJSON() as DocumentContent;
      markDirty();
    },
  });

  useEffect(() => {
    if (!editor) return;
    let cancelled = false;

    async function loadDocument() {
      try {
        setStatus("Loading document...");
        setError("");

        const response = await fetch(`/api/documents/${id}`);
        const result: DocumentResponse = await response.json();

        if (!response.ok) {
          throw new Error(result.error || "Could not load document.");
        }
        if (cancelled || !editor) return;

        const docRole: Role = result.role ?? "viewer";

        titleRef.current = result.title;
        contentRef.current = result.content;
        roleRef.current = docRole;
        dirtyRef.current = false;

        setTitle(result.title);
        setRole(docRole);

        editor.setEditable(docRole !== "viewer", false);
        editor.commands.setContent(result.content, { emitUpdate: false });

        setLoaded(true);
        setStatus(docRole === "viewer" ? "View only" : "All changes saved");
      } catch (err) {
        if (!cancelled) {
          setError(err instanceof Error ? err.message : "Loading failed.");
          setStatus("Unable to load document");
        }
      }
    }

    void loadDocument();
    return () => {
      cancelled = true;
    };
  }, [editor, id]);

  useEffect(() => {
    const handler = (e: BeforeUnloadEvent) => {
      if (dirtyRef.current) e.preventDefault();
    };
    window.addEventListener("beforeunload", handler);

    return () => {
      window.removeEventListener("beforeunload", handler);
      if (timerRef.current) window.clearTimeout(timerRef.current);
      void save();
    };
  }, [save]);

  async function goBack() {
    if (timerRef.current) window.clearTimeout(timerRef.current);
    const ok = await save();
    if (ok) router.push("/dashboard");
  }

  if (!editor || !loaded) {
    return (
      <main className="flex min-h-screen items-center justify-center bg-[#f4f4f1] p-10 text-slate-600">
        <div className="text-center">
          <p>{error || status}</p>
          {error && (
            <button
              type="button"
              onClick={() => router.push("/dashboard")}
              className="mt-4 rounded-lg bg-slate-900 px-4 py-2 text-sm text-white"
            >
              Back to dashboard
            </button>
          )}
        </div>
      </main>
    );
  }

  const tools = [
    {
      label: "Bold",
      icon: <Bold size={17} />,
      active: editor.isActive("bold"),
      action: () => editor.chain().focus().toggleBold().run(),
    },
    {
      label: "Italic",
      icon: <Italic size={17} />,
      active: editor.isActive("italic"),
      action: () => editor.chain().focus().toggleItalic().run(),
    },
    {
      label: "Underline",
      icon: <UnderlineIcon size={17} />,
      active: editor.isActive("underline"),
      action: () => editor.chain().focus().toggleUnderline().run(),
    },
    {
      label: "Heading 1",
      icon: <Heading1 size={18} />,
      active: editor.isActive("heading", { level: 1 }),
      action: () => editor.chain().focus().toggleHeading({ level: 1 }).run(),
    },
    {
      label: "Heading 2",
      icon: <Heading2 size={18} />,
      active: editor.isActive("heading", { level: 2 }),
      action: () => editor.chain().focus().toggleHeading({ level: 2 }).run(),
    },
    {
      label: "Bullet list",
      icon: <List size={18} />,
      active: editor.isActive("bulletList"),
      action: () => editor.chain().focus().toggleBulletList().run(),
    },
    {
      label: "Numbered list",
      icon: <ListOrdered size={18} />,
      active: editor.isActive("orderedList"),
      action: () => editor.chain().focus().toggleOrderedList().run(),
    },
  ];

  const roleLabel =
    role === "owner" ? "Owner" : role === "editor" ? "Can edit" : "View only";

  return (
    <main className="min-h-screen bg-[#f4f4f1] text-slate-900">
      <header className="sticky top-0 z-20 border-b border-slate-200 bg-white">
        <div className="mx-auto flex max-w-5xl items-center gap-4 px-5 py-3">
          <button
            type="button"
            onClick={() => void goBack()}
            className="rounded-lg p-2 hover:bg-slate-100"
            aria-label="Back to documents"
          >
            <ArrowLeft size={20} />
          </button>

          <div className="min-w-0 flex-1">
            <input
              value={title}
              maxLength={120}
              disabled={readOnly}
              onChange={(event) => {
                titleRef.current = event.target.value;
                setTitle(event.target.value);
                markDirty();
              }}
              className="w-full truncate bg-transparent text-lg font-semibold outline-none disabled:cursor-default"
              aria-label="Document title"
              placeholder="Untitled document"
            />
            <p className="flex items-center gap-2 text-xs text-slate-500">
              <span>{status}</span>
              <span
                className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 font-medium ${
                  readOnly
                    ? "bg-amber-100 text-amber-800"
                    : role === "owner"
                      ? "bg-emerald-100 text-emerald-800"
                      : "bg-sky-100 text-sky-800"
                }`}
              >
                {readOnly && <Eye size={11} />}
                {roleLabel}
              </span>
            </p>
          </div>

          {role === "owner" && <ShareDialog documentId={id} />}

          {!readOnly && (
            <button
              type="button"
              onClick={() => {
                if (timerRef.current) window.clearTimeout(timerRef.current);
                dirtyRef.current = true;
                void save();
              }}
              className="flex items-center gap-2 rounded-lg bg-slate-900 px-4 py-2 text-sm text-white hover:bg-slate-700"
            >
              <Save size={16} />
              Save
            </button>
          )}
        </div>

        {!readOnly && (
          <div className="border-t border-slate-100">
            <div className="mx-auto flex max-w-5xl flex-wrap items-center gap-1 px-5 py-2">
              {tools.map((tool) => (
                <button
                  key={tool.label}
                  type="button"
                  title={tool.label}
                  aria-label={tool.label}
                  aria-pressed={tool.active}
                  onClick={tool.action}
                  className={`rounded-md p-2 ${
                    tool.active
                      ? "bg-slate-200 text-slate-950"
                      : "text-slate-600 hover:bg-slate-100"
                  }`}
                >
                  {tool.icon}
                </button>
              ))}
            </div>
          </div>
        )}
      </header>

      <section className="mx-auto max-w-4xl px-4 py-8">
        {error && (
          <div className="mb-4 flex items-center justify-between rounded-lg bg-red-50 p-3 text-sm text-red-700">
            <span>{error}</span>
            {!readOnly && (
              <button
                type="button"
                onClick={() => void save()}
                className="font-semibold underline"
              >
                Retry
              </button>
            )}
          </div>
        )}

        <div className="min-h-[70vh] rounded-xl border border-slate-200 bg-white shadow-sm">
          <EditorContent editor={editor} />
        </div>
      </section>
    </main>
  );
}