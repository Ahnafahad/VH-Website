# LMS usability + design pass — PLAN (v2, after review round 1)

> **Update 2026-12-13 (usage data, `usage/INSIGHTS.md`):** desktop is 67 % of student and 76 % of staff visits, so desktop is the main frame and phone second. Dashboard designs are now `D/` (D-S1 student launcher, D-A1 staff work queue); they replace layouts L1–L3 in `S/`. Horizon H1 is kept inside D-S1. Done so far: 0.1, 0.2, S1, S2, S3, admin smart search (added on request).

Status: **waiting for client review.** No production code changes until you approve this plan.
Scope: **both sides** of the LMS.
- **Student side:** `/dashboard` and its sub-pages (classes, materials, assignments, book, attendance, progress, subjects, leaderboard). Code: `src/app/dashboard/**`, `src/components/lms/**` (25 files, ~7,400 lines).
- **Admin side:** the LMS pages under `/admin` (today, classes, homework, materials, bookings, mocks, announcements). Code: `src/components/admin/lms/**` (~10,400 lines).
- **Out of scope:** LexiCore (`/vocab`), marketing site, auth and role gates (we do not change who can see what).

Skill sources: `website-design-studio/studio/routing.md` (which skill for which job) and the phase cards. One skill per step. Brand rules win over any skill's own taste.

---

## 1. What I found (evidence for the plan)

### Student side
1. **No design tokens.** The student LMS hard-codes **411 hex colours** in 25 files (`#1A0507`, `#D4B094`, `#FAF5EF`, `#A86E58` …). The admin side has `tokens.ts`; the student side has nothing. Any visual change now means editing 400 places. → *This is the "organise it cleanly" problem.*
2. **The dashboard is a long stack.** `DashboardScreen.tsx` renders up to **11 sections** in one column: mock banner, icon links, product toggle, masthead, subjects, next class + week, stat band, results + homework, leaderboard, class history + tests, games, announcements. There is no "what do I do now" order beyond the masthead digest.
3. **Hidden navigation.** Attendance and Progress are only reachable from two 36 px **icon-only** buttons top-right (`w-9 h-9`, below the 44 px target). 17 such small targets in `components/lms`.
4. **Motion is generic.** Every section uses the same fade-up stagger. Nothing marks a real moment (class live now, homework done, new result).
5. **Three.js is already installed** (`three`, `@react-three/fiber`, `@react-three/drei`) and used by Last Word, so a 3D chunk does not add a new dependency.

### Admin side
6. Tokens exist and are AA-checked (`tokens.ts`), so admin work is **usability, not colour**.
7. **Very large client files:** `ClassesClient` 1,553 lines, `ClassDetailClient` 1,350, `lms-shared` 1,179, `MaterialsClient` 1,135, `HomeworkClient` 1,024. Hard to change safely; likely mixed concerns.
8. Staff do the same few jobs every day (take attendance, post homework, upload material, check bookings). Nobody has counted the clicks for these.

### Limits I must work inside
- I **cannot log in to real data** in this cloud session (no `.env.local`, no Turso). → Step 0 builds a **dev-only fixture preview** so every critique skill can see real screens.
- Mid-range Android + PWA/Capacitor WebView. 60 fps, transform/opacity only, `prefers-reduced-motion` everywhere, 44 px targets, body text ≥ 4.5:1.

---

## 2. The three.js idea (student side only)

**One signature moment, not a 3D website.** The VH brand line is "Beyond the Horizons". The dashboard masthead gets a small live **horizon scene** that shows the student's week:

- A low, wide band (≈ 160–200 px tall on phone) behind the greeting: a dark horizon line with a warm sun/glow.
- **Data drives it:** the sun's height = this week's progress (classes attended + homework done ÷ due). Seven faint markers on the horizon = the 7 days in `WeekStripTile`; a class day glows; today pulses once.
- A class that is **live now** brightens the scene and the "Join" button is the one red element.

Three alternatives go on the contact sheet (Step S4) so you can choose:
- **H1 ⭐ Horizon + sun** (above).
- **H2 Week ridge** — 7 low-poly hills, height = work done that day.
- **H3 Particle field** — points that gather into a line as the week fills.

**Safety rules (non-negotiable):**
- Static SVG/CSS poster paints first (no layout shift, no blank band). The canvas fades in over it.
- `next/dynamic` with `ssr: false`, loaded only after first paint and only when the band is on screen.
- `frameloop="demand"` — renders on change, not 60 times a second forever. DPR capped at 1.5.
- Falls back to the poster when: reduced motion, `navigator.connection.saveData`, ≤ 4 CPU cores, WebGL missing, or tab hidden.
- No meaning lives only in 3D: the same numbers stay as text beside it.
- Budget: canvas chunk ≤ 60 KB gzip on top of the shared three chunk; no long task > 50 ms on a throttled mid-range profile.

---

## 3. The steps

Format: `Step · skill · input · output · done when`. Order = tokens and structure first (so later steps style the right thing), then the 3D moment, then correctness, then judgment. Each stage ends in a **client gate** — I stop and show you screenshots.

### Stage 0 — Setup (both sides)
| # | Skill / tool | Input | Output | Done when |
|---|---|---|---|---|
| 0.1 | `systematic-debugging` (only to get the app to run) | repo, `.env.example` | dev-only route `src/app/dev/lms-preview` that renders `DashboardScreen` and the admin LMS clients with **fixture data** (empty, normal, heavy). Gated to `NODE_ENV==='development'`, 404 in prod, like `/dev-login`. | `npm run dev` + screenshots at 390 / 768 / 1440 of all 3 fixture states |
| 0.2 | `happy-path-audit` | student: open next class, submit homework, open material, book a slot. Admin: take attendance, post homework, upload material | `design-lab/lms/audit/happy-path.md` — clicks, fields, screens per task | every task has a counted baseline |

### Stage S — Student side
| # | Skill | Input | Output | Done when |
|---|---|---|---|---|
| S1 | `better-colors` | the 411 hex values | `src/components/lms/tokens.ts` — named semantic tokens (surface, ink, muted, accent, gold, ok, warn), contrast table | every token pair used for text is ≥ 4.5:1 (body) / 3:1 (large, UI) |
| S2 | *(mechanical refactor, no skill)* | 25 files | hex values replaced with tokens; **no visual change** | grep shows 0 raw hex in `components/lms`; before/after screenshots pixel-match |
| S3 | `critique-information-density` | dashboard fixtures | ranked findings: what to cut, merge, move | findings file in `design-lab/lms/critique/` |
| S4 | `impeccable` (`distill` mode) → **contact sheet** | S3 findings | `design-lab/lms/S/index.html`: 3 dashboard layouts (**L1** "Now / Progress / Explore" zones ⭐, **L2** two-column cockpit, **L3** tabbed) + 3 horizon scenes (**H1–H3**) + a proper sub-nav for Attendance/Progress (**N1** labelled tabs ⭐, **N2** bottom bar on phone) | 390 + 1440 screenshots in chat → **GATE S-A: you pick IDs** |
| S5 | `responsive-design` | picked layout | rebuilt `DashboardScreen` — phone is its own composition, not a squeezed desktop | 390 / 768 / 1440 screenshots, no horizontal scroll |
| S6 | `threejs` | picked H-scene | `src/components/lms/horizon/` (Scene, Poster, useCanLoad3D) inside `MomentumMasthead` | all fallbacks in §2 verified; reduced-motion shows poster |
| S7 | `animation-performance` | S6 on throttled Chromium (4× CPU) | perf note: chunk size, long tasks, fps | inside the §2 budget, or S6 is cut back |
| S8 | `choreograph` | dashboard entrance | replace the one-size stagger: masthead + next class first, rest settle quietly; live-class and homework-done get the only extra motion | ≤ 400 ms total entrance; reduced-motion = no movement |
| S9 | `better-accessibility` | all student screens | fixes: 44 px targets, labels, focus order, live-class announcement | 0 targets < 44 px; keyboard path through dashboard works |
| S10 | `unhappy-paths` | booking, homework submit, material viewer | empty / loading / error / offline states written and wired | each flow has all four states in the fixture preview |
| S11 | `break-ui` | long names, 0 classes, 40 homework, no results, 3 products | fixes for overflow and wrap | worst-case fixture has no clipping |
| — | **GATE S-B** | | screenshots + Vercel preview + phone checklist | **you approve the student side** |

### Stage A — Admin side
| # | Skill | Input | Output | Done when |
|---|---|---|---|---|
| A1 | `critique-affordance` | Today, Classes, Homework, Materials fixtures | ranked findings: what looks clickable, state visibility | findings file |
| A2 | `better-layout` ("fix all flags") | same screens | spacing, alignment, toolbar and table fixes using existing `tokens.ts` and `kit/` | before/after screenshots |
| A3 | `flow-test` | the 3 daily staff tasks from 0.2 | Playwright tests with a click budget that **fail** if a task gets longer | tests pass; budgets ≤ baseline − 1 click where possible |
| A4 | *(mechanical split, no skill)* | `ClassesClient`, `ClassDetailClient` | split into sub-components under `admin/lms/classes/`; **no behaviour change** | `tsc` + existing tests + flow-tests green |
| A5 | `unhappy-paths` | attendance save, homework post, material upload | clear failure + retry states | each failure shown in fixture |
| A6 | `better-accessibility` | admin LMS | keyboard + focus + labels for tables, drawers, toggles | keyboard-only path for the 3 tasks |
| — | **GATE A** | | screenshots + preview + checklist | **you approve the admin side** |

### Stage J — Judge (both sides)
| # | Skill | Input | Output | Done when |
|---|---|---|---|---|
| J1 | `critique-visual-hierarchy` | final screens | findings | fixed or listed as known |
| J2 | `audit-ai-design-slop` | final screens | findings | no "generated dashboard" tells left |
| J3 | `better-writing` | all LMS microcopy (empty states, buttons, errors) | rewritten copy | informal, specific, no AI cadence |
| J4 | `better-interface` | everything | one ranked report | top issues fixed (max 3 fix rounds) |
| J5 | `code-reviewer` agent (+ `security-reviewer` only if a route/gate file changed) | full diff | review notes | no open findings |
| J6 | `verification-before-completion` | build, lint, tsc, tests | proof | all green → push branch, update index |

---

## 4. Skills I am leaving out, and why
- `scroll-craft`, `gsap*`, `build-threejs-scroll-worlds`, `horizontal-scroll-scenes`, `cinematic-*`: marketing-page tools. An LMS is a daily-use app; scroll-jacking hurts it. `threejs` covers the one 3D moment.
- `landing-page-design`, `ai-search-optimization`: the LMS is behind sign-in.
- `supervisor`, `ai-department-head`: the studio file says to load them, but `supervisor` is marked "use only when the user asks for it by name". I will not load it unless you say so.
- `recreate`, image models: no reference copying, no generated images needed.
- `dark-mode-design`: student side is already dark, admin is light by design; not changing themes.

## 5. Risks
- **3D on cheap phones** → poster-first + capability check + budget step S7. If S7 fails, H1 ships as the static poster only.
- **Token refactor (S2) changes a colour by accident** → pixel-diff before/after screenshots.
- **Admin file split (A4) breaks a flow** → A3 flow-tests are written *before* A4.
- **Fixture preview ≠ real data** → final check on the Vercel preview with your real account (you do this; I give the checklist).

---

## 6. Review round 1 — what I changed from v1
- v1 put the 3D scene first. **Moved it after tokens + layout** (S1–S5): building 3D on a layout you might reject wastes work.
- v1 had no way to see screens. **Added Step 0.1** (fixture preview) — every critique skill needs rendered screens.
- v1 split admin files before testing. **Swapped A3/A4** so flow-tests guard the split.
- v1 used `critique-color` on the admin side. **Removed**: admin tokens are already AA-checked; usability is the real gap.
- v1 had 3D always on. **Added poster-first + fallbacks + a perf gate (S7)** for PWA/Android.
- v1 loaded `supervisor` automatically. **Removed**: that skill says user-request only.

## Update 2026-12-13 (overnight run)
- Applied: admin nav regrouped (Today pinned · Teach · Assess · Students · Insights · System, low-traffic items under "More"), "Your queue" on /admin/today, reachability test (every admin page reachable; Reading speed test given an entry).
- Applied: student masthead time-of-day wire hills (`WireHorizon.tsx`, `horizon-palette.ts`), D-S1 order (Now → jump to → subjects → progress), labelled Attendance/Progress, contrast fix, 1-click recordings.
- Not done (need data or staff input): page merges from IA §4.3, subject latest-sheet links (props carry counts only), card sort/tree test.

## Update 2026-12-13 (full plan run)
- Ran with skills: S5, S7–S11, A1–A6, J1–J6 (review files in `design-lab/lms/review/`). IA Process v2 steps 1, 2, 4, 5, 7, 8 in `design-lab/lms/ia/`; steps 3 and 6 need staff (kit: `ia/staff-kit.md`).
- J5 security: tightened pre-existing loose gates (Word Bank, leaderboard reset, avatar requests, error logs APIs → isAdminRole; admin-only layouts on announcements/avatars/errors/leaderboard/words).
- Known/open: first shader compile is a ~125–140 ms long task (needs real-device check); 401 session-expiry handling in admin forms; homework badge no longer on the admin phone bar (still in Menu); 17 DB integration tests fail only against the local dummy DB.
