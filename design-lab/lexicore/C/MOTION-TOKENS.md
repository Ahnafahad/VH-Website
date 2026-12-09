# LexiCore C: motion tokens (step 3, `motion-system`)

## Client direction (2026-12-09, mid-stage)

> "Most things should have something animated… a button click should feel like a button click… points… premium, sleek, noticeable, but not overwhelming… one direction… streaks, achievements and badges beautifully animated… combos if we have them."

That changes the audit's §9 cut list:
- **Loops and decoration** are still cut: pulses, breathing glows and mount springs on every card.
- **Feedback is added everywhere.** Every press, answer, point, tick and unlock gets a response.
- **Rewards get a richer tier:** "celebrate" for streaks, badges, achievements and quiz completion.

"Not overwhelming" is held by the caps below, not by leaving motion out.

**Combo facts:** only Word Charge has one. It tracks `streak` and pays +3 on every 5th answer in a row (`WordChargeScreen.tsx:117-124`). Quizzes, Word Hunt and Last Word have none. A visual "in a row" chip for quizzes would be new UI with no new scoring; it is offered as a separate tile in step 5 for you to accept or reject.

## One direction: "rise and settle"

Every motion in LexiCore tells the same small story: **things arrive from slightly below and settle into place; rewards rise toward you; nothing slides in from the sides except the next card.**

| Principle | Rule |
|---|---|
| 1. Feedback first | Anything the user touches answers within 100ms (press). No tap goes silent. |
| 2. Rise and settle | Entrances use `y: +8 → 0` with opacity, never `x` (except card swap) and never `scale` from 0. Rewards travel **up**. |
| 3. Earned emphasis | The bigger the achievement, the bigger the motion: press < answer < points < streak/combo < badge/quiz-complete. Gold appears only at the top two tiers, and briefly. |
| 4. Final state first | Numbers show their final value instantly; motion is a chip pop on top. A frozen frame always reads correctly. |
| 5. Calm in study, play in games | Study screens use the press/quick/base tiers. Games and celebrations may use pop and celebrate. |

## Durations (5 + 1)

| Token (CSS) | framer const | Value | Used for |
|---|---|---|---|
| `--lx-dur-press` | `DUR.press` | 100ms | Button and option press down/up, toggles |
| `--lx-dur-quick` | `DUR.quick` | 160ms | Card enter, correct/wrong feedback, chip pop, tick, route fade, tab indicator |
| `--lx-dur-base` | `DUR.base` | 240ms | Flip, sheet close, toast in, progress bar fill |
| `--lx-dur-sheet` | `DUR.sheet` | 320ms | Sheet or modal open |
| `--lx-dur-reward` | `DUR.reward` | 480ms | +N float-up, streak flame, combo burst, results count-in |
| `--lx-dur-celebrate` | `DUR.celebrate` | 900ms **total cap** | Badge unlock, achievement, quiz complete, new best streak |

Reduced: everything becomes `--lx-dur-quick`, opacity only (see below).

## Easings (3) and springs (2)

| Token | Value | Job |
|---|---|---|
| `--lx-ease-out` | `cubic-bezier(0.23, 1, 0.32, 1)` | Default for all enters and feedback (fast start, soft settle) |
| `--lx-ease-sheet` | `cubic-bezier(0.32, 0.72, 0, 1)` | Sheets and drawers (iOS-like) |
| `--lx-ease-pop` | `cubic-bezier(0.34, 1.56, 0.64, 1)` | Rewards only: chip pop, badge settle (one small overshoot) |
| `SPRING.press` | `{ type:'spring', stiffness: 600, damping: 32 }` | Press release (no visible bounce) |
| `SPRING.pop` | `{ type:'spring', stiffness: 420, damping: 18 }` | Badge/medal settle, combo number (one bounce) |

Exits are 25% faster than enters and use `--lx-ease-out`. Nothing uses `linear` except progress loaders, and nothing uses the old `easeInOut` or the 500/15 bouncy spring.

## Distances and scales

| Token | Value |
|---|---|
| `--lx-rise` | 8px (enter offset) |
| `--lx-shift` | 12px (card swap X, direction-aware) |
| `--lx-float` | 24px (+N float-up travel) |
| Press scale | 0.97 (buttons), 0.98 (large cards/options) |
| Pop scale | 1 → 1.12 → 1 (chips), 0.9 → 1 (badges arriving) |
| Shake | X 0, −4, 4, −2, 0 px (wrong answer) |

## Choreography caps ("not overwhelming")

- Stagger: 40ms per item, **max 5 items** staggered; item 6+ arrives with item 5.
- Total UI motion per interaction ≤ 500ms; celebrations ≤ 900ms; then the screen is still.
- **One** celebrating element at a time. If a badge and a streak fire together, queue them (streak first, badge second).
- Gold glints and confetti only at the celebrate tier, max 12 particles, gone by 900ms, and never on study screens' everyday answers.
- No infinite loops anywhere except loaders (spinner/skeleton) and the Word Charge low-time ring.

## Reduced motion (system-wide)

The CSS vars get an override under `@media (prefers-reduced-motion: reduce)`, and framer uses `useReducedMotion()` → `REDUCED` variants.
- Drop: `x`, `y`, `scale`, `rotate`, shake, float-up, particles, flip rotation.
- Keep: opacity crossfades at 120ms (`--lx-dur-quick` capped), colour/border state changes, and the final values.
- Keep the meaning: correct/wrong still change the colour + icon; +N still shows as static text; badges still appear with their name.

## Frozen-frame rule

Any single frame, including frame 0 and a stalled WebView frame, must read correctly:
- The final number/state is rendered from frame 0; animation is decoration on top (`initial` never hides content that matters, except for <=160ms opacity enters).
- No content starts at `opacity: 0` for longer than `--lx-dur-quick`.
- Celebrations render their message statically; particles are extra.

## Implementation (build stage, not now)

```css
:root {
  --lx-dur-press: 100ms; --lx-dur-quick: 160ms; --lx-dur-base: 240ms;
  --lx-dur-sheet: 320ms; --lx-dur-reward: 480ms; --lx-dur-celebrate: 900ms;
  --lx-ease-out: cubic-bezier(.23,1,.32,1);
  --lx-ease-sheet: cubic-bezier(.32,.72,0,1);
  --lx-ease-pop: cubic-bezier(.34,1.56,.64,1);
}
@media (prefers-reduced-motion: reduce) {
  :root { --lx-dur-press: 0ms; --lx-dur-base: 120ms; --lx-dur-sheet: 120ms;
          --lx-dur-reward: 120ms; --lx-dur-celebrate: 120ms; }
}
.lx-press { transition: transform var(--lx-dur-press) var(--lx-ease-out); }
.lx-press:active { transform: scale(.97); }
```
`src/lib/vocab/motion.ts` exports `DUR`, `EASE`, `SPRING`, `VARIANTS` (rise, pop, shake, floatUp) and their `REDUCED` twins. No new library.

## Mapping: every audit motion → one token

| Audit item (MOTION-AUDIT.md) | Now | Becomes |
|---|---|---|
| 52 opacity+y mount enters | various easeOut 300–500ms | `rise` @ quick, only on route/sheet content, not on every card |
| 18 stagger sites | 50–100ms, unbounded | 40ms, max 5 |
| `easeOut` ×32 / `easeInOut` ×19 | mixed | `--lx-ease-out` |
| Springs 340/28, 260/24 ×12 | mixed | `SPRING.press` / `SPRING.pop` |
| Bouncy 500/15 ×7 | badge, chips | `SPRING.pop` (celebrate tier only) |
| Flip 460ms | rotateY | rotateY @ base 240ms |
| Nav 440ms | page slide | opacity @ quick (enter only) |
| Card swap 500ms | x + opacity | x ±12 @ quick |
| 13 height-auto tweens | layout | instant height + content opacity @ quick |
| 4 width bars | width | `scaleX` @ base |
| 27 framer loops | infinite | cut, except loaders + Word Charge low-time ring |
| BottomNav 2px indicator (kept) | layoutId spring | `SPRING.press` |
| Word Hunt win sheen (kept) | sheen | celebrate tier |
| Celebration / BadgeCelebration (kept) | long, bouncy | celebrate tier, ≤900ms, queued |
| `AnimatedNumber` (no reduced) | spring from 0 | final value first + chip pop @ quick (pop ease); reduced = static |
| `SlideSessions:82` pulse | loop | cut |
| `AccessRequestSheet:447` spinner | no reduced | loader allowed; reduced = static icon + "Sending…" |
| Missing: button press | none on most | `.lx-press` everywhere tappable |
| Missing: correct / wrong | colour only | stamp scale 1→1.02→1 @ base / shake @ quick |
| Missing: points | number jump | chip pop + `+N` float-up @ reward |
| Missing: streak / combo | none | flame tick @ quick; every 5th = combo burst @ reward |
| Missing: quiz complete, badge, achievement | partial | celebrate tier |
