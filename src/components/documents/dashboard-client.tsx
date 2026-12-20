"use client";

import { useCallback, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { FileText, Plus, RefreshCw, Clock, Users, Upload } from "lucide-react";

type DocumentItem = {
  id: string;
  title: string;
  updated_at: string;
  owner_id: string;
  is_owner: boolean;
  permission: "owner" | "editor" | "viewer" | null;
};

type Tab = "all" | "owned" | "shared";

export default function DashboardClient() {
  const router = useRouter();

  const [documents, setDocuments] = useState<DocumentItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [creating, setCreating] = useState(false);
  const [importing, setImporting] = useState(false);
  const [error, setError] = useState("");
  const [tab, setTab] = useState<Tab>("all");

  const loadDocuments = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const response = await fetch("/api/documents", { cache: "no-store" });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error || "Could not load documents.");
      setDocuments(result);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Something went wrong while loading documents.");
    } finally {
      setLoading(false);
    }
  }, []);

  const createDocument = async () => {
    setCreating(true);
    setError("");
    try {
      const response = await fetch("/api/documents", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ title: "Untitled document" }),
      });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error || "Could not create document.");
      router.push(`/documents/${result.id}`);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Something went wrong while creating the document.");
      setCreating(false);
    }
  };

  const importFile = async (file: File) => {
    setImporting(true);
    setError("");
    try {
      const form = new FormData();
      form.append("file", file);
      const response = await fetch("/api/documents/import", { method: "POST", body: form });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error || "Import failed.");
      router.push(`/documents/${result.id}`);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Import failed.");
      setImporting(false);
    }
  };

  useEffect(() => {
    void loadDocuments();
  }, [loadDocuments]);

  const ownedCount = documents.filter((d) => d.is_owner).length;
  const sharedCount = documents.length - ownedCount;

  const visible = documents.filter((d) =>
    tab === "all" ? true : tab === "owned" ? d.is_owner : !d.is_owner
  );

  const tabs: { key: Tab; label: string; count: number }[] = [
    { key: "all", label: "All", count: documents.length },
    { key: "owned", label: "Owned by me", count: ownedCount },
    { key: "shared", label: "Shared with me", count: sharedCount },
  ];

  const badge = (d: DocumentItem) => {
    if (d.is_owner)
      return { text: "Owner", cls: "bg-emerald-100 text-emerald-800" };
    if (d.permission === "editor")
      return { text: "Shared · Can edit", cls: "bg-sky-100 text-sky-800" };
    if (d.permission === "viewer")
      return { text: "Shared · View only", cls: "bg-amber-100 text-amber-800" };
    return { text: "Shared", cls: "bg-slate-100 text-slate-700" };
  };

  return (
    <section className="mx-auto max-w-6xl px-6 py-10">
      <div className="mb-6 flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 className="text-xl font-semibold text-slate-900">Recent documents</h2>
          <p className="mt-1 text-sm text-slate-500">Create, manage, and continue your work.</p>
          <p className="mt-1 text-xs text-slate-400">
            Import supports .txt, .md and .docx files up to 2 MB.
          </p>
        </div>

        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={() => void loadDocuments()}
            disabled={loading}
            aria-label="Refresh documents"
            className="rounded-lg border border-slate-300 bg-white p-2.5 text-slate-600 hover:bg-slate-50 disabled:opacity-50"
          >
            <RefreshCw size={17} className={loading ? "animate-spin" : ""} />
          </button>

          <label
            className={`flex cursor-pointer items-center gap-2 rounded-lg border border-slate-300 bg-white px-4 py-2.5 text-sm font-medium text-slate-700 hover:bg-slate-50 ${
              importing ? "pointer-events-none opacity-50" : ""
            }`}
            title="Supported: .txt, .md, .docx (max 2 MB)"
          >
            <Upload size={17} />
            {importing ? "Importing..." : "Import file"}
            <input
              type="file"
              accept=".txt,.md,.docx"
              className="hidden"
              onChange={(e) => {
                const f = e.target.files?.[0];
                if (f) void importFile(f);
                e.target.value = "";
              }}
            />
          </label>

          <button
            type="button"
            onClick={() => void createDocument()}
            disabled={creating}
            className="flex items-center gap-2 rounded-lg bg-slate-900 px-4 py-2.5 text-sm font-medium text-white hover:bg-slate-700 disabled:opacity-50"
          >
            <Plus size={18} />
            {creating ? "Creating..." : "New document"}
          </button>
        </div>
      </div>

      <div className="mb-6 flex gap-2 border-b border-slate-200">
        {tabs.map((t) => (
          <button
            key={t.key}
            type="button"
            onClick={() => setTab(t.key)}
            className={`-mb-px border-b-2 px-3 py-2 text-sm ${
              tab === t.key
                ? "border-slate-900 font-medium text-slate-900"
                : "border-transparent text-slate-500 hover:text-slate-800"
            }`}
          >
            {t.label} <span className="ml-1 text-xs text-slate-400">{t.count}</span>
          </button>
        ))}
      </div>

      {error && (
        <div className="mb-6 rounded-lg border border-red-200 bg-red-50 p-4 text-sm text-red-700">
          {error}
        </div>
      )}

      {loading ? (
        <div className="py-20 text-center text-sm text-slate-500">Loading your documents...</div>
      ) : visible.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-slate-300 bg-white px-6 py-20 text-center">
          <FileText size={38} className="mx-auto mb-4 text-slate-400" />
          <h3 className="text-lg font-semibold text-slate-900">
            {tab === "shared" ? "Nothing shared with you yet" : "No documents yet"}
          </h3>
          <p className="mt-2 text-sm text-slate-500">
            {tab === "shared"
              ? "Documents other people share with you will appear here."
              : "Your workspace is ready. Create your first document."}
          </p>
          {tab !== "shared" && (
            <button
              type="button"
              onClick={() => void createDocument()}
              disabled={creating}
              className="mt-6 rounded-lg bg-slate-900 px-5 py-2.5 text-sm font-medium text-white hover:bg-slate-700 disabled:opacity-50"
            >
              Create your first document
            </button>
          )}
        </div>
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {visible.map((document) => {
            const b = badge(document);
            return (
              <button
                key={document.id}
                type="button"
                onClick={() => router.push(`/documents/${document.id}`)}
                className="group rounded-xl border border-slate-200 bg-white p-5 text-left transition hover:-translate-y-1 hover:border-slate-400 hover:shadow-md"
              >
                <div className="mb-5 flex items-center justify-between">
                  <div className="rounded-lg bg-slate-100 p-3 text-slate-600 group-hover:bg-slate-200">
                    {document.is_owner ? <FileText size={21} /> : <Users size={21} />}
                  </div>
                  <span className={`rounded-full px-2.5 py-0.5 text-xs font-medium ${b.cls}`}>
                    {b.text}
                  </span>
                </div>

                <h3 className="truncate font-semibold text-slate-900">
                  {document.title || "Untitled document"}
                </h3>

                <div className="mt-3 flex items-center gap-2 text-xs text-slate-500">
                  <Clock size={13} />
                  Updated {new Date(document.updated_at).toLocaleString()}
                </div>
              </button>
            );
          })}
        </div>
      )}
    </section>
  );
}