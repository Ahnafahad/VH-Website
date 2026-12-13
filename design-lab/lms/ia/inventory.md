# Step 1 - Audit: every admin page, tab, action and role

Date: 2026-12-13. Source: code only (working tree, branch `claude/intelligent-hopper-y64793`). Usage: `design-lab/lms/usage/usage.json` section `staff` (90 days, top 40 paths only, 10 staff accounts: 5 instructors, 4 admins, 1 super).

**Page count: 59.** Command used: `cd /home/user/VH-Website && find src/app/admin -name page.tsx | wc -l` (59). The table has one row per file (59 rows, checked by script against the `find` list; none missing, none extra). Note: IA-RESEARCH.md speaks of "44 pages". That number counts nav entries plus 4 folded routes. The code has 59 `page.tsx` files, because it also holds detail/child pages (12 dynamic), one redirect alias, and the 15 super pages.

## How to read the table

- **Nav** = `src/components/admin/admin-nav.ts` as it is now (groups: Pinned, Teach, Assess, Students, Insights, System; "tucked" = folded behind "More"). "not in nav" = no sidebar entry; reachable only through a parent page or a typed URL.
- **Roles** = who can open it. `Nav:` is the role list on the menu entry. `Page:` is the gate in the page, or `layout only`. The layout `src/app/admin/layout.tsx` admits instructor, admin and super_admin, and sends instructors away from pages the super admin hid for them (`/admin/super/permissions`). All `/admin/super/*` pages are gated by `requireSuperAdminPage()` in `src/app/admin/super/layout.tsx`. "Any staff by URL" = nav hides the page from instructors, but the page itself does not block them (see findings).
- **Tabs** = tab or filter state found in the page's component tree. "none" = none found.
- **Main actions** = write calls (POST/PUT/PATCH/DELETE) found in the page's client components, in plain words, with the API route. Read-only pages say so. Extracted by script plus manual reading; labels of actions are my wording (inferred from route and body), routes are from code.
- **90-day views** = `usage.json` staff `pages`. "not in top-40 list" = fewer than 6 views, because the list stops at 6 views.

## Table (59 pages)

| # | Route | Nav label / group | Roles | Tabs inside | Main actions | 90-day views |
|---|---|---|---|---|---|---|
| 1 | `/admin` | Overview (pinned, admins). Super sees "Classic overview" = `/admin?classic=1`. Instructors: not in nav | Nav: admin, super. Page: any staff; super without `?classic` is redirected to `/admin/super` | none (stat cards, at-risk strip, instructor load, data health) | Close out a finished class (PATCH /api/lms/admin/classes/{id}) | 331 (3 users) |
| 2 | `/admin/analytics` | Statistics (Insights) | Nav: all staff. Page: layout only | Overview, Behavior & Flow, LMS, Games, LexiCore, Vocab (Words), Zap, Engagement & Funnel; range 7d/30d/90d/all | LexiCore settings card (inside Games tab): change quiz pass mark / phase cutoff (PATCH /api/vocab/admin/settings); toggle Ultimate Achievements (POST /api/vocab/admin/ultimate-toggle) | 40 |
| 3 | `/admin/announcements` | Announcements (Teach, admins) | Nav: admin, super. Page: layout only (any staff by URL); API requireAdmin | none (audience mode: everyone / segment) | Send announcement/email to an audience (POST /api/admin/announcements) | 13 |
| 4 | `/admin/announcements-feed` | Feed (Teach) | Nav: all staff. Page: layout only | none | Create/edit post (POST/PATCH /api/lms/admin/announcements-feed[/{id}]); pin/unpin (PATCH); delete (DELETE) | 24 |
| 5 | `/admin/avatars` | Avatars (Students, admins, tucked) | Nav: admin, super. Page: layout only (any staff by URL); API requireStaff | Pending / Approved / Rejected | Approve or reject avatar request (PATCH /api/admin/avatar-requests/{id}) | 11 |
| 6 | `/admin/bookings` | Bookings (Teach, badge: bookings) | Nav: all staff. Page: staff gate (isStaffRole); super gets extra flag | Needs reply / Waiting on student / Upcoming / History | Resolve a booking request / send times to student (POST /api/lms/admin/booking/requests/{id}/resolve) | 50 |
| 7 | `/admin/classes` | Classes (Teach) | Nav: all staff. Page: layout only | Sessions / Schedules | Create/edit class (POST/PATCH /api/lms/admin/classes[/{id}]); delete class (DELETE); create/edit schedule (POST/PATCH /api/lms/admin/schedules[/{id}]); delete schedule (DELETE); generate classes from schedule (POST /api/lms/admin/classes/generate) | 255 |
| 8 | `/admin/classes/[id]` | not in nav (child of Classes) | Page: layout only (any staff) | none (sections: info, attendance, test, homework, materials, recordings, Q&A) | Attach/remove class material (POST/DELETE /api/lms/admin/classes/{id}/materials); create material (POST /api/lms/admin/materials, /materials/upload); retry recording bot (POST .../retry-bot); grant/revoke recording access (POST /api/lms/admin/recordings/{id}/grant, DELETE /api/lms/admin/grants/{id}); answer/delete student question (POST /api/lms/questions/{id}/answer, DELETE /api/lms/questions/{id}); attendance (roster API) | 52 (2 users) |
| 9 | `/admin/diagnosis-fbs` | Practice & diagnosis (Assess) via `also`; no own label | Nav: all staff. Page: staff gate (admin/super/instructor) | none (sortable table) | none found (read-only stats, attempts, leads) | 10 |
| 10 | `/admin/enrolments` | not in nav (alias) | Alias: redirects to `/admin/registrations` | none | none (redirect only) | not in top-40 list |
| 11 | `/admin/errors` | Errors (System, admins, tucked, badge: errors) | Nav: admin, super. Page: layout only (any staff by URL); API isStaffRole | none | Clear error log (DELETE /api/admin/errors) | 18 |
| 12 | `/admin/essays` | Essay marking (Assess, badge: essays) | Nav: all staff. Page: layout only | none (series cards; link to analytics, mock, scripts) | Create/edit series (POST/PATCH /api/admin/essays/series[/{id}] via SeriesEditor); duplicate series (POST .../duplicate); delete series (DELETE) | 139 |
| 13 | `/admin/essays/[id]` | not in nav (series page; [id] = series id, inferred from /series/{id} calls) | Page: layout only. Assign graders: admin only (`viewer.isAdmin`) | Filter chips: All / Submitted / Graded / Rejected / Mine | Assign graders (POST /api/admin/essays/series/{id}/assign); mark script as reference (POST .../scripts/{id}/reference); export marks (GET .../export); bundle download; Start marking (link) | 186 |
| 14 | `/admin/essays/[id]/mark` | not in nav (marking workspace) | Page: layout only | none (script list + workspace) | Lock/unlock script (POST/DELETE .../scripts/{id}/lock); save page marks (PUT /api/admin/essays/pages/{id}); save draft / publish marks (PATCH .../scripts/{id}); reject and ask to resubmit (POST .../reject); mark as reference (POST .../reference); add/delete comment-bank entry (POST/DELETE /api/admin/essays/comment-bank[/{id}]) | 204 (3 users) |
| 15 | `/admin/essays/analytics` | not in nav (linked from Essays page) | Page: layout only | none | none (read-only; GET /api/admin/essays/analytics) | not in top-40 list |
| 16 | `/admin/homework` | Homework (Teach, badge: homework) | Nav: all staff. Page: layout only | To review / Open / Closed | Create/attach material (POST /api/lms/admin/materials[/upload]); review a submission with a comment (POST /api/lms/admin/submissions/{id}); delete assignment (DELETE /api/lms/admin/assignments/{id}) | 88 |
| 17 | `/admin/leaderboard` | Leaderboard (Students, admins, tucked) | Nav: admin, super. Page: layout only (any staff by URL); reset API requireAdmin | none (weekly / all-time / Hall of Fame sections) | Reset leaderboard (POST /api/admin/leaderboard/reset) | 19 |
| 18 | `/admin/lexicore-claims` | LexiCore claims (Students, admins, tucked) | Nav: admin, super. Page: admin gate (isAdminRole, else redirect to /admin) | Check / All | Approve or reject a claim (PATCH /api/admin/lexicore-claims/{id}) | 7 |
| 19 | `/admin/marathon` | Practice & diagnosis (Assess) via `also` | Nav: all staff. Page: layout only | none | Assign chapter to batch (POST /api/admin/marathon/assignments); edit/remove assignment (PATCH/DELETE .../assignments/{id}); edit chapter (PATCH .../chapters/{id}) | 20 |
| 20 | `/admin/marathon/[chapterId]` | not in nav (child of Marathon) | Page: layout only | none | none found (read-only chapter view) | not in top-40 list |
| 21 | `/admin/marathon/[chapterId]/days/[dayNumber]` | not in nav (child of Marathon) | Page: layout only | none | none found (read-only) | not in top-40 list |
| 22 | `/admin/marathon/[chapterId]/days/[dayNumber]/attempts/[attemptId]` | not in nav (child of Marathon) | Page: layout only | none | none found (read-only result screen; link back to Marathon) | not in top-40 list |
| 23 | `/admin/materials` | Materials (Teach) | Nav: all staff. Page: layout only | All / Not attached | Add file or link (POST /api/lms/admin/materials, /upload); edit/re-attach (PATCH /api/lms/admin/materials/{id}); delete (DELETE) | 188 |
| 24 | `/admin/mocks` | Mocks (Assess) | Nav: all staff. Page: layout only (API requireStaff) | none (mock list; registrations panel) | Turn a test into a mock (PATCH /api/admin/mocks/{id}); save mock settings / upload solution PDF (PATCH + solution-upload); publish/unpublish results (PATCH /api/admin/tests/{id}); apply OMR (POST /api/admin/mocks/{id}/omr?apply=1); update mock registration (PATCH /api/admin/mock-registrations/{id}) | 96 |
| 25 | `/admin/mocks/[id]` | not in nav (child of Mocks) | Page: layout only (API requireStaff) | Filter: All / Pending / Incomplete / None | none found (read-only results and leaderboard) | not in top-40 list |
| 26 | `/admin/mocks/reports` | not in nav (linked from related links, admins) | Page: admin gate (isAdminRole, else redirect to /admin/mocks) | none | none found (read-only reports) | 6 (1 user, 104 s median) |
| 27 | `/admin/operational` | Operational (System, admins) | Nav: admin, super. Page: admin gate (isOperationalAdmin) and redirected if super admin set "money hidden" | Instructor Classes / Expenses / Other Income / Extra Classes (+ Expenses view: all / people) | Add/edit/delete income or extra class (POST/PATCH/DELETE /api/lms/admin/operational/{type}[/{id}]); add/edit/delete expense; mark reimbursed (POST .../reimburse); upload receipt; export | 60 |
| 28 | `/admin/practice` | Practice & diagnosis (Assess) | Nav: all staff. Page: layout only | none (hub of 4 tool cards) | none (links to Marathon, Sprint, Redline, Diagnosis FBS) | 67 |
| 29 | `/admin/printdesk` | PrintDesk (Teach) | Nav: all staff. Page: layout only (API requireStaff) | Requested / Printed / Collected / Rejected / Cancelled | Change request status (POST /api/admin/printdesk/status); build print pack (POST /api/admin/printdesk/pack) | 30 |
| 30 | `/admin/reading-speed-test` | Reading speed test (Assess, tucked) | Nav: all staff. Page: layout only | none | Clear results (DELETE /api/admin/reading-speed-test) | not in top-40 list |
| 31 | `/admin/redline` | Practice & diagnosis (Assess) via `also` | Nav: all staff. Page: layout only | none | Turn Redline on or off for students (PATCH /api/admin/redline, `active`) | 18 (20 s median) |
| 32 | `/admin/redline/students/[id]` | not in nav (child of Redline) | Page: layout only | none (dashboard + level path) | none found (read-only) | not in top-40 list |
| 33 | `/admin/registrations` | Enrolments (Students, admins, badge: enrolments). Route kept as /registrations | Nav: admin, super. Page: staff gate (isStaffRole); `canEnrol` = admin only | Filter: All / Pending / Contacted / Enrolled / Cancelled | Mark contacted / cancel (PATCH /api/registrations/{id}); edit notes (PATCH); enrol into a batch (POST /api/registrations/{id}/enrol) | 22 |
| 34 | `/admin/settings/google` | Settings (System) | Nav: all staff. Page: staff gate (else redirect to /admin) | none | Save calendar settings (POST /api/lms/admin/settings); disconnect Google (DELETE /api/lms/admin/google) | 9 |
| 35 | `/admin/sprint` | Practice & diagnosis (Assess) via `also` | Nav: all staff. Page: layout only | none (sets list + Journey admin card) | Edit set / activate-pause (PATCH /api/admin/sprint/sets/{id}); delete set (DELETE); edit Journey (PATCH /api/admin/journey) | 98 |
| 36 | `/admin/sprint/[id]/live` | not in nav (child of Sprint) | Page: layout only | none | Activate or pause the set (PATCH /api/admin/sprint/sets/{id}, status active/draft); copy student link | 63 |
| 37 | `/admin/students` | Progress (Students) | Nav: all staff. Page: staff gate | View: List / Map (batch filter) | none (read-only; at-risk strip; opens student) | 56 |
| 38 | `/admin/students/[id]` | not in nav (child of Progress) | Page: staff gate; 404 if no student | Tests / Attendance / LexiCore / Metrics | none (read-only; WhatsApp link) | 15 (2 users) |
| 39 | `/admin/super` | Command Center (Pinned, super) | Nav: super. Page: requireSuperAdminPage (layout) | none (stat tiles, recent activity, link grid of 14 pages) | none (links only) | 66 (1 user) |
| 40 | `/admin/super/approvals` | Approvals & danger (System, super, tucked) | Super only (requireSuperAdminPage) | none | Preview impact then request delayed destructive action (POST /api/admin/super/data/approvals); execute now / cancel (POST .../approvals/{id}) | not in top-40 list |
| 41 | `/admin/super/audit` | Audit log (System, super, tucked) | Super only | none (filters, diffs) | none (read-only) | not in top-40 list |
| 42 | `/admin/super/broadcast` | Comms (System, super, tucked) | Super only | Compose / History / Deliverability / Reports | Preview audience (POST .../comms/preview); send broadcast (POST .../comms/broadcasts); cancel (PATCH .../broadcasts/{id}); set/clear site banner (PUT/DELETE .../comms/banner); send weekly report (POST .../comms/report) | not in top-40 list |
| 43 | `/admin/super/finance` | Finance (System, super; not tucked) | Super only | Registrations & fees / Revenue / Controls | Record payment or follow-up date (POST .../finance/registrations/{id}); money-visible switch (PUT .../finance/settings); download ledger CSV | not in top-40 list |
| 44 | `/admin/super/integrity` | Data integrity (System, super, tucked) | Super only | Schema drift / Data checks / Export / Access queue | Approve or reject access-queue item (POST .../data/access-queue); export CSV | not in top-40 list |
| 45 | `/admin/super/lexicore` | LexiCore analytics (System, super, tucked) | Super only | none | none (read-only) | 7 (1 user, 27 s) |
| 46 | `/admin/super/ops` | Operations (System, super, tucked) | Super only | Deploys / Storage & cost / Crons / Backups / Secrets | Roll back / promote a deploy (POST .../ops/deploys); save storage limits (PUT .../ops/storage); run cron (POST .../ops/crons); record backup note (POST .../ops/backups); secrets check (POST .../ops/secrets) | not in top-40 list |
| 47 | `/admin/super/permissions` | Permissions (System, super, tucked) | Super only | none (scope: global or one instructor) | Hide pages from instructors (PUT .../security/permissions) | not in top-40 list |
| 48 | `/admin/super/security` | Security (System, super, tucked) | Super only | none | View as a user (POST .../super/impersonate); force sign-out one user or everyone (POST .../security/force-signout) | not in top-40 list |
| 49 | `/admin/super/sql` | SQL console (System, super, tucked) | Super only | none | Run read-only query (POST .../data/sql); copy CSV | not in top-40 list |
| 50 | `/admin/super/staff` | Staff manager (System, super, tucked) | Super only | none | Change role, suspend, set read-only, toggle teaching flag, remove staff (POST .../people/staff/{id}, body `action`); view as (POST .../impersonate) | not in top-40 list |
| 51 | `/admin/super/students` | Student control (System, super, tucked) | Super only | Overrides / Account tools / Points & leaderboard / Batch rollover | Set overrides (POST .../people/students/overrides); account tools (POST .../people/students/account) and merge accounts (POST .../people/students/merge); view as (POST .../impersonate); adjust points (POST .../points); roll batch over (POST .../rollover) | not in top-40 list |
| 52 | `/admin/super/switches` | Feature switches (System, super, tucked) | Super only | none | Flip a feature flag (PUT .../content/flags) | not in top-40 list |
| 53 | `/admin/super/tests` | Tests & grading (System, super, tucked) | Super only | none (attempts + versions per test) | Preview and void an attempt / regrade (POST /api/admin/super/content/tests[/{id}]) | not in top-40 list |
| 54 | `/admin/tests` | Tests & marks (Assess) | Nav: all staff. Page: client guard (`isAdmin` = staff-level); admin-only controls via `isAdmin` prop | Filter: All / Draft / Published / Archived | Add/rename/sort category and move test (PATCH /api/admin/tests/category); edit test (PATCH /api/admin/tests/{id}); delete test (DELETE); edit answer key (PATCH .../answer-key); add/edit/delete window (POST/PATCH/DELETE .../windows); act on a student attempt (POST /api/admin/tests/attempts/{id}, body `action`) | 266 |
| 55 | `/admin/tests/[id]` | not in nav (child of Tests) | Page: staff gate; `isAdmin` prop for admin-only controls | none (panels: windows, answer key, attempts) | Same set as Tests list: edit test, answer key, windows, attempt actions, delete | 139 |
| 56 | `/admin/tests/[id]/attempts/[attemptId]` | not in nav (child of Tests) | Page: staff gate | none | none found (read-only results shell) | 119 (3 users) |
| 57 | `/admin/today` | Today (Pinned) | Nav: all staff. Page: layout only; shows "Your queue" from the role's badges | none (accordion sections: Attendance, Materials, Homework, Wrap-up; Your queue strip) | Mark attendance (PUT /api/lms/admin/classes/{id}/attendance); post to feed (POST /api/lms/admin/announcements-feed); attach/remove/upload class material (POST/DELETE /api/lms/admin/classes/{id}/materials, /materials, /materials/{id}); create homework (POST /api/lms/admin/assignments); mark submission checked (PATCH .../submissions/{id}/check); mark class completed / update class (PATCH /api/lms/admin/classes/{id}); retry recorder (POST .../retry-bot) | 378 |
| 58 | `/admin/users` | Users (Students, admins) | Nav: admin, super. Page: admin gate (else redirect to sign-in) | none (user list, access requests, announcement composer) | Change role (PATCH /api/admin/users/{id}); set products (PATCH); set batch (PATCH); suspend (POST .../suspend); approve access request (POST /api/admin/access-requests/{id}/approve); send announcement (POST /api/admin/announcements) | 52 (2 users) |
| 59 | `/admin/words` | Word Bank (Teach, admins, tucked) | Nav: admin, super. Page: client guard (`isAdmin` = staff-level); API requireAdmin | none (themes / units / words tree) | Add/edit/delete theme (POST/PATCH/DELETE /api/admin/themes); add/edit/delete unit (/units); add/edit/delete word (/words); bulk import words (POST /api/admin/words/import) | 11 |

## Usage paths that have no page in the code

`usage.json` lists `/admin/vocab` (11 views, 2 users) and `/admin/last-word` (7 views, 2 users, 21 s median). Neither has a `page.tsx` under `src/app/admin/`. `src/components/admin/analytics/LexicoreSettingsCard.tsx` says its controls "moved here from the old /admin/vocab page", and `admin-nav.test.ts` asserts neither route is in the nav. So these are old routes (bookmarks or logged paths from before a move), not pages to place. IA-RESEARCH.md section 4.4 treats them as live orphans; that needs correcting. Last Word stats live in Statistics > Games (`GamesPanel.tsx`).

## Duplicate features (same action in more than one place)

| Action | Where it can be done today | Evidence |
|---|---|---|
| Upload or attach a class sheet (material) | Materials; Class detail; Today (Materials section); Homework (attach material to an assignment) | `POST /api/lms/admin/materials` (+ `/upload`) called from `MaterialsClient`, `ClassDetailClient`, `today/MaterialsSection`, `HomeworkClient` |
| Take attendance | Today (Attendance section); Class detail (Attendance section) | `useRoster.ts` PUT `/classes/{id}/attendance`; `classes/AttendanceSection.tsx` |
| Update a class / mark it completed | Overview (close-out prompt); Today (Wrap-up, mark completed); Classes (edit session); Class detail | `PATCH /api/lms/admin/classes/{id}` from `ClassCloseoutPrompt`, `TodayClient`, `WrapUpSection`, `RecorderStrip`, `SessionModal` |
| Create homework | Homework page; Today (Homework section); Class detail (Homework section) | `POST /api/lms/admin/assignments` in `today/HomeworkSection`; `HomeworkClient`; `classes/HomeworkSection` |
| Tell students something | Announcements (admins); Users page composer (admins); Feed (all staff); Today (post to feed); Super > Comms broadcast and banner | `POST /api/admin/announcements` from two pages; `announcements-feed` API from two pages; `comms/broadcasts` |
| "View as" a user | Super > Staff manager; Super > Security; Super > Student control | `POST /api/admin/super/impersonate` from three clients |
| Mark a script as a reference essay | Essay series page; Marking workspace | `POST .../scripts/{id}/reference` in both |
| Publish mock results | Mocks page; Tests (the test PATCH carries `publishResults`) | `MocksAdminClient` PATCH `/api/admin/tests/{id}` |
| Fix or regrade a test | Tests & marks (staff); Super > Tests & grading | `/api/admin/tests/*` vs `/api/admin/super/content/tests` |
| Look up a student | Progress; Users; Super > Student control (own search) | three separate searches (Progress list, Users table, Student control picker) |
| Enrolment / registration follow-up | Enrolments (`/registrations`); Super > Finance "Registrations & fees"; Mocks registrations panel; `/admin/enrolments` alias | `PATCH /api/registrations/{id}` vs `finance/registrations/{id}` |
| LexiCore controls | Statistics > Games (settings card); Statistics > LexiCore; Super > LexiCore analytics; LexiCore claims; Leaderboard reset; Student control > Points | five pages, three roles |
| Errors / operations | Operational (admin money and classes); Super > Operations; Errors | name overlap, different jobs (inferred) |

## Orphans (reachable only from a parent page or by URL)

Detail and child pages (expected, no nav entry): `classes/[id]`, `essays/[id]`, `essays/[id]/mark`, `essays/analytics`, `mocks/[id]`, `mocks/reports` (linked only from the admin "related links" strip and its own report page), `marathon/[chapterId]` and two deeper pages, `redline/students/[id]`, `sprint/[id]/live`, `students/[id]`, `tests/[id]`, `tests/[id]/attempts/[attemptId]`.
True orphan: `/admin/enrolments` (redirect alias, nothing links to it).
Reachable by menu only through a hub: Marathon, Sprint, Redline, Diagnosis FBS (via "Practice & diagnosis" `also` prefixes).
Tucked (folded behind "More"): Word Bank, Reading speed test, LexiCore claims, Leaderboard, Avatars, Errors, 13 of 14 super items (all except Finance).

## Pages with more than 6 distinct write actions

| Page | Distinct write endpoints | Note |
|---|---|---|
| `/admin/classes/[id]` | 9 | material, bot, recording grants, student Q&A on one page |
| `/admin/today` | 9+ | across 4 accordion sections; this is by design (cockpit) |
| `/admin/words` | 9 | themes, units, words, import; 2,348-line single file |
| `/admin/tests` and `/admin/tests/[id]` | 8 each | same panels reused on list and detail |
| `/admin/essays/[id]/mark` | 8 | lock, page save, publish, reject, reference, comment bank |
| `/admin/classes` | 7 | sessions and schedules in one page (2 tabs) |
| `/admin/super/students` | 7+ | 4 tabs: overrides, account/merge/impersonate, points, rollover |

(`/admin/super/broadcast` has 6, `/admin/super/ops` has 5.)

## Findings that affect the IA (from the code)

1. **Nav hides, page does not gate.** Announcements, Avatars, Errors, Leaderboard and Word Bank are `admins` in the nav, but their pages have no page-level gate. Their APIs are: Announcements `requireAdmin`, Leaderboard reset `requireAdmin`, Words `requireAdmin`; but Avatars (`requireStaff`) and Errors (`isStaffRole`) accept instructors. So an instructor can use Avatars and Errors by URL. Decide the intended tier before moving them (inferred from grep of API routes).
2. **Tests page guard is staff-level.** `/admin/tests` and `/admin/words` check `session.user.isAdmin`, which the repo's own notes say is true for instructors too (`roles.ts` header).
3. **Enrolments page lets any staff in** (`isStaffRole`), with `canEnrol` limited to admins.
4. **List-then-detail pairs dominate.** Essays, Tests, Classes and Sprint each need a list page plus a detail or workspace page, and `usage.json` shows staff bouncing between them (see `workflows.md`).
5. **Overview is a 3-user page.** 331 views from 3 users, while the role table shows 2 admin users and 1 super admin as its likely audience (inferred).
