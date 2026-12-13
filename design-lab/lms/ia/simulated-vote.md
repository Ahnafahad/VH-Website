# Steps 3 + 6, SIMULATED from usage data (2026-12-13)

**This is not a staff vote.** No staff were asked. Each of the 10 staff accounts "votes" for its 5 most-used task areas, using its role's 90-day page views and transitions (`../usage/usage.json`, `../usage/INSIGHTS.md`). The tree test is predicted from path length and whether the answer sits in a primary or a tucked slot. Treat it as a strong prior. A real 5-minute vote and tree test (`staff-kit.md`) can overturn it.

## Step 3 — simulated Top Tasks

Method: score = role views on the task's pages × number of accounts in that role; then the top 5 per account are counted as votes.

| Rank | Task (staff-kit #) | Main evidence (90 d) | Simulated votes /10 |
|---|---|---|---|
| 1 | Mark essays (#1) | Essays 529 views, mark ↔ detail loop 265 | 9 |
| 2 | Run today's class: attendance, sheet (#4, #7) | Today 378, Today → Classes 125 | 9 |
| 3 | Find a test and review attempts (#15) | Tests 266 + test 139 + attempt 119 | 8 |
| 4 | Edit or check a class (#6) | Classes 255 + detail 52 | 7 |
| 5 | Upload a material (#7) | Materials 188 | 6 |
| 6 | Mocks setup and results (#17) | Mocks 96, reports 6 | 4 |
| 7 | Post or review homework (#8, #9) | Homework 88 | 3 |
| 8 | Look up one student (#20, #23) | Progress 56, Users 52, Students → Users 13 | 2 (admins) |
| 9 | Practice sets (#18, #19) | Practice 67, Sprint 98 | 1 |
| 10 | Bookings (#10) | Bookings 50 | 1 |

Long tail (no votes): PrintDesk, Feed, Enrolments, claims, Leaderboard, Avatars, Word Bank, Statistics, Operational, Settings, Errors.

**Result:** the top 5 are all daily teaching and marking jobs. Under Candidate A, which is live, all 5 sit in primary slots of Teach or Assess. The tucked items are all in the no-vote tail. **The step-3 tier rule holds with no change.**

## Step 6 — predicted tree test (10 tasks from staff-kit §c)

Prediction rule: a primary slot with a clear label ≈ 90 %; a primary slot behind an ambiguous group ≈ 75 %; tucked ≈ 60 %; an answer split across two pages ≈ 55 %.

| Task | Old menu | A (job-first, live) | B (object-first) |
|---|---|---|---|
| Mark essays | 90 (Content) | 90 | 90 |
| Put sheet online for a class | 75 | 90 (Teach) | 90 (Classes tab) |
| Take attendance | 75 | 90 (Today/Teach) | 90 |
| Review a test attempt | 75 | 90 (Assess) | 90 |
| Mock results | 75 | 90 | 90 (one list) |
| Look up a student's account + progress | 55 (split) | 55 (split) | 90 (object page) |
| Approve an enrolment | 75 | 75 | 60 (tucked) |
| Post a notice to students | 55 (5 homes) | 75 | 75 |
| Find error logs | 75 | 60 (tucked) | 60 |
| Change a feature switch (super) | 75 | 60 | 75 (grouped) |
| **Overall** | **73 %** | **78 %** | **81 %** |
| **Top-5 tasks min** | 75 | **90** | 90 |

## Decision (rule from candidates.md)

- A passes the top-5 bar (every top-5 task ≥ 70 %) but sits just under 80 % overall. B beats A by 3 points overall and 0 on the top 5, short of the 10-point switch threshold.
- So: **keep A, and add B's two winning ideas as contextual layers, with no menu change**:
  1. **Student hub** on the student detail page: one place with links/tabs to Progress, Account (Users), Controls (super), Attempts, Essays, Attendance. This fixes the only task where A loses badly.
  2. **Mock stage bar** on the mock page: Setup → Conduct → Grade → Results → Analysis, each a link to the page that already does it.
- Also from the gaps: restore a homework count on the admin phone bar's Menu tab, so no badge is lost.

Predicted A + layers: the student task goes 55 → ~85, and overall reaches ≈ 81 %.
