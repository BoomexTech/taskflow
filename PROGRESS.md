# TaskFlow — Progress Tracker

## Project Snapshot
- **Repository:** `https://github.com/BoomexTech/taskflow` (Public, default branch `main`)
- **Local Folder:** `C:\Users\USER\Projects\taskflow`
- **Hosting Plan:** Netlify (updated from Vercel)
- **Database & Auth:** Supabase (PostgreSQL, Auth, Row Level Security)
- **Framework:** Next.js `16.5.3` (App Router, Turbopack), React, TypeScript, Tailwind CSS
- **Starter Options:** `src/` directory, ESLint, default `@/*` import alias, React Compiler off, Cache Components off, `AGENTS.md` included
- **Environment:** Windows 11, Node.js `v24.14.0`, npm `11.9.0`, Git `2.55.0.windows.5`, VS Code
- **Accounts Ready:** GitHub, Supabase, Netlify

## Current Status
- **Active Phase:** Phase 4 — Project Structure & Progress Tracking
- **Last Verified Step:** Phase 3 complete — starter app pushed to GitHub (`cdd4cd8`)
- **Next Action:** Inspect starter `src/app/` contents and plan clean project folder structure before starting Supabase setup

## Phase Checklist
- [x] **Phase 0 — Preflight & Windows Setup** (Windows 11 confirmed; accounts checked; clean slate)
- [x] **Phase 1 — Verify Installed Tools** (Node.js `v24.14.0`, npm `11.9.0`, Git `2.55.0.windows.5`, VS Code)
- [x] **Phase 2 — Git & GitHub Setup** (global Git identity verified; `BoomexTech/taskflow` created)
- [x] **Phase 3 — Create Next.js App & First Push** (generated, ran locally, pushed `main` to GitHub, verified files)
- [ ] **Phase 4 — Project Structure & Documentation** (in progress: creating `PROGRESS.md`)
- [ ] **Supabase Setup** (create project, configure `.env.local`, install SSR packages, test connection)
- [ ] **Backend Milestone A — Database Schema, Migrations & RLS**
- [ ] **Backend Milestone B — Authentication & Profiles**
- [ ] **Backend Milestone C — Lists CRUD & Ownership**
- [ ] **Backend Milestone D — Tasks CRUD, Validation & Ownership**
- [ ] **Backend Milestone E — Dashboard Stats, Search, Filters, Sorting & Pagination**
- [ ] **Backend Milestone F — Productivity Analytics**
- [ ] **Backend Milestone G — Backend Quality Gate & Two-Account RLS Test**
- [ ] **Design Review — Upload & Inspect Partner's 7-Page Figma PDF** (do not start full frontend before this)
- [ ] **Frontend Implementation** (design tokens, shell, auth, dashboard, lists, tasks, analytics, settings, themes)
- [ ] **Testing, Security Review & Production Checks**
- [ ] **Deployment & Live Verification on Netlify + Supabase**

## Decisions & Notes
- **Hosting:** Switched from Vercel to **Netlify** (new Netlify sites default to Node.js 24, matching local `v24.14.0`; verify middleware/rewrite ordering during deployment).
- **Caching:** Cache Components disabled so private per-user task data stays predictable and simpler to protect.
- **Dev URL:** Use `http://localhost:3000` locally (visiting `192.168.0.3:3000` triggers a harmless `allowedDevOrigins` warning).
- **npm notice:** Optional update `11.9.0` → `11.21.3` ignored for now.
- **Public Repo Safety:** Never commit `.env.local`, keys, passwords, or tokens. `.gitignore` already ignores `.env*` (add `!.env.example` when creating `.env.example`).
- **Privacy Note:** Commit emails are visible on public GitHub repos; optional switch to GitHub `noreply` email later if desired.

## Known Issues / Blockers
- None.