# Submission

## Included
- Source code (Next.js app in `src/`)
- `README.md` (setup and run)
- `ARCHITECTURE.md`
- `AI_WORKFLOW.md`
- `supabase/schema.sql` (tables, RLS policies, functions)
- `walkthrough-url.txt` (video link)
- `SUBMISSION.md` (this file)

## Live product
https://papertrail-nine-omega.vercel.app

## Test accounts (for the sharing flow)
| User | Email | Password |
|------|-------|----------|
| A (owner) | ayesha@papertrail.demo | Catwomen0047 |
| B (collaborator) | shaheer@papertrail.demo | Batman0047 |

Suggested review: log in as A, create a doc, click Share, add B as "Can edit". In a private window log in as B: the doc appears under "Shared with me". Switch to "Can view" to see read-only mode. Try Import file with a .md or .docx.

## Status
- **Working:** create, rename, edit, autosave, reopen; rich text; .txt/.md/.docx import; sharing with roles; owned/shared distinction; persistence; validation and error handling; Vitest tests for validation
- **Incomplete:** real-time collaboration, RLS automated tests, PDF import
- **Next 2-4 hours:** version history, presence indicators, RLS integration tests, export to Markdown/PDF
