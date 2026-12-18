# My Word Journal

A free, private journal for what God has said to you: words, prophecies, dreams, visions and prayers. Entries are saved on the phone first and backed up to the cloud, then brought back as memories 3 months, 6 months and a year later.

Free for everyone. No ads, no premium plan, no payment code.

## Status

Phase 1 of 8: foundations. Sign-in (email link and Google), onboarding, settings, the full database schema with row level security, and the design system.

## Run it locally

```bash
pnpm install
cp .env.example .env.local   # leave the Supabase values empty for preview mode
pnpm dev                     # http://localhost:3000
```

In **preview mode** (no Supabase keys) sign-in happens instantly and everything stays in the browser. A banner says so on every screen.

## Tests

```bash
pnpm typecheck
pnpm test:db                 # schema + RLS tests on a throwaway Postgres 15+ (initdb/pg_ctl on PATH or PG_BIN)
pnpm build && pnpm test:e2e  # Playwright sign-up flow against the static export
node scripts/contrast.mjs    # WCAG AA contrast for every colour token pair
pnpm build && pnpm screenshots   # every screen at 360/390/768/1024/1440, light and dark
```

Set `PW_CHROME=/path/to/chrome` to use an installed Chrome with Playwright.

## Architecture

- **Next.js App Router with `output: "export"`.** The app is static files that talk to Supabase directly, so the same build runs as an installable PWA and can be wrapped with Capacitor later. No Next.js server features (server actions, route handlers, cookies) are used.
- **Supabase** holds the data. Row level security on every table limits each row to its owner. Admins have no access to journal content; the admin dashboard uses `admin_overview()` and `admin_account_status()`, which return counts and account status only.
- **Design tokens** live in `app/globals.css`. Components use Tailwind names for those tokens; no colours are hardcoded elsewhere.

## Supabase setup

1. Create a project at supabase.com (Pro plan recommended so the project never pauses).
2. Run the migrations in `supabase/migrations/` in order (`supabase db push` with the Supabase CLI, or paste into the SQL editor).
3. Auth > URL configuration: add `https://<your-domain>/auth/callback/` and `http://localhost:3000/auth/callback/` as redirect URLs.
4. Auth > Providers: enable Email (magic link) and Google.
5. Copy the project URL and anon key into `.env.local`.
6. To make someone an admin, run in the SQL editor: `update profiles set role = 'admin' where id = '<user id>';`

## Bible translations

- **KJV** is public domain and will be bundled into the `bible_verses` table.
- **NIV** is copyrighted by Biblica. It is fetched from API.Bible under its free non-commercial Starter plan, cached for at most 30 days as its terms require, and shown with Biblica's copyright notice. NIV is not available for commercial use through API.Bible, so the app must stay free and ad-free to keep it.

## Phases

1. Foundations: schema, RLS, auth, onboarding ✅
2. Entries, offline from day one: editor, autosave, timeline, sync, versions, bin
3. Memories: resurfacing job, push, email digest, simulate-date tool, seed data
4. Search, filters, calendar, scripture linking, Mark as fulfilled
5. Voice entries with transcription, image attachments
6. App lock, export and import, account deletion
7. Admin dashboard and fair-use limits
8. PWA polish, performance, full test suite, deployment, cost estimates
