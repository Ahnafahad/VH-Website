# Stage B type scale

Faces stay: **Sora** for UI text and labels (`--font-lexi-ui`), **Cormorant Garamond** for words, names and display numerals (`--font-lexi-word`). Only sizes change.

## Today
35 distinct `lxFs(...)` sizes across home, study, review, practice, profile, leaderboard, help and flashcards (0.55rem to 3rem, plus 9.5px, 10px, 12px literals and 3 `clamp()` headings). Eight are under 11px (0.55, 0.56, 0.57, 0.58, 0.59, 0.6, 0.62 rem and 9.5px), which is 8.8-10px: too small at "Larger text".

## The scale (8 tokens, one ratio family, floor 11px)

Tokens are CSS custom properties in `globals.css` (`:root`), used as `lxFs('var(--lx-fs-body)')` so "Larger text" still scales them.

| Token | rem / px | Face | Role |
|---|---|---|---|
| `--lx-fs-micro` | 0.6875 / 11 | Sora 500-600 | eyebrows, legend labels, counts in tabs |
| `--lx-fs-caption` | 0.75 / 12 | Sora | meta lines, units, hints |
| `--lx-fs-small` | 0.8125 / 13 | Sora | secondary UI text, tabs, row subtitles |
| `--lx-fs-body` | 0.9375 / 15 | Sora (or Cormorant for definitions) | body, buttons, list rows |
| `--lx-fs-title` | 1.125 / 18 | Sora 600 / Cormorant italic | card and row titles |
| `--lx-fs-heading` | 1.5 / 24 | Cormorant 700 | section headings, empty-state headings |
| `--lx-fs-display` | 2.25 / 36 | Cormorant 700 italic | page titles, big word, stat figures |
| `--lx-fs-figure` | 3 / 48 | Cormorant 700 | one hero number per screen (goal) |

## Mapping (every current size lands on a token)

| Current | Token |
|---|---|
| 0.55, 0.56, 0.57, 0.58, 0.59, 0.6, 0.62 rem; 9.5px; 10px; 11px | micro |
| 0.65, 0.68, 0.7, 0.71, 0.72 rem; 12px | caption |
| 0.75, 0.76, 0.78, 0.8, 0.8125, 0.82 rem | small |
| 0.875, 0.88, 0.9375, 0.95, 1 rem | body |
| 1.05, 1.1, 1.2 rem | title |
| 1.3 to 1.8 rem | heading |
| 2, 2.15, 2.2, 2.4, clamp(1.5-2.15), clamp(2-2.75), clamp(2-2.6) | display |
| 2.75, 3 rem | figure |

Result: 35 sizes become 8 (-77%), the floor rises from 8.8px to 11px, and every size in use has a token. `clamp()` headings go to fixed tokens: at 390px they already resolved to the clamp minimum or near it, and desktop is not a Stage B target.

## Rules that go with it
- Eyebrow style (micro, caps, 0.12em tracking) allowed on at most 3 labels per screen; the rest are sentence case.
- Numbers use Cormorant at display/figure only; small figures use Sora with `tabular-nums`.
- Line heights: 1.55 body, 1.3 titles, 1 for display figures (as today).
