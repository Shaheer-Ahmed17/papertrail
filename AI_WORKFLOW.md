# AI workflow note

## Tools
Claude (chat) for planning, code generation and debugging; Vercel and Supabase dashboards for verification.

## Where AI materially sped me up
- Scoping the 4-6 hour brief into a time-boxed plan
- Tiptap editor, autosave logic, share dialog and import route scaffolding
- Diagnosing Postgres RLS failures (42501 on insert, shared user unable to read or update) by running targeted SQL as the `authenticated` role with a faked JWT

## What I changed or rejected
- AI suggested bypassing RLS with a service-role insert; I kept RLS and fixed the policies instead, so authorization stays in the database.
- A suggested fix to remove an owner filter from the list query was wrong (the filter did not exist); I verified against my actual code.
- A one-argument call to an overloaded SQL function failed as ambiguous; I used the explicit two-argument form.
- `export const runtime = "nodejs"` is incompatible with Cache Components; I removed it.
- Dev warnings about `Date.now()` during prerender were fixed with `connection()`.
- Fixed missing Vercel env vars after the first build failed.

## How I verified
- Manual two-user tests (owner, editor, viewer) on localhost and the live Vercel URL
- SQL tests as each user's identity to confirm RLS outcomes
- Network log checks: opening a doc issues only GET, PATCH only after edits
- `npm test` (Vitest) and a clean `npm run build` before deploying
- I read and edited generated code rather than pasting it blindly; remaining gap: RLS has no automated tests.
