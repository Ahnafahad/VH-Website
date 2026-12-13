# Step 5 — Two candidate structures (2026-12-13)

Inputs: `inventory.md` (59 pages), `orca.md` (22 objects), `workflows.md` (5 busiest loops), usage in `../usage/INSIGHTS.md`.
Both candidates keep every page and every URL. Child pages (`[id]` detail, marking, live, reports) inherit their parent's place: they are reached from the parent, from search and from the queue.
These two go to the tree test in `staff-kit.md` against today's menu. **Candidate A is what is live on the branch now** (it was the first-pass hypothesis); B is the challenger.

Layers (from IA v2): **G** global nav · **L** local (inside a group, primary) · **T** tucked ("More" / palette) · **C** contextual nav (tab or link on an object page) · **A** action (button, never a nav item) · **S** system config.

---

## Candidate A — job-first (live now)

Sidebar: **Today** (pinned) · **Teach** · **Assess** · **Students** · **Insights** · **System**.
Phone bar: Today · Classes · Assess · Students · Menu.

Why: staff think in the day's jobs ("I'm teaching", "I'm marking"). The busiest loop cluster (class day, 371 transitions) sits in one group; marking (Essays 529 views, Tests 266) in another.

Weakness the tree test must probe: Student is still spread over Progress, Users, Student control, Leaderboard, Avatars (5 pages, 3 searches). Mocks and Tests are still two list entries.

## Candidate B — object-first

Sidebar: **Today** (pinned queue) · **Classes** · **Students** · **Tests** · **Content** · **Insights** · **System**.

| Group | Primary (L) | Tucked (T) | Becomes contextual (C) or action (A) |
|---|---|---|---|
| Today | Queue (instructor/admin), Command Center (super) | Classic overview | Overview numbers below the queue (C) |
| Classes | Classes, Bookings | PrintDesk | Attendance, upload sheet, homework for *this* class = tabs on the class page (C); "New class" (A) |
| Students | Students (one list) | Enrolments, LexiCore claims, Leaderboard, Avatars | One Student object page with tabs: Progress · Account (Users) · Controls (super) · Attempts · Essays · Attendance (C) |
| Tests | Tests & mocks (one list, filter "mock"), Essay marking | Practice & diagnosis, Reading speed test | Mock workspace stage bar Setup → Conduct → Grade → Results → Analysis (C); "Continue grading" (A) |
| Content | Materials, Homework | Word Bank, Feed & announcements | Broadcast = tab of announcements, super only (C) |
| Insights | Statistics | — | LexiCore analytics, Games = tabs (C) |
| System | Settings | Operational, Errors, all super tools grouped: Staff & access · Audit & security · Data tools · Switches & approvals · Finance · Operations | Export / bulk / templates (A) |

Why: ORCA shows Student split over 5 pages and Mock = Test + registrations + essays + results. Object pages remove the "same student looked up in two places" (13) and list↔detail shuttles (loops 1, 3, 4, 5).

Cost: B needs **new pages** (Student object page with tabs, Tests & mocks merged list, Mock workspace). A needs none.

## Decision rule

Run the tree test (staff-kit.md §c) on: today's old menu, A, B (B as a clickable prototype — `prototype/index.html`).
- If A ≥ 80 % overall and every top-5 task ≥ 70 %: keep A, then add object pages as *contextual* layers inside it (Student page tabs, Mock workspace) — no menu change needed.
- If B beats A by ≥ 10 points on the top-5 tasks: move to B in small PRs, old URLs redirect.
- Otherwise: keep A and re-test after the Student object page ships.

## Placement matrix (nav-level destinations)

| Destination | A place / layer | B place / layer |
|---|---|---|
| /admin/today | Today G | Today G |
| /admin (Overview / Classic) | pinned G (admins) | Today T |
| /admin/super (Command Center) | pinned G (super) | Today G (super) |
| /admin/classes | Teach L | Classes L |
| /admin/bookings | Teach L | Classes L |
| /admin/printdesk | Teach L | Classes T |
| /admin/materials | Teach L | Content L |
| /admin/homework | Teach L | Content L |
| /admin/announcements-feed | Teach L | Content T |
| /admin/announcements | Teach L | Content T (tab of Feed) |
| /admin/words | Teach T | Content T |
| /admin/essays | Assess L | Tests L |
| /admin/tests | Assess L | Tests L (merged list) |
| /admin/mocks (+ reports) | Assess L | Tests L (filter) + workspace C |
| /admin/practice (+ sprint, marathon, redline, diagnosis-fbs) | Assess L | Tests T |
| /admin/reading-speed-test | Assess T | Tests T |
| /admin/students | Students L | Students L (object list) |
| /admin/users | Students L | Student page "Account" tab C |
| /admin/registrations | Students L | Students T |
| /admin/lexicore-claims | Students T | Students T |
| /admin/leaderboard | Students T | Students T |
| /admin/avatars | Students T | Students T |
| /admin/analytics | Insights L | Insights L |
| /admin/settings/google | System L | System L |
| /admin/operational | System L | System T |
| /admin/errors | System T (badge on queue) | System T (badge on queue) |
| /admin/super/staff, /permissions | System T | System T "Staff & access" |
| /admin/super/students | System T | Student page "Controls" tab C (super) |
| /admin/super/tests | System T | Tests > test page "Grading" tab C (super) |
| /admin/super/switches, /approvals | System T | System T "Switches & approvals" |
| /admin/super/broadcast | System T | Content > Feed "Broadcast" tab C (super) |
| /admin/super/finance | System L | System T |
| /admin/super/lexicore | System T | Insights > Statistics tab C (super) |
| /admin/super/ops | System T | System T "Operations" |
| /admin/super/integrity, /sql | System T | System T "Data tools" |
| /admin/super/audit, /security | System T | System T "Audit & security" |

All 59 pages: the remaining 23 are child pages, the `/admin/enrolments` alias and the dev pages listed in `inventory.md`; each inherits its parent's row.

## Data corrections carried from step 1

- Staff accounts are **10** (5 instructors, 4 admins, 1 super; 8 active), not 13 as IA-RESEARCH §0 said.
- `/admin/vocab` and `/admin/last-word` appear in usage but have no page: retired routes, not orphans.
- **Role gap (needs owner decision, not changed):** the nav hides Announcements, Avatars, Errors, Leaderboard and Word Bank from instructors, but those pages have no page-level gate, and the Avatars and Errors APIs accept instructors. Hiding a link is not access control.
