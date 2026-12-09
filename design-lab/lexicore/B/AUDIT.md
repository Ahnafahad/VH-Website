# Stage B audit (cut, merge, demote; nothing is added)

Method: the 390px screenshots in `shots/now-*` (dark and light, a seeded lab learner on a throwaway SQLite DB), plus the screen code.
Rule for every item: it removes, merges or demotes something. Where a thing is "kept", it is kept as is.
Legend: **CUT** removed from the screen. **MERGE** folded into another element. **DEMOTE** stays, but quieter or one step deeper. **KEEP**.

## §1 Impeccable (critique, then distill/quieter): per screen, ranked

### Home (`home/HomeScreen.tsx`, 1650px tall at 390px = two and a half screens)
1. **CUT** the "VH Website" back link above the name (`<Link href="/">`): a website link inside an app shell. Not a learning action.
2. **CUT** the inline Daily Message card (`DailyMessage`): the same text is already shown once a day by the dossier overlay (`DailyBrief`). Two surfaces for one message.
3. **CUT** "Your Sessions" list (`SessionRow` x3): it repeats the Recommended card (Repeat Offenders) and the Due stat, and adds two more rows asking for a decision.
4. **MERGE** the mastery histogram (inside the goal card) and "Word Mastery" bar (page foot) into one: the segmented bar plus legend, directly under the goal. The histogram is a third mastery view (it also appears on Profile).
5. **CUT** "total words" counter next to the histogram (it is the `36` in "36 / 805").
6. **CUT** the "This week" stat (415 pts): the Board screen owns weekly points. Stats strip becomes Streak and Due.
7. **CUT** the "Clear the backlog before it grows." outcome row in the Recommended card: it restates the reason line above it.
8. **DEMOTE** Total points: kept, smaller, in the header (one number, no "TOTAL PTS" eyebrow plus "pts" unit twice).
9. **DEMOTE** the Weekly challenge into a single quiet line under the mastery bar (title and count only; no icon tile).
10. **DEMOTE** the free-plan Upgrade row to the foot of the page, one line (gold today; stays a quiet text row; crimson only if it becomes a button).
11. **MOVE** the help "?" circle to Profile (Help is not a daily action; its 44px target currently sits in the header beside points).
12. **KEEP** Recommended card (the one primary action), the greeting name button (opens Profile), the goal ring.

### Study (`study/StudyScreen.tsx`)
1. **CUT** "Today's Briefing" (2 cards): the same recommendations Home gives. Study is the library.
2. **CUT** the "Review" tab (and its badge `17`): Review is reachable from Home (Due stat and the recommended card) and has its own route. Two tabs left: By Theme, By Letter.
3. **DEMOTE** the syllabus filter row: shown only when the learner can choose between 2 or more syllabuses (a single "WordSmart" chip is a control with no choice).
4. **MERGE** the letter tile's three chips (studied / learned / total) into one line "learned / total".
5. **CUT** the unit card's gradient (`linear-gradient(135deg ... rgba(20,20,20,.9))`): flat surface.
6. **KEEP** unit accordions, theme rows, "Resume" on the current theme.

### Review (`review/ReviewScreen.tsx`, the card session)
1. **CUT** the "SRS Review" caption in the header (jargon; the counter "1 / 12" says it).
2. **CUT** the ambient radial glow on the card.
3. **MERGE** level pill + due-state icon + part of speech into one line: part of speech only (the level is shown on the back, after the answer, if at all).
4. **CUT** the "Tap to reveal definition" hint under the word on the card, keeping the `aria-label`; the card is already the only thing to tap. (Kept once, as the single hint below the card.)
5. **CUT** the gold glow on the progress bar.
6. **KEEP** card, three ratings (they are the one decision after reveal), counter.

### Practice (`practice/PracticeScreen.tsx`)
1. **CUT** the header artwork (Select Units hero medallion): decoration beside a title.
2. **CUT** "Today's Briefing" (duplicate of Home / Study).
3. **DEMOTE** the "Exam Mode (IBA style)" locked card to one muted line ("Exam mode unlocks at Advanced") with no card chrome.
4. **MERGE** the subtitle ("Select a whole unit or pick individual themes to include") into the section label "3 units, 6 themes".
5. **KEEP** By Unit / By Letter, the unit list, the sticky "Start Practice" bar (the one primary action).
6. **FIX** sticky Start bar sits on top of the bottom nav edge; give it its own surface and a gap above the nav.

### Profile (`profile/ProfileScreen.tsx`, 2127 lines, 1970px tall)
1. **CUT** the second avatar medallion floating right of "Word progress" (decor, no meaning).
2. **DEMOTE** the badge wall: show earned badges and the next 4 locked, with "Show all 27". Today 22 grey locked tiles are 55% of the screen.
3. **DEMOTE** "The Lexicon" word list: first 12 rows then "Show all words" (36 rows today, 1000+ in production).
4. **MERGE** Statistics (3 cells) and Word progress into one block: points, streak, best streak, then the single progress bar.
5. **MOVE IN** Help link (from Home) into Settings tab as a plain row.
6. **KEEP** Profile / Settings tabs, name, avatar.

### Leaderboard (`leaderboard/LeaderboardScreen.tsx`)
1. **CUT** the "Your rank" card: the list already highlights "Nadia Rahman . you" with rank 6.
2. **CUT** the 3D podium image above the three podium cards: the cards are the podium.
3. **CUT** the ghost numeral behind each podium card (the "II" watermark).
4. **KEEP** tabs (This Week / All-Time / Hall of Fame), podium cards, ranking rows with the own row highlighted.

### Help (`help/HelpScreen.tsx`)
1. **DEMOTE** the "Want a guided tour?" card to one text row (Take the tour).
2. **CUT** the "HELP & GUIDES" eyebrow above the title.
3. **MERGE** "Flashcards & SRS" and "Flashcard Flow" (two accordions on one topic) is a content change and is **not done** here; flagged for the copy pass (Stage A).
4. **KEEP** the accordion list.

### Shell and nav
1. **CUT** the frosted bottom bar (`backdropFilter: blur(8px)`, rgba): solid `--color-lx-surface`. (The kit bans glass.)
2. **CUT** the `lexicon-pattern` / `charcoal-grain` overlay (fixed, full screen, 2.5% opacity) in the shell layout: invisible noise that costs a fixed full-screen layer on cheap Android.
3. **KEEP** five tabs (Home, Study, Practice, Board, Games). Profile stays reached from the name on Home.

## §2 Unslop (generic, template-like, "website in a phone")

| Finding | File and element | Fix |
|---|---|---|
| Eyebrow caps on everything (0.55-0.6rem, 0.14em tracking): "TOTAL PTS", "STREAK", "DUE", "THIS WEEK", "TODAY'S GOAL", "MASTERY", "WORD MASTERY", "YOUR SESSIONS" | `HomeScreen.tsx` (7 eyebrows) | Keep 3 at most; sentence case for the rest, 11px floor |
| Card inside card inside card | `HomeScreen` hero card holding ring + histogram; `NextAction` card holding art, topline, outcome row | One card per job; flat rows elsewhere |
| Gradient and glow decoration | `StudyScreen` unit card gradient; `ReviewScreen` radial glow, progress-bar glow; `HomeScreen` "ambient glow" div | Cut |
| Hover logic on a touch app (sticky hover) | `HomeScreen` `SessionRow`, `MasteryHistogram` (`onMouseEnter`) | Removed with the cuts |
| Hex literals in TSX | `StudyScreen` `#f97316`; `PracticeScreen` `#f97316`; `ReviewTab` `#38bdf8`; `LeaderboardScreen` `#C0C0C0`, `#CD7F32`; `ProfileScreen` 12 literals | Swap to `--color-lx-*` tokens where touched |
| A "back to the website" link | `HomeScreen` top bar | Cut |
| Identical icon-circle buttons (28px circles with 44px hit area) used for help and profile | `HomeScreen` | Help moves; profile remains as the name |
| 35 distinct font sizes, 8 of them under 10px | all screens | See `TYPE.md` |

## §3 Hierarchy: entry point, eye path, one primary action

| Screen | Entry point | Eye path | The one primary action |
|---|---|---|---|
| Home | Name + Recommended title | name > recommended title > its button > goal ring > streak/due | **Start the recommended session** (ivory button) |
| Study | "Study" title | title > open unit > theme with Resume | **Open the next theme** (Resume row) |
| Review | The card word | word > reveal > rating | **Reveal, then rate** (card tap, then 3 ratings) |
| Practice | Unit list | selection > sticky bar | **Start Practice** (sticky ivory bar) |
| Profile | Name + avatar | name > points and streak > progress | **None (read-only view).** Settings tab holds the actions; Edit name is the only control on Profile |
| Leaderboard | Own row (highlighted) | podium > own row | **None (read-only).** Focus is your row |
| Help | The first question | list | **Open a question** |

Two screens (Profile, Leaderboard) are read-only by nature. Giving them a made-up CTA would add. They keep zero primary actions and say so; the plan's "exactly one" is met as "one or none, never two".

## §4 better-interface cross-check (merged, de-duplicated)

Ranked list across §1 to §3 plus accessibility, layout, writing and polish. Rank = how much it improves a phone session x how cheap it is.

1. Home: cut sessions list, daily message, VH link, this-week stat, outcome row (-45% height).
2. Home and Profile: one mastery view each (bar), histogram gone.
3. Study and Practice: briefing cards gone (Home owns "what next").
4. Study: Review tab gone (two tabs).
5. Profile: badge wall collapses to earned + next 4; lexicon collapses to 12.
6. Leaderboard: rank card, podium image, ghost numerals gone.
7. Type scale: 35 sizes to 8, floor 11px (accessibility: 8.8px labels fail the "large text / zoom" target).
8. Contrast: muted text on surface was checked in B0 (>= 4.5:1). New 11px labels use `--color-lx-text-muted` (9E9C96 on 191817 = 6.5:1 dark; 64625D on FFFFFF = 6.0:1 light) and secondary in light mode; no new colours.
9. Hex literals in TSX replaced by tokens in every touched file.
10. Nav bar solid; shell noise overlay removed.
11. Review: one hint, no level pill, no glow.
12. Practice: Start bar clears the nav; exam-mode line.
13. Help: tour row; Help link moves to Settings.
14. Writing: sentence case eyebrows ("Today's goal" not "TODAY'S GOAL"), no jargon in headers ("SRS Review" gone).
15. Not done: merge the two flashcard help topics (content, Stage A); desktop sidebar restyle (mobile first, no change).

## §5 mobile-native

| Item | State | Action |
|---|---|---|
| Tap highlight | already fine | `.lx-root` sets `-webkit-tap-highlight-color: transparent` and `touch-action: manipulation` |
| Sticky hover | fix | `SessionRow` and `MasteryHistogram` hover state removed with the cuts; remaining `onMouseEnter` in Games/Deadline banner are out of stage scope (logged) |
| 100vh | already fine | shell uses `100dvh` |
| Safe areas | fix | top: Home and Study use fixed `2rem`/`pt-12` under a `black-translucent` status bar: now `max(2rem, env(safe-area-inset-top))`; bottom already handled in nav and `<main>` |
| Input zoom (iOS, font-size < 16px) | fix | profile search and name inputs below 16px: set 16px floor for `input` inside `.lx-root` on touch (`@media (pointer: coarse)`) |
| Pull-to-refresh / overscroll | fix | `overscroll-behavior-y: none` on `html:has(.lx-root)` so a downward drag on the app does not reload it or bounce the nav |
| Long-press selects button text | fix | `user-select: none` and `-webkit-touch-callout: none` on `.lx-root` buttons, tabs, nav |
| Status bar / theme colour | already fine | `viewport.themeColor` and `black-translucent` set in `vocab/layout.tsx` |
| Laggy taps | already fine | `touch-action: manipulation` |
| Real hardware | not done | needs the client's phone; listed in the phone checklist |
