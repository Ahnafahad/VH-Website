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
| `surface` | #1A1A1A | **#171716** | Cards, sheets |
| `elevated` | #242424 | **#201F1E** | Inputs, wells, selected rows (takes over red tints) |
| `border` | #363636 | **#2C2B29** | Decorative hairlines (quieter). Input edges use `text-muted` |
| `text-primary` | #F5F5F5 | **#EDEBE6** | Headings, active nav, selected state, focus ring |
| `text-secondary` | #B0B0B0 | **#ABA8A1** | Body, eyebrows (taking over from red eyebrows) |
| `text-muted` | #858585 | **#8C8983** | Metadata, inactive nav |
| `text-placeholder` | #7A7A7A | **#85827C** | Placeholders |
| `text-disabled` | #737373 | **#6B6863** | Unavailable (no contrast minimum) |
| `accent-red` | #E63946 | **#C4303D** | **Primary CTA fill only.** White label 5.47:1 |
| `danger` | #E63946 | **#E5666F** | Wrong answer, error text, destructive. 5.1–5.9:1 as text |
| `accent-gold` | #F4A828 | **#D9A441** | Points, milestones: small, and brief |
| `accent-silver` | #A8A8A8 | **#A9A6A0** | Rank 2 |
| `accent-bronze` | #CD7F32 | **#B98352** | Rank 3 |
| `success` | #2ECC71 | **#5DB886** | Correct, mastered |
| `warning` | #F39C12 | **#D99A45** | Offline, caution |
| `mastery-learning` | #F97316 | **#D08A55** | Mastery 1 |
| `mastery-familiar` | #5BA3F5 | **#86A8D2** | Mastery 2 |
| `mastery-strong` | #2DD4BF | **#66BBAC** | Mastery 3 |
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
| `text-placeholder` | #7A7A7A | **#6E6C66** |
| `text-disabled` | #767676 | **#8F8C86** |
| `accent-red` | #D62B38 | **#B82A36** (white label 6.14:1) |
| `danger` | #D62B38 | **#B02A35** |
| `accent-gold` | #D4920A | **#8F6608** |
| `accent-silver` | #7A7A7A | **#6F6D68** |
| `accent-bronze` | #A0622A | **#8F5B2B** |
| `success` | #1EA85A | **#1C7A49** |
| `warning` | #D4840A | **#97600B** |
| `mastery-learning` | #EA6A0A | **#A85B22** |
| `mastery-familiar` | #2563EB | **#3A65A0** |
| `mastery-strong` | #0D9488 | **#26776D** |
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
