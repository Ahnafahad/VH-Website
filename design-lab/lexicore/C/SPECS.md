# LexiCore C: micro-interaction specs (step 4, `micro-interaction-spec`)

These specs use the tokens in `MOTION-TOKENS.md`. Haptics reuse `src/lib/vocab/haptics.ts` patterns. Haptics and sound are extras: every spec works without them.

Each spec covers:
- **T**: trigger.
- **R**: rules.
- **F**: feedback.
- **L**: loops and modes.
- **RM**: reduced motion.
- **FF**: frozen-frame check.
- **A11y**: accessibility.

Tier ladder (client: "noticeable, not overwhelming"): **press < answer < points < streak/combo < celebrate.**

---

## S1 · Button press (every tappable)
- **T:** pointerdown on any `button`, option or card link.
- **R:** scale down on press and spring back on release. If the pointer is cancelled (scroll), return with no action. Disabled buttons do not move.
- **F:** scale 0.97 (buttons) or 0.98 (big cards), `press` 100ms `ease-out`; release on `SPRING.press`. Primary CTA darkens slightly (opacity .92) while pressed. Haptic `tap`.
- **L:** every press. No first-time variation.
- **RM:** no scale; opacity .85 while pressed (state change, not motion).
- **FF:** pressed and released frames are both legible.
- **A11y:** Enter/Space press shows the same state through `:active`/`data-pressed`. Target 44px+.

## S2 · Option select (quiz, game choice)
- **T:** tap an answer option.
- **R:** S1 press, then the border and fill move to the selected state. Locking happens on submit or instantly, whichever the screen already does.
- **F:** border and colour change at `quick` 160ms, plus a check-dot fade/scale 0.6→1 `pop`. Haptic `select`.
- **RM:** colour change only.
- **FF:** the selected state is visible from the first frame after the tap.
- **A11y:** `aria-pressed` or radio semantics are unchanged.

## S3 · Correct answer
- **T:** an answer is graded correct.
- **R:** the chosen option turns success; the card does one "stamp". Points (S5) fire 80ms later. The next question waits for the existing delay.
- **F:** option fill becomes success-tint, a ✓ icon draws in (scale 0.6→1 `pop`, `quick`), and the card scales 1→1.02→1 over `base` 240ms `ease-out`. Haptic `correct`.
- **L:** every correct answer. At 3+ in a row the stamp stays the same; the streak chip (S7) carries the escalation.
- **RM:** colour + ✓ icon, no scale.
- **FF:** ✓ and colour are there at frame 1.
- **A11y:** live region "Correct".

## S4 · Wrong answer
- **T:** an answer is graded wrong.
- **R:** the chosen option goes danger, the correct option goes success, and the card shakes once. No points motion.
- **F:** X [0,−4,4,−2,0] over `quick` 160ms `ease-out`, plus a ✕ icon. Haptic `incorrect`.
- **RM:** colours + icons, no shake.
- **FF:** both the wrong and correct options read correctly at rest.
- **A11y:** live region "Incorrect, answer: ___". Colour is never the only cue (icons).

## S5 · Points gained (+N)
- **T:** the points total increases (quiz, game, review).
- **R:** **the total shows its final value at once**, so there is no count-up from 0. A `+N` label rises from the chip, and the chip pops.
- **F:** chip scale 1→1.12→1 over `quick` with the `pop` ease. `+N` rises y 0→−24, opacity 1→0, over `reward` 480ms `ease-out`, in text-primary weight 650. Gold only if N includes a bonus.
- **L:** if a new +N fires while one is floating, the old one fades early (no stacking above 2).
- **RM:** total updates, and a static `+N` appears for 800ms, then hides with no movement.
- **FF:** the total is correct in every frame.
- **A11y:** `aria-live="polite"` "+N points" (throttled to one announcement per second).

## S6 · Results / quiz complete
- **T:** last question answered → results screen.
- **R:** a single sequence, total ≤900ms, then still:
  1. Heading rises (`rise`, quick).
  2. Score ring fills with `scaleX`/stroke over `base`; the final number is shown from frame 0.
  3. Up to 3 stat rows stagger at 40ms.
  4. If score ≥80% or a personal best: one small gold glint across the heading, plus ≤12 particles, both ending by 900ms. Haptic `complete`.
- **L:** the glint only fires for a personal best or ≥80%, so it stays meaningful.
- **RM:** everything appears with a 120ms fade, with no ring sweep and no particles.
- **FF:** the score and stats are readable at frame 0.
- **A11y:** focus moves to the heading; the score is announced.

## S7 · In-game streak tick / combo (Word Charge)
- **T:** `streak` increases (a correct answer in a row).
- **R:** the streak chip shows `×N` and ticks. On each 5th answer (the existing +3 bonus) the **combo burst** fires. On a wrong answer the chip resets quietly.
- **F:**
  - **Tick:** the number swaps with y 6→0 and opacity in `quick`; the chip scales 1→1.12→1 `pop`.
  - **Combo burst (every 5):** a ring pings out from the chip (scale 1→1.8, opacity .6→0, `reward` 480ms). A "Combo +3" label rises like S5 in gold. Haptic `levelUp`.
  - **Reset:** the chip fades to muted at `quick` with no shake (the wrong-answer shake already said it).
- **L:** the burst is identical each time, at most once per 5 answers.
- **RM:** the number swaps, and "Combo +3" appears as static text.
- **FF:** the `×N` value is always readable.
- **A11y:** "5 in a row, +3 bonus" is announced only on bursts.

## S7b · Quiz "in a row" chip (optional, new UI, no scoring)
Same as S7, but for study quizzes. It appears only from 3 in a row and has no bonus points, so the burst fires at 5 and 10 with **no gold**. **It needs your approval as a separate tile**, because it adds UI that doesn't exist yet.

## S8 · Daily streak (home)
- **T:** today's first completed session increments `streakDays` (first home view after it changes).
- **R:** play once per day per increment; store the "seen" streak value in localStorage.
- **F:** the flame icon rises y 4→0 and scales 0.9→1 `pop`. The number does an odometer swap (old up and out, new up and in) over `quick`. A gold ring pings once (`reward`). Haptic `correct`.
- **Milestones** (3, 7, 14, 30, 100 days) escalate to S9.
- **RM:** the new number appears with no movement.
- **FF:** the current streak number is always shown.

## S9 · Badge / achievement unlock
- **T:** the server returns newly earned badges.
- **R:** queue them and show one at a time, after any S6/S8 motion finishes. Tap or 3s auto-dismiss moves to the next one.
- **F (≤900ms):**
  1. 0ms: scrim fade (`quick`).
  2. 60ms: badge art rises y 12→0 and scales 0.9→1 on `SPRING.pop`, one settle.
  3. 300ms: a single gold sheen sweeps the badge (translateX mask, `base`).
  4. 360ms: name + description rise (stagger 40ms).
  5. 420ms: ≤12 gold/neutral particles, ending by 900ms.
  Then still. Haptic `badge`.
- **L:** never more than one celebrating badge on screen; 3+ unlocks show "+2 more" on the last.
- **RM:** scrim + badge + text fade in 120ms; no sheen or particles.
- **FF:** the badge art, name and "Continue" are visible in any frame after 120ms.
- **A11y:** dialog role, focus on "Continue", and the name is announced.

## S10 · Achievement toast (small wins: first word mastered, level up)
- **T:** a non-badge milestone.
- **F:** the toast rises from the bottom y 16→0 + opacity over `base`, the icon pops, it holds for 2.5s, then exits y 8 + fade at `quick`.
- **RM:** fade only. **A11y:** `role="status"`.

## S11 · Card forward/back (study, review)
- **T:** next or previous card.
- **R:** the new card enters only; the old card is removed instantly, so nothing overlaps.
- **F:** x dir×12→0 + opacity over `quick` `ease-out`. Haptic `flip` on swipe.
- **RM:** opacity 80ms.

## S12 · Flip (flashcard)
- **T:** tap card / Space.
- **F:** rotateY 0→180 over `base` 240ms `ease-out`, backface hidden. Haptic `flip`.
- **RM:** 120ms crossfade between faces.
- **FF:** at 90° the card is edge-on for one frame at most; both faces are complete before and after.

## S13 · Sheet open/close
- **F:** open translateY 100%→0 over `sheet` 320ms `ease-sheet`; close over `base` 220ms. Drag past 30% or flick to dismiss. The scrim fades.
- **RM:** fade 120ms.

## S14 · Route change
- **F:** the new page fades in with opacity over `quick`, enter-only. No exit animation (the old content would linger).
- **RM:** instant.

## S15 · Progress bar / mastery bar change
- **T:** the value increases.
- **F:** `scaleX` from the old to the new value over `base` `ease-out`. If the bar crosses a level boundary, the label pops (S5 chip).
- **RM:** jump to the new value.

## S16 · Game start / end
- **Start:** a "3-2-1" countdown is cut. The title card rises, then the first question arrives (S11). Total ≤600ms.
- **End:** the board freezes and dims (opacity .5 `quick`), then the S6 results sequence plays.
- **RM:** fades only.

---

## Checks
- Every spec has a reduced-motion version ✔ and a frozen-frame check ✔ (S10, S11, S13–S16 are fade-based, so frame 0 is the static final layout).
- Every duration and easing comes from the MOTION-TOKENS tokens ✔.
- Only one celebrating element at a time: S6 → S8 → S9 queue ✔.
