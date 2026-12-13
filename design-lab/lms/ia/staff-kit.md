# Staff kit: Top Tasks vote, open card sort, tree test

Date: 2026-12-13. Ready to send. Everything for staff is plain language. Everything under "Source" or "Notes for the researcher" is for you, not for staff. All task wording comes from the actions in `inventory.md` (routes and API calls from the code). No names or emails of people appear here. Send to all 10 staff accounts: 5 instructors, 4 admins, 1 super admin (`usage.json` population; 8 of them were active in the 90 days, per `byRole`). Note: IA-RESEARCH.md says "13 staff"; the data says 10 accounts, so this kit uses 10.

Order: (a) Top Tasks vote (5 min) first, then (b) card sort (15 min), then (c) tree test (10 min). Do the tree test at least a few days after the card sort, so people do not remember the groups.

---

## (a) Top Tasks vote

**Tool:** Google Forms (free). **Time:** 5 minutes. **Who:** all 10 staff, one answer each.

### Form title
Which jobs matter most to you?

### Form description (paste as is)
We are making the admin menu easier to use. There is no right answer. Below is a list of jobs staff do in the admin area. Pick the 5 jobs that matter most to **your** work. Do not pick what you do most often. Pick what matters most. It takes 5 minutes.

### Question 1 (Multiple choice, required)
**What is your role?**
- Instructor
- Admin
- Super admin

### Question 2 (Checkboxes, required)
**Pick your 5 most important jobs.**
Google Forms setting: open the three dots on the question, choose Response validation, "Select at most", enter 5. Add an error text: "Pick 5 jobs at most." Turn on "Shuffle option order" so no job gets picked just for being first.

Options (30; paste one per line):

1. Mark a student's essay
2. Set up a new essay series for a batch
3. Choose who marks which essay scripts
4. Take attendance for today's class
5. Create the next classes from the weekly timetable
6. Change or cancel a class (time, teacher, link)
7. Upload a lecture sheet or link for a class
8. Give homework to a class
9. Read and comment on the homework students handed in
10. Reply to a student who asked for an extra session
11. Print a pack of sheets for students (PrintDesk)
12. Post a note to the class feed
13. Send an announcement or email to a batch
14. Give a student access to a class recording, or fix a recording that failed
15. Check how students did in a test
16. Change a test: open dates, answer key, or a retake window
17. Publish mock results and upload the solutions
18. Start a Sprint round in class
19. Give a Marathon chapter to a batch
20. Look up one student: results, attendance, notes
21. See which students are falling behind
22. Approve a new enrolment and put the student in a batch
23. Change a student's batch, access or account status
24. Approve a LexiCore payment claim
25. Approve or reject a student's avatar request
26. Add or fix words in the Word Bank
27. See how students use the LMS (numbers and charts)
28. Record an expense, or check money in and out
29. Connect or fix the Google calendar link
30. Check the errors students have hit

### Question 3 (Paragraph, optional)
**Is there a job you do that is not on the list? Write it here, in your own words.**

### Question 4 (Paragraph, optional)
**Is there a job on the list that you never do, or that should not be in the admin area?**

### Notes for the researcher (not for staff)

| # | Source in code (page, API) |
|---|---|
| 1 | `/admin/essays/[id]/mark`, `PATCH /api/admin/essays/scripts/{id}` |
| 2 | `/admin/essays`, `POST /api/admin/essays/series` |
| 3 | `/admin/essays/[id]`, `POST .../series/{id}/assign` (admins only) |
| 4 | `/admin/today`, `/admin/classes/[id]`, `PUT /api/lms/admin/classes/{id}/attendance` |
| 5 | `/admin/classes` (Schedules tab), `POST /api/lms/admin/classes/generate` |
| 6 | `/admin/classes`, `PATCH`/`DELETE /api/lms/admin/classes/{id}` |
| 7 | `/admin/materials`, `/admin/classes/[id]`, `/admin/today`, `POST /api/lms/admin/materials` |
| 8 | `/admin/homework`, `/admin/today`, `POST /api/lms/admin/assignments` |
| 9 | `/admin/homework`, `POST /api/lms/admin/submissions/{id}` |
| 10 | `/admin/bookings`, `POST /api/lms/admin/booking/requests/{id}/resolve` |
| 11 | `/admin/printdesk`, `POST /api/admin/printdesk/pack`, `/status` |
| 12 | `/admin/announcements-feed`, `/admin/today`, `POST /api/lms/admin/announcements-feed` |
| 13 | `/admin/announcements`, `/admin/users`, `POST /api/admin/announcements` (admins) |
| 14 | `/admin/classes/[id]`, `/admin/today`, `POST /api/lms/admin/recordings/{id}/grant`, `.../retry-bot` |
| 15 | `/admin/tests`, `/admin/tests/[id]`, `/admin/tests/[id]/attempts/[attemptId]` |
| 16 | `/admin/tests/[id]`, `PATCH /api/admin/tests/{id}`, `.../answer-key`, `.../windows` |
| 17 | `/admin/mocks`, `PATCH /api/admin/mocks/{id}`, `PATCH /api/admin/tests/{id}` |
| 18 | `/admin/sprint`, `/admin/sprint/[id]/live`, `PATCH /api/admin/sprint/sets/{id}` |
| 19 | `/admin/marathon`, `POST /api/admin/marathon/assignments` |
| 20 | `/admin/students`, `/admin/students/[id]` |
| 21 | `/admin/students` (at-risk), `/admin` (at-risk strip) |
| 22 | `/admin/registrations`, `POST /api/registrations/{id}/enrol` (admins) |
| 23 | `/admin/users`, `PATCH /api/admin/users/{id}`, `POST .../suspend` (admins) |
| 24 | `/admin/lexicore-claims`, `PATCH /api/admin/lexicore-claims/{id}` (admins) |
| 25 | `/admin/avatars`, `PATCH /api/admin/avatar-requests/{id}` |
| 26 | `/admin/words`, `POST/PATCH/DELETE /api/admin/words`, `/themes`, `/units` (admins) |
| 27 | `/admin/analytics` |
| 28 | `/admin/operational`, `/api/lms/admin/operational/*` (admins) |
| 29 | `/admin/settings/google`, `POST /api/lms/admin/settings` |
| 30 | `/admin/errors` (admins; API is staff level, see `inventory.md` finding 1) |

Not on the list on purpose: super admin jobs (only 1 person). Send the 5 below to the super admin only, as a separate short block (not counted in the vote): change a person's role or suspend them; view the site as a student; flip a feature switch; check deploys and backups; approve or cancel a delayed destructive action.

**Reading the result:** count votes per task, split by role. Plot votes (importance) against 90-day usage (frequency, `usage.json`). Tasks in the top 5 by votes are the "top-5 tasks" for the tree-test rule below. With 10 people, a task with 4 or more votes is a clear signal; 1 to 2 votes is noise.

---

## (b) Open card sort

**Tool (free):** Kardsort (kardsort.com, free, no sign-up for participants) or a Google Sheet (steps below). **Time:** 15 minutes. **Who:** all 10 staff, alone, on a computer. Online and remote is fine.

### Cards: the same 30 jobs (paste into Kardsort or the Sheet)

Use the 30 lines from the Top Tasks list above, exactly as written, with no numbers on the cards. Keep the order shuffled for each person.

### Instruction text (paste as is)

> **Sort the jobs into groups.**
> We are redesigning the admin menu. Each card is one job. Put cards that belong together into the same group. There are no wrong answers. You decide the groups.
>
> 1. Read all the cards first.
> 2. Move cards into groups that make sense to you. Think: "Where would I look for this job?"
> 3. Give each group a name, in your own words. A short name is best.
> 4. Make between 3 and 10 groups. One group can have 1 card or 10.
> 5. If a card does not fit anywhere, put it in a group called "Does not fit".
> 6. If you do not know what a card means, put it in "I don't know this job".
> 7. When you finish, click Submit. It takes about 15 minutes.
>
> Do not think about how the menu looks today. Think about how you would want it.

### Kardsort setup

1. Go to kardsort.com, choose "Open card sort" (users create their own groups).
2. Paste the 30 cards, one per line.
3. Paste the instruction text above in the study description.
4. Send the study link to the 10 staff. Ask each person to sort alone.
5. Export results (Excel/CSV) when all have done it, or after 7 days.

### Google Sheet fallback (if Kardsort is blocked)

1. Make one Sheet per person (copy a template). Column A: the 30 cards, shuffled. Row 1: "Card", "Group name".
2. The person writes a group name next to each card. They may reuse the same name for cards that go together.
3. Optional last sheet "Notes": one line each for "Does not fit" and "I don't know this job".
4. Share with edit access to that person only. Collect all 10 sheets in one folder.

### How to read it (for you)

- Count how often each pair of cards sits in the same group (co-occurrence). In Kardsort the similarity matrix and dendrogram do this; in Sheets, count by hand for the top 10 pairs.
- Expect these clusters to test against the new menu: essays and tests together (marking and results), class day (attendance, sheet, homework, feed), students (lookup, at risk, enrolment, access), money and system.
- Note group names. If many staff say "Marking" or "Classes" as top-level names, see IA-RESEARCH 4.5: the top level may be Today, Classes, Marking, Students, System.
- With 10 people, treat results as ideas, not proof. Use the tree test to check them.

---

## (c) Tree test

**What it tests:** can a person find where a job lives in a menu, with no pages, no search, no hints. Run the same tasks on today's menu (Menu A) and the new menu (Menu B). Each person does both trees, order split: first half A then B, second half B then A.

**Which menu is "today's"?** The code for the new menu is the current `src/components/admin/admin-nav.ts` (groups Pinned, Teach, Assess, Students, Insights, System; commit `6310de8`). "Today's menu" is the one before that commit (`6310de8^`: Super admin, Run, Content, Students, Insights, Admin). I assumed the old menu is what staff know. If the new menu is already live for staff, replace Menu A with what they used before, or tell them which one they remember.

**Tool (free):** one of: (1) Optimal Workshop free tree test (limited tasks; may fit 10); (2) UXtweak free plan; (3) a Google Form (below). In a Google Form, each task is a "Dropdown" question with every leaf of the tree written as `Group > Item`, shuffled; add a second question "How sure are you? (1 to 5)". The Form cannot measure first click or backtracking; note that "directness" is then approximated by "How sure" and a free-text "Where would you have looked first?".

### Menus to test (type these as the tree; role limits in brackets)

**Menu A: today's menu (before `6310de8`)**

- Overview [admin, super]
- Super admin [super only]: Command Center, Staff manager, Student control, Tests & grading, Feature switches, Comms, Finance, LexiCore analytics, Operations, Data integrity, SQL console, Audit log, Security, Permissions, Approvals & danger
- Run [all]: Today, Classes, Bookings
- Content [all; Word Bank admins only]: Materials, Homework, Tests & marks, Mocks, Essay marking, PrintDesk, Feed, Word Bank
- Students [Progress all; the rest admins only]: Progress, Users, Enrolments, LexiCore claims, Leaderboard, Avatars
- Insights [all]: Statistics, Practice & diagnosis
- Admin [Settings all; the rest admins only]: Operational, Announcements, Errors, Settings

**Menu B: the new menu (current `admin-nav.ts`)**; items marked (more) sit behind a "More" fold in the sidebar

- Overview [admin, super; super sees "Classic overview"]
- Pinned [Today all; Command Center super only]: Today, Command Center
- Teach [all unless noted]: Classes, Materials, Homework, Bookings, PrintDesk, Feed, Announcements [admins], Word Bank (more) [admins]
- Assess [all]: Essay marking, Tests & marks, Mocks, Practice & diagnosis, Reading speed test (more)
- Students: Progress [all], Users [admins], Enrolments [admins], LexiCore claims (more) [admins], Leaderboard (more) [admins], Avatars (more) [admins]
- Insights [all]: Statistics
- System: Settings [all], Operational [admins], Errors (more) [admins], then 14 super-only items (Staff manager, Student control, Tests & grading, Feature switches, Comms, Finance, LexiCore analytics, Operations, Data integrity, SQL console, Audit log, Security, Permissions, Approvals & danger; all "more" except Finance)

Give each person only the items their role can see. Show them one tree at a time. Write on screen: "You can only click menu names. Pick the one place where you would look first."

### Instruction text (paste as is)

> We are testing a menu, not you. You will see a list of menu names. For each task, pick the place where you would look first to do it. There is no search and there are no pages. If you are not sure, pick your best guess and say how sure you are. It takes about 10 minutes.

### The 10 tasks, with correct answers for both menus

Task text is what staff read. "Correct" = the one expected leaf. "Also accept" = a second leaf that is a fair answer; count it as a pass but note it. Roles: All = all 10 staff; Admins = the 5 admin and super admin accounts only (4 admins + 1 super) (instructors skip these tasks).

| # | Task text (staff read this) | Who | Menu A: correct path | Menu B: correct path | Also accept (both menus) |
|---|---|---|---|---|---|
| 1 | You have 12 essays from this week to mark. Where do you go to mark them? | All | Content > Essay marking | Assess > Essay marking | none |
| 2 | You have a lecture sheet for this afternoon's class. Where do you go to put it online for that class? | All | Content > Materials | Teach > Materials | Run > Today / Pinned > Today (class cockpit) |
| 3 | The class has just started. Where do you go to mark who is present? | All | Run > Today | Pinned > Today | Run > Classes / Teach > Classes |
| 4 | Last week's test is finished. Where do you go to see how each student did? | All | Content > Tests & marks | Assess > Tests & marks | none |
| 5 | A mock exam is marked. Where do you go to show the results to students? | All | Content > Mocks | Assess > Mocks | Content > Tests & marks / Assess > Tests & marks |
| 6 | A student asked for an extra session. Where do you go to answer? | All | Run > Bookings | Teach > Bookings | none |
| 7 | A parent asks how one student is doing. Where do you go to see that student's results and attendance? | All | Students > Progress | Students > Progress | none |
| 8 | You want to run a Sprint round in class. Where do you go? | All | Insights > Practice & diagnosis | Assess > Practice & diagnosis | none |
| 9 | A new student has paid and wants to join. Where do you go to approve the enrolment and add them to a batch? | Admins | Students > Enrolments | Students > Enrolments | none |
| 10 | You need to send an email to everyone in one batch. Where do you go? | Admins | Admin > Announcements | Teach > Announcements | Content > Feed / Teach > Feed (in-app post, not email; count as a pass for "tell the batch", note it) |

Notes on the choices (for you):
- Tasks 1, 2, 3, 4 map to the busiest staff jobs in `usage.json` (essays, Today, Materials, Tests). Task 5 tests the Tests and Mocks overlap. Task 7 tests the student-lookup split (Progress vs Users vs Student control). Task 8 tests the hub-page doorway. Tasks 9 and 10 test the admin-only items (Enrolments; Announcements moved from Admin to Teach).
- After the Top Tasks vote, re-label which of these 10 tasks match the top-5 jobs. If a top-5 job has no task here, swap one task in (keep the count at 10). Mapping from vote items: 1 (essay) = task 1; 7 (sheet) = task 2; 4 (attendance) = task 3; 15 (test results) = task 4; 17 (mock results) = task 5; 10 (extra session) = task 6; 20 (look up student) = task 7; 18 (Sprint) = task 8; 22 (enrolment) = task 9; 13 (announce) = task 10.
- Menu B moves 8 items behind "More". If a tested task's answer is a "More" item, say so in the scoring sheet.

### Scoring sheet (one row per person per task per tree)

| Person (code, no names) | Role | Tree (A/B) | Task # | Answer picked | Correct? (1/0) | Accepted alternate? (1/0) | How sure (1 to 5) | Gave up? |
|---|---|---|---|---|---|---|---|---|

### Pass rule (set before the test)

Menu B passes if all of these hold:
1. **Overall success is 80 % or more** on Menu B. Success = correct or accepted alternate.
2. **No top-5 task is below 70 %** on Menu B (use the 5 tasks that match the top 5 jobs from the vote).
3. **Menu B is at least as direct as Menu A** overall (Google Form proxy: average "How sure" is not lower).
4. **Menu B beats Menu A** on the paired tasks (same task, same people): count tasks where B > A, A > B; B must win more than it loses.

Caveats to state with the result: 10 people; admin tasks 9 and 10 have only 5 people (4 admins and 1 super admin, per `usage.json`); an observed 80 % on 10 people is a very wide range (roughly 44 to 97 %, my calculation; IA-RESEARCH says 52 to 94 % for 13). Treat pass or fail as a bar plus a paired comparison. If it fails: list the labels that failed, fix them, run one more round (max two rounds).
