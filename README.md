# TaskFlow

**Live App:** https://taskflowatf.vercel.app  
**Repository:** https://github.com/BoomexTech/taskflow

## What Was Built
TaskFlow is a responsive, installable Progressive Web App (PWA) for organizing lists, tasks, and productivity streaks.

Key features:
- **Authentication:** Email/password sign-in & sign-up (primary) plus Google OAuth fallback.
- **Task & List Management:** Create and manage lists, tasks, shared lists with collaborator roles, and analytics dashboard views.
- **PWA Support:** Web app manifest, custom icons, service worker (`public/sw.js`), and a persistent install prompt banner (`InstallPrompt`) with iOS Safari fallback instructions.
- **Opt-In Due-Date Reminders:** Browser notification toggle in Settings (`ReminderToggle`) and automatic due-task checks on the dashboard.
- **Theme & UX:** Light/dark theme switching (persisted via cookies) and route-level loading skeletons (`src/app/(app)/loading.tsx`) for smooth page transitions.

## Tech Stack
- **Framework:** Next.js (App Router), React, TypeScript
- **Styling & Icons:** Tailwind CSS, Lucide React
- **Auth & Data:** Supabase Auth (with Google OAuth), PostgreSQL/RLS policies, & server actions
- **PWA:** Web App Manifest, Service Worker, Notification API

## Hosting
- **Platform:** Vercel (Continuous Deployment connected to GitHub `main` branch)
- **Deploy Previews:** Enabled for Pull Requests and branches against `main`

## Local Setup
1. Clone the repository:
   ```bash
   git clone [https://github.com/BoomexTech/taskflow.git](https://github.com/BoomexTech/taskflow.git)
   cd taskflow
## Login Credentials
email - noahweb76@gmail.com
password - 65zMURZNAGE8vmn