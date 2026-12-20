
"use client";

import { Fragment, useCallback, useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { useEditor, EditorContent } from "@tiptap/react";
import StarterKit from "@tiptap/starter-kit";
import Placeholder from "@tiptap/extension-placeholder";
import { TextStyle, FontSize } from "@tiptap/extension-text-style";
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
  Check,
  Loader2,
  AlertCircle,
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

const FONT_SIZES = [
  12, 14, 16, 18, 20, 24, 28, 32, 36, 48,
];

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
      setStatus(
        dirtyRef.current ? "Unsaved changes" : "All changes saved"
      );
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

    if (timerRef.current) {
      window.clearTimeout(timerRef.current);
    }

    timerRef.current = window.setTimeout(
      () => void save(),
      SAVE_DELAY_MS
    );
  }, [save]);

  const editor = useEditor({
    extensions: [
      StarterKit,
      TextStyle,
      FontSize,
      Placeholder.configure({
        placeholder: "Start writing your document...",
      }),
    ],

    immediatelyRender: false,
    shouldRerenderOnTransaction: true,

    editorProps: {
      attributes: {
        class:
          "min-h-[65vh] px-10 py-12 outline-none [&_h1]:mb-4 [&_h1]:mt-6 [&_h1]:text-3xl [&_h1]:font-bold [&_h2]:mb-3 [&_h2]:mt-5 [&_h2]:text-2xl [&_h2]:font-semibold [&_p]:my-3 [&_ul]:list-disc [&_ul]:pl-6 [&_ol]:list-decimal [&_ol]:pl-6 [&_li]:my-1 [&_blockquote]:border-l-4 [&_blockquote]:border-slate-300 [&_blockquote]:pl-4 [&_blockquote]:italic",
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

        editor.commands.setContent(result.content, {
          emitUpdate: false,
        });

        setLoaded(true);

        setStatus(
          docRole === "viewer"
            ? "View only"
            : "All changes saved"
        );
      } catch (err) {
        if (!cancelled) {
          setError(
            err instanceof Error ? err.message : "Loading failed."
          );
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

      if (timerRef.current) {
        window.clearTimeout(timerRef.current);
      }

      void save();
    };
  }, [save]);

  async function goBack() {
    if (timerRef.current) {
      window.clearTimeout(timerRef.current);
    }

    const ok = await save();

    if (ok) router.push("/dashboard");
  }

  if (!editor || !loaded) {
    return (
      <main className="flex min-h-screen items-center justify-center bg-[#f6f5f1] p-10 text-slate-600">
        <div className="text-center">
          {!error && (
            <Loader2
              className="mx-auto mb-3 animate-spin text-indigo-500"
              size={22}
            />
          )}

          <p className="text-sm">{error || status}</p>

          {error && (
            <button
              type="button"
              onClick={() => router.push("/dashboard")}
              className="mt-4 rounded-xl bg-indigo-600 px-4 py-2 text-sm font-medium text-white hover:bg-indigo-500"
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
      action: () =>
        editor.chain().focus().toggleHeading({ level: 1 }).run(),
    },
    {
      label: "Heading 2",
      icon: <Heading2 size={18} />,
      active: editor.isActive("heading", { level: 2 }),
      action: () =>
        editor.chain().focus().toggleHeading({ level: 2 }).run(),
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
    role === "owner"
      ? "Owner"
      : role === "editor"
        ? "Can edit"
        : "View only";

  const saving = status === "Saving...";
  const failed = status === "Save failed";

  return (
    <main className="min-h-screen bg-[#f6f5f1] text-slate-900">
      <header className="sticky top-0 z-20 border-b border-slate-200/80 bg-white/85 backdrop-blur">
        <div className="mx-auto flex max-w-5xl items-center gap-3 px-5 py-3">
          <button
            type="button"
            onClick={() => void goBack()}
            className="rounded-xl p-2 text-slate-600 transition hover:bg-slate-100"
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
              className="-mx-1 w-full truncate rounded-md bg-transparent px-1 text-lg font-semibold tracking-tight outline-none focus:bg-slate-100 disabled:cursor-default"
              aria-label="Document title"
              placeholder="Untitled document"
            />

            <p className="mt-0.5 flex items-center gap-2 text-xs text-slate-500">
              <span
                className={`flex items-center gap-1 ${
                  failed ? "text-red-600" : ""
                }`}
              >
                {saving ? (
                  <Loader2 size={12} className="animate-spin" />
                ) : failed ? (
                  <AlertCircle size={12} />
                ) : status === "All changes saved" ? (
                  <Check size={12} className="text-emerald-600" />
                ) : null}

                {status}
              </span>

              <span
                className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 font-medium ring-1 ring-inset ${
                  readOnly
                    ? "bg-amber-50 text-amber-700 ring-amber-200"
                    : role === "owner"
                      ? "bg-emerald-50 text-emerald-700 ring-emerald-200"
                      : "bg-indigo-50 text-indigo-700 ring-indigo-200"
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
                if (timerRef.current) {
                  window.clearTimeout(timerRef.current);
                }

                dirtyRef.current = true;
                void save();
              }}
              className="flex items-center gap-2 rounded-xl bg-indigo-600 px-4 py-2 text-sm font-medium text-white shadow-sm transition hover:bg-indigo-500"
            >
              <Save size={16} />
              Save
            </button>
          )}
        </div>

        {!readOnly && (
          <div className="border-t border-slate-100">
            <div className="mx-auto flex max-w-5xl flex-wrap items-center gap-0.5 px-5 py-1.5">
              {/* Font size selector */}
              <select
                aria-label="Text size"
                defaultValue="16px"
                onChange={(event) => {
                  editor
                    .chain()
                    .focus()
                    .setFontSize(event.target.value)
                    .run();
                }}
                className="mr-2 h-9 rounded-lg border border-slate-200 bg-white px-2 text-sm text-slate-700 outline-none transition focus:border-indigo-400"
              >
                {FONT_SIZES.map((size) => (
                  <option key={size} value={`${size}px`}>
                    {size}px
                  </option>
                ))}
              </select>

              {tools.map((tool, i) => (
                <Fragment key={tool.label}>
                  {(i === 3 || i === 5) && (
                    <span className="mx-1.5 h-5 w-px bg-slate-200" />
                  )}

                  <button
                    type="button"
                    title={tool.label}
                    aria-label={tool.label}
                    aria-pressed={tool.active}
                    onClick={tool.action}
                    className={`rounded-lg p-2 transition ${
                      tool.active
                        ? "bg-indigo-100 text-indigo-700"
                        : "text-slate-600 hover:bg-slate-100"
                    }`}
                  >
                    {tool.icon}
                  </button>
                </Fragment>
              ))}
            </div>
          </div>
        )}
      </header>

      <section className="mx-auto max-w-3xl px-4 py-10">
        {error && (
          <div className="mb-4 flex items-center justify-between rounded-xl border border-red-200 bg-red-50 p-3 text-sm text-red-700">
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

        <div className="min-h-[75vh] rounded-2xl border border-slate-200/80 bg-white shadow-[0_1px_3px_rgba(0,0,0,0.04),0_16px_40px_-16px_rgba(0,0,0,0.14)]">
          <EditorContent editor={editor} />
        </div>
      </section>
    </main>
  );
}
