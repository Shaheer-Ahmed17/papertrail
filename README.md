# Papertrail

A lightweight collaborative document editor (Google Docs-inspired) built with Next.js 16, Supabase and Tiptap.

**Live:** https://papertrail-nine-omega.vercel.app

## Features
- Create, rename, edit, autosave and reopen documents
- Rich text: bold, italic, underline, headings (H1/H2), bulleted and numbered lists
- File import: **.txt, .md, .docx** (max 2 MB) become a new editable document
- Sharing by email with **Can edit** or **Can view** roles; owner can revoke
- Dashboard tabs: All / Owned by me / Shared with me, with role badges
- Viewers get a read-only editor (no toolbar, no save)
- Persistence in Postgres (Supabase); authorization enforced by RLS and API checks

## Run locally
```bash
npm install
cp .env.example .env.local   # fill in the two values below
npm run dev                  # http://localhost:3000
npm test                     # Vitest
```
`.env.local`:
```
NEXT_PUBLIC_SUPABASE_URL=...
NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY=...
```
Database: create a Supabase project, run `supabase/schema.sql` in the SQL editor, and in Authentication turn **Confirm email** off for demo use. Create two users via the app's sign-up page (a `profiles` row is created by trigger).

## Test accounts
See SUBMISSION.md.

## Supported import types
.txt, .md, .docx only (stated in the UI). Other types are rejected with a clear error.

## Known gaps
- No real-time collaboration (last write wins on autosave)
- Automated tests cover validation logic only; RLS and role behavior were verified manually with two users
- No PDF import, comments or version history
- `npm audit` reports transitive vulnerabilities that were not force-fixed to avoid breaking Next/Tiptap
