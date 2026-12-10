# LexiCore: master roadmap

**This is the one place for every LexiCore plan.** It is kept up to date in place: done items get ticked, stale lines get replaced.
Detail lives in the linked files. This page says what exists, where it stands, and what comes next.

**Last updated:** 2026-12-10 (stages B, B2, D audit and A funnel and copy built; final shots in `B2/final/`)

Status key:
- ✅ done
- 🔨 in progress
- ⏸ paused or blocked
- 📝 planned, waiting for approval
- ❓ decision needed from the client
- ⬜ not started

---

## 0. Decisions waiting on the client

| # | Decision | Where | Status |
|---|---|---|---|
| Q1 | Stage B built on auto-picks: confirm or change them on the phone | `B/index.html`, DECISIONS.md | ❓ |
| Q2 | Phone checklist results for stage C motion (PR #4) | PR #4 | ❓ |
| Q3 | 3D: allow Three.js beyond Last Word? | DECISIONS.md | ✅ Yes: "extensively, high quality". Approve `3D/PLAN.md`. |
| Q4 | 3D: pre-rendered stills or objects you can turn? Who makes the models (artist, bought assets)? | `3D-OPPORTUNITIES.md` §E | ❓ |
| Q5 | 3D: which moments to keep (badge, shelf, quiz complete, LexiWrap, onboarding, ember, Word Hunt, podium)? | `3D-OPPORTUNITIES.md` §B | ❓ |
| Q6 | Open sign-in to all Google accounts (today only @gmail.com, site-wide)? | `PRODUCT-BRIEF.md` §3 F7 | ❓ |
| Q7 | Run a review pass on the 888 unchecked "don't confuse it with…" notes? | `PRODUCT-BRIEF.md` §3 F4 | ❓ |
| Q8 | New paid plan (paid access ended 5 Dec 2026). Upgrades show a closed state until this is decided | `PRODUCT-BRIEF.md` §3 F2 | ❓ |
| Q9 | Rename or rework the "L" persona (based on *Death Note*) before a global launch | `PRODUCT-BRIEF.md` §3 F8 | ❓ |
| Q10 | Multi-exam launch order (recommended: IELTS, then GRE) | `PRODUCT-BRIEF.md` §4.3 | ❓ |

---

## 1. Redesign (LexiCore kit: B0 → C → B → D → A)

Rules for every stage are in `.claude/skills/LEXICORE-KIT.md`: plan first, then a contact sheet, then picks, then the build, then a PR (never merged by us), then a phone checklist.

| Stage | What | Status | Branch / PR | Files |
|---|---|---|---|---|
| B0 | Colour tokens: red becomes a rare accent; ivory study buttons, crimson only for play (Btn-5) | ✅ built | `claude/lexicore-B0`, PR #3 (open) | `B0/` |
| C | Motion: "rise and settle", press, answers, points roll, streak and combo chips, badge celebration, game feedback | ✅ built | `claude/lexicore-C`, PR #4 (open, stacked on #3) | `C/` |
| B | App screens calmer and simpler: home, study, review, practice, profile, leaderboard, help, nav (cut, one primary action, 8-token type scale, native-feel fixes). Icons done by 3D-10; locked badge twins fixed. | ✅ built, picks auto-chosen (client away) | `claude/lexicore-B` (merged with all branches below) | `B/` |
| B2 | Build of the B picks: Home, Learn (Path, Review, Practice), Play, Me, Leaderboard, Settings, Help. Final 390px dark and light shots, before and after montage | ✅ built | `claude/lexicore-B` | `B2/final/`, `B2/before-after-final.png` |
| D | Audit after B and C: motion, slop, accessibility, visual QA, break-the-UI. Plus declutter (Play, Learn path, leaderboard, settings icons, sign-out) | ✅ audit done; fixes merged | `claude/lexicore-B` | `D/` (A11Y, VISUAL-QA, CRITIQUE, MOTION-AUDIT), `D/declutter/` |
| A | Funnel and copy: tap counts, unhappy paths, dead-end fixes, closed-upgrade state, plain learner-facing copy. Pricing waits on Q8. | ✅ audit and copy done | `claude/lexicore-B` | `A/` (FUNNEL-AUDIT, COPY) |

### Stage B steps (from `B/PLAN.md`)
0. Screenshot every screen as it is today (390px, dark and light).
1. `impeccable`: what to cut on each screen.
2. `unslop-anything`: generic or "website" patterns.
3. `critique-visual-hierarchy`: one main action per screen.
4. `better-typography`: one smaller type scale.
5. `better-interface`: cross-check.
6. `mobile-native`: native-feel fixes.
7. `better-colors`: the 114 icons, each family designed with care.
8. Contact sheet, then STOP for picks.

### Asset direction (client, 2026-12-09)
"Ensure each asset is designed with attention and care." Every icon, illustration, badge or 3D render is designed individually, checked at real size on a phone, and shown on a contact sheet before it ships. No blind batch recolouring.

---

## 2. 3D (Three.js) track

Research: `3D-OPPORTUNITIES.md`. **Client said to use 3D extensively, high quality (2026-12-09), then went away and told us to proceed with the best decisions.** Plan: `3D/PLAN.md`. Pipeline: code-modelled Three.js objects rendered offline to WebP/AVIF (kit in `3D/kit/`, manifests in `3D/kit/manifests/`, output in `public/lexicore-assets/3d/`). **Status 2026-12-09: assets built and wired as images; runtime 3D not started.** Direction **3D-AD1 Brass & ink, auto-picked (client away)**, see `DECISIONS.md`. Sheet: `3D/index.html` (round 1 art direction, round 2 assets). Docs: `3D/MATERIALS.md`, `3D/MOMENTS.md`, `3D/SPECS.md`, `3D/PERF.md`.

| ID | Idea | Approach | Status |
|---|---|---|---|
| 3D-1 | Badge medallions | 27 badges, each its own emblem, bronze/silver/gold/obsidian, plus 27 matte locked twins. Wired into the profile shelf and detail sheet and `BadgeCelebration`. | built and wired |
| 3D-2 | LexiWrap year-in-review hero | Needs runtime `<Lexi3D>` | deferred |
| 3D-3 | Onboarding hero (book) | Still, wired above the welcome headline | built and wired (1 asset) |
| 3D-4 | Quiz seal, 3 grades | Solid 80, strong 90, perfect 100; wired on quiz results | built and wired |
| 3D-5 | Streak ember at 3/7/30/100 | Stills; wired to the profile streak stat | built and wired |
| 3D-6 | Word Hunt win key | Still; wired to the reveal card on a win | built and wired |
| 3D-7 | Podium and Hall of Fame plaque | Stills; wired to the leaderboard top three and hall tab | built and wired |
| 3D-8 | Word Charge combo burst | — | rejected (too frequent, perf cost) |
| 3D-9 | Last Word upkeep | Maintenance | after approval |
| 3D-10 | Icon set (replaces old red icons) | 93 rendered icons; `LexiArtwork` auto-swaps any legacy SVG listed in `src/lib/vocab/render-assets.ts` | built and wired. Left as 2D on purpose: frames and backdrops (avatar and initials frames, summary and daily-goal rings, dossier decor, kit parts, evidence motifs, meter frame, word card, front frame, flip corner, question card) |
| 3D-11 | Game covers | Word Hunt dossier, Word Charge coin, Last Word keystone; wired to the games hub | built and wired |
| 3D-12 | Empty and error states | 6 rendered; 4 wired (error, locked, all caught up, nothing due). Offline and no results are rendered but no screen uses them yet | built, partly wired |

**Approach:**
- Prefer pre-rendered 3D (Blender → WebP/AVIF): zero runtime JS.
- Keep runtime Three.js for 1–2 moments the user touches, behind a shared lazy `<Lexi3D>` wrapper with a static fallback and a device tier check.
- Perf bar: p95 frame ≤ 20 ms at 4× CPU throttle, 0 frames over 33 ms, GPU memory back to baseline after close.

**Still open for 3D:** client review on the Vercel preview (phone), then runtime `<Lexi3D>` for badge unlock turn and LexiWrap (plan step 5 perf measurement), 3D-9 Last Word upkeep, a home for the offline and no-results objects, and an optional second onboarding hero.

---

## 3. Fix-now bugs (independent of the redesign)

From `PRODUCT-BRIEF.md` §3.

| # | Fix | Status |
|---|---|---|
| F1 | Word Hunt runs out of puzzles on **1 Jan 2027**. 89 rounds written for 2 Jan to 31 Mar 2027. | ❓ PR #7 open. Needs a human skim and a seed before 2 Jan 2027 (seeding needs the live DB, on the Windows machine). Three words swapped (see DECISIONS.md) |
| F2 | Paid access ended; upgrades show a closed state | ❓ Q8 |
| F3 | Sunday summary email: rank missing and points ~0 (the weekly table is never written; the email runs after the reset) | ✅ PR #5 (open, not merged) |
| F4 | Unreviewed "don't confuse" notes shown to learners | ❓ Q7 |
| F5 | Word Charge round time not checked on the server | ✅ PR #5 (open, not merged) |
| F6 | "800 words" copy and old word-pool numbers | ✅ PR #5 (open, not merged) |
| F7 | Gmail-only sign-in | ❓ Q6 |
| F8 | "L" persona IP risk | ❓ Q9 |

Seeding Word Hunt rounds needs the live database, so it runs on the Windows machine. The command will be given with the finished file.

---

## 3b. Proposed, awaiting client

Collected from the "proposed" sections of `A/` and `D/`. Nothing here is built.

**Funnel (`A/FUNNEL-AUDIT.md`)**
- Cut onboarding taps: drop the "Let's go" overlay, merge Tracks and Pace, skip a single-option track, merge card steps. Skip repair study and quiz on first session (changes the activation story; product decision).
- Auto-confirm quiz answers (saves about 10 taps; mis-tap risk).
- LexiCore-themed `/auth/error` with a Gmail message (touches shared auth pages).
- Unify signed-out redirects on `/lexicore`; persist diagnostic answers across refresh; confirm on back from flashcards or quiz; free-limit sheet shows "20 of 20" and reset time.
- `UnlockAllWordsBanner` and `LockedUnitOverlay`: move off raw gold hex to the colour roles.

**Copy (`A/COPY.md`)**
- "Powered by AI" on quiz loading: keep or drop. L-persona text (voice choice, ties to Q9). "Keep charging" label.

**Critique (`D/CRITIQUE.md`)**
- Practice build sheet: one toggle target per unit row; dim the disabled button. Review count said three times. Home rows unequal weight. Streak flame art style clashes with badges. Home hero reason line. "Cards done" jargon. Leaderboard "you" shown twice.

**Accessibility (`D/A11Y.md`)**
- Stronger border token for control edges (colour decision); make the app inert behind sheets (portal restructure); sidebar buttons to links; skip link; sr-only Home heading; fixed-px text ignores the text-size setting; hard-coded green and amber tints.

**Motion (`D/MOTION-AUDIT.md`)**
- Compositor-only skeleton shimmer; CSS transition for the practice theme row; check `reduceMotion` source in the quiz loader.

**Visual QA (`D/VISUAL-QA.md`)**
- Light theme, zero-due, game screens and quiz flows not yet verified on a device.

---

## 4. Multi-exam expansion (IELTS, GRE, SAT and beyond)

Full analysis: `PRODUCT-BRIEF.md` §4. The brief is for the competitor analyst (v2 done, every claim checked against the code).

**Already in place:**
- Words link to syllabuses many-to-many.
- WordSmart (805), SAT and GRE syllabuses exist, with 203 new SAT/GRE words.
- Learners can follow several syllabuses; staff can lock a cohort to one.
- Existing users are prompted when a new syllabus is added.

**Main gaps:**
- No "exam" concept. Courses follow the WordSmart structure.
- Thin word data (no IPA, audio, CEFR, collocations, senses).
- No exam-specific question types.
- Questions are AI-written live.
- Bangladesh is hard-coded (Dhaka time, BDT/bKash, copy).
- Gmail-only sign-in. No iOS app. Android not on the Play Store.
- Content tools are command-line scripts. English-only UI.
- Legal: licence, persona, real names on leaderboards.

| Phase | What | Length (rough) | Status |
|---|---|---|---|
| 0 | Decide: exam order (IELTS → GRE recommended), licences, brand persona, pricing model (consumer vs coaching centres); get the competitor analysis back | 1–2 wk | ❓ Q10 |
| 1 | Foundations: exam entity with its own course structure; new word fields; in-app content workflow (draft → auto-check → human review → publish); scale basics (per-exam word loading, one AI model setting, shared rate limit) | 4–6 wk | ⬜ |
| 2 | Content and exam practice: IELTS core ~1,500–2,000 words, GRE ~1,000–1,500, SAT ~1,000; GRE text completion and sentence equivalence; SAT words-in-context; IELTS collocation, word-form and paraphrase; reviewed and cached question banks; per-exam diagnostic, dashboard, Exam Mode and badges; Last Word linked to the word bank | 4–8 wk | ⬜ |
| 3 | Go global: learner time zone, checkout with regional pricing, email and Apple sign-in, Play Store then iOS, neutral copy and brand, leaderboard nicknames, per-exam and per-country leagues, optional first-language explanations | 4–6 wk | ⬜ |
| 4 | Soft launch in 1–2 markets, measure retention, cost and conversion, then add TOEFL, PTE, DET, GMAT and CAT as content | ongoing | ⬜ |

---

## 5. Blocked tools and environment

`BLOCKED-TOOLS.md` lists what couldn't run in the cloud session and should be retried on Windows:
- the impeccable launcher, review-animations and design-plugin sign-ins
- the turso and context7 MCPs
- signed-in screens on the live site, and the Vercel preview behind SSO
- a real Android device and low-end GPU recording
- the live-database dev server

---

## 6. File map (`design-lab/lexicore/`)

| File | What |
|---|---|
| `ROADMAP.md` | This page |
| `DECISIONS.md` | Every client pick and rejection, binding |
| `PRODUCT-BRIEF.md` | Feature inventory, fix-now list and multi-exam plan for the competitor analyst |
| `3D-OPPORTUNITIES.md` | 3D research, ranked ideas, perf budget, open questions |
| `BLOCKED-TOOLS.md` | Tools that couldn't run here |
| `B0/` | Colour stage: plan, tokens, contrast, sheets |
| `C/` | Motion stage: plan, tokens, specs, perf, sheet |
| `B/` | Screens stage: plan (waiting for approval) |
