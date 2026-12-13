# Staff admin IA: which framework, and a first-pass map

Date: 2026-12-13. Status: hypothesis to test, not a final map.
Inputs: `src/components/admin/admin-nav.ts`, `design-lab/lms/usage/usage.json` (section `staff`, 90 days), `design-lab/lms/usage/INSIGHTS.md`.

## 0. What our data already says (the facts everything below leans on)

- 13 staff: 5 instructors, 4 admins, 1 super admin. Desktop 76 %, daytime (12-17 h).
- Views are very uneven. Essay marking is the biggest job: 529 views over 3 pages (list 139, detail 186, mark 204). Then Today 378, Overview 331 (only 3 users), Tests 266, Classes 255, Materials 188, Mocks 96, Homework 88, Sprint 98 + live 63, Practice 67.
- Most of the 44 pages sit in the tail: Enrolments 22, Leaderboard 19, Errors 18, Announcements 13, Avatars 11, Word Bank 11, Settings 9, LexiCore claims 7. Of the 15 super-admin pages, only `/admin/super` (66) and `/admin/super/lexicore` (7) appear in the usage list at all.
- Bouncing, not browsing: essay mark to essay detail 141, essay detail to mark 124 (265 together); Today to Classes 125; Tests to one test 105; Classes to Materials 53; Materials to Homework 29. Staff move between a list and its detail, and from Today to the next thing.
- Pages that exist but are not in the nav: `/admin/vocab` (11), `/admin/last-word` (7), `/admin/mocks/reports` (6, but 104 s median, so people read it).
- Caveats: `usage.json` is aggregated counts with one term and 13 people. Per-page "users" are 2-8. Treat it as a strong hint, not proof.

**Counting the "44 pages".** `admin-nav.ts` holds 39 nav entries (15 super + Overview + 3 Run + 8 Content + 6 Students + 2 Insights + 4 Admin). The 44 in the brief equals those 39, plus the super admin's "Classic overview" link (same route as Overview with `?classic=1`), plus the 4 routes folded under "Practice & diagnosis" through `also` (Marathon, Sprint, Redline, FBS diagnosis). I use that 44 in the table in section 4. Staff open those 4 and Classic overview as separate pages.

## 1. Frameworks table

Fit is for our case: internal tool, 13 users, 3 roles, one dominant workflow (marking), a long tail of rarely used pages.

| Framework | What it is (2 lines) | When it fits | Cost for us | Verdict | Source |
|---|---|---|---|---|---|
| **Top Tasks** (Gerry McGovern) | List the tasks people come to do (300-500 long list, cut to <=100), have them vote for their top 5. Result is a "long neck": a few tasks get most votes, a long tail gets few. | Deciding what is primary vs tucked away. Best single tool for "what matters". | Low-medium. Task list 2 h; a Google Form for 13 people takes each person ~15 min. Stats are weak at n=13; treat as a ranked census, not a sample. | **Use** (core) | [A List Apart: What Really Matters](https://alistapart.com/article/what-really-matters-focusing-on-top-tasks/) · [Univ. of Glasgow summary](https://www.gla.ac.uk/myglasgow/ux/discover/toptasks/) |
| **Jobs to be Done** (Christensen, Ulwick) | Describe the job a person is trying to get done, not the feature. A "job map" lists the steps: define, locate, prepare, confirm, execute, monitor, modify, conclude. | Naming groups by job ("Mark essays") instead of by system part ("Content"). Good for the nav labels. | Low if used only as a labelling lens and for 1-2 job maps (mark an essay; run a class). Full outcome surveys (ODI) are overkill. | **Use light** (labels, 2 job maps) | [Strategyn: job map](https://strategyn.com/jobs-to-be-done/customer-centered-innovation-map/) |
| **Object-oriented UX, ORCA** (Sophia Prater) | List the objects (Class, Essay, Test...), how they relate, the actions on each (CTAs), and their attributes. Then build the screens. | Our nav mixes objects (Students), tasks (Essay marking) and tools (Statistics). ORCA forces one clear object model and a role x action matrix. | Medium. One 2-3 h workshop with 2 leads; output is an object map plus a CTA matrix by role. | **Use** (object map + CTA matrix, not the full sprint) | [A List Apart: OOUX](https://alistapart.com/article/ooux-a-foundation-for-interaction-design/) · [LogRocket overview of ORCA](https://blog.logrocket.com/ux-design/object-oriented-ux-ooux/) |
| **Task-based vs object-based navigation** | Task nav says "Mark essays", "Upload sheet". Object nav says "Essays", "Classes". Most mature products mix: objects as the stable skeleton, tasks as shortcuts and home queues. | Decides what the sidebar labels are. Our heaviest flows are tasks (mark, update class); our long tail is objects. | Free; it is a design choice, tested in the tree test. | **Use**: object skeleton, task queues on home | [Information Architecture, 4th ed. (Rosenfeld, Morville, Arango): organization schemes](https://intertwingled.org/the-polar-bear-book/) |
| **Hub-and-spoke** | One home lists everything; people go out to a page and come back to the hub. NN/g: fits where users rarely do more than one task per visit, costs an extra step per move. | Poor for us as the only pattern: our data shows constant lateral moves (Today to Classes, Materials to Homework). Fine for rarely used areas (System). | Free. | **Use only for the System area** | [NN/g: Mobile navigation patterns (navigation hub)](https://www.nngroup.com/articles/mobile-navigation-patterns/) |
| **Role-based design + progressive disclosure** | Show each role the tools for its job; push rare or advanced items one level down. Risk: hidden things are hard to find, and more than 2 levels hurts. | Core to us: 3 roles with very different needs (instructor vs super admin with 15 extra pages). | Low; the nav config is already role-aware (`navForRole`). | **Use** (per-role home, 2 levels max) | [Microsoft: Role Center guidelines](https://learn.microsoft.com/en-us/dynamicsax-2012/developer/role-center-user-experience-guidelines) · [IxDF: Progressive disclosure](https://ixdf.org/encyclopedia/progressive_disclosure.html) · [NN/g video](https://www.nngroup.com/videos/progressive-disclosure/) |
| **Frequency x importance mapping** | Plot each task by how often it happens (our analytics) and how much it matters (votes). Top-right is primary, top-left is secondary, bottom-right needs a shortcut, bottom-left is tucked. | Turns raw counts into the primary / secondary / tucked decision. McGovern warns analytics alone miss tasks that matter but are rare (e.g. approvals), so pair it with the vote. | Free; a spreadsheet. | **Use** (step 3) | [A List Apart: What Really Matters](https://alistapart.com/article/what-really-matters-focusing-on-top-tasks/) |
| **Information scent / foraging** (Pirolli, Card; Nielsen; Spool) | People follow cues (labels) toward a goal; weak scent means wrong clicks. Short one- or two-word labels carry little scent. | A lens for labels. Many of ours are vague: "Operational", "Command Center", "Comms", "Feed", "Content". | Free; applied while naming and tested by the tree test. | **Use** (label rules) | [NN/g: Information foraging](https://nngroup.com/articles/information-foraging/) · [Jared Spool: The Scent of Information](https://aycl.uie.com/virtual_seminars/the_scent_of_information_getting_users_to_their_content) |
| **Hick's law (and its limits)** | More choices, slower decision. But people scan menus rather than read them, so the law is a weak reason to cut a sorted list; grouping, search and shortcuts work better than an arbitrary cap. | Why 44 flat items hurt only a little for people who know the tool, and a lot for a new hire. Do not chase "7 plus or minus 2". | Free. | **Background only** | [NN/g: Hick's law and long menus](https://www.nngroup.com/videos/hicks-law-long-menus/) · [IxDF: Hick-Hyman law, argument against complexity](https://ixdf.org/literature/article/the-hick-hyman-law-an-argument-against-complexity-in-user-interface-design) |
| **Command palette as primary navigation** | One shortcut (Cmd/Ctrl-K) opens a fuzzy search over every page and action. Lets rare features exist without a menu slot; recent and popular items sort first. | Fits a desktop-first (76 %), keyboard-comfortable team with a long tail. Not a replacement for a visible sidebar for 13 non-technical staff; use as the safety net that keeps all 44 reachable. | Low-medium; `filterItems()` in `admin-nav.ts` already does label search. Needs aliases, fuzzy match, recents, and actions ("Upload sheet"). | **Use** (as the net under the sidebar, not instead of it) | [Superhuman: How to build a remarkable command palette](https://blog.superhuman.com/how-to-build-a-remarkable-command-palette/) · [Retool: Designing the command palette](https://retool.com/blog/designing-the-command-palette) · [Raycast: Action panel](https://manual.raycast.com/action-panel) |
| **Card sorting (open / hybrid)** | People group cards and name the groups. Open sort shows their mental model; closed and hybrid sorts are for narrow cases. NN/g recommends tree testing instead of a closed sort. | Finding how staff group our pages and what they call them. | Low with 8-13 people (remote or on a call, 20 min each). Gives ideas for groups, not proof. | **Use** (one open sort) | [NN/g: Card sorting definition](https://www.nngroup.com/articles/card-sorting-definition/) · [NN/g: card sorting vs tree testing](https://nngroup.com/articles/card-sorting-tree-testing-differences) |
| **Tree testing** | People get a task ("where would you mark an essay?") and click through a text-only menu tree. Measures success and directness. | Proof that the new map works. Compare old tree vs new tree on the same tasks. | Low. Free tiers exist (verify limits before use): Maze, Lyssna, UXtweak. Reported benchmarks: 80 %+ strong; median of 98 studies 62 %. Common advice is 30-50 people for stable numbers, so with 13 staff use a paired old-vs-new comparison. | **Use** (the gate) | [NN/g: Tree testing](https://nngroup.com/articles/tree-testing/) · [NN/g: Interpreting tree test results](https://nngroup.com/articles/interpreting-tree-test-results/) · [Maze: tree testing tools](https://maze.co/guides/tree-testing/tools/) · [Lyssna: tree testing tools](https://lyssna.com/blog/tree-testing-tools) · [UXtweak: free plan note](https://blog.uxtweak.com/optimal-workshop-alternatives) |
| **Queue-first / inbox-first admin** | Home is a work queue: items waiting for me, with "next". Linear's Triage inbox and "My issues" work this way; enterprise "role centers" and worklists (Microsoft) do the same. | Our marking, enrolment, booking and error badges already mean "someone must act". Staff bounce list to detail 265 times; a queue with "next item" removes that. | Medium (build), but it replaces pages rather than adds them. | **Use** (the staff home) | [Linear: Triage](https://linear.app/docs/triage) · [Linear: My issues](https://linear.app/docs/my-issues) · [Microsoft: Role Center guidelines](https://learn.microsoft.com/en-us/dynamicsax-2012/developer/role-center-user-experience-guidelines) |
| **Abby Covert, "How to Make Sense of Any Mess"** | A beginner-level IA method: agree on the intent, name the terms, then build and test structures. Gives us the "plain words, one term per thing" rule. | Naming. We have "Tests & marks" vs "Super: Tests & grading", "Operational" vs "Operations". | Free; use as a checklist. | **Use** (term list) | [Five lessons from "How to Make Sense of Any Mess" (uxdesign.cc, secondary)](https://uxdesign.cc/5-important-things-i-learned-from-how-to-make-sense-of-any-mess-by-abby-covert-3bf638f87327) |
| **Rosenfeld / Morville (the polar bear book)** | The classic IA text: organization schemes, labelling, navigation, search. Source for "audience, task and topic schemes" and for "navigation and search must back each other up". | Reference, not process. | Free (book). | **Reference** | [The Polar Bear Book (Rosenfeld)](https://intertwingled.org/the-polar-bear-book/) |

Not recommended here: a large quantitative Top Tasks survey (needs hundreds of voters), a full OOUX sprint, a full ODI survey, and "cut to 7 items" as a rule.

## 2. Recommendation

**One combined approach: "Top Tasks to rank, ORCA to name, tree test to prove", delivered as role-based queue homes with a command palette underneath.**

1. **Top Tasks** (with our usage data as the frequency half) decides what is primary, secondary or tucked away.
2. **A light ORCA pass** fixes the nouns and the verbs: one object per noun (Class, Material, Test, Attempt, Essay, Homework, Student, Enrolment, Booking, Announcement, Word) and a role x action matrix. The sidebar is organised by these objects and jobs; the actions that staff repeat go on each role's home as queues.
3. **Open card sort, then tree test** (old tree vs new tree, same tasks) as the proof. With 13 staff this is a census, not a sample, so we test paired and use behaviour data after launch as the second proof.
4. **Command palette** keeps every one of the 44 pages reachable and gives the tail a home that is not a menu slot. Hick's law and hub-and-spoke are background only.

Why this and not one framework alone: JTBD or ORCA alone does not tell us what to demote; Top Tasks alone does not give a structure; tree testing alone does not generate one. All of these are cheap at 13 people. The one thing not cheap is statistical confidence, so the pass bar is set accordingly (section 3, step 6).

## 3. Process (8 steps)

Elapsed about 4-5 weeks, about 7-9 working days of effort, before the build.

| # | Step | Time | Our data that feeds it | Output |
|---|---|---|---|---|
| 1 | **Baseline.** Count hops for the top flows from `afterAdminHome`; list orphan pages (`vocab`, `last-word`, `mocks/reports`); screenshot the current tree. | 0.5 day | `usage.json` staff `pages`, `afterAdminHome`, `byRole`; `admin-nav.ts` | Baseline table; hypothesis top-5 tasks |
| 2 | **Task list + object map.** 2-hour workshop with one instructor and one admin. Write ~40 tasks in staff words ("Mark an essay", "Upload a sheet to a class", "Approve an enrolment"). Build the ORCA object map and role x action matrix. | 0.5 day + 2 h | Nav labels, `features` (class_updated 64, material_uploaded 53), `NavBadges` (everything with a badge is "must act") | Task list; object map; CTA matrix |
| 3 | **Top Tasks vote.** All 13 staff pick their 5 most important tasks from the list (Google Form, 15 min each). Plot vote vs usage frequency (frequency x importance grid). | 1 week elapsed, 2 h effort | Page views and transitions (frequency axis) | Ranked list; primary / secondary / tucked assignment |
| 4 | **Open card sort.** 8-13 staff sort ~44 page cards on a call or in a free tool; they name their own groups. | 1 week elapsed, 3 h effort | The 44 page names | Group and label candidates (ideas, not proof) |
| 5 | **Draft map v2** from the first-pass map below, the vote and the sort; draft the three role homes on paper. Write 8-10 tree-test tasks. | 1-2 days | Section 4 of this file | Map v2; test script |
| 6 | **Tree test, old vs new.** Same 8-10 tasks on both trees; all 13 staff (each does both, order split). Max two rounds. **Pass:** new tree >= 80 % task success overall, no top-5 task below 70 %, directness at least equal to old, and new beats old on paired tasks. | 1 week elapsed, 1 day effort | Top-5 tasks from step 3 | Pass/fail, with a list of failing labels |
| 7 | **Build behind a flag.** New sidebar from one config, per-role home queues, palette with aliases and recents; old URLs keep working (redirects). Instructors first. | 1-2 weeks dev | `admin-nav.ts` (single config already drives sidebar, bottom bar and More sheet) | Flagged release |
| 8 | **Measure for 30 days** with the same usage pull, plus a 15-minute check with 5 staff. | 30 days, 0.5 day effort | `pull-usage.mjs`, new events for palette use and "next item" | Before/after table |

**How we will know it works (set before the test, compare with the step 1 baseline):**

- Tree test: success >= 80 % overall, no top-5 task < 70 %. With 13 testers, 80 % observed is roughly a 52-94 % range, so this is a bar and a paired comparison, not a proof. Behaviour data in step 8 is the real check.
- Essay marking: the mark-detail-mark bounce (265 transitions in 90 days) falls by half or more, because "Next essay" stays inside the marking screen.
- Today to Classes (125) falls by half or more, because today's classes with attendance and "upload sheet" are inline on Today.
- Hops from sign-in to the first action of each top-5 task: at most 2 clicks.
- Orphan pages (`vocab`, `last-word`, `mocks/reports`) all reachable from the palette and from a parent page.
- Palette use appears in the logs (target: used weekly by most of the 8 staff who are not super admin), and "Overview" views by admins do not rise (it is replaced by Today).
- No page becomes unreachable: the 44-row table below is tested as a checklist.

## 4. First-pass map (hypothesis)

### 4.1 Top-level groups (sidebar)

**Today · Teach · Assess · Students · Insights · System** (System is tucked and holds all super admin tools; everything is also in the palette).

Tiers: **P** = primary (always visible in the sidebar for its roles), **S** = secondary (visible, inside its group, lower in the list), **T** = tucked (one level down or palette only).

| Group | Primary | Secondary | Tucked |
|---|---|---|---|
| **Today** (home, differs per role) | Today queue | | Full overview (classic) |
| **Teach** | Classes, Materials, Homework | Bookings, PrintDesk, Feed & announcements | Vocabulary (Word Bank) |
| **Assess** | Essay marking, Tests & marks, Mocks | Practice & diagnosis (Sprint, Marathon, Redline, FBS diagnosis as tabs) | |
| **Students** | Progress | People (users + student control), Enrolments & claims | Leaderboard & avatars |
| **Insights** | | Statistics (with LexiCore and Games tabs) | |
| **System** | | Settings | Operations, Staff & access, Audit & security, Data tools, Switches & approvals, Finance |

Why these tiers (from the data): the P items are the 8 most viewed staff pages after Overview (Essays 529, Today 378, Tests 266, Classes 255, Materials 188, Mocks 96, Homework 88). Practice, Progress, Bookings, Statistics, People, PrintDesk and Feed are the middle (30-67 views). The tail (Enrolments 22 down to Settings 9) is tucked or secondary.

### 4.2 What each role's home shows

Staff are on desktop at midday; the home is a queue, not a dashboard. Counts and charts go below the queue.

- **Instructor** (5 people; today lands on Today already): 1) **Essays to mark**: count and "Mark next" button. 2) **Today's classes**: attendance and "Upload sheet" inline (replaces most Today to Classes to Materials trips). 3) **Tests and attempts to review**. 4) Homework due or to review (only if any). 5) Quick actions: upload material, update class. Bookings badge only.
- **Admin** (4 people): same queue as the instructor, with a second block of "needs a decision": pending enrolments (flag those older than 14 days; `enrolmentsStale` exists), bookings, errors count. Overview numbers sit under the queue, replacing Overview as a separate landing page (Overview had 331 views from only 3 users).
- **Super admin** (1 person): Command Center stays the home, but opens with: approvals waiting, errors, stale enrolments, then the instructor queue for any marking they do. "Classic overview" is a link on this page, not a sidebar item. The 15-item super menu becomes one System group, with 6 daily tools above 9 rarely used ones.

### 4.3 Merges proposed (URLs keep working as redirects or tabs)

| New page | Replaces | Note |
|---|---|---|
| Today | Today + Overview (+ Classic overview as a link) | Role changes what shows |
| Feed & announcements | Feed + Announcements + Comms (super broadcast) | Tabs; broadcast tab super-only |
| Practice & diagnosis | Practice + Marathon + Sprint + Redline + FBS diagnosis | Already one nav entry via `also`; make the 4 routes tabs |
| People | Users + Student control | Student control tab is super-only |
| Enrolments & claims | Enrolments + LexiCore claims | Admin tabs |
| Leaderboard & avatars | Leaderboard + Avatars | Admin, tucked |
| Statistics | Statistics + LexiCore analytics (+ Games tab already) | LexiCore tab super-only |
| Tests & marks | Tests & marks + super "Tests & grading" | Grading controls as a super-only tab |
| Operations | Operational + Super Operations + Errors | Errors keeps its badge on Today |
| Staff & access | Staff manager + Permissions | Super |
| Audit & security | Audit log + Security | Super |
| Data tools | Data integrity + SQL console | Super; add a confirm step for SQL |
| Switches & approvals | Feature switches + Approvals & danger | Super; the approval count shows on the super home |

44 old entries become 25 destinations. Not merged on purpose: Essay marking (own page, biggest job), Bookings (used by all roles, 13 transitions from Homework), Finance, Mocks, Classes, Materials, Homework.

### 4.4 Old to new, all 44

Old = entry in `admin-nav.ts` (group; label; route). Roles in brackets as in the config (A = admin + super, All = all three, S = super only).

| # | Old (group; label; route) | Roles | Usage (90 d) | New home | Tier | Merge / note |
|---|---|---|---|---|---|---|
| 1 | Pinned; Overview; `/admin` | A | 331 views, 3 users | Today | P | Becomes the admin variant of Today |
| 2 | Super; Classic overview; `/admin?classic=1` | S | n/a | Today > "Full overview" link | T | Link on the super home, not a sidebar item |
| 3 | Super; Command Center; `/admin/super` | S | 66 | Today (super variant) | P | Super home |
| 4 | Super; Staff manager; `/admin/super/staff` | S | not in list | System > Staff & access | T | Merge with Permissions |
| 5 | Super; Student control; `/admin/super/students` | S | not in list | Students > People > "Controls" tab | T | Merge with Users |
| 6 | Super; Tests & grading; `/admin/super/tests` | S | not in list | Assess > Tests & marks > "Grading" tab | T | Super-only tab |
| 7 | Super; Feature switches; `/admin/super/switches` | S | not in list | System > Switches & approvals | T | Merge with Approvals |
| 8 | Super; Comms; `/admin/super/broadcast` | S | not in list | Teach > Feed & announcements > "Broadcast" tab | T | Super-only tab; rename "Comms" to "Broadcast" |
| 9 | Super; Finance; `/admin/super/finance` | S | not in list | System > Finance | S | Stays its own page |
| 10 | Super; LexiCore analytics; `/admin/super/lexicore` | S | 7 views, 27 s | Insights > Statistics > "LexiCore" tab | T | Merge into Statistics |
| 11 | Super; Operations; `/admin/super/ops` | S | not in list | System > Operations | T | Merge with Operational and Errors |
| 12 | Super; Data integrity; `/admin/super/integrity` | S | not in list | System > Data tools | T | Merge with SQL console |
| 13 | Super; SQL console; `/admin/super/sql` | S | not in list | System > Data tools | T | Merge with Data integrity |
| 14 | Super; Audit log; `/admin/super/audit` | S | not in list | System > Audit & security | T | Merge with Security |
| 15 | Super; Security; `/admin/super/security` | S | not in list | System > Audit & security | T | Merge with Audit log |
| 16 | Super; Permissions; `/admin/super/permissions` | S | not in list | System > Staff & access | T | Merge with Staff manager |
| 17 | Super; Approvals & danger; `/admin/super/approvals` | S | not in list | System > Switches & approvals | T | Count shows on super home |
| 18 | Run; Today; `/admin/today` | All | 378 | Today | P | Home for instructors; now holds queue |
| 19 | Run; Classes; `/admin/classes` | All | 255 (+52 detail) | Teach > Classes | P | Attendance and upload inline on Today |
| 20 | Run; Bookings; `/admin/bookings` | All | 50 | Teach > Bookings | S | Badge kept |
| 21 | Content; Materials; `/admin/materials` | All | 188 | Teach > Materials | P | |
| 22 | Content; Homework; `/admin/homework` | All | 88 | Teach > Homework | P | Badge kept; shows on Today when due |
| 23 | Content; Tests & marks; `/admin/tests` | All | 266 (+139 test, +119 attempt) | Assess > Tests & marks | P | |
| 24 | Content; Mocks; `/admin/mocks` | All | 96 (+6 reports, 104 s) | Assess > Mocks | P | Make `mocks/reports` a visible tab |
| 25 | Content; Essay marking; `/admin/essays` | All | 529 across list, detail, mark | Assess > Essay marking | P | Queue with "Next essay"; also on Today |
| 26 | Content; PrintDesk; `/admin/printdesk` | All | 30 | Teach > PrintDesk | S | |
| 27 | Content; Feed; `/admin/announcements-feed` | All | 24 | Teach > Feed & announcements | S | Merge with Announcements |
| 28 | Content; Word Bank; `/admin/words` | A | 11 | Teach > Vocabulary | T | Add `/admin/vocab` (11) next to it |
| 29 | Students; Progress; `/admin/students` | All | 56 (+15 detail) | Students > Progress | P | |
| 30 | Students; Users; `/admin/users` | A | 52 | Students > People | S | Merge with Student control |
| 31 | Students; Enrolments; `/admin/registrations` | A | 22 | Students > Enrolments & claims | S | Badge kept; stale count on Today |
| 32 | Students; LexiCore claims; `/admin/lexicore-claims` | A | 7 | Students > Enrolments & claims | T | Tab |
| 33 | Students; Leaderboard; `/admin/leaderboard` | A | 19 | Students > Leaderboard & avatars | T | Merge with Avatars |
| 34 | Students; Avatars; `/admin/avatars` | A | 11 | Students > Leaderboard & avatars | T | Merge with Leaderboard |
| 35 | Insights; Statistics; `/admin/analytics` | All | 40 | Insights > Statistics | S | Games tab stays; LexiCore tab added |
| 36 | Insights; Practice & diagnosis; `/admin/practice` | All | 67 | Assess > Practice & diagnosis | S | Tab bar for the 4 routes below |
| 37 | Insights (`also`); Sprint; `/admin/sprint` | All | 98 (+63 live, +56 transitions) | Assess > Practice & diagnosis > Sprint | S | Live page stays a deep link |
| 38 | Insights (`also`); Marathon; `/admin/marathon` | All | 20 | Assess > Practice & diagnosis > Marathon | S | |
| 39 | Insights (`also`); Redline; `/admin/redline` | All | 18, 20 s | Assess > Practice & diagnosis > Redline | S | |
| 40 | Insights (`also`); FBS diagnosis; `/admin/diagnosis-fbs` | All | 10 | Assess > Practice & diagnosis > FBS diagnosis | T | |
| 41 | Admin; Operational; `/admin/operational` | A | 60 | System > Operations | S | Merge with Super Operations and Errors |
| 42 | Admin; Announcements; `/admin/announcements` | A | 13 | Teach > Feed & announcements | S | Merge with Feed and Comms |
| 43 | Admin; Errors; `/admin/errors` | A | 18 | System > Operations > "Errors" tab | T | Badge shows on Today |
| 44 | Admin; Settings; `/admin/settings/google` | All | 9 | System > Settings | S | Visible to all roles |

Check: 44 rows = 39 entries of `admin-nav.ts` (Overview 1, Super group 15, Run 3, Content 8, Students 6, Insights 2, Admin 4) + Classic overview (row 2) + the 4 `also` routes (rows 37-40). Every row has a destination; none are dropped.

Pages not in the nav that this map also homes: `/admin/vocab` (Teach > Vocabulary), `/admin/last-word` (7 views, 21 s; propose Assess > Practice & diagnosis tab; confirm what it is first), `/admin/mocks/reports` (Assess > Mocks tab).

### 4.5 Open questions for the test

- Is "Teach / Assess" the staff's own split? The card sort answers this. If staff say "Classes" and "Marking" are the two big ones, the top level may be **Today · Classes · Marking · Students · System**.
- Should Bookings join Enrolments as one "Requests" page (both are "someone must act")? Bookings is used by instructors; Enrolments by admins only. Test both.
- `/admin/last-word`: what is it and who uses it? 7 views and 21 s median suggest reading, not a menu.
- Do super admin pages need a more visible home? Only 2 of the 15 show in usage; that might be because a single user uses most through the Command Center. Check with that user.
- Recording tracking and other student-side questions in `INSIGHTS.md` are separate.

## 5. Sources

Every link was reached during research on 2026-12-13 through search or fetch; items marked (secondary) are vendor or blog accounts.

- Gerry McGovern, [What Really Matters: Focusing on Top Tasks](https://alistapart.com/article/what-really-matters-focusing-on-top-tasks/), A List Apart. Fetched: long list of 300-500, cut to <=100, vote for 5, long neck (Cisco: 3 tasks got 25 % of 26,160 votes).
- [Top Tasks Management, University of Glasgow](https://www.gla.ac.uk/myglasgow/ux/discover/toptasks/) (secondary).
- Sophia Prater, OOUX: [A List Apart](https://alistapart.com/article/ooux-a-foundation-for-interaction-design/) (fetched; does not mention ORCA by name) and [LogRocket on ORCA](https://blog.logrocket.com/ux-design/object-oriented-ux-ooux/) (secondary).
- [Strategyn: The customer-centered innovation map (job map)](https://strategyn.com/jobs-to-be-done/customer-centered-innovation-map/) (vendor source).
- [NN/g: Card sorting definition](https://www.nngroup.com/articles/card-sorting-definition/), [Card sorting vs tree testing](https://nngroup.com/articles/card-sorting-tree-testing-differences) (fetched; no sample size given), [Tree testing](https://nngroup.com/articles/tree-testing/), [Interpreting tree test results](https://nngroup.com/articles/interpreting-tree-test-results/) (median success 62 % across 98 studies, per search summary).
- [NN/g: Information foraging](https://nngroup.com/articles/information-foraging/); Jared Spool, [The Scent of Information](https://aycl.uie.com/virtual_seminars/the_scent_of_information_getting_users_to_their_content).
- [NN/g: Hick's law and long menus](https://www.nngroup.com/videos/hicks-law-long-menus/) (video page, thin); [IxDF: Hick-Hyman law](https://ixdf.org/literature/article/the-hick-hyman-law-an-argument-against-complexity-in-user-interface-design) (secondary).
- [NN/g: Mobile navigation patterns](https://www.nngroup.com/articles/mobile-navigation-patterns/) (navigation hub); [NN/g: Progressive disclosure (video)](https://www.nngroup.com/videos/progressive-disclosure/); [IxDF: Progressive disclosure](https://ixdf.org/encyclopedia/progressive_disclosure.html).
- Command palettes: [Superhuman](https://blog.superhuman.com/how-to-build-a-remarkable-command-palette/), [Retool](https://retool.com/blog/designing-the-command-palette), [Raycast manual: Action panel](https://manual.raycast.com/action-panel).
- Queue-first: [Linear: Triage](https://linear.app/docs/triage), [Linear: My issues](https://linear.app/docs/my-issues), [Microsoft: Role Center guidelines](https://learn.microsoft.com/en-us/dynamicsax-2012/developer/role-center-user-experience-guidelines) (vendor docs).
- Free tree-test tools (limits change; check before use): [Maze](https://maze.co/guides/tree-testing/tools/), [Lyssna](https://lyssna.com/blog/tree-testing-tools), [UXtweak](https://blog.uxtweak.com/optimal-workshop-alternatives) (vendor blogs).
- Abby Covert, [Five lessons from "How to Make Sense of Any Mess" (uxdesign.cc, secondary)](https://uxdesign.cc/5-important-things-i-learned-from-how-to-make-sense-of-any-mess-by-abby-covert-3bf638f87327); Rosenfeld, Morville and Arango, [Information Architecture, 4th ed.](https://intertwingled.org/the-polar-bear-book/).

Unverified or secondhand: the "80 % is good" benchmark comes from tool vendors (Optimal Workshop via Eleken, Koji), not from NN/g. The "30-50 testers" advice is also from vendor guides. NN/g's own page gives no number.

## 6. v2 — merged with a second agent's review (2026-12-13)

The second review agrees on the core (OOUX/ORCA, Top Tasks, card sort + tree test, command palette, role-aware homes). What it adds, and what we take:

| Their point | Verdict | How it changes our plan |
|---|---|---|
| **OOUX/ORCA as the backbone**, other methods support it | **Take** | ORCA moves from "naming pass" to step 1: the sidebar is built from objects (Class, Material, Homework, Test/Mock, Attempt, Essay, Student, Enrolment, Booking, Announcement, Word). Top Tasks then decides which objects and actions are primary. |
| **Dan Brown's 8 IA principles** (Brown 2010, ASIS&T Bulletin) — esp. *growth*, *front doors*, *multiple classification*, *focused navigation* | **Take** | New acceptance rules: (1) a new feature must fit an existing object or become an action/tab on it — no new sidebar item without a governance check; (2) every object page works as a front door (deep links from search, notifications, the queue); (3) one item may be reachable from two places (e.g. a student's essays from the Student page *and* Essay marking). |
| **Object pages** (e.g. a student's attendance, results, essays, enrolment on one profile) | **Take** | `/admin/students/[id]` becomes the Student object page; Users + Student control merge into it. Removes "leave module, search again" trips. |
| **Workflow workspaces** (a Mock as Setup → Conduct → Grade → Results → Analysis) | **Take, for Mocks/Tests and Classes** | Mock/Test page gets a stage bar with counts (submitted, graded, remaining) and one "Continue grading" action. Class page: Before (sheet, homework) → During (attendance, live) → After (recording, wrap-up). Matches the usage loops (Tests → test 105, essay mark ↔ detail 265). |
| **6-layer placement** (global · local · contextual nav · contextual actions · advanced · system config) | **Take** | The 44-row table gets a "layer" column. Rule of thumb: export, bulk, templates = *actions*, never sidebar items. |
| **Navigation decision tree + governance doc** | **Take** | Deliverable added: a one-page "Where does a new feature go?" tree that future sessions (and developers) follow. This is what stops the pile-up from coming back. |
| **Task analysis / user story mapping** | **Take, light** | We already have the real sequences from the usage transitions; we add 3 short sit-alongs (instructor, admin, super admin) to fill the "why". |
| **Study SAP Fiori (object pages, worklists, role spaces) and IBM Carbon (UI shell)** | **Take as references** | Principles only, no copying. Fiori's *worklist* = our queue home. |
| **11-phase process**, 2–3 alternative IAs, interactive prototype | **Trim** | Too heavy for 13 staff. We keep 8 steps; produce 2 alternatives (object-first vs job-first) for the tree test; prototype = clickable HTML in `design-lab/`, not a full build. |
| Example domains (**Finance, payments, dues**), the usage chart | **Do not use** | Illustrative/hypothetical, not our product. Finance is a single super-admin page here; our numbers are in `usage/INSIGHTS.md`. |
| "Initial instruction for Claude Code" | **Missing** | The pasted text ends before the instruction. |

**Process v2 (8 steps, ~3 weeks of light staff time)**
1. **Audit** — inventory of every admin page, tab, action, route and the role that can use it (code-derived). → `ia/inventory.md`
2. **ORCA** — objects, relationships, calls to action, attributes; object map. → `ia/orca.md`
3. **Top Tasks** — usage frequency (have it) + 13-staff importance vote (5 min). → priority matrix
4. **Workflows** — the 5 busiest real sequences from usage transitions + 3 sit-alongs. → workflow maps
5. **Two candidate structures** (object-first, job-first) with the 6-layer placement for all 44. → placement matrix
6. **Card sort (open, 15 min) → tree test both candidates vs today's menu (10 min)**. Pass: ≥80 % overall, no top-5 task < 70 %.
7. **Clickable HTML prototype** of the winner (sidebar + Student object page + Mock workspace + queue home).
8. **Governance** — "Where does a new feature go?" decision tree, then build in small PRs with redirects for every old URL.
