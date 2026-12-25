# Supabase + GitHub Pages Implementation Plan

> **For agentic workers:** execute natively with superpowers:executing-plans, task by task.

**Goal:** Run WedPlan as a static site on GitHub Pages with all data, auth, files, Telegram and AI on hosted Supabase.

**Architecture:** Next.js 15 static export; every page is a client page that reads through supabase-js under RLS. Guests never touch tables: they call `security definer` RPCs keyed by slug or guest token. Secrets live only in Edge Functions.

**Tech Stack:** Next.js 15.5, React 19, supabase-js 2, Postgres (RLS), Supabase Auth/Storage/Edge Functions (Deno), GitHub Actions.

**Spec:** docs/superpowers/specs/2026-12-25-supabase-github-pages-design.md

## Global Constraints
- UI copy and layout unchanged; all copy Georgian.
- `anon` has no table grants; only listed RPCs and `moments` uploads.
- Supports publishable/secret API keys (`SUPABASE_PUBLISHABLE_KEYS`, `SUPABASE_SECRET_KEYS`) and falls back to the legacy names.
- No personal data, keys or project refs in the repo.

## Review Focus
- Guest double-submits RSVP or answers in the bot and on the site: the first final answer wins, the second gets "locked". (Task 1)
- Stranger registers with an uninvited email after the owner exists: rejected with a readable message. (Tasks 1, 3)
- Guest uploads a 60 MB video or an unsupported file among good ones: good files land, bad ones are listed by name. (Task 3)
- Supabase unreachable or paused: the invitation shows a readable retry message, not a blank page. (Task 3)
- Guest name contains `%`, `_`, `<`, `&`: search, CSV and Telegram HTML stay correct. (Tasks 1, 2, 3)

### Task 1: Database (`supabase/migrations/`, `tests/db/`)
**Produces (RPC, all `public`, jsonb unless noted):**
- anon + authenticated: `get_invitation(p_slug, p_token, p_password)`, `submit_rsvp(p_slug, p_token, p_name, p_status, p_count, p_note)`, `submit_wish(p_slug, p_token, p_name, p_message)`, `find_table(p_slug, p_q)`, `get_moments(p_slug)`, `add_moment(p_slug, p_path, p_uploader)`, `can_register(p_email) → boolean`, `ping() → timestamptz`
- authenticated: `create_wedding(p_partner1, p_partner2, p_date, p_time, p_venue, p_city, p_budget, p_content, p_theme)`, `invite_partner(p_email)`, `remove_member(p_user)`, `delete_account()`
- service_role: `tg_set_rsvp(p_guest, p_status, p_count)`
- Errors come back as `{"error": "<code>"}`: `not_found, status, name, locked, deadline, busy, empty, closed, file`.
- [ ] Tests first: isolation (anon, member, stranger), RSVP rules, registration gate, uploads window. Then migrations. Then green.

### Task 2: Edge Functions (`supabase/functions/`, Deno tests)
- `_shared/env.ts` (keys, clients, CORS, `requireMember(req)`), `_shared/bot.ts` (`handleUpdate`, `broadcast`, `audienceGuests`), `telegram` (`{action: "status" | "setup" | "broadcast"}`), `telegram-webhook`, `assistant`.
- Webhook secret is derived from the bot token (SHA-256), so there is nothing extra to configure.
- [ ] Tests with a fake Telegram API: /start links a guest, RSVP buttons, count step, /stop, wrong secret → 401, broadcast audiences, escaping.

### Task 3: Frontend (`src/`)
- `src/lib/supabase.ts`, `src/lib/data.ts` (`useQuery`, `refresh`), `src/lib/session.tsx` (`useWedding`), `src/lib/actions/*` (same names as the old server actions), `src/lib/media.ts` (URL, shrink, upload), `src/lib/csv.ts`.
- Pages: same routes; `/w/[slug]` → `/w/?s=|?g=`, `/m/[slug]` → `/m/?s=`.
- Remove `src/app/api`, `src/app/actions`, `src/lib/{db,auth,files,telegram}.ts`, `scripts/telegram-poll.mjs`.
- [ ] `npm run build` exports to `out/`; browser E2E passes against the local stack.

### Task 4: Delivery (`.github/workflows/`, `supabase/config.toml`, `README.md`)
- `deploy.yml`: migrations → functions → site. `keepalive.yml`: daily `ping()`.
- [ ] Workflow syntax checked; README walks through first-time setup.
