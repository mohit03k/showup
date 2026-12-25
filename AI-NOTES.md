# AI Notes — ShowUp V1

This document transparently records the AI tools used to build ShowUp V1, the core prompts provided, key engineering guardrails, and my own manual testing and product decisions.

---

## 1. AI Tools Used

- **Coding & Architecture Agent:** Antigravity CLI (running Gemini Helium (High)) — used to scaffold the Next.js App Router project, write TypeScript/React components, design the Supabase SQL migration + RLS policies, implement the Gemini comeback route handler + rule-based fallback, and draft documentation.
- **Image Generation Subagent:** `image-generator` (Nano Banana) — generated three dark-toned editorial photographs under `public/images/` (`hero-movement.jpg`, `squad-walk.jpg`, `recap-blue-nature.jpg`).

---

## 2. Key Prompts Used

### Primary Build Prompt (Summary)
- Role: Senior full-stack engineer, product designer, and mobile UX specialist.
- Product: **ShowUp** — mobile-first social fitness companion for beginners & Gen Z with philosophy *"No pressure, just progress."* and theme *"Every rep moves you forward."*
- Stack: Next.js App Router, TypeScript strict, Tailwind CSS, Supabase (PostgreSQL, anonymous auth, Realtime), Next.js Route Handlers, Zod, Lucide React, Motion, Vaul, Gemini API, Manrope.
- Design system: Combine clean editorial principles (tight typography, clear hierarchy, frosted-glass nav, subtle borders, minimal clutter) with the assessment tokens (`#050706`, `#101A10`, `#0E1410`, `#151F16`, `#B7FF00`, `#F4F7F2`, `#A4AEA5`, `#101800`, white 9% border).

### Image Generation Prompts
1. **Hero Movement (`hero-movement.jpg`):** 16:9 photorealistic editorial photo of a young adult tying running shoes on a matte dark exercise mat in a dimly lit modern apartment studio at dusk, warm subtle rim lighting, deep forest-charcoal shadows (`#050706`–`#0E1410`), calm beginner-friendly mood, no text/logos.
2. **Squad Walk (`squad-walk.jpg`):** 16:9 photorealistic editorial photo of two young friends walking together on an urban park path at twilight, rear three-quarter angle, soft streetlamp lighting, deep dark shadows matching the app palette, supportive atmosphere, no text/logos.
3. **Recap Background (`recap-blue-nature.jpg`):** 3:4 vertical soft-focus blue-hour twilight photograph of misty pine trees and a calm lake with subtle optical bokeh and fine film grain fading into an uncluttered deep midnight slate-blue sky for clean centered typography.

---

## 3. Notable Engineering & Safety Guardrails Implemented

- **Honest AI fallback:** `POST /api/comeback` returns `source: "gemini"` only when a live Gemini response passes Zod schema validation and safety filtering. Otherwise it explicitly returns `source: "fallback"` with a visible `Rule-based Fallback` badge and notice.
- **Safety filtering:** Regex guardrail blocks medical/injury claims, calorie/diet/fasting advice, and guilt/shaming language; duration is strictly clamped to 5–25 minutes and never exceeds the user's stated available time.
- **Demo data isolation:** Fictional sample data lives exclusively in `localStorage` (`showup_demo_v1_state`) and is clearly labeled `Demo` in the UI. Live Supabase data never mixes with sample data.
- **Privacy & RLS:** `squads` cannot be enumerated globally; joining requires an invite code passed through the `join_squad_by_code` RPC (`SECURITY DEFINER`, fixed `search_path = public`).

---

## 4. My Own Modifications, Verification & Decisions

### What I reviewed or changed myself
- [x] Tested the UI and iterated on layout/color choices (frosted-glass cards, blue-hour recap card, Coffee / Tea Fund naming, Squad `Info` button, SVG favicon).
- [x] Applied `supabase/migrations/0001_initial_schema.sql` to my Supabase project, added the required `authenticated` table `GRANT`s, replaced `gen_random_bytes` with built-in `gen_random_uuid()` in `create_squad_with_member`, and deployed with live Supabase + Gemini env vars on Vercel.

### Manual testing performed
- [x] Checked desktop layout and mobile responsive viewport (~400px width) in the browser.
- [x] Verified `/api/health` returns `supabaseConfigured: true` and `geminiConfigured: true`, live Gemini AI comeback responses work, and joining a squad + reacting to check-ins work in Live Supabase Mode. *(Also verify posting a shared workout from Window A to Window B before final submission if not yet checked.)*

### Product decisions & next improvements
- **Why I kept V1 small:**
  I focused on one core loop — start a small session → check in → share with a small squad → see progress without guilt — instead of adding heavy features like calorie tracking, camera pose detection, payments, or a large exercise library. Beginners often quit because fitness apps feel overwhelming, so keeping V1 simple made it easier to build properly, test end-to-end, and make every button actually work.
- **What I would build next:**
  - Sync `Join Me` pings and the opt-in Coffee / Tea Fund pact across squad members via Supabase Realtime.
  - Add gentle opt-in reminders (like a 7 PM nudge to do a 5-minute save) without streak-reset guilt.
  - Add short guided prompts during the live timer so complete beginners always know what to do.
- **Open questions or known limitations:**
  - Coffee / Tea Fund pact is honor-system only (no real payments/UPI) and stored locally on the device.
  - `Join Me` pings are stored locally in V1 instead of syncing across squad members via Supabase.
  - Live AI requires a server-side `GEMINI_API_KEY`; without it, the app clearly labels responses as a `Rule-based Fallback`.
