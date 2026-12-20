# Walkthrough script (about 4 min)

**0:00 Intro (20s).** Papertrail, a lightweight collaborative editor. Next.js, Supabase, Tiptap. Live on Vercel.

**0:20 Main flow (60s).** Log in as A. New document. Rename it. Type, apply bold, italic, underline, a heading, bullet and numbered lists. Point out "Saving... / All changes saved". Refresh to show persistence.

**1:20 Import (30s).** Import a .md and a .docx. Mention supported types are shown in the UI and a .pdf is rejected.

**1:50 Sharing (70s).** Click Share, add B as Can edit. Switch to B in a private window: doc under "Shared with me", badge, edit works. As A, switch B to Can view; B reloads and sees read-only with no toolbar.

**3:00 Decisions (45s).** Tiptap JSON in jsonb. Authorization in Postgres RLS and SECURITY DEFINER functions, share RPCs, no service-role key. Autosave with refs, no save on load.

**3:45 Cuts and AI (45s).** Cut: real-time, comments, versions, PDF. Next: version history, presence, RLS tests. AI: used Claude to scaffold and debug RLS; I rejected a service-role bypass and verified with SQL tests as each user plus two-user manual tests.
