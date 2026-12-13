# Step 2 - ORCA: objects, relationships, calls to action, attributes

Date: 2026-12-13. Source: `src/lib/db/schema.ts` (tables and foreign keys), `inventory.md` (where each object is handled today). ORCA = Objects, Relationships, Calls to action, Attributes. Names are staff words, not table names. "Lives now" lists the admin routes where staff touch the object. Anything marked *inferred* is my reading, not stated in code.

**Role key** used below: Inst = instructor, Adm = admin, Sup = super admin.

## Object list (22)

Core 13 from the brief, plus 9 found in the schema that staff manage: Recording, Batch, Practice set (Sprint, Marathon, Redline), Print request, Operational entry (expense, income, extra class), Payment, LexiCore claim, Avatar request, and System controls (flags, settings, broadcasts, audit). Tables with no staff screen (analytics events, vocab game rounds, workbook progress, last-word mastery) are left out on purpose.

---

### 1. Student

- **Table:** `users` where `role = student` (+ `userAccess` products, `vocabUserProgress`).
- **Attributes staff see:** name, email, student ID, batch, class, products (access), status (active/suspended), WhatsApp, notes, avatar, test results and weak sections, attendance, LexiCore points/streak, at-risk flag, last active.
- **Relationships:** belongs to 1 Batch (text field `batch`, *inferred* not an FK); has many Enrolments (via email, *inferred*); has many Attempts, Submissions, Attendance rows, Essays, Bookings, Claims; has 0..1 Avatar request.
- **Calls to action (today):** open profile (Progress); change role, products, batch, suspend (Users); approve access request (Users); overrides, merge, points, batch rollover, view as (Super > Student control); reset leaderboard (Leaderboard); message on WhatsApp (profile).
- **Lives now:** `/admin/students`, `/admin/students/[id]` (read-only), `/admin/users`, `/admin/super/students`, `/admin/leaderboard`, `/admin/avatars`, `/admin/lexicore-claims`, `/admin/redline/students/[id]`, Overview at-risk strip.

### 2. Staff

- **Table:** `users` where `role` in instructor/admin/super (+ `instructorProducts`, `isTeaching`, `readOnly`).
- **Attributes:** name, email, role, status, read-only flag, teaching flag, products taught, workload (classes), pages hidden from them.
- **Relationships:** teaches many Class sessions; grades many Essays; creates Materials, Tests, Announcements; appears in Audit log.
- **Calls to action:** change role, suspend, read-only, teaching flag, remove (Staff manager); hide pages from instructors (Permissions); view as; force sign-out (Security).
- **Lives now:** `/admin/super/staff`, `/admin/super/permissions`, `/admin/super/security`. Instructor workload also shows on Overview and Operational.

### 3. Batch

- **Table:** `batches` (name, product, status). Other tables carry `product` + `batch` as text.
- **Attributes:** name, product (IBA/BUP/FBS etc., *inferred*), status, student count (*inferred*).
- **Relationships:** 1 Batch to many Students, Classes, Materials, Homework, Tests, Announcements, Marathon assignments (all by text match).
- **Calls to action:** roll a batch over to next year (Super > Student control); pick a batch as an audience or filter on nearly every page. No page manages batches directly (*inferred* from the route list).
- **Lives now:** no own page. Used as a filter in Progress, Today, Marathon, Essays, Announcements.

### 4. Class

- **Tables:** `classSessions`, `classSchedules` (repeating rule), `classAttendance`, `classQuestions`.
- **Attributes:** title, subject, product/batch, date and time, duration, status (scheduled/live/completed), instructor, topic, class number, meet link, recorder-bot status, attendance taken at.
- **Relationships:** 1 Class (session) belongs to 0..1 Schedule; has many Attendance rows (one per Student); has many Materials (through `sessionMaterials`), many Homework, 0..1 Recording, many Questions, 0..many Test windows; taught by 1 Staff.
- **Calls to action:** create, edit, delete session; create/edit/delete schedule; generate classes from schedule (Classes); take attendance (Today, Class detail); mark completed (Overview, Today, Class detail); attach/upload sheet (Today, Class detail); retry recorder (Today, Class detail); answer student question (Class detail); grant recording access (Class detail).
- **Lives now:** `/admin/classes`, `/admin/classes/[id]`, `/admin/today`, `/admin` (close-out prompt), `/admin/settings/google` (calendar link).

### 5. Material

- **Tables:** `materials`, `sessionMaterials`, `materialHighlights`/`Drawings` (student side).
- **Attributes:** title, type (file/link), file name and size, subject, product/batch, doc type, number, topic, attached class, uploaded by, added date, instructions.
- **Relationships:** 1 Material attaches to 0..many Classes (via join table; also a direct `classSessionId`); can be the attachment of 1..many Homework; uploaded by 1 Staff.
- **Calls to action:** add file or link, edit, re-attach, delete (Materials); attach/remove/upload (Today, Class detail); attach to homework (Homework).
- **Lives now:** `/admin/materials`, `/admin/classes/[id]`, `/admin/today`, `/admin/homework`.

### 6. Homework

- **Tables:** `assignments`, `assignmentSubmissions`.
- **Attributes:** title, description, attachment/material, solution material, subject, product/batch, due date, class, creator; per submission: student, status, mode (online/offline), file, note, instructor comment, submitted/reviewed time.
- **Relationships:** 1 Homework belongs to 0..1 Class and 0..1 Material; has many Submissions (one per Student).
- **Calls to action:** create (Homework, Today, Class detail); review a submission with comment (Homework); delete (Homework); mark checked (Today wrap-up).
- **Lives now:** `/admin/homework`, `/admin/today`, `/admin/classes/[id]`.

### 7. Test

- **Tables:** `tests`, `testSections`, `testQuestions`, `testWindows`, `testVersions`.
- **Attributes:** title, slug, category, status (draft/published/archived), allowed products, total questions and marks, results-published date, diagnostic flag, mock flag, answer key.
- **Relationships:** 1 Test has many Windows (when it can be taken, optionally tied to a Class); many Attempts; many Versions (history); 0..1 Essay series; may be a Mock.
- **Calls to action:** edit, delete, move to category, edit answer key, add/edit/delete window (Tests); regrade/void (Super > Tests & grading); publish results (Mocks, Tests).
- **Lives now:** `/admin/tests`, `/admin/tests/[id]`, `/admin/super/tests`, `/admin/mocks`.

### 8. Mock

- **Tables:** `tests` where `isMock = true` (+ `mockRegistrations`, `mockSolutions`, `examCode`, `mockBatch`, `essaySeriesId`).
- **Attributes:** exam code, mock batch, elective count, solution PDF, results-published date, OMR status of attempts; per registration: student, phone, transaction ID, screenshot, status, access until.
- **Relationships:** A Mock *is a* Test (1:1, flag); has many Mock registrations (one per Student); links to 0..1 Essay series; has many Attempts.
- **Calls to action:** make a test a mock; save settings; upload solution PDF; publish/unpublish results; apply OMR scoring; approve/reject a mock registration (Mocks); view reports (admins).
- **Lives now:** `/admin/mocks`, `/admin/mocks/[id]`, `/admin/mocks/reports`, `/admin/tests` (same row appears in both lists).

### 9. Attempt

- **Tables:** `testAttempts` + `testAnswers`; also `marathonAttempts`, `sprintAttempts`, `redlineAttempts`.
- **Attributes:** student, test, window, mode, status, started/submitted time, score, correct/wrong/unattempted, section scores, tab-leave count, reset count, banned flag, OMR status.
- **Relationships:** 1 Attempt belongs to 1 Student and 1 Test (and 0..1 Window); has many Answers and Violations.
- **Calls to action:** open result; reset/ban/act on attempt (Tests); void or regrade (Super > Tests & grading); view marathon attempt result.
- **Lives now:** `/admin/tests/[id]` and `.../attempts/[attemptId]`, `/admin/marathon/.../attempts/[attemptId]`, `/admin/students/[id]` (Tests tab), `/admin/super/tests`.

### 10. Essay

- **Tables:** `essaySeries` (the set), `essaySubmissions` (one script per student per essay), `essayPages`, `essayCommentBank`.
- **Attributes:** series title, prompt, deadline, product/batch, total marks, status; per script: student, essay number, attempt, status (submitted/graded/rejected), marks per section, total, feedback, grader, assigned-to, lock holder, reference flag.
- **Relationships:** 1 Series has many Scripts; 1 Script belongs to 1 Student and is assigned to 0..1 Staff (grader); a Series may belong to a Mock; has many Comment-bank entries (per staff, *inferred*).
- **Calls to action:** create/edit/duplicate/delete series; assign graders (admins); start marking; lock; save draft; publish marks; reject and ask to resubmit; mark as reference; export marks.
- **Lives now:** `/admin/essays`, `/admin/essays/[id]` (series), `/admin/essays/[id]/mark`, `/admin/essays/analytics`; badge on nav and Today queue.

### 11. Enrolment

- **Tables:** `registrations` (+ `registrationPayments`, `freeSignups`).
- **Attributes:** name, email, phone, education type and years, program mode, selected mocks and courses, price subtotal/discount/final, referral, status (pending/contacted/enrolled/cancelled), notes, email delivery status, payments and follow-up date.
- **Relationships:** 1 Enrolment has many Payments; becomes (or links to, *inferred*) 1 Student account + Batch when enrolled.
- **Calls to action:** mark contacted, cancel, edit notes, enrol into batch (admins); record payment and follow-up date (Super > Finance).
- **Lives now:** `/admin/registrations` (alias `/admin/enrolments`), `/admin/super/finance`, badge on nav and Today queue.

### 12. Booking

- **Tables:** `sessionRequests` (student asks), `bookingSlots` (instructor offers).
- **Attributes:** student, subject, product/batch, topic, preferred mode and times, proposals, status, resolved slot, staff note, instructor, start/end, location, meet link.
- **Relationships:** 1 Request belongs to 1 Student; resolves to 0..1 Slot; handled by 0..1 Instructor.
- **Calls to action:** reply with times, confirm, decline (resolve); view upcoming and history.
- **Lives now:** `/admin/bookings` only; badge on nav and Today queue.

### 13. Announcement

- **Tables:** `lmsAnnouncements` (in-app feed), `broadcasts` (push/email), plus the `/api/admin/announcements` email path.
- **Attributes:** title, body, audience (subject/product/batch/named users), pinned, creator, date; broadcasts: channels, segment, schedule, status, sent count.
- **Relationships:** 1 Announcement targets many Students (by audience rule); created by 1 Staff.
- **Calls to action:** create/edit/pin/delete post (Feed); send to an audience (Announcements, Users page); post class note to feed (Today); send broadcast, set site banner, send weekly report (Super > Comms).
- **Lives now:** `/admin/announcements-feed`, `/admin/announcements`, `/admin/users`, `/admin/today`, `/admin/super/broadcast`. Five places.

### 14. Word

- **Tables:** `vocabWords`, `vocabThemes`, `vocabUnits`, `vocabSyllabuses`.
- **Attributes:** word, definition, synonyms, antonyms, example, part of speech, difficulty, connotation, theme, unit.
- **Relationships:** 1 Unit has many Themes; 1 Theme has many Words; Words link to Syllabuses and Contrasts.
- **Calls to action:** add/edit/delete word, theme, unit; bulk import (admins).
- **Lives now:** `/admin/words` only (tucked). Student-side use is in LexiCore (see `INSIGHTS.md`).

---

### Objects found in the schema (not in the brief list)

### 15. Recording

- **Tables:** `recordings`, `recordingAccessGrants`, `recordingWatchProgress`.
- **Attributes:** class, duration, size, status, bot status and times, error message; grants: student, expiry.
- **Relationships:** 1 Recording belongs to 1 Class; has many Grants (one per Student).
- **Calls to action:** retry recorder bot (Today, Class detail); grant or revoke access (Class detail).
- **Lives now:** `/admin/classes/[id]`, `/admin/today` (recorder strip). Watch data is almost unused (`INSIGHTS.md`).

### 16. Practice set (Sprint, Marathon, Redline)

- **Tables:** `sprintSets`/`sprintQuestions`/`sprintAttempts`; `marathonChapters`/`marathonDays`/`marathonAssignments`/`marathonAttempts`; `redlineConfig`/`redlineQuestions`/`redlineAttempts`; `ibaJourneys`.
- **Attributes:** Sprint set: subject, title, status (active/draft); Marathon chapter: title, subject, product, days, questions per day, status; assignment: batch, start date; Redline: on/off.
- **Relationships:** Chapter has many Days and Assignments (to Batches); sets/chapters have many Attempts (one per Student).
- **Calls to action:** activate/pause/delete a Sprint set, run it live; assign a chapter to a batch, edit/remove assignment; turn Redline on/off; edit Journey.
- **Lives now:** `/admin/practice` (hub), `/admin/sprint`, `/admin/sprint/[id]/live`, `/admin/marathon` + 3 child routes, `/admin/redline`, `/admin/redline/students/[id]`, `/admin/diagnosis-fbs`.

### 17. Print request

- **Tables:** `printRequests`, `printRequestItems`.
- **Attributes:** student, items, status (requested/printed/collected/rejected/cancelled), reject reason, who printed/collected and when.
- **Relationships:** 1 Request belongs to 1 Student; has many Items (materials, *inferred*).
- **Calls to action:** change status; build a print pack.
- **Lives now:** `/admin/printdesk`.

### 18. Operational entry (expense, income, extra class)

- **Tables:** `operationalEntries`, `operationalExtraClasses`.
- **Attributes:** kind, date, amount, category, paid by, reimbursed date, payee, method, receipt, product/batch, class; extra class: instructor, subject, time, room, status.
- **Relationships:** Entries link to 0..1 Class and 0..1 Staff (payer); Extra classes belong to 1 Instructor.
- **Calls to action:** add/edit/delete; mark reimbursed; upload receipt; export.
- **Lives now:** `/admin/operational` (admins; hidden if super sets "money hidden"); Overview money cards.

### 19. Payment

- **Table:** `registrationPayments`.
- **Attributes:** enrolment, amount, method, status, note, follow-up date, recorded by.
- **Relationships:** many Payments per Enrolment.
- **Calls to action:** record payment, set follow-up (Super > Finance).
- **Lives now:** `/admin/super/finance` only.

### 20. LexiCore claim (and access request)

- **Tables:** `lexicoreClaims`, `vocabAccessRequests`, `vocabUpgradeRequests`.
- **Attributes:** student, transaction ID, sender number, screenshot, amount, promo code, status, access until, note.
- **Relationships:** many Claims per Student.
- **Calls to action:** approve or reject a claim (LexiCore claims); approve access request (Users).
- **Lives now:** `/admin/lexicore-claims`, `/admin/users`. Mock registrations are the same kind of "payment proof" object but live on Mocks (see Mock).

### 21. Avatar request

- **Tables:** `users.avatarCustomRequest/avatarRequestStatus`, `avatarCharacters`.
- **Attributes:** student, requested character or custom text, status.
- **Calls to action:** approve or reject.
- **Lives now:** `/admin/avatars`.

### 22. System control (flags, settings, broadcasts, approvals, audit)

- **Tables:** `lmsSettings`, `vocabAdminSettings`, `superPendingActions`, `auditLog`, `authEvents`.
- **Attributes:** flag key and value, pending action (summary, execute-after time), audit row (actor, action, before/after).
- **Calls to action:** flip switch; request, cancel or execute a delayed destructive action; run read-only SQL; check data integrity; rotate/check secrets; roll back a deploy; view audit.
- **Lives now:** `/admin/super/switches`, `/admin/super/approvals`, `/admin/super/integrity`, `/admin/super/sql`, `/admin/super/ops`, `/admin/super/audit`, `/admin/operational`, `/admin/errors`, `/admin/settings/google`, `/admin/analytics` (LexiCore settings card).

---

## Cross-object notes (what ORCA shows)

- **Student is split over 5 pages** (Progress, Users, Student control, Leaderboard, Avatars) with 3 different searches. The strongest case for one Student object page.
- **Class touches 6 objects** (Material, Homework, Recording, Attendance, Test window, Question) and is edited from 4 places.
- **Mock = Test + registrations + essay series + results.** Today it appears in two lists (Tests and Mocks) and one super page.
- **Announcement has 5 homes.** The brief's own list calls for one object.
- **Batch is a text field everywhere, with no page** (*inferred*). A Batch object page would be new, not a move.
- **Enrolment and Payment** are split between an admin page and a super page; *inferred* that one person (super admin) does the payment side.

## Object map

```mermaid
graph LR
  Batch["Batch"] -->|1 to many| Student
  Student -->|1 to many| Enrolment
  Enrolment -->|1 to many| Payment
  Student -->|1 to many| Attempt
  Student -->|1 to many| Attendance["Attendance row"]
  Student -->|1 to many| Submission["Homework submission"]
  Student -->|1 to many| Script["Essay script"]
  Student -->|1 to many| Booking
  Student -->|1 to many| Claim["LexiCore claim"]
  Student -->|0 to 1| AvatarReq["Avatar request"]
  Student -->|1 to many| PrintReq["Print request"]
  Staff -->|1 to many| Class
  Staff -->|1 to many| Script
  Staff -->|1 to many| Announcement
  Staff -->|1 to many| Booking
  Batch -->|1 to many| Class
  Class -->|1 to many| Attendance
  Class -->|many to many| Material
  Class -->|1 to many| Homework
  Class -->|0 to 1| Recording
  Class -->|0 to many| TestWindow["Test window"]
  Material -->|0 to many| Homework
  Homework -->|1 to many| Submission
  Test -->|1 to many| TestWindow
  Test -->|1 to many| Attempt
  Test -->|"0 to 1 (flag)"| Mock
  Mock -->|1 to many| MockReg["Mock registration"]
  Mock -->|0 to 1| EssaySeries["Essay series"]
  EssaySeries -->|1 to many| Script
  Script -.->|is the Essay object| Essay
  Announcement -->|audience rule| Student
  Batch -->|1 to many| PracticeSet["Practice set"]
  PracticeSet -->|1 to many| Attempt
  Unit["Word unit"] -->|1 to many| Theme["Word theme"]
  Theme -->|1 to many| Word
  Staff -.->|controls| SystemControl["System control"]
```

Reading the map: arrows point from the "one" side to the "many" side. Dotted lines are looser links. "Essay" in the brief's list is the Series plus its Scripts; the map shows Script as the unit staff mark.
