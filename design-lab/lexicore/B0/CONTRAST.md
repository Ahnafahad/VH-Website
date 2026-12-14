# B0 · Contrast (step 4, `better-colors`)

All ratios below are computed (WCAG 2.x) from the token pairs in TOKENS.md, after the step-4 fixes. All colours are sRGB hex, so none are out of gamut.

## Findings

| Severity | Location | Before | After | Why |
|---|---|---|---|---|
| HIGH (live today) | `src/app/globals.css:31` and every red CTA | white on #E63946 = **4.17:1** | white on #C4303D = **5.47:1** | CTA label text fails 4.5:1 in the current dark theme |
| MEDIUM | light `text-placeholder`, `accent-gold`, `accent-silver`, `warning` on `elevated` | 4.40–4.49:1 | 4.60–4.66:1 | Fails body-text minimum on input and well backgrounds. Fixed by lowering lightness only |
| MEDIUM | `mastery-learning` vs `warning` hue | 9° apart (dark) | 18° | One colour, one meaning: anything within 15° reads as the same colour |
| LOW (accepted) | `accent-red` (21°) vs `danger` (18°) | same hue | same hue, different job | Intended: the client defined red as "act or error". CTA = filled red, error = red text/border plus icon. Never the only carrier of meaning |
| LOW (info) | `border` vs surface | 1.38:1 dark / 1.35:1 light | — | Decorative hairline only. Any edge that must be seen (inputs) uses `text-muted`, 5.0:1 or more |

Verdict: **Approve** for the token values. The one HIGH finding is in today's production values and is fixed by the new values.

**Not verified** (needs a browser, so steps 5 and 6 and the build): pairs drawn over alpha tints or `color-mix()` in components, text over images, and the real CTA backgrounds after the build. The build step re-measures these on the rendered screens.

## Full table

### dark

| Foreground | on base | on surface | on elevated | Need | Result |
|---|---|---|---|---|---|
| `prim` #EDEBE6 | 16.21 | 14.88 | 13.18 | 4.5 | PASS |
| `sec` #ABA8A1 | 8.14 | 7.47 | 6.62 | 4.5 | PASS |
| `muted` #94918B | 6.15 | 5.64 | 5.0 | 4.5 | PASS |
| `ph` #8F8C86 | 5.76 | 5.29 | 4.68 | 4.5 | PASS |
| `danger` #E5666F | 5.94 | 5.46 | 4.83 | 4.5 | PASS |
| `gold` #D9A441 | 8.59 | 7.88 | 6.98 | 4.5 | PASS |
| `silver` #A9A6A0 | 7.95 | 7.3 | 6.47 | 4.5 | PASS |
| `bronze` #B98352 | 5.91 | 5.43 | 4.81 | 4.5 | PASS |
| `success` #62B97F | 8.06 | 7.4 | 6.55 | 4.5 | PASS |
| `warning` #DD9653 | 7.87 | 7.23 | 6.4 | 4.5 | PASS |
| `learning` #D1815F | 6.45 | 5.92 | 5.25 | 4.5 | PASS |
| `familiar` #86A8D2 | 7.86 | 7.22 | 6.39 | 4.5 | PASS |
| `strong` #5FB9B9 | 8.39 | 7.71 | 6.82 | 4.5 | PASS |
| CTA label #FFFFFF on `accent-red` #C4303D | | 5.47 | | 4.5 | PASS |
| CTA fill `accent-red` vs surface (edge) | 3.53 | 3.24 | | 3.0 | PASS |
| Focus ring `text-primary` | 16.21 | 14.88 | 13.18 | 3.0 | PASS |
| Input edge `text-muted` vs elevated fill / surface | | 5.64 | 5.0 | 3.0 | PASS |
| `border` hairline vs surface (decorative, no minimum) | 1.51 | 1.38 | | — | info |

Hues (OKLCH °): red 21, danger 18, learning 44, warning 62, gold 80, success 153, strong 195, familiar 254

### light

| Foreground | on base | on surface | on elevated | Need | Result |
|---|---|---|---|---|---|
| `prim` #161514 | 16.73 | 18.24 | 15.57 | 4.5 | PASS |
| `sec` #55534E | 7.05 | 7.68 | 6.56 | 4.5 | PASS |
| `muted` #64625D | 5.59 | 6.09 | 5.2 | 4.5 | PASS |
| `ph` #6C6A64 | 4.96 | 5.41 | 4.62 | 4.5 | PASS |
| `danger` #B02A35 | 5.97 | 6.5 | 5.55 | 4.5 | PASS |
| `gold` #8C6302 | 4.94 | 5.38 | 4.6 | 4.5 | PASS |
| `silver` #6C6A65 | 4.96 | 5.4 | 4.61 | 4.5 | PASS |
| `bronze` #8F5B2B | 5.21 | 5.68 | 4.85 | 4.5 | PASS |
| `success` #1C7948 | 4.97 | 5.42 | 4.62 | 4.5 | PASS |
| `warning` #985B1A | 5.01 | 5.46 | 4.66 | 4.5 | PASS |
| `learning` #A04E28 | 5.33 | 5.81 | 4.96 | 4.5 | PASS |
| `familiar` #3A65A0 | 5.43 | 5.92 | 5.05 | 4.5 | PASS |
| `strong` #24766D | 4.96 | 5.4 | 4.61 | 4.5 | PASS |
| CTA label #FFFFFF on `accent-red` #B82A36 | | 6.14 | | 4.5 | PASS |
| CTA fill `accent-red` vs surface (edge) | 5.63 | 6.14 | | 3.0 | PASS |
| Focus ring `text-primary` | 16.73 | 18.24 | 15.57 | 3.0 | PASS |
| Input edge `text-muted` vs elevated fill / surface | | 6.09 | 5.2 | 3.0 | PASS |
| `border` hairline vs surface (decorative, no minimum) | 1.23 | 1.35 | | — | info |

Hues (OKLCH °): red 22, danger 22, learning 44, warning 62, gold 80, success 155, strong 185, familiar 257
