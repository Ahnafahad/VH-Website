# LMS redesign: handoff (read this first; ~2 min)

Session 2026-12-12 → 14. Branch **`claude/intelligent-hopper-y64793`** (inner repo `vh-website`, remote `origin`). Everything is committed and pushed. **Not merged to `main`.** Full chat: `SESSION-LOG.md` (archive only; grep it, don't read it whole).

## Status: waiting on the owner
1. **Merge to `main`?** Last question asked; no answer yet. Before merging: `git fetch origin main && git merge origin/main` on the branch, then run tsc + `npx vitest run src/components` + `next build`, and update the outer repo's `.claude/index/STATE.md` / `SESSIONS.md` (the outer repo was not in the cloud container, so the index was NOT updated).
2. **Keep instructors blocked** from Word Bank, Leaderboard (reset), Avatars, Errors and Announcements? This was changed in J5 (a security fix) and is unconfirmed by the owner.
3. **Real login test** of both sides has not been done; everything was verified with fixtures.

## Decisions made (owner-approved unless marked)
- Scope: student `/dashboard` + admin `/admin`. Process: plan → review → build, `/supervisor` routing (Sonnet for builds, head verifies).
- Student masthead: **time-of-day wire hills** (owner loved the "grid" H2). Sun by day, moon + stars at night, Dhaka time. Files `src/components/lms/WireHorizon.tsx`, `horizon-palette.ts`. On phones the sun is kept in the top band, clear of the text.
- Student layout **D-S1 "launcher"** (from the usage data: median visit 5 s): Now → jump-to tools → subjects → progress. Nothing removed.
- Admin search: fuzzy (typos + synonyms), pages + records. `AdminJumpPalette.tsx`, `/api/admin/search-index`.
- Admin IA: owner liked the compact menu. Groups **Today (pinned) · Teach · Assess · Students · Insights · System**, low-traffic items under "More (n)". Every old (href, role) pair is kept; `admin-reachability.test.ts` enforces it.
- IA Process v2 (merged from a second agent's review). Done: steps 1 inventory, 2 ORCA, 4 workflows, 5 candidates, 7 prototype, 8 governance. Steps 3/6 were **simulated from usage data, not real staff** (`ia/simulated-vote.md`). Result: keep menu A and add a **student hub bar** + a **mock stage bar** (built). The real staff kit is in `ia/staff-kit.md`.
- (Mine, unconfirmed) Restored the LexiCore pts/streak line after a polish pass removed it. The rule: never remove a feature.

## Where things are
- Plan + step log: `design-lab/lms/PLAN.md` (the updates at the bottom). Per-step review files: `design-lab/lms/review/` (S5, S7–S11, A1–A6, J1–J4).
- IA: `design-lab/lms/ia/`: `IA-RESEARCH.md`, `inventory.md` (59 admin pages), `orca.md`, `workflows.md`, `candidates.md`, `governance.md` (where new features go), `staff-kit.md`, `simulated-vote.md`, `prototype/index.html`.
- Usage data + insights: `design-lab/lms/usage/` (aggregated only, no personal data).
- Final images: `design-lab/lms/final/student.png`, `admin.png`. Screenshots: `design-lab/lms/shots/`.
- Dev-only previews (404 in production): `/dev/lms-preview?state=empty|normal|heavy|worst&hour=22`, `/dev/admin-preview?role=admin`.

## How to run (cloud container)
```
NEXTAUTH_SECRET=dummysecretdummysecretdummy NEXTAUTH_URL=http://localhost:6960 TURSO_DATABASE_URL=file:<scratch>/dummy.db npx next dev -p 6960
STATES=normal PW_CHROMIUM=/opt/pw-browsers/chromium-1243/chrome-linux64/chrome node design-lab/lms/tools/shots.mjs
```
Run `npm run generate:access-control` once if pages return 500. 17 DB integration tests in `src/lib` fail only against the dummy DB (pre-existing; not touched).

## Known open items
- First shader compile is a ~125–140 ms long task: check on a real low-end phone.
- Admin forms: no handling for an expired session (401); uploads can't be cancelled.
- Subjects don't show latest-sheet links (props carry counts only; would need a query).
- 279 Tailwind arbitrary hex classes remain (need CSS variables); calendar `INK_24` day text is low contrast.
- Page merges from IA §4.3 (Users + Student control, etc.) were deliberately NOT done.
- `/admin/super/students` has no per-student filter, so the hub's Controls link is unfiltered. No per-student essay view exists.

## Token-saving tips for the next session
- Start by reading only this file. Use `git log --oneline origin/main..HEAD` for what changed.
- Don't re-read the design-lab HTML or images; the decisions are above.
- Delegate bulk checks to a Sonnet/Haiku subagent; keep the main context small.
