"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import {
  FileText, Plus, RefreshCw, Clock, Users, Upload, Search, Pencil, Eye, Crown,
} from "lucide-react";

type DocumentItem = {
  id: string;
  title: string;
  updated_at: string;
  owner_id: string;
  is_owner: boolean;
  permission: "owner" | "editor" | "viewer" | null;
};

type Tab = "all" | "owned" | "shared";

function timeAgo(iso: string) {
  const s = Math.max(1, Math.floor((Date.now() - new Date(iso).getTime()) / 1000));
  if (s < 60) return "just now";
  const m = Math.floor(s / 60);
  if (m < 60) return `${m} min ago`;
  const h = Math.floor(m / 60);
  if (h < 24) return `${h} hr ago`;
  const d = Math.floor(h / 24);
  if (d < 7) return `${d} day${d > 1 ? "s" : ""} ago`;
  return new Date(iso).toLocaleDateString();
}

export default function DashboardClient() {
  const router = useRouter();

  const [documents, setDocuments] = useState<DocumentItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [creating, setCreating] = useState(false);
  const [importing, setImporting] = useState(false);
  const [error, setError] = useState("");
  const [tab, setTab] = useState<Tab>("all");
  const [query, setQuery] = useState("");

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

  const visible = useMemo(
    () =>
      documents
        .filter((d) => (tab === "all" ? true : tab === "owned" ? d.is_owner : !d.is_owner))
        .filter((d) => (d.title || "Untitled document").toLowerCase().includes(query.trim().toLowerCase())),
    [documents, tab, query]
  );

  const tabs: { key: Tab; label: string; count: number }[] = [
    { key: "all", label: "All", count: documents.length },
    { key: "owned", label: "Owned by me", count: ownedCount },
    { key: "shared", label: "Shared with me", count: sharedCount },
  ];

  const badge = (d: DocumentItem) => {
    if (d.is_owner)
      return { text: "Owner", cls: "bg-emerald-50 text-emerald-700 ring-emerald-200", icon: <Crown size={11} /> };
    if (d.permission === "editor")
      return { text: "Can edit", cls: "bg-indigo-50 text-indigo-700 ring-indigo-200", icon: <Pencil size={11} /> };
    if (d.permission === "viewer")
      return { text: "View only", cls: "bg-amber-50 text-amber-700 ring-amber-200", icon: <Eye size={11} /> };
    return { text: "Shared", cls: "bg-slate-50 text-slate-600 ring-slate-200", icon: <Users size={11} /> };
  };

  return (
    <section className="mx-auto max-w-6xl px-6 py-10">
      <div className="mb-8 flex flex-wrap items-end justify-between gap-4">
        <div>
          <h2 className="text-2xl font-semibold tracking-tight text-slate-900">Your documents</h2>
          <p className="mt-1 text-sm text-slate-500">
            Write, share and pick up where you left off.
          </p>
        </div>

        <div className="flex items-center gap-2.5">
          <button
            type="button"
            onClick={() => void loadDocuments()}
            disabled={loading}
            aria-label="Refresh documents"
            className="rounded-xl border border-slate-200 bg-white p-2.5 text-slate-500 shadow-sm transition hover:bg-slate-50 hover:text-slate-800 disabled:opacity-50"
          >
            <RefreshCw size={17} className={loading ? "animate-spin" : ""} />
          </button>

          <label
            className={`flex cursor-pointer items-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm font-medium text-slate-700 shadow-sm transition hover:bg-slate-50 ${
              importing ? "pointer-events-none opacity-50" : ""
            }`}
            title="Supported: .txt, .md, .docx (max 2 MB)"
          >
            <Upload size={16} />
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
            className="flex items-center gap-2 rounded-xl bg-indigo-600 px-4 py-2.5 text-sm font-medium text-white shadow-sm transition hover:bg-indigo-500 disabled:opacity-50"
          >
            <Plus size={17} />
            {creating ? "Creating..." : "New document"}
          </button>
        </div>
      </div>

      <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
        <div className="inline-flex rounded-xl bg-slate-200/60 p-1">
          {tabs.map((t) => (
            <button
              key={t.key}
              type="button"
              onClick={() => setTab(t.key)}
              className={`rounded-lg px-3.5 py-1.5 text-sm transition ${
                tab === t.key
                  ? "bg-white font-medium text-slate-900 shadow-sm"
                  : "text-slate-600 hover:text-slate-900"
              }`}
            >
              {t.label} <span className="ml-1 text-xs text-slate-400">{t.count}</span>
            </button>
          ))}
        </div>

        <div className="relative w-full sm:w-64">
          <Search size={15} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
          <input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search documents"
            className="w-full rounded-xl border border-slate-200 bg-white py-2 pl-9 pr-3 text-sm shadow-sm outline-none placeholder:text-slate-400"
          />
        </div>
      </div>

      <p className="mb-4 text-xs text-slate-400">Import supports .txt, .md and .docx files up to 2 MB.</p>

      {error && (
        <div className="mb-6 rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700">{error}</div>
      )}

      {loading ? (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {[0, 1, 2].map((i) => (
            <div key={i} className="animate-pulse rounded-2xl border border-slate-200 bg-white p-5">
              <div className="mb-6 h-10 w-10 rounded-xl bg-slate-100" />
              <div className="h-4 w-2/3 rounded bg-slate-100" />
              <div className="mt-4 h-3 w-1/3 rounded bg-slate-100" />
            </div>
          ))}
        </div>
      ) : visible.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-slate-300 bg-white/60 px-6 py-20 text-center">
          <div className="mx-auto mb-4 grid h-14 w-14 place-items-center rounded-2xl bg-indigo-50 text-indigo-500">
            <FileText size={26} />
          </div>
          <h3 className="text-lg font-semibold text-slate-900">
            {query ? "No matches" : tab === "shared" ? "Nothing shared with you yet" : "No documents yet"}
          </h3>
          <p className="mt-2 text-sm text-slate-500">
            {query
              ? "Try a different search."
              : tab === "shared"
                ? "Documents other people share with you will appear here."
                : "Your workspace is ready. Create your first document."}
          </p>
          {!query && tab !== "shared" && (
            <button
              type="button"
              onClick={() => void createDocument()}
              disabled={creating}
              className="mt-6 rounded-xl bg-indigo-600 px-5 py-2.5 text-sm font-medium text-white shadow-sm hover:bg-indigo-500 disabled:opacity-50"
            >
              Create your first document
            </button>
          )}
        </div>
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {visible.map((document, i) => {
            const b = badge(document);
            return (
              <button
                key={document.id}
                type="button"
                onClick={() => router.push(`/documents/${document.id}`)}
                style={{ animationDelay: `${Math.min(i, 8) * 30}ms` }}
                className="fade-up group rounded-2xl border border-slate-200 bg-white p-5 text-left shadow-sm transition duration-200 hover:-translate-y-0.5 hover:border-indigo-300 hover:shadow-lg hover:shadow-indigo-100/60"
              >
                <div className="mb-6 flex items-center justify-between">
                  <div className="grid h-11 w-11 place-items-center rounded-xl bg-slate-100 text-slate-500 transition group-hover:bg-indigo-50 group-hover:text-indigo-600">
                    {document.is_owner ? <FileText size={20} /> : <Users size={20} />}
                  </div>
                  <span className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-xs font-medium ring-1 ring-inset ${b.cls}`}>
                    {b.icon}
                    {b.text}
                  </span>
                </div>

                <h3 className="truncate text-base font-semibold text-slate-900">
                  {document.title || "Untitled document"}
                </h3>

                <div className="mt-2 flex items-center gap-1.5 text-xs text-slate-500">
                  <Clock size={12} />
                  Edited {timeAgo(document.updated_at)}
                </div>
              </button>
            );
          })}
        </div>
      )}
    </section>
  );
}