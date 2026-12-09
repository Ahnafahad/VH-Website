# LexiCore B0: colour tokens only (PLAN, approved 2026-12-09: wider scope, hard-coded hex swap, mastery colours, neutral focus rings)

Goal: red becomes a rare accent (primary CTA and errors only). The app leans on near-black, off-white text and one quiet neutral scale. Gold and green stay, but used less and smaller. No layout or motion changes in B0.

## What I found before planning

- `--color-lx-accent-red` is used **176 times** (in 57 files). Most of those uses aren't CTAs: eyebrow labels, icons, hover borders, focus rings, progress dots, the "next action" card border.
- `#E63946` is hard-coded **183 times** (hex plus `rgba(230,57,70,…)`), so token changes never reach those uses.
- So **changing token values alone cannot meet the brief**. If I dim the red value, the CTA dims too, and the hard-coded reds stay loud. B0 needs two things: (a) new values, and (b) moving the non-CTA red uses onto existing neutral tokens. The `lx-*` system stays as it is: no new prefix and no fork.

## Steps (one skill per step, run in order)

| # | Skill | Input | Output | Done when |
|---|-------|-------|--------|-----------|
| ✅ 1 | `impeccable` (quieter) | `src/app/globals.css` lx blocks, every file using `lx-accent-red` / `#E63946` | `B0/RED-AUDIT.md`: every red use sorted into **keep** (primary CTA, error, destructive) or **demote** (and to which neutral token) | Every use has a label, and the keep + demote counts add up to 176 + 183 = 359 |
| ✅ 2 | `color-system` | RED-AUDIT.md, current dark and light lx values | `B0/TOKENS.md`: a neutral scale (base→text), semantic roles, new values for red, gold, success and the mastery colours, in dark and light | Every existing `--color-lx-*` token has a new value or is marked "unchanged", and no token is added or removed |
| ✅ 3 | `dark-mode-design` | TOKENS.md (dark is the default theme) | Changes to TOKENS.md: surface elevation steps, less-saturated gold and green on near-black | Each of base, surface and elevated is visibly distinct (ΔL noted), and gold and green are less saturated than now |
| ✅ 4 | `better-colors` | TOKENS.md, both themes | `B0/CONTRAST.md`: contrast ratio for every text/background pair and for CTA label on red | Every body-text pair is ≥ 4.5:1, every UI or focus edge is ≥ 3:1, and any pair that fails has been fixed in TOKENS.md |
| ✅ 5 | Contact sheet (built from steps 1–4, no new skill) | TOKENS.md + real LexiCore content | `B0/index.html`: **Colour B0-1…B0-4**, four restraint levels (from "red only on the CTA" to "red on CTA, errors and active nav"), each shown on 3 real screens (Home next-action, quiz right/wrong, onboarding goal pick) in 390px frames, ⭐ on my pick | Four clearly different directions, each tile shows its ID, a one-line idea and the skill that shaped it |
| ✅ 6 | `frontend-visual-qa` | `B0/index.html` | Screenshots at 390px and 1440px, one per category, shown in chat | IDs readable, no clipping or overflow, both themes shown → **STOP for your picks** |

**After your picks** (not counted in the steps above): apply the picked values in `globals.css`, move the demoted uses from RED-AUDIT.md onto neutral tokens, and swap the hard-coded `#E63946` for tokens. Then open a PR on `claude/lexicore-B0`, give you the Vercel preview link and a phone checklist, and log the picks in `design-lab/lexicore/DECISIONS.md`.

**Step 1 result:** 359 uses: keep 86 (28 CTA, 58 error), demote 193, remove 75 (glows and gradients), exclude 5. Only 24% of red stays.

**Step 2 result:** all 20 tokens have new values (dark and light). White on the current red CTA is only 4.17:1, which fails AA; the new CTA red gives 5.47:1. `danger` now has its own value, a softer red that is readable as text.

**Step 3 result:** surface steps widened to ΔL ≈ 4.7/4.6/6.1, teal and green moved 42° apart (was 23°), warning moved off gold, and all feedback hues are 15–50% less saturated.

**Step 4 result:** 0 fails across 26 text rows (13 per theme) × 3 backgrounds. The live CTA (white on #E63946, 4.17:1) fails today and is fixed. Four light-theme values were darkened, and learning and warning were moved ≥ 15° apart in hue.

**Step 5 result:** `index.html` has the Now reference plus B0-1…B0-4 and a light version of B0-2, each on Home, quiz feedback and onboarding. ⭐ B0-2.

**Step 6 result:** screenshots in `B0/shots/`. Fonts loaded, no clipping. Fixed a 56px sideways overflow at 390px. Round 1 shown.

| ✅ 7 (added at the client's request, 2026-12-09) | Contact sheet round 2 (no new skill), with theory | THEORY.md + measured palettes | `B0/r2.html`, `r2.js` and `THEORY.md`: Neutrals N1–N5, Accents A1–A6, Feedback F1–F4, each with its theory tags, contrast and clash notes | Every tile measured, screenshots in chat → **STOP for picks (last round allowed)** |

**Step 7 result:** 15 tiles across 3 categories. Recommended: N1 + A1 + F1.

| ✅ 8 (client asked, 2026-12-09; this is a **3rd sheet round**, over the kit's max of 2, at the client's request) | `color-system` (button role mapping) | Brand kit (asset brief, palette ramp, DESIGN.md §Buttons) | `B0/r3.html`: Btn-1…Btn-4 on 4 screens plus the full button set | Every label ≥ 4.5:1, screenshots in chat → **STOP for picks** |

**Step 8 result:** 4 button systems. Recommended: Btn-2 (context-aware). After the client noted that a red "Start review" feels intimidating, Btn-5 was added (calm ivory for study, crimson only for play). Recommendation is now ⭐ Btn-5.

## Why this order

Audit first, so the palette is built for real usage. Next the system, then dark-mode tuning (dark is the default), then contrast to check the values hold, then the sheet, built only from checked values.

## Kit skills left out of B0, and why

- `unslop-anything`, `better-typography`, `better-interface`, `critique-visual-hierarchy`, `mobile-native`: about layout, type and feel. They belong to the later B (screens) stage, not to tokens.
- `critique-color`: overlaps with step 4 for one palette. It's better used in stage D on the finished screens.
- Every motion skill: stage C.

## Build (after picks)

✅ Tokens in `globals.css` (both themes), `.lx-*` rules neutralised, `DESIGN.md` §4 and §Buttons rewritten. ✅ About 60 components moved to neutral, danger, warning or Btn-5 roles (two Sonnet subagents on separate files, then checked here). ✅ Zero hard-coded LexiCore reds left (`#E63946`, `#D62B38`, `#c42d39`, and their rgba forms). ESLint: 0 errors. tsc: clean apart from one missing generated file that existed before. Last Word vitest: 78/78.

## Recheck (client asked: "were the frameworks and skills actually followed?")

I checked the build against the rules of the skills I'd loaded. Three were not met, and are fixed now: (1) `better-colors` says to use a token only in its role, but 36 places used the text token as a fill, so I added the role tokens action, on-action, indicator, on-accent and focus. (2) `better-colors` says to measure text on tinted backgrounds, which I hadn't done; it's measured now. (3) No hex literals where a token exists: BadgeCelebration's 23 hex-alpha accents became color-mix, and the WebGL literals now match the new tokens. Running APCA (the newer contrast model, better on dark screens) found dark-mode secondary, muted and danger text too dim, so their lightness was raised. Still not verified: the rendered app behind sign-in. The client accepted this; it's covered in a later stage.
