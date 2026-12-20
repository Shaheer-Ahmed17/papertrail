# Architecture note

## Stack
Next.js 16 (App Router, Cache Components) · Supabase (Auth + Postgres + RLS) · Tiptap v3 · Tailwind · Vitest · Vercel.

## What I prioritized
1. **A working end-to-end core**: create, edit, autosave, reopen. The editor stores Tiptap JSON in a `jsonb` column, so formatting round-trips exactly.
2. **Correct access control over feature breadth.** Sharing is a `document_shares(document_id, user_id, permission)` table. Access is decided in Postgres.
3. **Useful import**: .txt/.md/.docx are converted to HTML (marked, mammoth) and then to Tiptap JSON server-side.

## Access model
- Owner: `documents.owner_id`. Shared users: rows in `document_shares` with `viewer` or `editor`.
- RLS policies: SELECT for owner or any share; UPDATE for owner or editor; INSERT only with `owner_id = auth.uid()`; DELETE owner only.
- Helper functions (`has_document_access`, `is_document_owner`) are `SECURITY DEFINER` with an empty `search_path` to avoid policy recursion.
- Sharing runs through three RPCs (`share_document`, `list_document_shares`, `unshare_document`). They check ownership and look up users by email inside the database, so the app never needs a service-role key.
- API routes never trust the client for identity: `owner_id` always comes from the verified session, and the API returns the caller's `role` so the UI can render read-only mode. The server is authoritative either way (a viewer's PATCH returns 403).

## Editor behavior
- Debounced autosave (1 s), refs hold the latest state to avoid stale saves, no save on load, flush on navigate, `beforeunload` warning.
- Empty titles fall back to "Untitled document".

## Deliberate cuts
Real-time collaboration, comments, version history, PDF import, share-by-link. With 2-4 more hours I would add: version history, Supabase Realtime presence indicators, integration tests for RLS (pgTAP or Supabase local), and Markdown/PDF export.
