# B0 · Token values (step 2, `color-system`)

The same 20 `--color-lx-*` tokens, with new values only. Nothing is added or removed. Steps 3 and 4 tune these values further.

## Principles

1. **One quiet neutral scale does almost all the work.** It's very slightly warm (hue ~40°, chroma < 0.01), to suit "scholarly, warm". It isn't pure grey, and it isn't cream either.
2. **Red means "act" or "wrong", and nothing else.** `accent-red` is a CTA *fill*. It's deeper and less saturated, and white text on it now passes AA. Today it doesn't: 4.17:1. `danger` is a softer red that's readable as *text* on near-black. That's why the two tokens now have different values.
3. **Feedback hues stay but are quieter.** Gold, green, warning and the mastery colours are desaturated by about 20–35%. Each still passes as text.
4. **Off-white rather than pure white.** `text-primary` moves from #F5F5F5 to #EDEBE6, which takes the glare off near-black.

## Dark theme (default)

| Token | Now | New | Role after B0 |
|---|---|---|---|
| `base` | #0F0F0F | **#0E0E0D** | Page |
| `surface` | #1A1A1A | **#191817** | Cards, sheets |
| `elevated` | #242424 | **#242321** | Inputs, wells, selected rows (takes over red tints) |
| `border` | #363636 | **#33322F** | Decorative hairlines (quieter). Input edges use `text-muted` |
| `text-primary` | #F5F5F5 | **#EDEBE6** | Headings, active nav, selected state, focus ring |
| `text-secondary` | #B0B0B0 | **#ABA8A1** | Body, eyebrows (taking over from red eyebrows) |
| `text-muted` | #858585 | **#94918B** | Metadata, inactive nav |
| `text-placeholder` | #7A7A7A | **#8F8C86** | Placeholders |
| `text-disabled` | #737373 | **#6B6863** | Unavailable (no contrast minimum) |
| `accent-red` | #E63946 | **#C4303D** | **Primary CTA fill only.** White label 5.47:1 |
| `danger` | #E63946 | **#E5666F** | Wrong answer, error text, destructive. 5.1–5.9:1 as text |
| `accent-gold` | #F4A828 | **#D9A441** | Points, milestones: small, and brief |
| `accent-silver` | #A8A8A8 | **#A9A6A0** | Rank 2 |
| `accent-bronze` | #CD7F32 | **#B98352** | Rank 3 |
| `success` | #2ECC71 | **#62B97F** | Correct, mastered |
| `warning` | #F39C12 | **#DD9653** | Offline, caution |
| `mastery-learning` | #F97316 | **#D1815F** | Mastery 1 |
| `mastery-familiar` | #5BA3F5 | **#86A8D2** | Mastery 2 |
| `mastery-strong` | #2DD4BF | **#5FB9B9** | Mastery 3 |
| `study` | #5BA3F5 | **#86A8D2** | Same value as familiar, as now |

## Light theme

| Token | Now | New |
|---|---|---|
| `base` | #F7F7F8 | **#F6F5F2** |
| `surface` | #FFFFFF | #FFFFFF (unchanged) |
| `elevated` | #EFEFEF | **#EEEDE9** |
| `border` | #E0E0E0 | **#E0DED8** |
| `text-primary` | #111111 | **#161514** |
| `text-secondary` | #555555 | **#55534E** |
| `text-muted` | #666666 | **#64625D** |
| `text-placeholder` | #7A7A7A | **#6C6A64** |
| `text-disabled` | #767676 | **#8F8C86** |
| `accent-red` | #D62B38 | **#B82A36** (white label 6.14:1) |
| `danger` | #D62B38 | **#B02A35** |
| `accent-gold` | #D4920A | **#8C6302** |
| `accent-silver` | #7A7A7A | **#6C6A65** |
| `accent-bronze` | #A0622A | **#8F5B2B** |
| `success` | #1EA85A | **#1C7948** |
| `warning` | #D4840A | **#985B1A** |
| `mastery-learning` | #EA6A0A | **#A04E28** |
| `mastery-familiar` | #2563EB | **#3A65A0** |
| `mastery-strong` | #0D9488 | **#24766D** |
| `study` | #2563EB | **#3A65A0** |

## Where demoted red goes (from RED-AUDIT.md)

| Was red | Becomes |
|---|---|
| Eyebrow and kicker labels, supporting icons | `text-secondary` |
| Active nav, selected tab, selected option, progress "current" dot | `text-primary` (an off-white mark, not a coloured one) |
| Red-tinted backgrounds (8–12% alpha) | `elevated` |
| Red hover borders, card outlines | `border`, or `text-muted` when it has to be visible |
| Focus rings | `text-primary`, 2px, offset 2px |
| Glows, radial gradients, drop-shadow halos | removed |

## Open for the contact sheet (not decided here)

- Games hub: should **one** play button be red, or none? (The audit found 3 red CTAs on one screen.)
- Timers at low time: `danger`, or `warning`?
- Steps 3 and 4 to check: teal (`mastery-strong`) and green (`success`) are close in hue. Step 3 checks that they still read as different steps.

## Step 3 changes (`dark-mode-design`, measured in OKLCH)

- **Surface steps were too tight for cheap screens** (ΔL 4.1 / 3.6). They're now base L16.3 → surface L21.0 → elevated L25.6 → border L31.7, steps of about 4.7, 4.6 and 6.1, all at one warm hue (68–107°, chroma ≤ 0.005, which reads as neutral).
- **Muted text and placeholders moved up** (to #94918B and #8F8C86), because placeholders sit on `elevated` inputs and the old values only reached 4.1:1 there.
- **Less saturated, as measured in OKLCH chroma:** gold 0.156 → 0.130, success 0.181 → 0.120, CTA red 0.208 → 0.184, learning 0.187 → 0.110, familiar 0.141 → 0.072, strong 0.133 → 0.086.
- **Teal and green are pulled apart:** strong moves from hue 181° to 195° (bluer), and success from 158° to 153°. They're now 42° apart (was 23°), and the chroma difference adds to the separation.
- **Warning moves off gold:** hue 72° → 64°, so offline and caution read amber-orange rather than points-gold.
- Text stays off-white (#EDEBE6, L≈93); white is never used as text on near-black.

## Step 4 changes (`better-colors`)

Five light-theme values were darkened by lightness only (placeholder, gold, silver, warning, plus strong and success for margin), so they pass 4.5:1 on `elevated`. Learning and warning moved hue to 44° and 62° in both themes, so that warning sits ≥ 15° from both learning and gold. See CONTRAST.md.

## Recheck (2026-12-09): APCA pass on the dark theme

WCAG 2 passed everywhere, but APCA (the WCAG 3 draft contrast model) found the dark theme's supporting text too dim. WCAG 2 is known to overrate light-on-dark mid-greys. The fix raises lightness only:

| Token | Was | Now | APCA Lc on elevated (was → now) | Target |
|---|---|---|---|---|
| text-secondary | #ABA8A1 | **#B9B5AE** | 52.6 → 60.0 | 60 (body / supporting copy) |
| text-muted | #94918B | **#9E9C96** | 40.6 → 46.2 | 45 (labels, metadata) |
| text-placeholder | #8F8C86 | **#939089** | 38.1 → 40.1 | 30–40 (placeholder) |
| danger | #E5666F | **#F2787F** | 40.0 → 47.3 | 45 (short error text with a ✕ icon) |
| success | #62B97F | **#67BE84** | 52.4 → 55.1 | 45 |

The light theme already passes APCA (body Lc ≥ 76, metadata ≥ 66). The new role tokens are `--color-lx-action`, `on-action`, `indicator`, `on-accent` and `focus`. They mean components no longer use a text token as a fill (better-colors rule: "use a token only in its role").
