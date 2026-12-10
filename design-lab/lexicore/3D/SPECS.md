# 3D moment specs

Skill step: micro-interaction-spec. These specs cover only the moments that **move**. Every other 3D asset is a still and needs no spec. Timings use the existing tokens (`src/lib/vocab/motion.ts`: `DUR`, `EASE`, `T`, `riseIn`). All motion is transform and opacity on a plain `<img>`/`<picture>`; no canvas, no Three.js.

## Spec 1 · Badge unlock (3D-1a)
- **Trigger:** `BadgeCelebration` mounts for a new `EarnedBadge`. Fires once per badge; the overlay is dismissible (Collect, Escape, auto-dismiss 4 s, 6 s for ultimate).
- **Asset:** `3d/badge/<id>@{1x,2x,3x}.webp` (AVIF 3x first). Ultimate badges use the obsidian render, the rest bronze, silver or gold by category.
- **Frames:**
  1. 0 ms: scrim fades in (`scrimMotion`).
  2. 60 ms: medallion rises 12 px and scales 0.94 to 1 with one settle overshoot (about 420 ms, `EASE.pop`).
  3. 300 ms: one sheen sweeps across the medallion (300 ms, a CSS gradient on a `mask` overlay, transform only).
  4. 360 ms: label, name, description, Collect button `riseIn` at 40 ms stagger.
  5. 420 ms: 12-particle burst (ends by 900 ms) and the badge haptic.
- **Reduce Motion:** everything fades in over 120 ms (`T.reduced`); no rise, no sheen, no burst. Haptic and sound still follow the user's feedback settings.
- **Frozen frame:** the medallion still at rest at full opacity, name and Collect visible (state at 900 ms). If the page freezes mid-animation the overlay still shows a complete, tappable state because final values are present from frame 0 and only opacity and transform animate.
- **Ends:** on dismiss, fade out 160 ms (`T.quick`).

## Spec 2 · Quiz seal (3D-4)
- **Trigger:** quiz results screen, only when the score is 80% or higher. Once per results screen.
- **Asset:** `3d/seal/solid` (80-89%), `strong` (90-99%), `perfect` (100%).
- **Frames:** 0 ms ring of the results card as today; 120 ms seal rises 8 px and fades in (`lx-rise-in`, 160 ms); 280 ms one sheen (300 ms). Done before 900 ms.
- **Reduce Motion:** 120 ms fade, no rise or sheen.
- **Frozen frame:** the seal at rest, centred above the score.

## Spec 3 · Streak milestone (3D-5)
- **Trigger:** the streak reaches 3, 7, 30 or 100 and the user opens Home or the streak card for the first time since. Otherwise only the still shows, no animation.
- **Asset:** `3d/ember/streak-<n>`, using the largest milestone the streak has passed.
- **Frames:** pop-in (`lx-anim-pop-in`, 160 ms) once; no loop.
- **Reduce Motion:** 120 ms fade.
- **Frozen frame:** the still.

## Spec 4 · Word Hunt win (3D-6)
- **Trigger:** the reveal card after a correct solve.
- **Frames:** key still rises 10 px with the card (`riseIn`, 240 ms), then rests.
- **Reduce Motion:** 120 ms fade. **Frozen frame:** the still.

## Stills with no spec (static on purpose)
Badge shelf and locked badges, onboarding hero, podium, plaque, game covers, empty states, icon set. They have no animation of their own; they inherit the page's `lx-page-enter` (opacity only). Each is shown at rest in both motion modes.
