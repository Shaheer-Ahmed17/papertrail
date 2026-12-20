"use client";

import { useCallback, useEffect, useState } from "react";
import { Share2, X, Trash2 } from "lucide-react";

type Share = {
  user_id: string;
  email: string;
  display_name: string | null;
  permission: "viewer" | "editor";
};

export default function ShareDialog({ documentId }: { documentId: string }) {
  const [open, setOpen] = useState(false);
  const [shares, setShares] = useState<Share[]>([]);
  const [email, setEmail] = useState("");
  const [permission, setPermission] = useState<"viewer" | "editor">("editor");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");

  const load = useCallback(async () => {
    const res = await fetch(`/api/documents/${documentId}/share`);
    const data = await res.json().catch(() => ({}));
    if (!res.ok) return setError(data.error || "Could not load sharing.");
    setShares(data.shares);
  }, [documentId]);

  useEffect(() => {
    if (open) void load();
  }, [open, load]);

  async function invite(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setError("");
    setNotice("");
    const res = await fetch(`/api/documents/${documentId}/share`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ email, permission }),
    });
    const data = await res.json().catch(() => ({}));
    setBusy(false);
    if (!res.ok) return setError(data.error || "Sharing failed.");
    setNotice(`Shared with ${email}`);
    setEmail("");
    void load();
  }

  async function remove(userId: string) {
    setError("");
    const res = await fetch(
      `/api/documents/${documentId}/share?userId=${userId}`,
      { method: "DELETE" }
    );
    if (!res.ok) {
      const data = await res.json().catch(() => ({}));
      return setError(data.error || "Could not remove access.");
    }
    void load();
  }

  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        className="flex items-center gap-2 rounded-lg border border-slate-300 px-4 py-2 text-sm hover:bg-slate-100"
      >
        <Share2 size={16} />
        Share
      </button>

      {open && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4"
          onClick={() => setOpen(false)}
        >
          <div
            className="w-full max-w-md rounded-xl bg-white p-5 shadow-xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="mb-4 flex items-center justify-between">
              <h2 className="text-lg font-semibold">Share document</h2>
              <button type="button" onClick={() => setOpen(false)} aria-label="Close">
                <X size={18} />
              </button>
            </div>

            <form onSubmit={invite} className="flex gap-2">
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="Email address"
                className="min-w-0 flex-1 rounded-lg border border-slate-300 px-3 py-2 text-sm"
              />
              <select
                value={permission}
                onChange={(e) => setPermission(e.target.value as "viewer" | "editor")}
                className="rounded-lg border border-slate-300 px-2 text-sm"
              >
                <option value="editor">Can edit</option>
                <option value="viewer">Can view</option>
              </select>
              <button
                disabled={busy}
                className="rounded-lg bg-slate-900 px-4 text-sm text-white disabled:opacity-50"
              >
                {busy ? "..." : "Share"}
              </button>
            </form>

            {error && <p className="mt-3 text-sm text-red-600">{error}</p>}
            {notice && <p className="mt-3 text-sm text-emerald-700">{notice}</p>}

            <h3 className="mb-2 mt-5 text-sm font-medium text-slate-600">
              People with access
            </h3>
            {shares.length === 0 ? (
              <p className="text-sm text-slate-500">Only you for now.</p>
            ) : (
              <ul className="space-y-2">
                {shares.map((s) => (
                  <li key={s.user_id} className="flex items-center justify-between text-sm">
                    <span className="truncate">
                      {s.display_name || s.email}
                      <span className="ml-2 rounded-full bg-slate-100 px-2 py-0.5 text-xs">
                        {s.permission === "editor" ? "Can edit" : "Can view"}
                      </span>
                    </span>
                    <button
                      type="button"
                      onClick={() => void remove(s.user_id)}
                      aria-label={`Remove ${s.email}`}
                      className="text-slate-500 hover:text-red-600"
                    >
                      <Trash2 size={16} />
                    </button>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </div>
      )}
    </>
  );
}