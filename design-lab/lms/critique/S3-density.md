# S3 - Information density critique: student dashboard (phone first)

Method: `critique-information-density` (cognitive load, content priority, scanning, progressive disclosure).
Source: `design-lab/lms/shots/baseline/{empty,normal,heavy}-{390,768,1440}.png`; component order from `src/components/lms/DashboardScreen.tsx`.
Builds on `audit/happy-path.md` (does not repeat its top 8: unlabeled icons, recording chip, homework mode step, booking buried, etc. Where a finding here touches one, it says so).
All heights are estimates read from the 390 px shots (y = px from top of the full-page image, +/- 5 %). Shot heights: normal 5728, heavy 7831, empty 3629. About 1,130 px at the bottom of every shot is a near-black block after the maroon `<main>` ends (normal y~4600, heavy y~6700, empty y~2495). It holds only the copyright and legal links. It is probably the site footer plus min-height, or a screenshot artefact. Check it, because if it is real it is pure dead scroll. "Main height" below excludes it.

Fold reference: a mid-range Android viewport is about 360 x 640-720 after browser chrome. First screen = y 0-700.

## 1. Section inventory (DashboardScreen.tsx order, phone)

Heights are normal / heavy / empty. "-" = not rendered.

| # | Section (component) | y start (normal) | Phone height n / h / e | Verdict | Reason |
|---|---|---|---|---|---|
| 0 | Fixed-nav clearance (`pt max(6rem..)`) | 0 | 95 / 95 / 95 | KEEP | Needed for the floating nav; could shave ~20 px. |
| 1 | `MockBanner` (showMocks) | 96 | 140 / 140 / - | MERGE-with Mocks tile (study tools); promote to top only when a mock is open or <48 h away | It always says "Your mocks and results / Open Mocks" with no date. It costs 140 px of prime space and duplicates the Mocks row at the bottom. |
| 2 | Utility icons (attendance, progress, settings) | 250 | 45 / 45 / 45 | MERGE-with masthead (right of the greeting line) | Own row of dead right-aligned space. Labels are covered by the earlier audit. |
| 3 | Product toggle (>1 product) | 296 | 40 / 40 / - | KEEP | Needed, but merge into the same row as the utility icons. |
| 4 | `MomentumMasthead` (date, ID, greeting, digest) | 340 | 215 / 215 / 150 | KEEP-TOP (compress to ~150) | The digest ("2 homework due, 1 recording unwatched, streak") is the best "what now" line on the page. The 2-line H1 is expensive. |
| 5 | `LockedBanner` | - | not in shots | KEEP | Only when locked; not in the sample data. |
| 6 | `SubjectsStrip` | 565 | 430 / 755 / 400 | MERGE-with Homework (subject becomes a filter chip row of ~70 px) | Tall full-width cards whose only content is "N homework due". It repeats the digest and the homework tile. In the empty state it shows 3 x "Open ->". |
| 7 | Next-class tile (`NextClassTile` + "next class" marker) | 1005 | 335 / 410 / 120 | KEEP-TOP | The answer to "join class". It sits at y~1005, about 1.5 screens down. Needs to be first or second. |
| 8 | `WeekStripTile` | 1345 | 130 / 130 / 120 | MERGE-with next class (one "Today / this week" block) | Seven day dots carry little information. In the empty state it is 7 bare dates. |
| 9 | `StatBand` (4 stats) | 1490 | 240 / 235 / 225 | MOVE-to-subpage (/dashboard/progress); leave a 1-line strip | Four giant numerals, none actionable. Streak is a duplicate (see F5). |
| 10 | `ResultsHub` | 1760 | 390 / 560 / - | KEEP (collapse to the headline score + rank + "All results"; subtests on tap) | Answers "check result". Too tall for a glance. |
| 11 | `HomeworkTile` | 2170 | 210 / 890 / - | KEEP-TOP (cap at 3 rows + "All 9 ->") | Answers "do homework". Currently at y~2170, after 7 other blocks. Heavy shows all 12 rows. |
| 12 | `DashboardLeaderboardWidget` | 2400 | 360 / 335 / 280 | MERGE-with Results (a "#14 of 86" line + link); full board to the results page | Top-5 strangers have low actionability. It shows in the empty state too (see section 4). |
| 13 | `ClassHistoryTile` (resume + recent classes) | 2775 | 415 / 400 / - | KEEP (move "Resume" up to Now; cap recents at 3) | Resume watching is a primary action and sits at y~2800. |
| 14 | `UpcomingTestTile` | 3215 | 125 / 190 / - | MERGE-with Now (an "open now" test becomes a banner); future tests become 1 line under Results | Heavy: "FBS ... open now" is at y~4660, nearly the last item. |
| 15 | `GamesStrip` "study tools & support" (7-8 rows) | 3350 | 900 / 1150 / 620 | KEEP (re-lay out as a 2-column tile grid) | These are the Explore destinations. At 120 px per row, one-column rows are 20 % of the page. |
| 16 | `AnnouncementsTile` | 4290 | 220 / 590 / - | KEEP-TOP when pinned or <48 h old (1-line ribbon); otherwise a collapsed "Older (n)" at the bottom | "Friday class moves to 9 PM" is time-critical and lives at y~4300. |
| - | Bottom padding `pb-24` | - | ~85 | KEEP | |

Totals, main only: normal about 4,600 px, heavy about 6,700, empty about 2,500 (image heights minus the dead block). A normal-state student must scroll about 6.5 phone screens.

## 2. Ranked findings

**F1 (high). The next class is not above the fold and the primary action is invisible.**
Evidence: normal-390, "next class" marker at y~1005, countdown y~1195-1250. The sequence above it is MockBanner (y96-218), icons (y270), toggle (y310), masthead (y340-540) and the subjects list (y565-965). The join button is not on screen at all in this state, because the window opens 15 min before. Even on a tall 800 px viewport, the first screen has no class info.
Fix: order Now = compact masthead -> next class (title + countdown + Join) -> homework. Move subjects out of the way (F2), demote MockBanner (F9). The class tile should start at y<=300.

**F2 (high). `SubjectsStrip` is the most expensive non-actionable block and duplicates other content.**
Evidence: normal-390 y565-965 (about 400 px, 3 cards). heavy-390 y565-1320 (about 755 px, 6 cards, 12 % of the page). empty-390 y330-730 (3 cards, each only "Open ->"). Each card says "N homework due", and that count is already in the masthead digest (y~480) and again in the homework list.
Fix: replace with a one-row horizontally scrollable chip strip (icon + name + count badge, ~64 px) just above homework. It doubles as a filter or link to the subject page. Saves about 340 px (normal) and 690 px (heavy).

**F3 (high). Time-critical items are at the bottom: announcements, open tests, resume.**
Evidence: normal-390 pinned announcement "Class timing change on Friday" (y~4300-4400). heavy-390 "FBS Full-Length Diagnostic ... open now" (y~4660, green dot, truncated). "Resume: Algebra" (normal y~2800). The masthead says "1 test open now" (heavy y~483) but it is not a link to the test.
Fix: a single "Now" zone ribbon (max 2 rows, 56 px each) shows (a) a pinned or <48 h announcement, (b) a test that is open now, (c) the resume row. All other announcements collapse into "Older (n)" at the bottom.

**F4 (high). Heavy homework is an uncapped 12-row list (about 890 px) with a "pending" label on nearly every row.**
Evidence: heavy-390 y2768-3655 (homework header y~2768). Two overdue and two "due soon" items are mixed in with eight on-track rows and two "submitted". Every row repeats the word "pending" (noise: it is the default state) and the mono due line. Three titles are truncated to the same "Quantitative Reasoning and Data Sufficiency: Adva..." so they cannot be told apart.
Fix: show the 3 most urgent (overdue first, then due soon), then "9 more ->". Drop the "pending" word, and show a chip only for non-default states (overdue, due soon, submitted). Put the due date in the same line as the title. Truncate in the middle or wrap to 2 lines.

**F5 (med). The same number is shown three times or more.**
Evidence: streak = masthead "4-day streak" (normal y~515), stat band "4 day streak" (y~1575), LexiCore row "4-day streak" (y~3490). Rank #14 = stat band (y~1555), results "rank #14 of 86" (y~1830), leaderboard "14 ... you" (y~2685). Homework due = masthead, subjects, homework tile. Attendance = "88%" (y~1580) and "attended 14 of 16" (y~2830).
Fix: one canonical place per fact. Streak lives in the masthead only. Rank lives in Results only. Attendance lives in the one-line progress strip. Remove it from the LexiCore description line.

**F6 (med). Study tools block: 7-8 equal-weight 120 px rows, uniform, in a boxed card.**
Evidence: normal-390 y3350-4270 (about 900 px); heavy-390 y4830-5980 (about 1150 px, 8 rows with FBS Accounting and Redline). Each row has icon + title + mono sub line. LexiCore (daily habit) has the same weight as Essays and Mocks. The boxed card makes this the visually heaviest block while it is the least urgent.
Fix: a 2-column grid of compact tiles (icon + title + one number, about 88 px high) = 4 rows, about 360 px. Order by use: LexiCore, Zap, Marathon, Sprint, then Essays / Redline / Mocks, with Book Session as a quiet text link in the Now zone footer (this also helps audit item 7).

**F7 (med). Stat band: four giant numerals with equal weight, none actionable, and one overflows.**
Evidence: normal-390 y1490-1730. Numerals (about 48 px serif) outweigh the H1. Heavy-390 y~1690 (heavy image): "128,450" runs to the right edge of the 390 px viewport and is clipped (x~388). The empty state shows four em-dashes (empty-390 y1085-1305), about 225 px of nothing.
Fix: collapse into one strip, about 56 px: "88% attendance - #14 last test - 4-day streak" with a link to /dashboard/progress. Use compact number formatting for points (128k) or move points into the LexiCore tile. In the empty state, hide the band entirely.

**F8 (med). Results card is a mini report, 390-560 px, with long wrapping labels.**
Evidence: normal-390 y1760-2150: title, score/rank/percentile line, 3 subtest bars, 2 history rows, link. Heavy-390 y~2240-2720: a 3-line mock title and 4 subtests with wrapping names ("Mathematics and Quantitative Reasoning" on 2 lines).
Fix: show headline only: mock name (1 line, truncate), "71.5/100 - #14 of 86", a small delta vs the previous mock (e.g. "+5.5"), and "Details ->". Subtests and history load on the results page or in an expander. About 150 px.

**F9 (med). MockBanner is permanent, undated and duplicated.**
Evidence: normal-390 and heavy-390 y96-218. The label "MOCK ACCESS / Your mocks and results / Open Mocks" gives no next-mock date. Mocks are repeated as the last tool row (normal y~4230).
Fix: show only when a mock is open or within 48 h, with the date and a time-left line ("Mock 6 opens Thu 17 Dec"). Otherwise remove it and use the tool tile.

**F10 (med). Leaderboard shows strangers' scores and contradicts the empty state.**
Evidence: normal-390 y2400-2760: 5 rows + you + link (360 px). Empty-390 y~1345-1620: stats are dashes (no results) yet the board shows "14 - Tahmid Rahman - you - 71.5". Either sample-data leakage or a real bug (a user with no results gets a rank).
Fix: fold into Results as "#14 of 86 - view board". Do not render the widget when the student has no scored result. Please verify the data path in `DashboardLeaderboardWidget`.

**F11 (low-med). Scanning: 14 identical italic section labels, mixed card vs flat styles.**
Evidence: all 390 shots. Every section opens with the same italic serif label + hairline, and sections are separated only by about 40 px of space. Cards (boxes) are used for subjects, next class and tools, while results, homework and leaderboard are flat lists. Boxed = least urgent, flat = most urgent, which inverts the hierarchy.
Fix: three zone headers (Now / Progress / Explore) in a larger, distinct style (small caps or a thicker rule); inside a zone keep the quiet labels. Give the primary Now items the card treatment and make Explore tiles quieter.

**F12 (low). Recent classes: uneven rows and a hidden hit target.**
Evidence: normal-390 y2790-3180: row 1 has a "Lecture Sheet - Open PDF" sub row, others none; the % watched (40%) sits in the date column. Heavy shows 5 rows. The audit already notes the chip is not a link.
Fix: cap at 3 rows with a uniform layout (subject chip, title, date, state icon: unwatched dot / % ring); attach the lecture-sheet link as a small icon on the same row, not a sub-row.

## 3. Proposed phone zone order

Zone 1, NOW (answers "what do I do now?")
- Ribbon (0-2 rows, 56 px each): pinned/new announcement, test open now, resume-watching row.
- Compact masthead: greeting on one line + digest chips + utility links + product toggle.
- Next class (+ this-week dots folded in as a 3-dot "today/tomorrow" line).
- Homework (top 3 + "All n").
- Subject chip row (filter/jump) placed under the homework header, not before it.

Zone 2, PROGRESS (check results)
- One-line progress strip (attendance / last rank / streak) -> /dashboard/progress.
- Latest result card (headline only, with rank and a link to the board).
- Recent classes (3 rows).
- Next test, 1 line (only if one exists).

Zone 3, EXPLORE (practice and support)
- Tools 2-column grid (LexiCore, Zap, Marathon, Sprint, Essays, Redline, Mocks; Book Session as a text link).
- Older announcements, collapsed.

Estimated heights (main only):

| State | Current | Proposed | Notes |
|---|---|---|---|
| normal | about 4,600 px | about 2,000 px (-57 %) | Now ~1,200 / Progress ~310 / Explore ~500 |
| heavy | about 6,700 px | about 2,150 px (-68 %) | caps remove ~4,500 px of list |
| empty | about 2,500 px | about 1,300 px (-48 %) | see section 4 |

Rough build of the normal estimate: nav 95 + masthead 150 + ribbon 56 + next class 300 + week dots folded in 40 + homework 190 + subject chips 70 + resume/recent 3 rows 230 = Now about 1,130; strip 80 + result 170 + next test 60 = Progress 310; tools grid 370 + older announcements 70 + pad 60 = Explore 500. Next class begins at y~330 (versus 1005 today), and homework is within the first 2 screens.

## 4. State differences

**Empty (empty-390, 3629 total, main ~2495)**
- Dead content: subjects (y330-730) are three "Open ->" cards with no information, about 400 px. The stat band (y1085-1305) is four dashes and a 0 streak. The week strip (y930-1030) is bare dates. "No upcoming class scheduled" is clipped and overlapped by the Next.js dev badge (y~870, dev tool only).
- No guidance. The masthead says only "All caught up." That is wrong for a student who has done nothing yet. The page never says what to do first.
- The leaderboard contradicts the dashes (F10).
- Fix: hide the stat band, subjects detail and week strip when there is no data; promote one starter card ("Start LexiCore - 5 min" / "Your first class: not scheduled yet. Ask the admin desk"); keep the tools grid.
- Wording note: "All caught up." should read as "Nothing due yet." when no data exists at all.

**Heavy (heavy-390, 7831 total, main ~6700)**
- Everything that is a list is uncapped: subjects 6 cards (755 px), homework 12 rows (890), recent classes 5 rows, tools 8 rows (1150), announcements 8 (590, first one expanded with 190 px of body text).
- Long strings: the mock title wraps to 3 lines (y~1860-1930); the next-class title wraps to 4 lines (y~60-190 of heavy-1), which pushes the countdown down about 120 px; subtest labels wrap; homework and test titles truncate to identical prefixes.
- Overflow: "128,450" clipped at the viewport edge in the stat band (heavy y~2130); 3 product pills fit on one row.
- Cap every list (3 homework, 3 classes, 1 announcement shown, rest collapsed) and the page stays near 2,150 px even in heavy. Use 2 lines max for titles with `line-clamp-2`.

**Normal vs wider screens (768 / 1440, noted only)**
- On 1440 the 12-col bands (next class 8 + week 4, results 7 + homework 5, history 7 + tests 5) shorten the page to 3727 px, but the same priority issue holds: homework and results are in one band below the stat band. The zone order above applies there as a left column (Now) and right column (Progress), with Explore full width underneath. 768 stays one column and is 4583 px tall (normal), so it needs the same caps.
