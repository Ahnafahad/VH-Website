# LMS happy-path audit (student + admin)

Method: `happy-path-audit` skill. All numbers are **Traced** from code (no running app), unless tagged *Est.* (estimated, reason given). Platform: desktop mouse for KLM seconds; touch notes inline. Persona: returning, logged-in user with access. Paths are relative to `src/`.

Counting rules (same as `flow-test`): a click/tap is any activation of a control (link, button, option, accordion). Focusing a text field is part of filling it. The OS file picker counts as 1 extra click ("OS pick"). A "screen" is a route change or a new page load. KLM: M P BB = 2.65 s per click; K = 0.28 s per character; waits are estimates.

---

## S-a  Student: join the next live class / open its recording

Entry: `/dashboard` → `components/lms/DashboardScreen.tsx`.

### S-a1  Join the live class (join window open)

| # | Screen | Action | Typed | Wait | Decision | Ref |
|---|---|---|---|---|---|---|
| 1 | /dashboard | Find "next class" tile. It sits under greeting, digest and the subjects strip, so it can be below the fold on a phone (scroll: 0-1, *Est.*, depends on screen height) | - | - | - | DashboardScreen.tsx:186-211 |
| 2 | /dashboard | Click "Join Class" (gold button, 44 px) | - | POST `/api/lms/classes/:id/join` | - | NextClassTile.tsx:263-287, :128 |
| 3 | new tab | Meet opens via `window.open` after the `await`. Safari/iOS can block it as a popup because it is not in the click handler. No fallback link is shown | - | - | - | NextClassTile.tsx:152 |

Totals: **1 click, 0 fields, 0 chars, 1 screen (new tab, off-site), 1 wait, 0 decisions.** KLM ≈ 4 s (*Est.*).
Dead ends: outside the window (opens 15 min before, closes 30 min after the end) the button is replaced by plain text "Opens 15 min before class" with no action (NextClassTile.tsx:305-311; constants lib/lms/constants.ts:6,9). Errors (`JOIN_CLOSED`, `NO_LINK`) show small red text under the button (NextClassTile.tsx:136-142). 8-online-class cap shows a notice but still joins (:149-151).

### S-a2  Open a recording

| # | Screen | Action | Typed | Wait | Decision | Ref |
|---|---|---|---|---|---|---|
| 1 | /dashboard | Scroll to "recent classes" (section 5, after stat band, results/homework, leaderboard) | - | - | - | DashboardScreen.tsx:256-274 |
| 2 | /dashboard | Pick the class row. The "recording" chip is a plain `<span>` inside the row link, not its own link | - | route change | Which class | ClassHistoryTile.tsx:22-28, :131-174 |
| 3 | /dashboard/classes/:id | Click gold "Watch class recording" (only if status = available) | - | route change + signed-URL fetch | - | ClassDetailStudentClient.tsx:301-310 |
| 4 | /dashboard/classes/:id/recording | Press play (`<video controls>`, no autoplay) | - | video buffering | - | RecordingPlayer.tsx:245-249 |

Totals: **3 clicks, 0 fields, 3 screens, ~2 waits, 1 decision.** KLM ≈ 15 s (*Est.*).
Shortcut: only if the student has partially watched one recording (0 < % < 90) a "Resume: <title>" row appears above the list: **1 click + play = 2 actions, 2 screens** (ClassHistoryTile.tsx:75-109; condition dashboard-data.ts:783-799). Recordings that are `processing` show a grey chip and no action. The "N recordings unwatched" digest link only scrolls to `#classes`, it does not open anything (MomentumMasthead.tsx:68, :157).

---

## S-b  Student: open a homework and submit it

Entry: `/dashboard` → `HomeworkTile.tsx` → `AssignmentDetailClient.tsx`.

| # | Screen | Action | Typed | Wait | Decision | Ref |
|---|---|---|---|---|---|---|
| 1 | /dashboard | Reach homework tile (digest link "N homework due" smooth-scrolls to `#homework`, or scroll) | - | - | - | MomentumMasthead.tsx:54,:157; HomeworkTile.tsx:66 |
| 2 | /dashboard | Click the homework row | - | route change | Which one | HomeworkTile.tsx:96-112 |
| 3 | /dashboard/assignments/:id | Read description, due chip. Two big tiles: "Upload a file" vs "I'll show it in the next class" | - | - | Upload or show in class | AssignmentDetailClient.tsx:375-394 |
| 4 | same | Click "Upload a file" (a step that exists only to pick the mode) | - | - | - | :379 |
| 5 | same | Click the dashed drop box (opens OS picker) | - | - | - | :421 |
| 6 | OS picker | Choose file (1 OS click). Single file only, `.pdf/jpeg/png/webp`, max 20 MB | filename not typed | - | - | :412, :415 |
| 7 | same | (Optional) note, 3-line textarea, not counted | 0 | - | - | :480-486 |
| 8 | same | Click "Submit Assignment". Validation: needs a file or a note | - | R2 upload (progress bar) + POST | - | :101-104, :112-127, :497 |
| 9 | same | Success replaces the form with "Submitted"; no redirect, no toast | - | - | - | :283-303 |

Totals (upload): **5 clicks (incl. 1 OS pick), 1 field (file), 0 chars, 2 screens (+1 OS dialog), 2 waits (upload, POST), 1 decision.** KLM ≈ 21 s (*Est.*, upload 3 s).
Totals ("show in class"): **3 clicks (row, choice, submit), 0 fields, 2 screens, 1 wait.** (:387, :547). KLM ≈ 11 s.
Notes: no confirm dialog. Several photos of a handwritten homework cannot be sent in one go (`files?.[0]`, :415). Resubmit is allowed until reviewed (:322-328, :156-158).

---

## S-c  Student: open a class material and get back to the dashboard

Entry: `/dashboard` → `ClassHistoryTile.tsx` → `MaterialViewer.tsx`.

| # | Screen | Action | Typed | Wait | Decision | Ref |
|---|---|---|---|---|---|---|
| 1 | /dashboard | Scroll to "recent classes". Materials show **only under the newest class** (index 0) | - | - | - | ClassHistoryTile.tsx:177 |
| 2 | /dashboard | Click material row ("Open PDF" / "Open"). For a `link` material the label is "Open class" and it goes to the class page instead of the link | - | route change + PDF load | - | :180-202 (href :182) |
| 3 | /dashboard/materials/:id | Read the PDF (viewer toolbar: zoom, pen, highlights, download) | - | - | - | MaterialViewer.tsx:768-899 |
| 4 | same | Click "Dashboard" back link. It is a plain `<a href="/dashboard">`, not `<Link>`: **full page reload**, lands at top of dashboard, loses scroll position. Text label is hidden below 640 px (icon-only arrow) | - | full document load | - | MaterialViewer.tsx:727-733 (`hidden sm:inline` :732) |

Totals (newest class): **2 clicks, 0 fields, 2 screens, 1 hard reload, 2 waits.** KLM ≈ 9 s (*Est.*).
Older class: **3 clicks** (class row → class page → material, ClassDetailStudentClient.tsx:273-292), and back still goes to `/dashboard`, not the class. HTML materials have the same back link (HtmlMaterialViewer.tsx:29-35). Error state also uses `<a href="/dashboard">` (MaterialViewer.tsx:713-717).

---

## S-d  Student: book a slot (1-on-1 session)

Entry: `/dashboard` → `GamesStrip.tsx` tile → `/dashboard/book` → `BookingClient.tsx`.

| # | Screen | Action | Typed | Wait | Decision | Ref |
|---|---|---|---|---|---|---|
| 1 | /dashboard | Scroll to the very bottom grid "study tools & support" (last section before announcements). "Book Session" is tile 4 of ~10, mixed with games | - | - | find the tile | DashboardScreen.tsx:276-279; GamesStrip.tsx:62-66, :120-135 |
| 2 | /dashboard | Click "Book Session" | - | route change | - | GamesStrip.tsx:148-152 |
| 3 | /dashboard/book | Subject select (default = first subject), no action needed | 0 | - | accept default | BookingClient.tsx:88, :298 |
| 4 | same | Type topic (required, e.g. "Sentence correction, ratio questions") | ~35 | - | - | :303; required :120 |
| 5 | same | Duration (default 60) and mode (default Online): accept | 0 | - | accept defaults | :90-91, :307-315 |
| 6 | same | Fill one `datetime-local` (required, at least 1 h ahead, Dhaka time). Desktop: ~12 digits. Phone: native picker, ~4-6 taps (*Est.*) | ~12 | - | pick a time | :51, :122, :317-319 |
| 7 | same | (Optional) "Add another time" up to 4 | 0 | - | - | :66-70 |
| 8 | same | Click "Send request" | - | POST | - | :323, :124 |
| 9 | same | Form clears; new card appears in "Waiting for an instructor", which is **above** the form, so the user may not see it (no toast) | - | - | - | :128, :275-291 |

Totals (request sent): **2 clicks (tile, Send) + 6-8 picker taps on phone, 2 required fields (topic, time) + 3 pre-filled selects + 1 optional note, ~47 chars, 2 screens, 2 waits, 3 decisions (tile, topic, time).** KLM ≈ 29 s (*Est.*).
Second visit is needed to finish: instructor replies later, student clicks "Confirm" on one proposed time (1 click, BookingClient.tsx:183). Confirmation dialog: none. Header is `sticky top-0` with no `pt-24` that the other student pages use for the floating nav (:147 vs ClassDetailStudentClient.tsx:210) *Est.* it may sit under the nav; verify visually.

---

## S-e  Student: find own attendance and progress

Entry: `/dashboard`.

| # | Screen | Action | Typed | Wait | Decision | Ref |
|---|---|---|---|---|---|---|
| 1 | /dashboard | Spot two **icon-only** 36 px links top-right (calendar-check = attendance, gauge = progress). Only `aria-label`, no visible text, no tooltip | - | - | guess which icon | DashboardScreen.tsx:109-129 |
| 2a | /dashboard | Click calendar-check icon | - | route change | - | :111-118 |
| 3a | /dashboard/attendance | Read three numbers per product: online used / cap, online remaining, absences of total | - | - | - | attendance/page.tsx:40; StudentAttendancePanel.tsx:38-42 |
| 2b | /dashboard | Click gauge icon | - | route change | - | DashboardScreen.tsx:121-128 |
| 3b | /dashboard/progress | Read test metrics + LexiCore | - | - | - | progress/page.tsx:37-39 |

Totals: attendance **1 click, 1 screen, 1 wait**; progress **1 click, 1 screen**; both **2 clicks (+2 back clicks), 2 screens.** KLM ≈ 4 s each (*Est.*) once the icon is found; time-to-find is the real cost.
Zero-click partial answer: "attended X of Y classes" shows inside the recent-classes tile (ClassHistoryTile.tsx:60-71) and the stat band, but is not a link.
**Defect:** attendance page is dark (`SLATE #1A0507`, attendance/page.tsx:29; tokens.ts:24) while the panel uses dark text `#0F172A` and no card background (StudentAttendancePanel.tsx:17,35). Numbers are close to invisible (contrast ~1.1:1, *Est.* from hex values). The page also has no per-class attendance list (summary counts only). Locked users do not see the icons (:110, :120).

---

## A-a  Admin/instructor: take attendance for today's class

Entry: `/admin` → sidebar "Today" → `TodayClient.tsx` cockpit → `today/AttendanceSection.tsx`.

| # | Screen | Action | Typed | Wait | Decision | Ref |
|---|---|---|---|---|---|---|
| 1 | /admin | Click "Run today's class" primary action, or sidebar Run > Today (group open by default). Super admin: `/admin` first redirects to `/admin/super`, so use the sidebar. Mobile: bottom tab "Today" | - | route change; server fetches today + batches | - | admin/page.tsx:293, :387; admin-nav.ts:65; AdminSidebar.tsx:25; today/page.tsx:20,:33 |
| 2 | /admin/today | Cockpit auto-picks the live class (else next, else latest). If the class is live the Attendance accordion is already open. Roster loads | - | roster GET | - | TodayClient.tsx:245; today-cockpit.ts:53-74; useRoster.ts:59 |
| 3 | same | Click "Mark all present" (desktop in the section; phone: sticky bottom bar opens the section and marks in one tap) | - | one PUT | - | AttendanceSection.tsx:143; TodayClient.tsx:198-203; useRoster.ts:148-185 |
| 4 | same | For each exception tap the student row. Cycle: none → present → online → absent → none. After mark-all, absent = 2 taps, online = 1 tap. Online skipped for capped students | - | autosave 350 ms debounce, per row | which students | today-cockpit.ts:228-235; AttendanceSection.tsx:109-114; useRoster.ts:32, :129 |
| 5 | same | No save button; footer says "saved automatically". Warns on tab close while saving | - | - | - | AttendanceSection.tsx:97-100; TodayClient.tsx:85-90 |

Totals (everyone present): **2 clicks (nav + Mark all), 0 fields, 1 screen, 2-3 waits.** KLM ≈ 9 s (*Est.*).
Totals (example class of 20, 2 absent, 3 online, *Est.* numbers): **1 + 1 + 2×2 + 3×1 = 9 clicks**, ≈ 28 s.
Not live (before/after the class): Attendance accordion is closed, **+1 click** (TodayClient.tsx:181-185; default open is Materials before, Wrap up after, today-cockpit.ts:53-60).
Ambiguity: the roster says "Not marked counts as present until marked absent" (AttendanceSection.tsx:100), yet mark-all exists and only changes unmarked rows (useRoster.ts:151-153); an admin cannot tell whether Mark all is needed. Confirmation dialogs: none.

---

## A-b  Admin/instructor: post a homework to a class

Entry: `/admin` → Today → `today/HomeworkSection.tsx`.

| # | Screen | Action | Typed | Wait | Decision | Ref |
|---|---|---|---|---|---|---|
| 1 | /admin → /admin/today | Same nav as A-a #1 | - | route change | - | admin/page.tsx:293; today/page.tsx:20 |
| 2 | /admin/today | Click "Homework" accordion header. It is never open by default (default = materials / attendance / wrap up) | - | - | - | TodayClient.tsx:173-175; today-cockpit.ts:53-60 |
| 3 | same | Type title (placeholder "RC 6: questions 1 to 12") | ~25 | - | - | HomeworkSection.tsx:77 |
| 4 | same | Type instructions (textarea) | ~60 | - | - | :81 |
| 5 | same | Set due date, `datetime-local`, **empty by default** (desktop ~12 digits; phone picker 4-6 taps *Est.*) | ~12 | - | pick deadline | :28, :86 |
| 6 | same | Batch select: pre-filled from the class; subject/product/class link come from the class | 0 | - | accept default | :29, :90-93, :39-47 |
| 7 | same | Click "Post homework". All 3 fields required | - | POST | - | :34, :97 |
| 8 | same | Toast "Homework posted", form clears, row appears in list | - | - | - | :50-51; TodayClient.tsx:177 |

Totals: **3 clicks (nav, accordion, Post), 3 required fields (+1 prefilled select), ~97 chars, 1 screen, 2 waits, 1 decision (deadline).** KLM ≈ 46 s (*Est.*; typing dominates).
Gaps: no way to attach a material/file to the homework here (the form has no attachment field), no due-date presets, no "same as last time" template. The "Class page" link opens the full page in a new tab, not required. Confirmation: none. Mark-completed has a confirm dialog but is not part of this task (TodayClient.tsx:215-223). Separate library page `/admin/homework` exists (`HomeworkClient.tsx`), not traced.

---

## A-c  Admin/instructor: upload a material to a class

Entry: `/admin` → Today → `today/MaterialsSection.tsx`.

| # | Screen | Action | Typed | Wait | Decision | Ref |
|---|---|---|---|---|---|---|
| 1 | /admin → /admin/today | Same nav as A-a #1 | - | route change | - | admin/page.tsx:293 |
| 2 | /admin/today | "Materials" accordion is open only before the class starts; after/during the class +1 click | - | - | - | TodayClient.tsx:164-166; today-cockpit.ts:55 |
| 3 | same | Click native "Choose file" (or drag a file onto the dashed box). Accepts PDF and HTML only | - | - | - | MaterialsSection.tsx:182-189, :164-167 |
| 4 | OS picker | Choose file (1 OS click). Title auto-filled from file name, "Added by" prefilled with admin name, subject/product/batch/access inherited from the class | 0 | - | - | :59-67, :50, :227 |
| 5 | same | Click "Add to this class" (disabled until a file or link exists) | - | R2 upload with progress + POST | - | :223-225, :95-117 |
| 6 | same | Toast "Material added to this class", form resets, row listed | - | - | - | :119-121; TodayClient.tsx:168 |

Totals (during/after class): **4 clicks incl. OS pick + 1 nav = 5; 1 field (file), 0 chars, 1 screen, 2 waits.** KLM ≈ 22 s (*Est.*, upload 4 s). Before class: 4 clicks (accordion already open). Pasting a link instead: 1 field (~40 chars), +0 OS pick.
Notes: docType, number and topic are guessed from the file name (:104-113). Images, DOCX, PPTX are rejected (`accept` at :185, `classifyMaterialFile`). One file per add. Confirmation dialogs only on Delete (:141-146), not on add. Detach vs Delete buttons sit next to each other (:259-260); the Delete button is icon-only with aria-label only.

---

## Summary

| Task | Clicks | Fields (typed chars) | Screens | Worst friction |
|---|---|---|---|---|
| S-a join live | 1 | 0 (0) | 1 (+Meet tab) | popup can be blocked after await; no fallback link (NextClassTile.tsx:152) |
| S-a recording | 3 (+play) | 0 (0) | 3 | recording chip is not a link; class page in between (ClassHistoryTile.tsx:22-28, :131) |
| S-b homework submit | 5 (3 if "show in class") | 1 file (0) | 2 | extra mode-choice step; one file only (AssignmentDetailClient.tsx:375, :415) |
| S-c material + back | 2 (3 older class) | 0 (0) | 2 + hard reload | back is `<a>` full reload to dashboard top; label hidden on phone (MaterialViewer.tsx:727-733) |
| S-d book slot | 2 (+6-8 picker taps on phone) | 2 req (~47) | 2 (+1 return visit to confirm) | tile buried at bottom of dashboard; datetime-local entry (GamesStrip.tsx:62; BookingClient.tsx:51) |
| S-e attendance + progress | 2 (1 each) | 0 (0) | 2 | icon-only links; attendance panel dark text on dark bg (DashboardScreen.tsx:109-129; StudentAttendancePanel.tsx:17,35) |
| A-a attendance | 2 (9 for a 20-student example) | 0 (0) | 1 | 3-state tap cycle; "not marked = present" ambiguity (today-cockpit.ts:228; AttendanceSection.tsx:100) |
| A-b post homework | 3 | 3 (~97) | 1 | no default due date; accordion closed; no attachment (HomeworkSection.tsx:28; TodayClient.tsx:173) |
| A-c upload material | 4-5 (incl. OS pick) | 1 file (0) | 1 | accordion closed after class starts; PDF/HTML only (TodayClient.tsx:164; MaterialsSection.tsx:185) |

## Top 8 friction points (ranked by impact / effort)

1. **Attendance page unreadable (S-e).** Panel text `#0F172A` with no card background on the `#1A0507` page. Fix: give each product card a `rgba(250,245,239,0.04)` background and cream text (`#FAF5EF` / `rgba(250,245,239,0.64)`), as the dashboard tiles do. `components/lms/StudentAttendancePanel.tsx:17,33-35` (page bg `app/dashboard/attendance/page.tsx:29`). Effort: 10 min.
2. **Attendance and progress hidden behind unlabeled icons (S-e).** Fix: replace the two icon buttons with text links "My attendance" / "My progress", and make the "attended X of Y classes" line link to `/dashboard/attendance`. `DashboardScreen.tsx:109-129`, `ClassHistoryTile.tsx:60-71`.
3. **Recording takes 3 clicks plus play (S-a).** Fix: make the "recording" chip a direct `<Link>` to `/dashboard/classes/:id/recording` (stop propagation from the row link), and always show "Watch latest recording" for the newest available one, not only a partial watch. `ClassHistoryTile.tsx:22-28, :75-109`; `dashboard-data.ts:783-799`.
4. **Back from a material is a hard reload to the dashboard, label hidden on phones (S-c).** Fix: use `<Link>` plus `router.back()` fallback, always show the word "Back", return to the class the user came from. `MaterialViewer.tsx:727-733, :713-717`; `HtmlMaterialViewer.tsx:29-35`.
5. **Homework submit has a mandatory mode step and one file only (S-b).** Fix: show the file box directly (open the picker on first tap) with "I'll show it in class" as a small text link; allow multiple images (`multiple`, upload each). Saves 1 click and fixes the multi-page photo case. `AssignmentDetailClient.tsx:375-394, :412, :415`.
6. **Posting homework costs ~97 typed characters and an empty due date (A-b).** Fix: default due to the next session of the same batch (or +7 days 23:59 Dhaka); open the Homework accordion by default for `after` phase when none is posted (the `attention` flag already exists); add "copy last homework" prefill. `today/HomeworkSection.tsx:28`; `TodayClient.tsx:173-175`; `lib/lms/today-cockpit.ts:53-60`.
7. **Booking is buried and ends silently (S-d).** Fix: add a "Book a session" link in the masthead digest or next to the nav; suggest 3 quick-pick slots (e.g. tomorrow 6 pm) instead of bare `datetime-local`; show a toast and scroll to the new "Waiting" card after Send; use the same top padding as other student pages. `GamesStrip.tsx:62-66`; `BookingClient.tsx:51, :128, :147`.
8. **Attendance cycle is slow for exceptions and the rule is unclear (A-a).** Fix: tap toggles present/absent only; online as a small secondary control (or long-press); reword line 100 to say whether unmarked students count, and hide "Mark all present" once nobody is unmarked. Also open the Attendance accordion for the active class when it is not live and none is marked. `lib/lms/today-cockpit.ts:228-235`; `today/AttendanceSection.tsx:100, :109-114, :143`; `TodayClient.tsx:181-185`.

Runners-up (not ranked): material upload accepts only PDF/HTML and one file (`MaterialsSection.tsx:185`); Meet `window.open` after await can be blocked, add a visible fallback link once the join succeeds (`NextClassTile.tsx:152`); super admin `/admin` redirect to `/admin/super` adds a step before Today (`app/admin/page.tsx:387`).

## Proposed budgets (for `flow-test`)

| Flow | Today | Target |
|---|---|---|
| S-a recording | 3 clicks | 1-2 |
| S-b submit (upload) | 5 | 4 |
| S-c material + back | 2 + reload | 2, no reload |
| S-e attendance | 1 (icon, unreadable) | 1 (labeled, readable) |
| A-b post homework | 3 clicks, ~97 chars | 3 clicks, ~85 chars |

## Assumptions not verified

No running app: waits, popup blocking, phone picker taps, and nav overlap are *Est.* Roster size (20) and exception counts are illustrative. `/admin/homework` and `/admin/materials` library pages (`HomeworkClient.tsx`, `MaterialsClient.tsx`) were not traced; the cockpit path is the shortest by code reading. Contrast ratio for the attendance page is computed from hex values, not measured.
