# ShowUp — Social Fitness Companion (V1)

> **"No pressure, just progress."**  
> Assessment theme: **Every rep moves you forward.**

ShowUp is a mobile-first social fitness web app built for beginners and Gen Z who want to build consistent movement habits alongside friends — without intimidating gym culture, calorie counting, or guilt-inducing streaks that reset after a missed day.

---

## Core User Flow

1. **Lightweight Onboarding** — Display name, starting experience, preferred activity (`walking`, `home`, or `gym`), free time, and weekly goal. Skippable anytime. No email registration required (anonymous Supabase auth in Live Mode, isolated local storage in Demo Mode).
2. **Today** (`/`) — Achievable daily movement card with a **Short (5–10 min)** vs **Regular (20–30 min)** toggle, weekly cumulative progress bar and day dots, friends who checked in today, and one clear primary CTA (`Start session`).
3. **Workout & Check-in** (`/workout`) — Live persistent timer (start/pause/reset, resumes across reloads) or manual entry, activity picker, optional post-workout feeling and note, toggle to share with your squad, and an encouraging completion screen.
4. **Private Squad** (`/squad`) — Create a squad or join via invite code/shareable link (`/squad?join=CODE`), view a collaborative shared weekly goal (no leaderboards or shaming), see active members, send supportive reactions (`👏`, `🔥`, `💪`, `🙌`), post a **`Join Me` ping** (virtual body-doubling so friends tap **`I'm in`**), open the opt-in **Coffee Fund / Tea Fund / Snack Pot** honor-system pact (off by default, 5-min save rule, zero real money), and export a shareable **`Weekly Recap`** PNG (`1080 × 1350`) with a soft-focus blue-hour nature background. Real-time feed/reaction updates via Supabase Realtime when configured.
5. **Progress** (`/progress`) — Cumulative weekly sessions, active days, total minutes, weekly goal ring, 7-day bar chart, and full recent activity history with inline delete confirmation. Emphasizes cumulative momentum over streak resets.
6. **AI Comeback Companion** (Sheet on Today) — When tired, busy, sore, or unmotivated, calls `POST /api/comeback` (server-side Gemini API with Zod-validated structured JSON and beginner-safe guardrails). When `GEMINI_API_KEY` is unavailable, returns a clearly badged **Rule-based Fallback** — never pretending a fallback is live AI.

---

## Technology Stack

- **Framework:** Next.js 15 (App Router), TypeScript (`strict: true`, `noUncheckedIndexedAccess: true`)
- **Styling:** Tailwind CSS v4 + Manrope (`next/font/google`)
- **Backend / Realtime:** Supabase (PostgreSQL, Anonymous Auth, Row-Level Security, Realtime)
- **Server Routes & Validation:** Next.js Route Handlers + Zod
- **UI & Motion:** Lucide React, Motion (`reducedMotion="user"`), Vaul bottom sheets
- **AI:** Google Gemini REST API (`gemini-2.5-flash` default) called server-side only

---

## Design Tokens

| Token | Value |
|---|---|
| Background | `#050706` |
| Top atmospheric glow | `#101A10` |
| Card background | `#0E1410` |
| Elevated card | `#151F16` |
| Accent | `#B7FF00` |
| Primary text | `#F4F7F2` |
| Secondary text | `#A4AEA5` |
| Primary button text | `#101800` |
| Card border | `rgba(255, 255, 255, 0.09)` |

On desktop viewports, the app is constrained to a centered `430px`-wide mobile canvas. On mobile, it occupies the full dynamic viewport (`min-h-dvh`) with safe-area padding (`viewport-fit=cover`).

---

## Project Structure

```text
├── public/images/              # Editorial dark-lit fitness photography
├── supabase/migrations/
│   └── 0001_initial_schema.sql # Tables, constraints, RLS policies, RPCs, Realtime
├── src/
│   ├── app/
│   │   ├── api/
│   │   │   ├── health/route.ts       # Reports Supabase/Gemini config status (no secrets)
│   │   │   ├── comeback/route.ts     # Server-side Gemini + safety guardrails + fallback
│   │   │   ├── squads/join/route.ts  # Token-authenticated RPC join handler
│   │   │   └── activities/route.ts   # Token-authenticated activity insert handler
│   │   ├── workout/page.tsx          # Timer, manual log, check-in & completion flow
│   │   ├── squad/page.tsx            # Private squad, invite code/link, reactions
│   │   ├── progress/page.tsx         # Weekly ring, stats, chart, activity history
│   │   ├── page.tsx                  # Today screen
│   │   ├── layout.tsx                # Manrope font + ShowUpProvider
│   │   └── globals.css               # Design tokens & utility styles
│   ├── components/                   # AppShell, BottomNav, Sheet, Provider, etc.
│   └── lib/                          # types, schemas, utils, demo-data, ai-comeback, supabase
├── .env.example
└── AI-NOTES.md
```

---

## Local Setup

### 1. Install and run (Demo Mode works out of the box)

```bash
npm install
npm run dev
```

Open [http://localhost:3000](http://localhost:3000). Without environment variables, ShowUp runs in **Demo Mode** — clearly labeled in the header and isolated in `localStorage` under `showup_demo_v1_state` with fictional sample squadmates (`Maya`, `Arjun`, `Zoe`).

### 2. Optional: Enable Live Mode (Supabase + Real-time Squads)

1. Create a Supabase project.
2. In **Authentication → Providers / Sign In**, enable **Anonymous Sign-Ins**.
3. Run the SQL migration file [supabase/migrations/0001_initial_schema.sql](supabase/migrations/0001_initial_schema.sql) in the Supabase SQL Editor.
   - Creates `profiles`, `fitness_preferences`, `weekly_goals`, `squads`, `squad_memberships`, `activity_logs`, and `activity_reactions`.
   - Applies strict Row-Level Security so users only read their own data and shared squadmates' check-ins.
   - Exposes `create_squad_with_member` and `join_squad_by_code` RPC functions (`SECURITY DEFINER`, fixed `search_path = public`) so invite codes work without exposing the full `squads` table.
   - Enables Supabase Realtime on `activity_logs`, `activity_reactions`, and `squad_memberships`.
4. Copy `.env.example` to `.env.local` and fill in:
   - `NEXT_PUBLIC_SUPABASE_URL`
   - `NEXT_PUBLIC_SUPABASE_ANON_KEY`

### 3. Optional: Enable Live Gemini AI Comeback Companion

Add your server-side key to `.env.local`:

```env
GEMINI_API_KEY=your-gemini-api-key
GEMINI_MODEL=gemini-2.5-flash
```

Never prefix `GEMINI_API_KEY` with `NEXT_PUBLIC_`. All Gemini calls happen exclusively inside `src/app/api/comeback/route.ts`.

### 4. Verification commands

```bash
npm run typecheck
npm run lint
npm run build
```

---

## Testing Live Two-Session Squad Sharing

When Supabase is configured:

1. Open the app in Browser Window A (e.g., normal Chrome window). Complete onboarding (name: e.g. `Alex`).
2. Go to **Squad → Create a squad**. Copy the 6-character invite code or invite link (`/squad?join=CODE`).
3. Open Browser Window B (e.g., Incognito/private window — gets a fresh anonymous Supabase session). Complete onboarding (name: e.g. `Sam`).
4. Paste the invite link or enter the code under **Squad → Join with invite code**.
5. Log and share a quick workout from Window A and verify it appears in Window B via Realtime, then send a supportive reaction from Window B and verify it updates in Window A.

---

## Deploying to Vercel

1. Push this repository to GitHub.
2. Import the repository in [Vercel](https://vercel.com/new).
3. Add environment variables (`NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY`, `GEMINI_API_KEY`, optional `GEMINI_MODEL`) in Vercel Project Settings if using Live Mode / Gemini.
4. Deploy. The app is immediately usable in any browser without installation or mandatory login.

---

## Credits & Attribution

- Clean editorial dark UI built around the Round 2 design tokens.
- Icons by [Lucide](https://lucide.dev/).
- Bottom sheet primitive by [Vaul](https://vaul.emilkowal.ski/).
- Animations by [Motion](https://motion.dev/).
- Font: [Manrope](https://fonts.google.com/specimen/Manrope).
