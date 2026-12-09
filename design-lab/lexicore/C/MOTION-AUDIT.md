# LexiCore C: Motion Audit

Method: `design-motion-principles` audit mode, terminal-style structure written to markdown. Read-only; no code was changed. Weighting was preset, so no confirmation step.

- **Study screens** (home, study, review, flashcards, quiz, practice, profile, leaderboard, help, onboarding, nav shell): Emil primary, Jakub secondary. Frequent actions get little or no motion.
- **Games and celebrations** (Word Hunt, Word Charge, Last Word, Celebration, BadgeCelebration, LexiWrap, points and streak moments): Jhey primary, Jakub secondary.

Scope: `src/app/vocab/**`, `src/components/vocab/**`, `src/features/last-word/**`, and the lx keyframes and transitions in `src/app/globals.css`.

```
AUDIT SUMMARY
Critical 9  |  Important 18  |  Opportunities 9
Reduced motion: 44 of 71 animated files have no local check; 3 are genuinely uncovered at runtime (see 1.4)
```

---

## 1. Reconnaissance

### 1.1 Project type and intent

Mobile-first PWA / Capacitor WebView, educational vocab app, monochrome B0 palette (gold accents), Android mid-range first. Study screens are high-frequency (hundreds of card swaps per week). Games are occasional and are where delight belongs. `CLAUDE.md`, the `LEXICORE-KIT.md` limits and `design-lab/lexicore/C/PLAN.md` all point the same way: calm study, playful games.

### 1.2 Motion stack

| Item | Count / fact |
|---|---|
| Libraries | `framer-motion` (71 files) plus `motion/react` (Last Word only). No GSAP. **Three.js / R3F** is used by Last Word's 3D chamber (`src/features/last-word/presentation/SemanticChamber.tsx:4-7`). Noted per the brief, not failed. |
| `<motion.*>` elements | 439 |
| `<AnimatePresence>` | 81 (22 are `mode="wait"`) |
| Spring transitions | 128 (about 25 distinct stiffness/damping pairs; 360/28 and 500/15 most common) |
| Tween transitions with explicit `duration` | 163: 72 are 0.3s or less, 88 are over 0.3s (many of those are loops, countdowns and celebration, not UI) |
| `whileTap` | 101 sites, **12 different scale values** (0.97 x28, 0.98 x10, 0.96 x9, 0.94 x9, 0.975 x7, 0.95 x6, 0.9 x6, 0.88 x5, 0.93 x4, 0.92 x2, 0.82 x1, 0.985 x1) |
| `whileHover` | 7 sites (mostly scale 1.06-1.1 and brightness) |
| `layoutId` shared layouts | 11 (5 tab pills, 3 nav, 3 sheet segments), all spring 380-400/30-32 |
| `drag` | LivingFlashcard swipe, ChargeCard swipe, Profile bottom sheets (3), onboarding slides |
| `will-change` | 0 uses (fine) |
| `backdropFilter` | 14 sites (full-screen scrims and the bottom nav) |
| Infinite loops | 60 (`repeat: Infinity` or `infinite`); 27 are framer loops, the rest are skeleton shimmers and pulses |

**Durations found (framer `duration:`)**: 0.18 x17, 0.4 x13, 0.22 x12, 0.2 x12, 0.3 x10, 0.35 x8, 0.25 x7, 0.12 x5, 1.1 x5, 0.9 x5, then a long tail (0.15, 0.28, 0.38, 0.45, 0.5, 0.55, 0.7, 0.8, 0.85, 1.4, 2.5-3.2, 7-12 for ambient loops). CSS: 0.18s x6, 0.13s x6, 180ms x5, 0.12s x5, 0.1s x4, 0.14s x3, 650ms (card sheen), 0.8s linear (spinner).

**Easings found**: `'easeOut'` x32 and `'easeInOut'` x19 (CSS-default curves); custom Beziers `[0.16,1,0.3,1]` x21, `[0.22,1,0.36,1]` x9, `[0.4,0,0.2,1]` x4, `[0.25,0,0.15,1]` x4, `[0.2,0.7,0.2,1]` x3 (Last Word), `[0.25,0,0,1]` x3; `'linear'` x9 (spinners and rotations); CSS `cubic-bezier(.22,1,.36,1)` x2 (clue-in, card sheen). Last Word has its own timing tokens (`presentation/tokens.ts`: micro 110, selection 200, card 320, context 480), which is the best-run system in the app. The shell has none.

**Keyframes** (the lx set): `lx-spin`, `lx-card-sheen`, `lx-skeleton`, `lx-page-in` (**dead**, `.lx-page-enter` is not used anywhere), `lx-pulse` (**defined 4 times** inline: practice/loading, games/loading, study/loading, RouteSkeleton), `lx-mini-pulse`, `lx-wh-pulse`, `lx-clue-in`, `lx-ghost-hand-slide`, `lx-timer-pulse`, `wc-shake`, `shimmer` (globals.css:403 and again inline at WordChargeScreen.tsx:1305), `lw-shimmer`, `lw-pulse`.

### 1.3 Existing good decisions (keep)

- `PageTransition.tsx:7-14` documents why page wrappers are opacity-only (containing block bug). Hard limit already honoured there.
- `useAnimationStallGuard.ts` (3-layer frozen-WebView self-heal) and CSS-driven sheen with the comment "can never freeze mid-sweep" (`globals.css:1324-1334`) show frozen-frame awareness.
- `LexiMotionConfig.tsx:5-10` wires the in-app Reduce Motion setting plus the OS setting into every framer animation, portals included.
- `globals.css:1336-1343` and `:1365-1370` kill CSS animations inside `.lx-root` for OS and in-app reduce motion.
- `ChargeCard.tsx:30-42,157-180`: drag-driven rotation and pole glows via motion values, mounted only while dragging.
- Last Word: `reduced` branches on every motion (`LastWordGame.tsx:395,437,455`), `frameloop='demand'` when reduced (`SemanticChamber.tsx:218`), a Lite tier fallback, `powerPreference: 'low-power'`.

### 1.4 Reduced-motion coverage

- Files with framer-motion or `motion/react`: **71**.
- Files with a local `useReducedMotion` / `useReducedMotionConfig` / `reducedMotion` / `prefers-reduced-motion` check: **30** (incl. the config file itself).
- **44 animated files have no local check.** All sit under the app-wide `LexiMotionConfig`, which suppresses transform and layout animations at runtime but **not opacity, not `useSpring`, not CSS**. So the real, uncovered gaps are:
  1. `src/app/vocab/onboarding/demo/slides/SlideSessions.tsx:82` runs an infinite opacity pulse (not suppressed).
  2. `src/components/vocab/AccessRequestSheet.tsx:447` is a looping spinner (transform) that gets **frozen** under reduce motion, leaving a static ring as the only "submitting" signal.
  3. `src/components/vocab/AnimatedNumber.tsx:6-12` uses `useSpring`, which ignores MotionConfig, so counts always animate (20 call sites, see C8).
- Also uncovered: CSS animations outside `.lx-root` (onboarding page and portals) that lack their own media query. `.lx-sprint-skeleton` has one (`globals.css:1278`); I found no other offenders.

Components that animate **without a local reduced check** (covered only by the global config):
`games/word-charge/{ChargeCard,ChargeIntro,ChargeResults,ExplainSheet}`, `games/word-hunt/{AttemptTracker,GuessHistory,WordHuntScreen}`, `help/{DemoModal,HelpScreen}`, `practice/{PracticeScreen,quiz/page}`, `review/quiz/ReviewQuizClient`, `study/{ReviewTab,[themeId]/quiz/page,letter/[letter]/LetterStudyScreen}`, `onboarding/demo/{DemoInstruction,DemoProgress,DemoSlideLayout,DemoSlides}`, `onboarding/demo/slides/*` (9 slide files), and components `AccessRequestSheet, AnimatedNumber, BottomNav, BriefingCards, DeadlineBanner, DesktopSidebar, FullAccessDeadlineModal, InstallPrompt, LivingFlashcard (takes a `reduce` prop), MiniLeaderboard, NewSyllabusesModal, QuizConfigSheet, SyllabusFilterRow, UnlockAllWordsBanner, UpgradeModal, wrap/LexiWrapGate`.

### 1.5 Motion gap analysis (conditionals without animation)

Sampled all `&&` and ternary UI swaps in the screens. Largely already animated (81 AnimatePresence). The real gaps are:

- Wrong-answer feedback is colour and icon only, with no motion: `QuizScreen.tsx:340-347,412-416`; `WordHuntScreen.tsx:197` (sound and haptic only).
- Points gained is a spring number with no emphasis beat on Home, Hub and Word Hunt: `HomeScreen.tsx:230,968`, `RevealCard.tsx:160`.
- Word Hunt round start has only a skeleton pulse: `WordHuntScreen.tsx:40-43`.
- Sheets cannot be swiped away (5 of 8 sheets): see O1.
- Streak increment on Home is a static number change: `HomeScreen.tsx:1118-1121`.
- Rating bar and tab content swaps are fine.

---

## 2. Per-screen table

Reduced-motion column: **L** = local check, **G** = only the global `LexiMotionConfig` and `.lx-root` rule, **X** = a gap not covered by the global rule.

| screen | what moves now | missing (motion gaps) | slop / cut candidates | reduced-motion? | key file:line |
|---|---|---|---|---|---|
| **nav shell** (`(shell)/layout.tsx`, PageTransition, BottomNav, DesktopSidebar, DailyDossier) | Route fade 220 ms exit then 220 ms enter (`mode="wait"`); nav icon, label and limelight springs on every tab tap; `layoutId` tab indicator; Daily Dossier modal (blur 8px, scale, 550 ms) | Nothing that needs adding; directional nav is blocked by the opacity-only rule | `mode="wait"` doubles nav latency (440 ms); invisible `limelight` span (`background: 'none'`); triple spring on a frequent tap; blur(8px) on fixed nav; blur(20px) saturate scrim; dead `lx-page-enter` CSS | PageTransition L; BottomNav, DesktopSidebar G; DailyDossier L (matchMedia) | `PageTransition.tsx:32-47`; `BottomNav.tsx:43-44,67-96`; `DailyDossier.tsx:127,135-139`; `globals.css:410-419` |
| **home** (`(shell)/home`) | 18 mount entrances (opacity+y/x springs); mastery bars grow with height springs, staggered `0.05*i+0.25`; segment bar width springs; AnimatedNumber on stats and points; pulsing stat value and urgency sweep (infinite); daily message blur-in; stats card sheen sweep | Streak tick, points pop, no "goal reached" beat | Infinite opacity pulses (`:203-208`, `:275-281`); blur enter; sheen; whileHover scale 1.1 on a touch dismiss button; every card staggered | L | `HomeScreen.tsx:119-124,203-208,275-281,519-521,566,686-692,1160-1175` |
| **study** (`(shell)/study`: unit list, letter list, ReviewTab, LetterStudy, `[themeId]` loading and quiz routes) | Tab content fade 180 ms; unit cards stagger (0.06 per item, 400 ms); letter chips stagger (0.03); accordion height 300 ms; chevron rotate; unit progress bar scaleX 850 ms; tab pill `layoutId` | Nothing; lists should simply appear | Stagger on two lists in one view; height animation; 850 ms bar; ReviewTab and LetterStudy re-stagger (0.025) | StudyScreen L; ReviewTab, LetterStudyScreen G | `StudyScreen.tsx:291-309,324,371,436,452-454,460-467`; `ReviewTab.tsx:47,148-150`; `LetterStudyScreen.tsx:59,113-115` |
| **flashcards** (`study/[themeId]/FlashcardScreen` + `LivingFlashcard`) | Card flip rotateY 460 ms; word swap `mode="wait"` 250+250 ms with x-slide; sheen sweep on every new card (650 ms CSS); infinite "tap to reveal" opacity; swipe drag; rating bar spring-in; progress scaleX 400 ms; completion screen springs plus ring stroke | Nothing. Flip and swap should get faster, not more | Sheen per card; infinite tap-hint pulse (0.85-1 opacity, imperceptible); `scale: 0` completion badge; ring uses stroke-dashoffset; static blur(20px) glow | FlashcardScreen L; LivingFlashcard L (`reduce` prop) | `FlashcardScreen.tsx:60,105,176-206,453-469`; `LivingFlashcard.tsx:111,157,206-207,254,266-279,299-312`; `globals.css:1326-1334` |
| **quiz** (`study/[themeId]/quiz/QuizScreen`) | Per-question slide (mode wait, 260 ms); 4 options staggered 55 ms each plus y spring; correct option scale pulse [1,1.025,1] 400 ms; **Celebration (subtle) on every correct answer**; gem chip spring pop (500/22) on every point change; progress bar scaleX 450 ms; results ring; Celebration (full) on pass | Wrong answer has no motion; points tick is a pop on every correct | Per-question option stagger; per-answer glow plus 14 flecks; height accordion in results; ring stroke | QuizScreen L | `QuizScreen.tsx:283,366-372,616,672-674,1295-1299,1330-1345,519` |
| **review** (`(shell)/review`, `review/quiz`) | Mode-wait card swap; progress scaleX 450 ms; completed-state springs; rating whileTap; static blur(20px) ambient glow | none | Same swap issue as flashcards; ambient glow | ReviewScreen L; ReviewQuizClient G | `ReviewScreen.tsx:120-122,361-374,397` |
| **practice** (`(shell)/practice`, `practice/quiz`) | Tab pill layoutId; unit rows stagger (0.04); height-spring accordion; check badge `scale: 0`; pathLength draw on check; letter chips stagger (0.025) | none | `scale: 0` pop; pathLength; stagger on two lists; height spring | PracticeScreen G | `PracticeScreen.tsx:49,151-153,237-238,352-353,379,847` |
| **profile** (`(shell)/profile`) | 44 motion elements: stagger variants (0.07 and 0.04), HexAvatar infinite conic rotation (10 s), tab pill, mode-wait tab content, height accordion, bars, 3 drag sheets (good), `AnimatedNumber` stat counts | none | Infinite avatar ring rotation (decor on a persistent screen); staggered stat blocks; height accordion | L | `ProfileScreen.tsx:140,156,202-208,663,682,882,992,1535,1589,1789,2198` |
| **leaderboard** (`(shell)/leaderboard`) | Podium cards stagger (0.07), rows stagger (0.03, capped 0.3), useInView fade, tab pill, `whileHover` brightness filter, empty-state hall-of-fame icon **infinite float plus drop-shadow glow** (3.2 s) | none | Infinite filter loop; filter whileHover; stagger on podium and list | L | `LeaderboardScreen.tsx:70,200,398,433,296-303,613,645,685-700` |
| **help** (`(shell)/help`, DemoModal) | Every FAQ row fades in with `delay: index*0.04`; height accordion (spring); progress scaleX | none | Mount motion on static FAQ text (`motion-on-mount`); height; stagger | HelpScreen G; DemoModal G | `HelpScreen.tsx:155,199-201,331` |
| **onboarding** (`app/vocab/onboarding/**`, `components/vocab/onboarding/*`) | StepWelcome: 3 infinite blurred ambient blobs plus logo halo plus CTA pulse; step slides (mode wait, x 40); demo slides with springs (500/15 bouncy on choices), typed text, PulseRing loops, drag slides | none (rare and first-run, so ornament is acceptable) | **Blobs and halo have `background: 'transparent'` (animating nothing visible, but each pays for `blur-3xl`)**; bouncy 500/15 springs on choice buttons; 9 slide files with no local reduced check | StepWelcome L; OnboardingFlow L; slides G; SlideSessions X | `StepWelcome.tsx:20-58,141`; `OnboardingFlow.tsx:111,334,482,559`; `SlideSessions.tsx:82`; `DemoSlides.tsx:157-164` |
| **games hub** (`(shell)/games`, GamesHubScreen) | 3 card entrances (opacity+y springs), 2 diagonal sheen sweeps (1.1 s), tap scale, mode-wait body | Game-card press and launch are the same as any button | Two sheens on mount | L | `GamesHubScreen.tsx:84-103,321-353,460-463,610` |
| **Word Hunt** (`games/word-hunt/*`) | Clue cards `lx-clue-in` 420 ms CSS (has media query); guess rows slide in; attempt pips pop (spring 440/26); reveal card spring plus win sheen (1.1 s); points count-up; height accordion for history | **Wrong guess: no visual motion**; round start; win/lose bookend; letter reveal | Win-only sheen is fine (earned); height accordion | ClueFeed L; RevealCard L; rest G | `ClueFeed.tsx:166-174`; `AttemptTracker.tsx:48-96`; `RevealCard.tsx:32-52,160`; `WordHuntScreen.tsx:40-43,197,311-313` |
| **Word Charge** (`games/word-charge/*`) | Countdown 3-2-1 (scale .7 to 1 to 1.3, 300 ms); swipe card with live rotation and pole glows (excellent); floating +pts chip; charge-meter shake CSS; streak chip pop; 5-streak SurgeBanner; timer ring (stroke) plus low-time pulse; results spring cascade | Streak tick on the meter; game-end beat | Timer pulse (functional, keep); `transition: all` on progress pips; shimmer skeleton | L (CSS gated by `reduce`) | `WordChargeScreen.tsx:359-364,401-405,511-539,545-570,991,1007-1016,1071,1288-1305`; `ChargeCard.tsx:30-42,157-200`; `ChargeResults.tsx:240-299` |
| **Last Word** (`features/last-word`, `games/last-word`) | R3F chamber with spring-driven tiles, `Float` idle drift, `Sparkles` on lock; score-gain pop 280 ms; sheet and sentence enters (320 and 480 ms); CSS skeleton shimmer and map pulse | none needed; already tiered | `Float` and `Sparkles` run `frameloop='always'` on Full tier; shimmer uses background-position | L (own store flag plus system plus CSS media) | `LastWordGame.tsx:97,370,395,437,455`; `SemanticChamber.tsx:123,208,217-218`; `last-word.css:146-148,197,215-216` |
| **Celebration** (`components/vocab/Celebration.tsx`) | 360/560 px radial glow (600 ms), light sweep (700 ms), 14 or 28 JS-driven flecks (1.4-2.0 s each, random delays), portal | Used far too often (every correct answer) | Per-answer use; possible mis-centring (see H2) | L (skips flecks and sweep) | `Celebration.tsx:82-88,126-209`; `QuizScreen.tsx:1330` |
| **BadgeCelebration** | Backdrop blur(8px); 16 static rays; hero spring (scale 0, rotate -25); 4 corner ornaments each with an infinite rotating conic ring; infinite pulse ring (ultimate); auto-dismiss progress bar (scaleX linear, good) | none | 4 plus 1 infinite loops for 5-8 s on a modal | L | `BadgeCelebration.tsx:93-137,227-228,271-287,336-346,392-396,495-497` |
| **LexiWrap** (`components/vocab/wrap`) | Story screens: `Up` spring enters with long delays (0.1-2.4 s), count-ups, flip, emblem spring (160/17), infinite breathing glow | none | Long staged delays are the point here (once a year) | L (`api.reducedMotion`, `still` prop everywhere) | `LexiWrap.tsx:27-30,80-82,118,126-141,158-160,201,220` |
| **sheets and modals** (QuizConfigSheet, ExplainSheet, AccessRequestSheet, UpgradeModal, PublicProfileSheet, FullAccessDeadlineModal, NewSyllabusesModal, ReducedOnboardingModal) | opacity+y 40 spring in, 28 px out; backdrop blur(6px); height-animated rows inside sheets | Swipe-to-dismiss with velocity (5 of 8 have none); iOS curve | Height spring inside QuizConfigSheet; opacity fade on a sliding sheet; blur scrim x7 | QuizConfigSheet, Access, Upgrade G; PublicProfileSheet L | `QuizConfigSheet.tsx:74-82,215`; `ExplainSheet.tsx:25-27,99`; `AccessRequestSheet.tsx:17-26,118,400-402,447`; `UpgradeModal.tsx:44,50-52`; `PublicProfileSheet.tsx:69-71,522` |
| **loading skeletons** (RouteSkeleton, `*/loading.tsx`, MiniLeaderboard, WordHunt skeleton) | Opacity pulse 1.6 s (opacity only, fine) plus shimmer (background-position) | none | Four duplicate `lx-pulse` definitions; shimmer is a paint animation | covered by `.lx-root` rule | `RouteSkeleton.tsx:17-64`; `HomeScreen.tsx:500-506`; `globals.css:403,1268,1276` |

Every directory under `src/app/vocab/(shell)/` is present: **games, help, home, leaderboard, practice, profile, review, study**.

---

## 3. Findings by lens

Severity key: **Critical** = project hard-limit violation or a high-frequency action that animates. **Important** = should fix. **Opportunity** = could enhance.

### 3.1 Emil (study screens, primary)

> Through Emil's lens: the app has the right instincts (opacity-only page wrapper, tab pills, fast 180-220 ms tweens) but animates the two most frequent things it does, swapping cards and navigating, with a wait-exit-then-enter model that costs 400-500 ms each time. Layout-property animation is also pervasive.

**C1. Critical. Route change blocks 440 ms (high frequency).** `PageTransition.tsx:32-47` uses `AnimatePresence mode="wait"` with opacity exit 220 ms then enter 220 ms (`ease: 'easeOut'`). Every tab tap pays both. Fix: drop the exit, enter-only opacity 0 to 1, **120 ms** `cubic-bezier(0.23,1,0.32,1)`. Keep the `document.hidden` guard (`:22-26`). Reduced: `duration: 0`.

**C2. Critical. Card swap waits for exit (high frequency, hundreds per week).** `FlashcardScreen.tsx:463-469` (`mode="wait"`, x 40 in / -30 out, 250 ms each = 500 ms); `ReviewScreen.tsx:368-374` (same); `QuizScreen.tsx:1336-1342` (260 ms each). Fix: no exit; enter only, opacity 0 to 1 plus x 12 to 0, **140 ms** `cubic-bezier(0.23,1,0.32,1)`, no `mode="wait"`. Keyboard or tap advance should feel instant.

**C3. Critical. Quiz options re-stagger on every question.** `QuizScreen.tsx:366-372` (opacity+y 14, `delay: index*0.055`, spring 400/30), `:616` (`staggerChildren 0.045, delayChildren 0.4`). 4 options x 55 ms = 165 ms before the last is readable, on every question. Fix: remove the per-option delay; the option group shares the question's 140 ms opacity enter.

**C4. Critical (hard limit: layout property). Height-auto animation, 13 sites.** `StudyScreen.tsx:464-467`, `ReviewTab.tsx:148-150`, `LetterStudyScreen.tsx:113-115`, `HelpScreen.tsx:199-201`, `QuizScreen.tsx:672-674`, `ProfileScreen.tsx:1589-1590`, `PracticeScreen.tsx:352-353`, `QuizConfigSheet.tsx:80-82` (also `marginTop`), `AccessRequestSheet.tsx:400-402` (also `marginBottom`), `WordHuntScreen.tsx:311-313`, `ChargeResults.tsx:95-97`, `SlideSessions.tsx:113-115`, `SlideThemes.tsx:98-100`. Fix: render the content at its final height and reveal with **opacity only, 150 ms ease-out** (no height tween). Where a collapse must be visible, use a CSS grid `0fr` to `1fr` swap with a short 180 ms transition, or accept an instant height with the opacity fade.

**C5. Critical (hard limit). Width and height used as the animated bar.** `HomeScreen.tsx:119-124` (mastery columns, `height` spring with per-bar delay); `HomeScreen.tsx:686-692` (segment `width` spring); `MasteryBar.tsx:40` (`transition: width 0.3s`); `WordChargeScreen.tsx:1071` (`transition: all 0.2s`, which also animates `width`). Fix: render each bar at full size and apply `transform: scaleY()` or `scaleX()` with `transform-origin` bottom or left, **200 ms** `cubic-bezier(0.23,1,0.32,1)`; replace `all` with `transform, opacity`. Progress bars elsewhere already do this correctly (`QuizScreen.tsx:813`, `ReviewScreen.tsx:361-362`, `FlashcardScreen.tsx:453-457`).

**C6. Critical (hard limit). SVG stroke animation (paint, not composited).** `ProgressRing.tsx:100-101`, `FlashcardScreen.tsx:105-107`, `QuizScreen.tsx:495-496`, `PracticeScreen.tsx:237-238` (`pathLength`). Fix: render the ring at its final value with no animation (the number beside it already states the value), and fade the ring in with 150 ms opacity.

**C7. Critical (hard limit). Filter and background-position animation.** `HomeScreen.tsx:519-521` (blur 4px enter and exit on the daily message); `DailyDossier.tsx:135-139` (blur 8px enter); `LeaderboardScreen.tsx:70,200` (`whileHover` brightness) and `:685-700` (infinite `drop-shadow` filter loop); shimmer skeletons animate `background-position` at `HomeScreen.tsx:500,506`, `WordChargeScreen.tsx:775`, `ChargeResults.tsx:209`, `GamesHubScreen.tsx:52`, `globals.css:1268,1276`, `last-word.css:146-148`. Fix: enter with opacity plus 8 px translateY only (160 ms); replace shimmer with the existing opacity-only `lx-pulse` (one global definition, 1.6 s) or a static skeleton; delete the hover brightness (touch-first).

**C8. Critical (frozen frame). `AnimatedNumber` renders "0" until its spring runs.** `AnimatedNumber.tsx:6-12`: `useSpring(0)` then `Math.round(v)`. In a throttled PWA or WebView or an SSR snapshot, the points, streak, score and percentage are read as `0`, which is wrong meaning. It also ignores reduce motion (`useSpring` is not covered by MotionConfig). 20 call sites: `HomeScreen.tsx:230,968`, `ProfileScreen.tsx:839,1369`, `QuizScreen.tsx:509,1307`, `ChargeResults.tsx:280`, `WordChargeScreen.tsx:1003`, `RevealCard.tsx:160,166`, `GamesHubScreen.tsx:172,281,421`, `ProgressRing.tsx:123`. Fix: initialise `useSpring(value)` (final value first), count up only when `value` changes after mount and only where the number is the reward (points earned, score); everywhere else render the plain number. Skip the spring when `useReducedMotionConfig()`.

**C9. Critical (reduced motion not honoured). 3 uncovered animations.** `SlideSessions.tsx:82` (infinite opacity pulse), `AccessRequestSheet.tsx:447` (spinner freezes to a static ring when reduced), `AnimatedNumber.tsx` (above). Fix: gate the pulse on `useReducedMotionConfig`; swap the spinner for a text change ("Sending...") or a 0.9 s opacity blink when reduced.

**I1. Important. Flip is 460 ms for a daily-hundreds action.** `LivingFlashcard.tsx:111` (`flipDuration = 0.46`), `:206-207` (`[0.4,0,0.2,1]`, a stock ease). Fix: **240 ms** `cubic-bezier(0.23,1,0.32,1)`; keep the 120 ms crossfade for reduced.

**I2. Important. Motion with no job on the card.** `LivingFlashcard.tsx:266-279` plus `globals.css:1326-1334` (650 ms diagonal sheen after 120 ms, every new card); `:299-312` (infinite 0.85-1.0 opacity pulse on "tap to reveal", imperceptible). Fix: delete both; keep the static "tap to reveal" text.

**I3. Important. Stagger on lists that are not a moment (stagger-spam, 2+ per view).** `StudyScreen.tsx:324` (0.06 x units), `:371` (0.03 x letters); `ReviewTab.tsx:47`; `LetterStudyScreen.tsx:59`; `HelpScreen.tsx:155`; `PracticeScreen.tsx:379,489,847`; `ProfileScreen.tsx:140,156,992`; `LeaderboardScreen.tsx:398,433`; `GamesHubScreen.tsx:463`. Fix: one 140 ms opacity enter for the whole list (no per-item delay). Keep only the podium (`LeaderboardScreen.tsx:398`) as a one-time reveal.

**I4. Important. `scale: 0` entrances.** `PracticeScreen.tsx:151-153`, `FlashcardScreen.tsx:60-62`, `SlideCompletion.tsx:87`. Fix: `scale: 0.9`, opacity 0, **160 ms** `cubic-bezier(0.23,1,0.32,1)` (BadgeCelebration's `scale: 0` at `:108` is a celebration, so it is allowed).

**I5. Important. Bouncy springs on utility taps.** `stiffness 500, damping 15` (damping ratio about 0.33) on `OnboardingFlow.tsx:334,482,559`, `SyllabusFilterRow.tsx:81`, `NewSyllabusesModal.tsx:119`, `onboarding/ui.tsx:104`, `ReducedOnboardingModal.tsx:172`. These are choice buttons. Fix: remove the transition override and use a CSS `:active { transform: scale(0.97) }` at 120 ms.

**I6. Important. Nav indicator animates three things per tap, one of them invisible.** `BottomNav.tsx:67-79` (`layoutId="limelight"` span with `background: 'none'`, so it paints nothing but still runs a layout animation), `:99-107` (icon spring scale .9 to 1 plus y), `:119-123` (label y). Fix: delete the invisible span; keep the 2 px `limelight-border` slide (orientation); make icon and label colour-only (CSS 120 ms). `BottomNav.tsx:43-44` blur(8px) on a fixed bar over scrolling content is costly on mid-range Android; use a solid `rgba(14,14,13,0.96)`.

**I7. Important. Full-screen `backdrop-filter` blur x14.** `DailyDossier.tsx:127` (blur 20px saturate), `QuizConfigSheet.tsx:215`, `ExplainSheet.tsx:99`, `AccessRequestSheet.tsx:118`, `PublicProfileSheet.tsx:522`, `UpgradeModal.tsx:44`, `WordChargeScreen.tsx:438`, `ChargeIntro.tsx:235`, `FlashcardScreen.tsx:201`, `InstallPrompt.tsx:114`, `BadgeCelebration.tsx:227`. Static blur(20px) glows also sit at `ReviewScreen.tsx:397`, `AllWordsReviewedScreen.tsx:105`, `LivingFlashcard.tsx:254`. Fix: solid scrim `rgba(8,8,8,0.82)`, no blur; static blurred glow replaced by a pre-baked radial gradient.

**I8. Important. Stock CSS easings dominate.** `ease: 'easeOut'` x32, `'easeInOut'` x19, spring defaults. Fix: define three curves and replace: `--lx-ease-out cubic-bezier(0.23,1,0.32,1)` (enters), `--lx-ease-in-out cubic-bezier(0.77,0,0.175,1)` (on-screen movement), `--lx-ease-sheet cubic-bezier(0.32,0.72,0,1)` (sheets). Ambient loops stay `easeInOut`.

**I9. Important. Pulsing indicators (slop, flag any).** `HomeScreen.tsx:203-208` (stat value opacity 1 to .55 to 1, 2.6 s infinite), `:275-281` (urgency gradient sweep 3.5 s infinite), `LockedUnitOverlay.tsx:62-66` (glow pulse 2.8 s), `LivingFlashcard.tsx:305-308` (above), `PublicProfileSheet.tsx:126-130` (skeleton), `MiniLeaderboard.tsx:86` (skeleton), `ProfileScreen.tsx:202-208` (10 s rotating ring on the avatar). Fix: keep only skeleton pulses; the urgency states already have colour and copy.

**I10. Important (frozen frame). Entrances start at opacity 0 and the guard only watches `<main>`.** 52 `initial={{ opacity: 0, y: .. }}` sites; `useAnimationStallGuard.ts:41-48` only looks under `document.querySelector('main')`. Portalled overlays (Celebration, BadgeCelebration, sheets, DailyDossier, quiz config) have no guard, so a frozen frame leaves a sheet or scrim at opacity 0. Fix: extend the sweep to `[data-lx-overlay]` roots, or render overlays at opacity 1 and animate only transform; cheaper still, remove most mount entrances (C2, C3, I3).

**O1. Opportunity. Sheet open/close.** `QuizConfigSheet.tsx:74-76`, `ExplainSheet.tsx:25-27` (opacity 0 and y 40 spring, out y 28 in 180 ms), `AccessRequestSheet.tsx:17-26`, `UpgradeModal.tsx:50-52`, `PublicProfileSheet.tsx:69-71` have no drag-to-dismiss (only Profile's three sheets do, `ProfileScreen.tsx:1789,1903,1986`). Fix: translateY only (no opacity on a sliding sheet), **300 ms** `cubic-bezier(0.32,0.72,0,1)` in, 220 ms out; scrim opacity 200/150 ms; add `drag="y"` with velocity (`velocity.y > 500` or offset > 25% height) dismiss, and a `dragElastic` 0.1 upward.

**O2. Opportunity. One press style.** 101 `whileTap` sites with 12 scale values. Fix: a single `.lx-press` class, `transition: transform 120ms var(--lx-ease-out)`, `:active { transform: scale(0.97) }`, applied to buttons and cards; remove the JS `whileTap` springs. Lighter on a mid-range phone and consistent.

**O3. Opportunity. One skeleton keyframe.** `lx-pulse` is defined four times inline (`practice/loading.tsx:64`, `games/loading.tsx:56`, `study/loading.tsx:65`, `RouteSkeleton.tsx:64`) plus `lx-mini-pulse`, `lx-wh-pulse`, `lw-pulse`. Fix: one `@keyframes lx-pulse` (opacity 1 to .55 to 1, 1.6 s) in `globals.css`; static under reduced.

### 3.2 Jakub (secondary on study, selective on games)

> Through Jakub's lens: the recipe is mostly right (opacity plus small y, tight springs, exits mostly subtler, only 3 blur enters) but it is applied uniformly, and several things animate elements that no longer paint anything.

**I11. Important. Uniform fade-in on every element.** 52 `initial={{ opacity: 0, y: n }}` sites, 41 with y between 8 and 16; the same `stiffness 340/damping 28` or `260/24` spring appears 12 times. Examples: `HomeScreen.tsx` (18), `HelpScreen.tsx:155`, `GamesHubScreen.tsx:85,207,322`, `ChargeResults.tsx:241`, `ReviewScreen.tsx:150,176,208`. Fix: keep the enter on the one hero element per screen (160 ms, 8 px, ease-out); everything else renders in place.

**I12. Important. Motion on mount for static content.** `HelpScreen.tsx:155` (every FAQ row), `HomeScreen.tsx:1160` (sheen over a stat card), `ProfileScreen.tsx:140,156` (stat tiles). Fix: remove; static text should appear with the page fade.

**I13. Important. Motion on elements that paint nothing.** `StepWelcome.tsx:20-58`: 3 infinite ambient blobs plus the logo halo (7-12 s loops with `blur-3xl`) all have `style={{ background: 'transparent' }}` (the third blob has a faint radial gradient at 0.07 alpha); `BottomNav.tsx:67-79` (`background: 'none'`, see I6); `WordChargeScreen.tsx:1280-1284` (`boxShadow: 'none'` full-screen fixed overlay). These look like leftovers from the colour strip-out. Fix: delete the blobs and halo; delete the overlay.

**O4. Opportunity. Hover states on desktop only.** 7 `whileHover` sites, scale 1.06-1.1 (`HomeScreen.tsx:566`) and brightness. Fix: `@media (hover: hover)` CSS `transition: background-color 150ms, border-color 150ms` on rows and cards; no hover scale.

**Working well (Jakub):** exits are subtler on sheets and modals (`QuizConfigSheet.tsx:76`, `BadgeCelebration.tsx:119,125,131,137` use 120 ms exits); tab pills share one spring; blur enters are limited to 3 spots (no blur-everywhere slop); `PageTransition` avoids transform and filter on purpose.

### 3.3 Jhey (games and celebrations, primary)

> Through Jhey's lens: Word Charge's swipe card is the best thing in the app (motion values driven by the finger). Everywhere else the delight is either spent on the wrong moments (a confetti-like burst on every right answer) or missing where it would carry meaning (wrong guess, streak tick, round start).

**I14. Important. Celebration fires on every correct quiz answer.** `QuizScreen.tsx:1330-1334` (`intensity="subtle"`), `Celebration.tsx:134-209`: a 360 px radial glow, a light sweep and 14 independently animated flecks (1.4-2.0 s each, random delays up to 0.5 s) per correct answer, 10-20 times a quiz, on a mid-range Android. Fix: per answer, use only the option's existing scale pulse plus a gem-chip tick (O5); reserve `Celebration` for quiz pass (`QuizScreen.tsx:519`), new badge, and 5-streak. If flecks stay, cap at 8 and drive them with one CSS keyframe class instead of 14 framer instances.

**I15. Important (verify). `transform` set in `style` on elements that framer animates.** `Celebration.tsx:121-127` (`anchorStyle.transform: translate(-50%,-50%)` on `motion.div`s that animate `scale`) and `WordChargeScreen.tsx:557-562` (`FloatingChip`: `transform: translateX(-50%)` plus animated `y`). Framer rebuilds `transform` from its own values, so the centring translate is dropped and the glow, sweep and chip land off-centre. Fix: use `style={{ x: '-50%', y: '-50%' }}` motion values, or wrap in a static positioned div.

**I16. Important. BadgeCelebration runs five infinite loops on a modal.** `BadgeCelebration.tsx:336-346` (4 corner conic rings rotating 3.5-5.5 s, infinite) plus `:392-396` (pulse ring, ultimate), 16 static rays (`:271-287`) and blur(8px) scrim (`:227`). Keep the hero spring (`:108-111`, a fine place for overshoot) and the auto-dismiss bar (`:495-497`). Fix: one ring rotating once over 1.2 s (`repeat: 0`), pulse ring plays twice, corner ornaments fade only; solid scrim.

**I17. Important. Same diagonal sheen sweep x5.** `GamesHubScreen.tsx:97-103,347-353` (1.1 s on mount, two cards), `HomeScreen.tsx:1160-1175`, `RevealCard.tsx:46-52`, `LivingFlashcard.tsx:266-279`. Fix: keep it only on `RevealCard` (earned win); cut the other four.

**I18. Important (note, not a fail). Last Word idles in WebGL.** `SemanticChamber.tsx:123` (`Float` drift on every tile, `frameloop='always'`, `:218`), `:208` (`Sparkles` on lock, Full tier). R3F is already tiered (Lite, Standard, Full) and `frameloop='demand'` when reduced. Fix: switch to `frameloop='demand'` plus `invalidate()` on selection and spring settle for all tiers except Full; drop `Float` on Standard.

**O5. Opportunity. Points gained.** Today: gem chip spring pop (500/22) on every change (`QuizScreen.tsx:1295-1299`) plus count-up; Word Charge floating chip (`WordChargeScreen.tsx:545-570`, good); Hub and Word Hunt count-up only. Fix: a shared `PointsTick`: the number swaps instantly (final value first), the chip does `scale 1.15 to 1`, **180 ms** `cubic-bezier(0.34,1.56,0.64,1)` (celebration overshoot is allowed), with a `+N` float-up (translateY -16, opacity 1 to 0, 450 ms) only on games and results.

**O6. Opportunity. Wrong guess (Word Hunt).** `WordHuntScreen.tsx:197` plays sound and haptic only; the attempt pips pop on mount (`AttemptTracker.tsx:48-72`). Fix: the input row nudges `translateX` 0, -4, 4, -2, 0 over **180 ms** (reuse the `wc-shake` shape at `WordChargeScreen.tsx:1295-1301`, reduced to 4 px), the lost pip crossfades to the empty icon (150 ms). The existing colour and icon remain the primary signal, so motion carries nothing alone.

**O7. Opportunity. Streak tick.** Word Charge `key={streak}` pop is scale .7 to 1 (`WordChargeScreen.tsx:1013-1016`); Home streak is static (`HomeScreen.tsx:1118-1121`). Fix: Word Charge meter number `scale 1.15 to 1` over 180 ms on every increment and a one-time CSS ring ping (scale 1 to 1.6, opacity .5 to 0, 500 ms) at the 5-streak with the existing SurgeBanner (`:511-539`); Home streak ember gets the same tick once, only on the first load after the day rolls over.

**O8. Opportunity. Game start and end bookends.** Word Charge has countdown plus results springs; Word Hunt starts from a skeleton and its results are one spring card (`RevealCard.tsx:32-35`); Last Word is fine. Fix: Word Hunt round start: clue card 1 enters with `lx-clue-in` (420 ms), then the pips fade in as a group (150 ms); results: count-up (final value first), then the win sheen on the reveal card. Keep each under 600 ms in total.

**O9. Opportunity. Badge earned burst as CSS.** Replace the 4 plus 1 infinite loops (I16) with a single CSS keyframe class (ring scale 0.6 to 1.4, opacity .7 to 0, 700 ms, once) plus the hero spring, so the celebration still lands but costs one compositor layer.

**Working well (Jhey):** `ChargeCard.tsx:30-42` (drag-driven rotation, glows mounted only while dragging); countdown scale beats (`WordChargeScreen.tsx:359-364,401-405`); Last Word timing tokens and `reduced` branches (`LastWordGame.tsx:97,370`); `LexiWrap.tsx` `still` prop on every reveal; floating chip keeps meaning at opacity 1 if frozen (`WordChargeScreen.tsx:554-557`); bounce (spring 160/17, `LexiWrap.tsx:128`; 280/20, `ChargeResults.tsx:264`) is confined to celebration surfaces.

---

## 4. Anti-checklist result

| AI-slop category | Present? | Count and locations |
|---|---|---|
| Pulsing indicators | **Yes** | 27 framer loops, 9 of them pulse-style non-skeleton: `HomeScreen.tsx:203,275`, `LockedUnitOverlay.tsx:62`, `LivingFlashcard.tsx:305`, `BadgeCelebration.tsx:392`, `AllWordsReviewedScreen.tsx:182`, `LexiWrap.tsx:82`, `StepWelcome.tsx:54,141`, `PulseRing.tsx:36,53`, `SlideSessions.tsx:82`, `SlideCompletion.tsx:78`; plus `LeaderboardScreen.tsx:685-700` glow loop and `WordChargeScreen.tsx:1288` (functional, keep). |
| Blur-everywhere entrances | No (3 enters) | `HomeScreen.tsx:519`, `DailyDossier.tsx:135`, `LetterStudyScreen.tsx:164` (static). Below the 3-in-one-view threshold. But 14 backdrop blurs and 3 static blur(20px) glows (I7). |
| Hover-scale-on-everything | No | 7 `whileHover`, 2 are scale (1.06-1.1) and 2 are brightness. Below threshold. |
| Stagger-spam | **Yes** | 18 delay-by-index sites across 9 screens (I3); `StudyScreen`, `ProfileScreen`, `PracticeScreen`, `LeaderboardScreen` each hold 2+ staggered lists. |
| Bouncy springs on utility actions | **Yes** | 7 sites at 500/15 (I5), plus 500/22 chip pop on every correct answer (`QuizScreen.tsx:1297`), 300/22 and 260/22 on quiz entrances (`:285,459`). |
| Uniform fade-in on every element | **Yes** | 52 `opacity+y` mount enters, 41 with y 8-16, same 340/28 or 260/24 spring x12 (I11). |
| Motion-on-mount for static content | **Yes** | `HelpScreen.tsx:155`, `HomeScreen.tsx` (18 entrances), `ProfileScreen.tsx:140,156` (I12). |
| Animating layout properties | **Yes** | 17 sites: 13 height-auto, 4 width/height bars (C4, C5). |
| `scale(0)` start | **Yes** | 3 UI sites (I4) plus 1 allowed celebration. |
| Default CSS easing | **Yes** | `easeOut` x32, `easeInOut` x19 (I8). |
| Animations over 300 ms on frequent actions | **Yes** | Flip 460 ms (`LivingFlashcard.tsx:111`), nav 440 ms, card swap 500 ms, option stagger 165+ ms, accordion 300-850 ms. |
| Keyframes where interruptibility matters | Minor | `lx-card-sheen` per card change (`globals.css:1331`), covered by cut I2. |
| `will-change` misuse | No | none used. |
| Dead or leftover motion | **Yes** | `.lx-page-enter` / `lx-page-in` (`globals.css:410-419`, unused), 4 duplicate `lx-pulse`, invisible blobs and spans (I13). |

---

## 5. Cut candidates (consolidated, ranked by saving)

1. `StepWelcome.tsx:20-58` (3 blobs plus halo, 7-12 s infinite loops, `background: 'transparent'`): zero visual value, pays for `blur-3xl` on mid-range Android.
2. Per-answer `Celebration` at `QuizScreen.tsx:1330-1334` (glow plus sweep plus 14 flecks on every correct answer).
3. `PageTransition.tsx` exit fade (`mode="wait"`) and the card-swap exits (`FlashcardScreen.tsx:463-469`, `ReviewScreen.tsx:368-374`, `QuizScreen.tsx:1336-1342`): remove exits, 120-140 ms enter-only.
4. `LivingFlashcard.tsx:266-279` sheen on every card, and `:299-312` infinite tap-hint opacity.
5. Quiz option stagger (`QuizScreen.tsx:366-372,616`).
6. `BottomNav.tsx:67-79` invisible limelight and icon/label springs; blur on the fixed nav.
7. Home pulses `HomeScreen.tsx:203-208,275-281`; avatar ring `ProfileScreen.tsx:202-208`; leaderboard glow loop `LeaderboardScreen.tsx:685-700`.
8. 4 of 5 sheen sweeps (`GamesHubScreen.tsx:97-103,347-353`, `HomeScreen.tsx:1160-1175`).
9. All height-auto tweens (13 sites) and blur enters.
10. Dead CSS: `globals.css:410-419`; duplicate keyframes (`lx-pulse` x4, `shimmer` x2).

---

## 6. Top 10 motion opportunities, ranked by user value

| # | Moment | What and why | Spec (property, duration, easing) |
|---|---|---|---|
| 1 | **Card forward/back (study, review, quiz)** | Highest-frequency action; today 500 ms with an exit. Make it instant and directional. | Enter only: opacity 0 to 1 plus translateX (direction x 12) to 0, 140 ms, `cubic-bezier(0.23,1,0.32,1)`. No exit. Reduced: opacity only, 80 ms. |
| 2 | **Correct answer** | Today a 14-fleck burst on every right answer. Replace with a single clear stamp. | Option scale `[1, 1.02, 1]` 220 ms plus existing success border and icon; fleck burst reserved for pass, badge, 5-streak. |
| 3 | **Wrong answer** | Currently no motion; colour and icon only. A small nudge reads without alarm. | Selected option translateX `[0,-4,4,-2,0]` 180 ms ease-out; correct option reveals with 150 ms opacity. Reduced: no nudge (icon and colour stay). |
| 4 | **Points gained** | Today a spring count-up that reads 0 if frozen. | Final value first; chip `scale 1.15 to 1` 180 ms `cubic-bezier(0.34,1.56,0.64,1)`; `+N` float-up (translateY -16, opacity to 0, 450 ms) in games and results only. |
| 5 | **Card flip** | Hundreds per week at 460 ms. | rotateY 0 to 180, **240 ms**, `cubic-bezier(0.23,1,0.32,1)`; reduced: 120 ms crossfade (already there). |
| 6 | **Button press** | 101 JS `whileTap` sites with 12 scales. | One `.lx-press`: `:active` scale 0.97, 120 ms ease-out, CSS only. |
| 7 | **Sheet open/close** | 5 of 8 sheets cannot be swiped away; open uses opacity plus 40 px. | translateY 100% to 0, 300 ms `cubic-bezier(0.32,0.72,0,1)` in / 220 ms out; scrim opacity only; drag-to-dismiss with velocity. |
| 8 | **Streak tick (Word Charge, Home)** | Streak is the retention hook and has no beat. | Number `scale 1.15 to 1` 180 ms; at 5-streak ring ping (scale 1 to 1.6, opacity .5 to 0, 500 ms, CSS). |
| 9 | **Game start/end (Word Hunt, Last Word, results)** | Word Hunt begins from a skeleton and ends on one card. | Start: first clue `lx-clue-in` 420 ms, pips fade 150 ms. End: count-up, then win sheen on the reveal card (kept only here). Under 600 ms in total. |
| 10 | **Page forward/back (route)** | 440 ms wait on every tab. Hard limit forbids transform here, so speed is the win. | Opacity enter-only 120 ms, `cubic-bezier(0.23,1,0.32,1)`; keep the 2 px nav indicator slide (spring 380/32) for orientation. |

Also worth a look later: badge earned burst as a single CSS keyframe (O9), one global skeleton pulse (O3), a Last Word `frameloop='demand'` pass (I18).

---

## 7. Frozen-frame and mid-range Android check

- **Reads wrong when frozen:** `AnimatedNumber` (C8), quiz and review entrances at opacity 0 inside portals (I10).
- **Reads fine when frozen:** floating chip (starts opaque), page wrapper (guard plus `document.hidden` reset), CSS sheen (compositor), correct and wrong states (colour plus icon).
- **Compositor cost:** 14 backdrop blurs, 3 static blur(20px) glows, 3 infinite `blur-3xl` blobs, `background-position` shimmers, SVG stroke animation, R3F `Float` always rendering.
- **Libraries:** no GSAP; R3F only in Last Word, already tiered.

## 8. Recon notes for the next steps (cut list, tokens, specs)

- Token candidates seen in the code: durations 120 (press, route), 160 (small enter), 240 (flip, medium), 300 (sheet), plus celebration-only 450-700; curves `cubic-bezier(0.23,1,0.32,1)` (out), `cubic-bezier(0.77,0,0.175,1)` (in-out), `cubic-bezier(0.32,0.72,0,1)` (sheet), one spring (360/28, no bounce) for tab pills and layout moves.
- Last Word's `tokens.ts` timing set (110, 200, 320, 480) is the closest thing to an existing system and could seed the shell's tokens.

---

## 9. Cut list (step 2, `remove-animations`: findings only, nothing edited yet)

Each candidate from §4–5 was put through the skill's gate (keyboard → 100+/day → functional data → named purpose → frequency/budget). These edits go into the build only after the client picks from the contact sheet.

### Part 1: Delete or reduce

| # | Location | Today | Verdict | Deciding branch | Hazard to handle |
|---|---|---|---|---|---|
| 1 | `PageTransition.tsx` (`mode="wait"`) | 440 ms exit fade, then enter, on every tab | **Reduce** → opacity enter-only 120 ms, no exit | 100+/day (route changes) | Exit removal unmounts at once; check `onExitComplete` users |
| 2 | Card-swap exits `FlashcardScreen.tsx:463-469`, `ReviewScreen.tsx:368-374`, `QuizScreen.tsx:1336-1342` | 500 ms exit + enter per card | **Reduce** → enter-only 140 ms | 100+/day (each card) | `initial` start states stay paired with an enter |
| 3 | Quiz option stagger `QuizScreen.tsx:366-372,616` | Options re-stagger on every question | **Delete** stagger (options appear together) | 100+/day | Remove `initial` opacity 0 with it |
| 4 | `LivingFlashcard.tsx:266-279` sheen | Sheen sweep on every card | **Delete** | 100+/day | none |
| 5 | `LivingFlashcard.tsx:299-312` tap hint | Infinite opacity loop | **Reduce** → shows once, then static | Purpose: explanation; loop fails | Static end state must stay visible |
| 6 | `BottomNav.tsx:67-79` limelight and icon/label springs | Invisible limelight (B0 made it transparent) + springs | **Delete** limelight; **reduce** icon spring to none (keep 2 px bar slide) | 100+/day; limelight has no purpose | none |
| 7 | `StepWelcome.tsx:20-58` blobs + halo | 3 infinite `blur-3xl` loops painting `transparent` | **Delete** (elements and loops) | No purpose | none |
| 8 | Home pulses `HomeScreen.tsx:203-208,275-281`; avatar ring `ProfileScreen.tsx:202-208`; leaderboard glow loop `LeaderboardScreen.tsx:685-700` | Infinite pulses on persistent UI | **Delete** loops; keep static end state | No purpose (decoration on a daily screen) | Keep end opacity at 1 |
| 9 | 4 of 5 sheen sweeps `GamesHubScreen.tsx:97-103,347-353`, `HomeScreen.tsx:1160-1175` | Decorative sweeps | **Delete**; keep the one on the Word Hunt win card | No purpose / delight budget only at the win | none |
| 10 | Per-answer `Celebration` `QuizScreen.tsx:1330-1334` | Glow, sweep and 14 flecks on every correct answer | **Delete** per-answer; keep `Celebration` for pass, badge and 5-streak | Tens/day, so the burst becomes noise | Check timers sized to its duration |
| 11 | 13 height-auto tweens (accordions, expanders) | Layout-property animation, 300–850 ms | **Reduce** → instant height, content fades 150 ms | Over budget + hard limit (transform/opacity only) | Layout jump may appear; list it, don't fix it here |
| 12 | 4 width/height progress bars | Width tween | **Reduce** → `scaleX` (moved to step 4 as a spec, since that's a rebuild, not a cut) | Hard limit | — |
| 13 | Count-ups on mount (`AnimatedNumber`, 20 call sites) | Counts from 0 on every mount; reads 0 if frozen | **Delete** mount count-up; animate only a real change (old → new) | Functional data | Final value must render on first paint |
| 14 | 52 uniform `opacity+y` mount enters (Home 18, Profile, Help) | Same fade-up on every element | **Reduce** → section-level opacity 150 ms or none; no per-item y | Uniform decoration on daily screens | Remove `initial` start states with them |
| 15 | 18 stagger sites (Study, Profile, Practice, Leaderboard) | Delay-by-index lists | **Reduce** → ≤30 ms per item, max 150 ms total, or none | Tens/day | — |
| 16 | `SlideSessions.tsx:82`, `AccessRequestSheet.tsx:447` | Loop with no reduced-motion handling | **Delete** loop under reduced motion (spinner → static "Sending…" label) | Accessibility | Spinner meaning must survive as text |
| 17 | Dead CSS `globals.css:410-419`, duplicate `lx-pulse` ×4, `shimmer` ×2 | Unused / duplicated | **Delete** (cleanup) | Orphaned | grep before removing |

### Part 2: Kept (and why)

- `WordChargeScreen.tsx:1288` low-time ring: **kept**. It carries time pressure, which is the game's point. (B0 already made it amber.)
- Word Hunt reveal-card win sheen: **kept**. It's a rare, earned moment (delight budget).
- `Celebration` / `BadgeCelebration` for pass, badge and 5-streak: **kept**. They're rare milestones. Their build quality goes to `improve-animations`.
- `BottomNav` 2 px indicator slide: **kept**. It shows spatial orientation between tabs.
- Flashcard flip: **kept** (it's how the user reveals the answer), but it's over budget at 460 ms, so it goes to step 4 to be specced at about 240 ms.

**Kept but badly built** (for `improve-animations` / the build, not cut here): `Celebration.tsx:121-127` and `WordChargeScreen.tsx:557` set `transform` in `style` on framer-animated elements, which is likely to mis-centre them. 7 bouncy 500/15 springs on utility actions. `easeOut` ×32 default curves.

### Part 3: Verdict

LexiCore was over-animated where people spend the most time (cards, quiz, tabs) and under-animated where it counts (wrong answers, streaks, points). The cuts remove about 30 loops, staggers and exits from screens seen hundreds of times a week, while the milestone moments are kept. Feel can't be judged from code: perceived speed on a real cheap Android phone needs a human check after the build. No dependency removal proposed; framer-motion stays.
