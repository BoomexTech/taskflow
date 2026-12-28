# TaskFlow — Progress Tracker

## Project Snapshot
- **Repository:** `https://github.com/BoomexTech/taskflow` (Public, default branch `main`)
- **Local Folder:** `C:\Users\USER\Projects\taskflow`
- **Hosting Plan:** Netlify (updated from Vercel)
- **Database & Auth:** Supabase (`eu-west-1`, PostgreSQL, Auth, Row Level Security; Email + Google OAuth)
- **Framework:** Next.js `16.5.3` (App Router, Turbopack), React `19.3.1`, TypeScript `^5`, Tailwind CSS `4.3.3`
- **Backend Packages:** `@supabase/ssr` (`^0.12.7`), `@supabase/supabase-js` (`^2.121.0`), `zod` (`^4.6.7`)
- **Starter Options:** `src/` directory, ESLint, default `@/*` import alias, React Compiler off, Cache Components off, `AGENTS.md` included
- **Environment:** Windows 11, Node.js `v24.14.0`, npm `11.9.0`, Git `2.55.0.windows.5`, VS Code
- **Accounts Ready:** GitHub, Supabase, Netlify, Google Cloud (`TaskFlow` OAuth client)

## Current Status
- **Active Phase:** Frontend Implementation — Design Tokens, Fonts, Dark Mode & Shared Shell
- **Last Verified Step:** Backend Milestone H complete — `public.lists.description` migration verified live in Supabase (`authenticated` `SELECT/INSERT/UPDATE`, `anon` denied), `lists` (`description` + `getListsWithCounts()`), `dashboard` (`open` count), and `analytics` (previous-period `comparison` deltas + weekday/weekend `insight`) passed `tsc --noEmit`, `npm run lint`, and `npm run build`
- **Next Action:** Start Frontend Step 1 (design tokens, typography, client-side light/dark mode toggle, and responsive desktop/mobile navigation shell)

## Phase Checklist
- [x] **Phase 0 — Preflight & Windows Setup** (Windows 11 confirmed; accounts checked; clean slate)
- [x] **Phase 1 — Verify Installed Tools** (Node.js `v24.14.0`, npm `11.9.0`, Git `2.55.0.windows.5`, VS Code)
- [x] **Phase 2 — Git & GitHub Setup** (global Git identity verified; `BoomexTech/taskflow` created)
- [x] **Phase 3 — Create Next.js App & First Push** (generated, ran locally, pushed `main` to GitHub: `cdd4cd8`)
- [x] **Phase 4 — Project Structure & Documentation** (`PROGRESS.md` created and pushed: `3668b4a`; `src/lib/` + `supabase/migrations/` layout established)
- [x] **Supabase Setup** (`eu-west-1` project with hardened Data Access, `.env.local` ignored by Git, SSR clients + `src/proxy.ts` session refresh built, type-checked, built, runtime checked, and pushed: `5b271c1`)
- [x] **Backend Milestone A — Database Schema, Migrations & RLS** (`profiles`, `lists`, `tasks`, composite FK, 7 indexes, 5 enabled triggers with `ELSIF` fix, least-privilege grants, 10 owner-only RLS policies — `26/26` live checks passed, pushed: `c42cccd`)
- [x] **Backend Milestone B — Authentication & Profiles** (Email + Google OAuth enabled; `src/lib/validation/auth.ts`, `src/lib/auth/{redirects,types,session,actions}.ts`, `src/app/auth/callback/route.ts` verified with `tsc`, `lint`, and `build`, pushed: `8c8ce93`)
- [x] **Backend Milestone C — Lists CRUD & Ownership** (`src/lib/validation/lists.ts`, `src/lib/lists/{types,queries,actions}.ts` with Zod v4 validation, duplicate-name handling, and explicit owner scoping verified with `tsc`, `lint`, and `build`, pushed: `da36d35`)
- [x] **Backend Milestone D — Tasks CRUD, Validation & Ownership** (`src/lib/validation/tasks.ts`, `src/lib/tasks/{types,queries,actions}.ts` with Zod v4 validation, trigger-managed `completed_at`, FK `23503` handling, and explicit owner scoping verified with `tsc`, `lint`, and `build`, pushed: `fe1a4e2`)
- [x] **Backend Milestone E — Dashboard Stats, Search, Filters, Sorting & Pagination** (`src/lib/validation/task-queries.ts`, `src/lib/dashboard/{types,queries}.ts` with exact head-only counts, sanitized PostgREST search, filters, sorting, and pagination verified with `tsc`, `lint`, and `build`, pushed: `2a750c3`)
- [x] **Backend Milestone F — Productivity Analytics** (`src/lib/validation/analytics.ts`, `src/lib/analytics/{types,queries}.ts` with UTC daily trends, status/priority/list breakdowns, completion rate, average completion hours, streaks, and 5,000-row cap verified with `tsc`, `lint`, and `build`, pushed: `d89ab34`)
- [x] **Backend Milestone G — Backend Quality Gate & Two-Account RLS Test** (secret/security hygiene scan clean; `03 - Verify - Two-Account RLS & Triggers` passed `20/20` live checks in Supabase covering triggers, duplicate-name `23505`, cross-account isolation, composite FK, `ON DELETE SET NULL`, and `anon` denial; pushed: `915e957`)
- [x] **Design Review — Partner's 7-Page Figma PDF** (Mobile Home, Analytics, My Lists, Add Task Modal, Blank/Auth slot, Desktop Dashboard + User Footer variant reviewed; white + royal blue-indigo aesthetic and light/dark theme toggle noted)
- [x] **Backend Milestone H — Design Alignment Patch** (`supabase/migrations/20261228192500_add_list_description.sql` verified live in Supabase; updated `lists` for optional `description` + `getListsWithCounts()`, `dashboard` for `open` count, and `analytics` for previous-period `comparison` deltas + weekday/weekend `insight`; verified with `tsc`, `lint`, and `build`)
- [ ] **Frontend Implementation** (design tokens, shell, auth, dashboard, lists, tasks, analytics, settings, themes)
- [ ] **Testing, Security Review & Production Checks** (including live browser Email + Google OAuth and Server Action E2E tests)
- [ ] **Deployment & Live Verification on Netlify + Supabase**

## Decisions & Notes
- **Hosting:** Switched from Vercel to **Netlify** (new Netlify sites default to Node.js 24, matching local `v24.14.0`; verify proxy/rewrite ordering during deployment).
- **Caching:** Cache Components disabled so private per-user task data stays predictable and simpler to protect.
- **Next.js 16 Convention:** Request-level Supabase cookie refresh uses `src/proxy.ts` (`export async function proxy`) calling `updateSession` in `src/lib/supabase/proxy.ts`.
- **Supabase Hardening:** Data API on, automatic API grants off, automatic RLS on. Every table grant and RLS policy is written explicitly in `supabase/migrations/` and tracked in Git.
- **Auth Setup:** Email signup with **Confirm email** ON, anonymous sign-ins OFF, manual linking OFF; Google OAuth enabled with `TaskFlow Local + Supabase` Web client (`http://localhost:3000` JS origin, Supabase `/auth/v1/callback` redirect URI). Keep test emails in Google Cloud **Audience → Test users** while in Testing mode, and verify Supabase **URL Configuration** uses `http://localhost:3000` + `http://localhost:3000/auth/callback` locally (update to Netlify URL + `NEXT_PUBLIC_SITE_URL` on deploy).
- **SQL Editor Naming:** `01 - Initial Schema (profiles, lists, tasks)`, `02 - Verify - Schema, Grants & RLS`, `02b - Patch - Fix handle_task_completion (ELSIF)`, `03 - Verify - Two-Account RLS & Triggers`, `04 - Add list description`.
- **Design Notes:** Optional screenshots of Figma PDF pages 5 and 7 can be dropped in anytime to fine-tune exact colors/dark-mode shades using CSS tokens. Light/dark preference will live client-side (`localStorage` / cookie) so it applies before sign-in with zero flash.
- **Validation Library:** `zod` is v4 (`^4.6.7`) — use Zod v4 syntax in all schemas.
- **Dev URL:** Use `http://localhost:3000` locally (visiting `192.168.0.3:3000` triggers a harmless `allowedDevOrigins` warning).
- **Windows Node.js Build Note:** `npm run build` prints `Assertion failed: !(handle->flags & UV_HANDLE_CLOSING), file src\win\async.c, line 76` during teardown on Windows after emitting the route table — known libuv exit quirk, not a build failure.
- **npm notice:** Optional update `11.9.0` → `11.21.3` ignored for now.
- **Public Repo Safety:** Never commit `.env.local`, keys, passwords, project ref URLs, Google Client ID/Secret, or tokens. `.gitignore` already ignores `.env*` (add `!.env.example` when creating `.env.example`).
- **Privacy Note:** Commit emails are visible on public GitHub repos; optional switch to GitHub `noreply` email later if desired.

## Known Issues / Blockers
- None.