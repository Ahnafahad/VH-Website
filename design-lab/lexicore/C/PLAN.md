# LexiCore C: games and app motion (PLAN, approved 2026-12-09)

Goal: more interaction and feedback (client point 3), calm on study screens and playful in games, built on the B0 palette. Smooth on a cheap Android phone.

Hard limits (kit): transform and opacity only; opacity-only page wrappers; a frozen frame must still make sense (PWA/WebView stalls); no meaning carried by motion alone; framer-motion and CSS only; `useReducedMotion` everywhere; vibration and sound are extras only.

Branch: `claude/lexicore-C`, built on `claude/lexicore-B0` (needs the B0 tokens). One PR for this stage.

## Steps (one skill per step, run in order)

| # | Skill | Input | Output | Done when |
|---|---|---|---|---|
| ✅ 1 | `design-motion-principles` (**audit** mode) | Every LexiCore screen and game (`src/app/vocab/**`, `src/components/vocab/**`, `src/features/last-word/**`) | `C/MOTION-AUDIT.md`: per screen, what moves now, what's missing, and AI-slop motion. Emil's weighting for study screens, Jhey's for games | Each screen has one line: has / missing / cut, with a file:line |
| ✅ 2 | `remove-animations` (**findings only**, no code) | MOTION-AUDIT.md | A "Cut" list in MOTION-AUDIT.md: motion with no job (loops, decorative springs, motion on keyboard actions) | Each cut has a reason; nothing edited yet |
| ✅ 3 | `motion-system` | The existing framer-motion and CSS durations in code | `C/MOTION-TOKENS.md`: 3–4 durations, 2–3 easings, reduced-motion rules, and the frozen-frame rule, mapped onto the existing lx vars | Every motion in the audit maps to one token; no new library |
| ✅ 4 | `micro-interaction-spec` | Audit gaps plus tokens | `C/SPECS.md`: the ~8 interactions that matter most (correct, wrong, points pop-in, streak tick, card flip, sheet open/close, button press, page forward/back, game start/end) as trigger → rules → feedback → loops → reduced-motion | Every spec has a reduced-motion version and a frozen-frame check |
| ✅ 5 | `transitions-dev` | SPECS.md | `C/index.html` contact sheet: **Motion C1…**, **Game C…**: live, clickable, with the reduced-motion version beside each, in 390px frames, ⭐ on my picks | Each tile has an ID, one-line idea, skill, and duration/easing in words |
| ✅ 6 | `animation-performance` | C/index.html | `C/PERF.md`: each tile run in Chromium at 4× CPU throttle, frame timing; anything off-compositor is flagged | Every tile uses compositor-only properties (transform/opacity), and dropped frames are listed |
| ✅ 7 | `frontend-visual-qa` | C/index.html | Screenshots plus **frame strips** (4–5 frames with timings) per tile, shown in chat | IDs readable, strips show the motion → **STOP for your picks** |

**After your picks:** build only the picked tiles into the app (framer-motion + CSS), then run `review-animations` on the diff, open the PR, and send the preview link and a phone checklist.

**Step 1 result:** 9 Critical, 18 Important, 9 Opportunity. 3 animations ignore reduced motion (`AnimatedNumber`, the `SlideSessions` pulse, the `AccessRequestSheet` spinner). The weighting comes from the kit (Emil for study, Jhey for games), so no extra confirmation was needed.

**Client direction change (mid-stage):** more motion on every press, answer, point, streak, combo and badge, in one consistent direction ("premium, sleek, noticeable, not overwhelming"). Loops are still cut; feedback is added everywhere. Step 4's spec list grows to cover combos, streaks, badges, achievements and quiz completion.

**Step 3 result:** 6 durations (100–900ms), 3 easings and 2 springs, one signature direction ("rise and settle"), choreography caps, reduced-motion and frozen-frame rules. All 23 audit items are mapped. The only combo is in Word Charge; a quiz "in a row" chip will be offered as a separate tile.

**Step 4 result:** 16 specs (S1–S16 plus the optional S7b quiz "in a row" chip), each with trigger, rules, feedback, loops, reduced motion and frozen frame. Celebrations are queued, one at a time. Haptics reuse the existing patterns.

**Step 5 result:** `C/index.html` has 18 live tiles: Motion C1a–C12 and Game C1–C3. Each has a reduced-motion twin, and 14 are starred. There are no JS errors and no overflow at 390px or 1280px. Found along the way: 114 asset SVGs still use the old red (logged in `BLOCKED-TOOLS.md`).

**Step 6 result:** at 4× CPU throttle all 18 tiles ran at 16.7ms p95 with 0 dropped frames, using transform/opacity only. 6 build-time risks were logged: the nav `layoutId` running during navigation, 13 height/width tweens, motion 12.38 shorthands running on the main thread, AnimatedNumber, particles, and `will-change` (only if needed). Real-device recording is still pending.

**Step 7 result:** the Level C sweep passed with 0 errors, 0 overflow and 6/6 images loaded. I fixed 2 lab warnings: focus ring, and OS reduced motion now stops auto-replay. The frame strips (`C/shots/strips-1..3.png`, 5 timed frames plus 2 reduced frames per tile) were all inspected. They caught 2 defects, both fixed and re-shot: the Game C1 combo label hit the Streak label, and the Game C3 result text overlapped the dimmed board. **STOP: waiting for picks.**

**Picks (client):** C1b, C4b, C11a, Game C2 = yes, with the remaining stars. See DECISIONS.md.

**Build result:**
- **Foundation:** tokens, `.lx-press`, `lx-anim-*` classes, `motion.ts`, plus RollingNumber, PointsFloat, StreakChip and Burst. Component logic was tested in Chromium.
- **Screens:** 4 Sonnet agents covered study, shell, sheets/onboarding and games. I reviewed every report and fixed these myself:
  - GamesHub crimson creep: 2 Play buttons reverted to outline.
  - Quiz double celebration.
  - Animation fill blocking the press effect.
  - DailyBrief exit.
  - Word Charge header width.
  - Off-palette hex values in the badge and Celebration.
  - The redundant Word Charge surge banner, which also showed a stale "+10".
- **Checks:** tsc clean. ESLint 0 errors. Last Word 78/78. 17 DB-integration test failures in lms, mocks and super are unrelated: a schema `tag` column.
- **Motion gate:** 0 `whileTap` scale, 0 width/height or pathLength tweens, 0 bouncy springs. Remaining loops are loaders only. `lx-press` is on 190 elements.
- The real BadgeCelebration was frame-checked: done by about 520ms, then still (`shots/build-badge-strip.png`).

**Step 2 result:** 17 cut or reduce verdicts, each with the gate branch that decided it and the hazard to handle. 5 animations kept, with reasons. Nothing edited.

## Why this order

Audit before adding, cut before adding, tokens before specs, specs before tiles. Performance is checked before you see anything, so you never pick something that stutters on a cheap phone.

## Kit skills left out, and why

- `cast`: one signature interaction at a time, with its own thesis approval. I'd use it in the build only if you pick a "signature" game moment.
- `choreograph`, `vercel-react-view-transitions`: page and list orchestration. View transitions are risky in the Android WebView, so they come in only if step 1 shows navigation is the biggest gap.
- `animation-principles`: overlaps with step 4 (specs set easing and duration per interaction).
- `transitions-polish`, `review-animations`, `improve-animations`: for tuning after the build (`review-animations` is used on the diff).
- `find-animation-opportunities`: overlaps with step 1's audit.

## Note on sign-in

As agreed, signed-in screens aren't tested live. The audit reads the code, and the lab uses real LexiCore content.
