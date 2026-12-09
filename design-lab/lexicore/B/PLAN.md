# Stage B: App screens, plan

**Scope:** home, study (library, flashcards, letters), review, practice, profile, leaderboard, help, plus the shell (header, bottom nav).
**Goal (from client feedback):** more minimal and simpler, with fewer things per screen. Cut rather than add. Colour stays calm (B0 Btn-5 is already built). Motion from stage C stays as it is.
**Branch:** `claude/lexicore-B`, stacked on `claude/lexicore-C`.

**Status: built (2026-12-09, client away, picks auto-logged in `../DECISIONS.md`). Steps 0-8 done; step 7 skipped (done by 3D-10).**

## Steps (one skill per step)

| Step | Skill | Input | Output | Done when |
|---|---|---|---|---|
| 0 | (setup, no skill) | Local dev server with a throwaway SQLite DB, a seeded lab learner and a minted session (stage C used the same approach) | `B/shots/now-*.png`: every screen at 390px, dark + light | 8 screens captured. Screens that can't render are rebuilt from code and marked as such. | **✅ 8 screens plus letters, flashcards and games at 390px, dark and light, in `shots/now-*` (lab SQLite DB)**
| 1 | `impeccable` (critique, then `distill`/`quieter`) | The step 0 shots + the screen code | `B/AUDIT.md` §1: per screen, what to cut, merge, demote or keep, ranked | Every screen has a ranked cut list, and nothing on it is added | **✅ `AUDIT.md` §1 ranked cut lists, nothing added**
| 2 | `unslop-anything` (review) | Same | `AUDIT.md` §2: generic, template-like or "website in a phone" patterns | Each finding names a file and an element | **✅ `AUDIT.md` §2, each finding names a file and element**
| 3 | `critique-visual-hierarchy` | Same | `AUDIT.md` §3: entry point, eye path and one primary action per screen | Every screen has exactly one stated primary action | **✅ `AUDIT.md` §3, one primary action (or none, read-only) per screen**
| 4 | `better-typography` | `globals.css` type tokens + screen usage | `B/TYPE.md`: one type scale (Sora UI / Cormorant words) with the current sizes mapped onto it | Fewer distinct sizes than today, and every size used has a token | **✅ `TYPE.md`: 35 sizes to 8 tokens, floor 11px**
| 5 | `better-interface` | The audit so far | `AUDIT.md` §4: cross-check of accessibility, layout, writing and polish, merged and de-duplicated | One ranked list across §1–§4 | **✅ `AUDIT.md` §4 merged ranked list**
| 6 | `mobile-native` | Shell + screens | `AUDIT.md` §5: tap highlight, sticky hover, safe areas, 100vh, input zoom, overscroll | Each item marked "already fine" or "fix" | **✅ `AUDIT.md` §5, each item fine or fixed**
| 7 | `better-colors` | The 114 SVGs in `public/lexicore-assets/**` that still use the old red `#E63946` (games 32, badges 19, home 11, quiz 11, profile 8, help 7, leaderboard 7, flashcards 7, review 4, practice 3, study 3, core 1, states 1) | `B/ASSETS.md`: a recolour rule per asset family, plus a hand check of every asset | Each family has a proposal on the sheet. Assets are designed one by one, not batch-replaced (client direction 2026-12-09). | **✅ SKIPPED: 93 icons already rendered by 3D-10. Replaced by locked-badge-twin fix (CSS, montage `shots/badge-locked-montage.png`)**
| 8 | Contact sheet | Steps 1–7 | `B/index.html` + screenshots in chat | Tiles: **Screen B1–Bn** (density levels per screen), **Home B-H1…** (layouts), **Nav B-N1…**, **Type B-T1…**, **Empty B-E1…**, **Asset B-A1…** (before/after per family). ⭐ on recommendations. Then STOP for picks. | **✅ `index.html` with ⭐ tiles, auto-picked and logged in DECISIONS.md**

## Why this order
- **Screens first (step 0):** every skill reviews real screens, not guesses.
- **Cut first (1–3):** the client's first ask is "more minimal". Cutting before restyling stops us polishing things that will be removed.
- **Type (4) after the cuts:** it is easier to set a scale for what is left.
- **Cross-check (5–6):** catches what the focused passes missed.
- **Assets last (7):** the screens around them have to settle first.

## Kit skills left out, and why
- `color-system`, `dark-mode-design`: done in B0 (Btn-5 tokens). I reopen them only if the audit finds a colour problem the tokens can't solve.
- `apple-design`, `magic-ui`, `ui-ux-pro-max`: the kit lists them as checklist-only, because their styles fight `lx-*`.

## Limits
- At most 2 contact-sheet rounds and 3 fix rounds.
- No production code until picks are made.
- One PR for stage B.


## Build (after picks)
Home, Study, Practice, Profile, Leaderboard, Review, Help, bottom nav and shell built in `src/`; type tokens in `globals.css`; mobile-native fixes in `globals.css`. After-shots: `shots/after-*`, `shots/before-after-home-nav.png`. Home 1650px to 889px tall.
