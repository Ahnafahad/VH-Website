# LexiCore D: motion audit

Scope: every file in `git diff origin/claude/lexicore-C..origin/claude/lexicore-B -- src/` plus `src/components/vocab/motion/**` and the LexiCore motion block in `globals.css`. Method: `design-motion-principles` audit, `remove-animations`, `animation-performance`, checked against `C/MOTION-TOKENS.md`. Static review only, no live app.

Overall: the B2 pass is in good shape. Foundation (`src/lib/vocab/motion.ts`, `LexiMotionConfig`, `motion/*`, CSS tiers) matches the tokens, uses transform/opacity, shows final values from frame 0, and honours reduced motion (framer via `MotionConfig`, CSS via `html[data-lx-motion]` and `prefers-reduced-motion`). Celebrations fit 900ms (badge medallion 480ms, sheen 600ms, burst ends 900ms). Progress bars use `scaleX`. No blur or filter is animated by framer. 0 high findings.

## Fixed

| # | Sev | Where | Problem | Fix |
|---|---|---|---|---|
| 1 | Medium | `globals.css` `.lx-press` (and reduced overrides) | Press transitioned `filter: brightness()` on every tap, a filter animation (repaint, not compositor-only) on the most frequent interaction | Shade is now `opacity .88` (compositor-friendly); reduced overrides no longer reference `filter` |
| 2 | Medium | `study/[themeId]/FlashcardScreen.tsx` rating buttons | Four `backdrop-filter: blur(12px)` layers sat on the footer while the card flips/swipes above; costly on low-end WebViews and not part of the visual system ("no backdrop blur") | Removed the blur (button fill and border unchanged) |
| 3 | Medium | `leaderboard/LeaderboardScreen.tsx` | `scrollIntoView({ behavior: 'smooth' })` ignored Reduce Motion (the CSS override does not affect explicit JS smooth scroll) | Uses `'auto'` when `useLxReducedMotion()` is true |
| 4 | Low | `globals.css` `.lx-page-enter` | Ad-hoc `0.22s ease-out` | `var(--lx-dur-quick) var(--lx-ease-out)` (opacity-only, per token map) |
| 5 | Low | `HelpScreen.tsx:181`, `PracticeScreen.tsx:167,371`, `QuizScreen.tsx:799,818` | Ad-hoc durations/eases (`0.18s`, `0.2s`, `0.4s`, default ease) on colour/border/background changes | Tokens: `--lx-dur-quick` (state changes) and `--lx-dur-base` (timer colour), `--lx-ease-out` |

## Proposed (not changed)

| Sev | Where | Note |
|---|---|---|
| Low | `globals.css` `lx-skeleton` / `.lx-sprint-skeleton` | Loader shimmer animates `background-position` (paint every frame). Allowed as a loader and removed under reduced motion; a transformed gradient overlay would be compositor-only. Same for `lx-pulse` (opacity, fine). |
| Low | `PracticeScreen.tsx:276` theme row | `animate` on `borderColor`/`background` per tap (paint, small area). Within the 160ms feedback tier; could be CSS transition instead of framer to avoid JS per toggle. |
| Low | `QuizScreen.tsx:186` | Infinite conic-gradient rotation while the quiz generates. Loader exception applies and it is gated by `reduceMotion`; verify that `reduceMotion` there comes from `useLxReducedMotion` so the in-app toggle is honoured. |
| Low | `QuizScreen.tsx:209` hint swap | `mode="wait"` with y 10/-8 (not the 8px rise token). Not a frequent swap, so left. |
| Info | `QuizScreen.tsx:818` | Timer bar carries `box-shadow` glow (static, not animated). Fine. |
| Info | `WelcomeFlow.tsx:436` | `whileTap={{ cursor: 'grabbing' }}` is a no-op for motion (cursor is not animated); harmless, could be CSS `:active`. |
| Info | Static `filter: grayscale/drop-shadow` (`LexiAsset`, `BadgeCelebration`, `LeaderboardScreen`, `PracticeScreen`) | Not animated; no action. |

## Checks passed

- Every animation has a job (feedback, reward, state change, loader). No decorative loops except loaders and the Word Charge ring.
- No layout-thrash properties animated (width/height/top/left) in scoped files; bars use `scaleX`, chevrons `rotate`.
- No motion on high-frequency taps beyond the `.lx-press` response (client-directed feedback tier).
- Frozen-frame safe: numbers render final value first (`RollingNumber`, `PointsFloat`), enters are opacity 0 for at most 160ms, badge text is static.
- Tokens used throughout (`T`, `DUR`, `EASE`, `SPRING`, `staggerDelay` capped at 5).
