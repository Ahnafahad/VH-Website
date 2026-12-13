# Step 4 - Workflows: the 5 busiest staff sequences, and a sit-along script

Date: 2026-12-13. Source: `design-lab/lms/usage/usage.json`, section `staff`, key `afterAdminHome` (40 page-to-page transitions, 90 days, 10 staff accounts) and `pages`. Counts are transitions (one click from one page to the next page, measured in the browser). The list holds only the top 40; any transition with fewer than 13 is not shown. Job, friction and "what it would save" are my reading (*inferred*) until the sit-alongs confirm them.

How I ranked: by the core transition count of one loop or fan-out (the first number). The wider cluster count is shown beside it; by that measure class day (371) and essays (362) are level.

| Rank | Sequence | Transitions in the data |
|---|---|---|
| 1 | Essay marking loop | 265 core, 362 with the list pages |
| 2 | Overview used as a launcher | 183 (196 with Users) |
| 3 | Class day: Today to Classes (to Materials to Homework) | 125 core, 371 with the full cluster |
| 4 | Tests to one test | 105 core, 132 with the way back |
| 5 | Sprint list and live page | 100, 125 with Practice hub |

---

## 1. Essay marking loop (265 core transitions)

```
/admin/essays/[id] (series)  --124-->  /admin/essays/[id]/mark
/admin/essays/[id]/mark      --141-->  /admin/essays/[id] (series)
/admin/essays (list)         --44-->   /admin/essays/[id]/mark
/admin/essays/[id]           --27-->   /admin/essays (list)
/admin/essays (list)         --26-->   /admin/essays/[id]
```

- **Counts:** mark to series 141, series to mark 124 (together 265). With the list pages: +44 +27 +26 = 362. Views: mark 204 (21 s median, 3 users), series 186 (12 s, 4 users), list 139 (6 s, 7 users).
- **Job behind it (inferred):** "Mark this batch of scripts": open a series, pick a script, mark, go back to see who is left, pick the next one.
- **Hops:** every script costs 2 page changes (series to mark, mark back to series) = about 130 round trips in 90 days from 3 people. The list page adds a third hop for people who start there.
- **What the code already does:** the marking page has "Next ungraded" (button and key N) and a back-to-series button (`MarkingWorkspace.tsx`). "Next ungraded" has been there since 2026-11-19 (git), which is inside the 90 days. So the bounce is not only a missing "next". Possible reasons to test (*inferred*): they want a specific script (not the next ungraded), need the status list, use the "Mine" filter, assign graders, or export marks; or they do not know the button exists.
- **What an object page or workspace would save:** a script rail inside the marking screen (status, filter by Mine/Submitted, jump to any script) removes the return trip. Target from IA-RESEARCH: mark-detail bounce falls by half or more. Do not promise it before the sit-along answers why people go back.
- **Question for the sit-along:** "Why do you go back to the series page after each script?"

## 2. Overview used as a launcher (183 transitions)

```
/admin --57--> /admin/super
/admin --56--> /admin/today
/admin --42--> /admin/tests
/admin --28--> /admin/operational
/admin --13--> /admin/users
(/admin --16--> /admin: reloads)
(/admin/today --16--> /admin: going back)
```

- **Counts:** 57 + 56 + 42 + 28 = 183; with Users 196. Overview has 331 views from 3 users, 4 s median. `byRole`: admin 2 users, 1,316 views; super 1 user, 801 views.
- **Job behind it (inferred):** "Start the day": admins land on Overview, glance, and leave for the page they need. 4 seconds on the page says nobody reads it; it is a doorway.
- **Hops:** 1 wasted hop per session start. `/admin` to Command Center (57) is super admin using the Classic overview as a way back to the Command Center (inferred: super lands on `/admin/super`, `?classic=1` is only reached by choice).
- **What would save it:** a role home that already holds the queue (essays, homework, enrolments, bookings, errors counts; today's classes) so the first click is the work itself. The "Your queue" strip already exists on Today (`TodayQueue.tsx`); making Today the single landing for admins removes this hop for the 3 users.
- **Question:** "What do you look for when you open Overview? What do you do next?"

## 3. Class day: Today to Classes, then Materials and Homework (125 core)

```
/admin/today     --125--> /admin/classes
/admin/classes   --39-->  /admin/today
/admin/classes   --35-->  /admin/classes/[id]
/admin/classes   --53-->  /admin/materials
/admin/materials --29-->  /admin/homework
/admin/materials --22-->  /admin/classes
/admin/today     --35-->  /admin/materials
/admin/homework  --16-->  /admin/materials
/admin/classes/[id] --17--> /admin/classes
```

- **Counts:** Today to Classes 125; whole cluster = 125 + 39 + 35 + 53 + 29 + 22 + 35 + 16 + 17 = 371 transitions, the same size as the whole essay cluster (362). Views: Today 378, Classes 255, Materials 188, Homework 88, Class detail 52. Features: `class_updated` 64, `material_uploaded` 53.
- **Job behind it (inferred):** "Get this class ready and run it": see today's class, upload the sheet, set homework, mark attendance, mark it done.
- **Hops:** Today to Classes to Materials to Homework = 3 hops to put a sheet and homework on one class. Material upload exists on 4 pages (Materials, Class detail, Today, Homework), attendance on 2, homework creation on 3, class update on 4 (see `inventory.md`). People still leave Today for Classes 125 times, so the inline actions on Today are not enough for what they need, or are not found.
- **What a Class workspace would save:** one Class page with stages (Before: sheet and homework; During: attendance and live; After: recording, wrap-up) removes the Today to Classes to Materials to Homework chain. Class detail already exists (52 views, 2 users); the data says Today does not link to it as the place to work (Today to Classes list 125, Today to a class page: not in top 40).
- **Question:** "Show me how you get a class ready. What do you open first? What is missing on Today that sends you to Classes?"

## 4. Tests to one test (105 core)

```
/admin/tests      --105--> /admin/tests/[id]
/admin/tests/[id] --27-->  /admin/tests
(/admin --42--> /admin/tests ; /admin/today --35--> /admin/tests ; /admin/materials --20--> ; /admin/homework --18--> ; /admin/classes --13--> )
(/admin/mocks <--13--> /admin/tests)
```

- **Counts:** list to test 105, back 27. Views: Tests 266, test 139, attempt 119 (10 s, 3 users). Tests is reached from five other pages (42 + 35 + 20 + 18 + 13 = 128 entries) and shuttles with Mocks 13 each way (26).
- **Job behind it (inferred):** "Check how a test went": open Tests, pick a test, read marks, open an attempt. For mock days: publish results.
- **Hops:** 2 to reach a test (page, pick, open); 3 to reach an attempt. Tests and Mocks hold the same object (mock = test with a flag) in two lists, which explains the 26 back-and-forth transitions.
- **What an object page would save:** a Test page with a stage bar (Setup, Window, Grading, Results), counts (submitted, graded, left), and "Continue grading" in one place. Mock tests become a filter or badge of Test, not a second list. Saves the Mocks to Tests shuttle (26) and the list step for people who arrive from Today or Classes (link straight to the test).
- **Question:** "When you open Tests, what are you trying to find? Do you know whether a test is a mock before you open it?"

## 5. Sprint list and live page (100 core)

```
/admin/sprint         --56--> /admin/sprint/[id]/live
/admin/sprint/[id]/live --44--> /admin/sprint
/admin/practice       --25--> /admin/sprint
```

- **Counts:** 56 + 44 = 100; with Practice hub 125. Views: Sprint 98 (5 users, 6 s), live 63 (5 users, 10 s), Practice hub 67 (2 s median).
- **Job behind it (inferred):** "Run a sprint in class": open the set list, go live, return to the list to start another or fix a set. FBS class use.
- **Hops:** hub to list to live = 2 hops, 3 if starting from the menu (Practice & diagnosis is one menu entry; Sprint is a card on a hub page). The Practice hub is a 2 s doorway page with four cards; staff cross it 25 times just to reach Sprint.
- **What would save it:** Sprint as a tab on Practice (IA-RESEARCH 4.3) so the menu click lands on the set list directly (-1 hop); "Go live" and "back to list" on one page as a drawer (-1 hop per set).
- **Question:** "Walk me through running a sprint. What do you need on screen while it is live?"

---

## Read across the five

| Pattern | Seen in | Fix type |
|---|---|---|
| Staff shuttle between a list and its detail | 1, 3, 4, 5 | Workspace or object page with its own list rail |
| A doorway page that nobody reads (2 to 4 s) | 2 (Overview), 5 (Practice hub), Classes in 3 | Land on the work |
| The same action lives on several pages | 3 (material, attendance, homework, class update) | One home plus inline shortcuts |
| One object in two lists | 4 (Tests and Mocks) | One object, a filter |

Not in the top five, but near: Materials to Homework 29 (inside 3), Mocks to Essays 21 and Today to Mocks 21, Super to Tests 13, Students to Users 13 (the same student looked up in two places).

---

# Sit-along script (20 minutes each)

Three sessions: one instructor, one admin, one super admin. Screen share on their own account; no prepared data. You watch, you do not guide. Record screen and audio if they agree. Do not name anyone in notes; use "Instructor 1", "Admin 1", "Super 1".

## Setup (all three, 2 minutes)

Say: "I am not testing you. I am testing the menu. Do your normal work. Say out loud what you are looking for. If you get stuck, say so. I will not help unless you ask."

Ask them to open the LMS admin as they would on a normal day. Note which page they open first.

## The 3 questions

**Q1. Show me what you did the last time you worked on [their top job]. Do it again now, from the start.** (10 minutes)
- Instructor: "Mark a batch of essays", "Get a class ready", or the job they name first. Ask for the one that feels slowest.
- Admin: "Check what needs a decision today", and "approve an enrolment or look up a student".
- Super admin: "Check that all is fine", then "do the thing you did last on the super pages".
- Watch for: page changes, searches, "where is..." sentences, use of the palette or the More fold, and the moment they go back. Count hops.

**Q2. When you go back to the previous page (or leave for another page), what did you need there?** (5 minutes)
- Use their real moments. For the instructor, ask about the essay series page or the Classes list. For the admin, about Overview. For the super admin, about Command Center and Classic overview.
- Probe: "What was missing on the page you left?" and "What would you have wanted to see without leaving?"

**Q3. What is one thing you wish was one click, and one thing in the menu you never use?** (3 minutes)
- Ask them to point at the menu. Note names they do not recognise (Practice & diagnosis, Word Bank, Feed vs Announcements, Comms, Operational vs Operations).

Last 2 minutes: thank, ask if you may send them the Top Tasks form.

## Per-role extras (use only if time is left)

| Role | Extra thing to watch |
|---|---|
| Instructor | Essay marking: do they use "Next ungraded" or the N key? Why do they go back to the series page? Class day: do they use the inline actions on Today or leave for Classes? |
| Admin | Do they open Overview on purpose? Where do they handle enrolments, bookings, errors? Do they know which pages instructors can see? |
| Super admin | How do they get back to Command Center? Which of the 14 super items do they use weekly? Do they use "view as" and from which page? |

## What to write down (one line each)

1. Job name, in their words. 2. Pages opened, in order. 3. Hops. 4. Words they used for pages that differ from the menu labels. 5. Any action they did on a page you did not expect (for example, upload a sheet from Homework). 6. One quote.

## What this feeds

- The "why" behind sequences 1 to 5 above.
- Words for the card sort (`staff-kit.md`).
- Wording of tree-test tasks (use their phrases where the task text is awkward).
