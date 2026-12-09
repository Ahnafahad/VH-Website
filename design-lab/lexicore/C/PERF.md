# LexiCore C: animation performance (step 6, `animation-performance`)

## Lab run: contact sheet tiles

- **Setup:** Chromium (Playwright), 390×844 at 2× DPR, **CPU throttle 4×** via CDP. Each tile ran for 2.6s, with frame intervals sampled from `requestAnimationFrame`.
- **Raw data:** `perf.json` in the session scratchpad. The table below is the summary.

| Tile | Frames | p50 | p95 | max | >20ms | Animated properties |
|---|---|---|---|---|---|---|
| Motion C1a / C1b | 157 | 16.7 | 16.8 | 16.8 | 0 | CSS transition: `transform`; C1b also `opacity` on `::after` |
| Motion C2 / C3 | 157 | 16.7 | 16.8 | 16.8 | 0 | transform, opacity, plus a CSS transition on `border-color` and `background-color` |
| Motion C4a / C4b | 157 | 16.7 | 16.8 | 16.8 | 0 | transform, opacity |
| Motion C5 / C6 / C7 / C8 | 157 | 16.7 | 16.8 | 16.8 | 0 | transform, opacity (C8 uses `scaleX`, not width) |
| Motion C9 / C10 | 156–157 | 16.7 | 16.8 | 16.8 | 0 | transform, opacity (C10: 12 particles plus a glint, all transform) |
| Motion C11a / C11b / C12 | 156–157 | 16.7 | 16.8 | 16.8 | 0 | transform, opacity |
| Game C1 / C2 / C3 | 156–157 | 16.7 | 16.8 | 16.8 | 0 | transform, opacity |

**Result:**
- 0 dropped frames in all 18 tiles.
- Every animation uses transform or opacity.
- The only exception is the answer-state colour change: `border-color` is paint-tier, and `background-color` is composite-tier in Chrome. It is a single 160ms transition on one element, which is acceptable.
- No `blur()`, no animated CSS variables, no `box-shadow` animation, no `transition: all`.

**Limits of this lab run (skill rule 3):**
- The CPU throttle models a slow CPU, not a weak GPU or low memory.
- The particles in C10 and C11a (12 layers) and the full-screen scrim in C11 need **a recording on a real low-end Android phone** in the Capacitor WebView.
- This is logged in `../BLOCKED-TOOLS.md`.

## Build-time risks found in the app code

These must be handled when the picked tiles are built. They are ordered by cost.

**1. BottomNav and DesktopSidebar indicator: `src/components/vocab/BottomNav.tsx:72,84`, `DesktopSidebar.tsx:164`**
- **Cause:** a busy main thread. The indicator uses a `layoutId` shared-layout animation, and it plays during route navigation, while the next page loads. This is the exact Vercel dashboard case in the skill.
- **Before:** `layoutId="limelight"` (main thread, layout projection).
- **After:** a CSS `transform: translateX(index × 100%)` transition on one indicator element at `--lx-dur-quick` with `--lx-ease-out`.
- **Verified:** from code. Needs a device recording to confirm the current jank.

**2. 13 height/width tweens: `animate={{ height | width … }}` across `src/app/vocab`, `src/components/vocab`**
- **Cause:** layout properties.
- **Before:** height-auto and width tweens.
- **After:** per MOTION-TOKENS, height becomes instant with the content fading in at `quick`. Bars use `scaleX` with `transform-origin: left` (as tile C8 already does).
- **Verified:** from code.

**3. framer-motion and motion 12.38: `x`/`y`/`scale` shorthands run on the main thread**
- **Cause:** the library version is below the release that accelerates the shorthands.
- **Risk:** motions that play while the page is busy: the card swap (C5) as the next batch loads, results (C10) right after the quiz submit, and game end (Game C3).
- **After:** in the build, use the `transform` string form for these, e.g. `animate={{ transform: 'translateX(0px)' }}`, or CSS classes. Short feedback (C2, C3, C4) can stay on the shorthands, since nothing heavy runs then.
- **Verified:** from code and the package version.

**4. `AnimatedNumber.tsx`: count-up driven by a spring**
- **Cause:** a per-frame motion value plus a text re-render every frame (main thread). It also breaks the final-value-first rule.
- **After:** render the final value, then run the chip pop from tile C4a (WAAPI transform). This also fixes its missing reduced-motion handling (audit Critical).
- **Verified:** from code.

**5. Particles (C10, C11a)**
- **Cause:** 12 extra composited layers for 480ms.
- **After:** keep it at 12 or fewer. Create them only on mount of the celebration, remove them on `finished`, and use no `will-change`.
- **Verified:** in the lab only; needs a device recording.

**6. `will-change`:** don't add it anywhere up front. Add it only if a device recording shows a 1px shift on the sheet (C7) or the flip (C6).

## Done-when check
- Every tile uses compositor-only properties ✔ (one paint-tier colour transition, justified above).
- Dropped frames listed ✔ (none in the lab; device recording is still pending).
