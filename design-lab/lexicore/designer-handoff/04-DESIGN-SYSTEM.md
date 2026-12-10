# 04 · LexiCore design system (as built, 2026-12-09)

Scope: the LexiCore vocabulary app under `/vocab`. This document describes what exists in the code today. It is not a proposal. Sources: `src/app/globals.css`, `src/lib/vocab/motion.ts`, `src/lib/vocab/ui.ts`, `DESIGN.md`, `PRODUCT.md`, and the stage notes in `design-lab/lexicore/` (B0 colour, B type, C motion, 3D assets, DECISIONS.md). Machine-readable values are in `tokens.json` and `pack/tokens/lx-tokens.css`.

Where documents and code disagree on a hex value, the code (`globals.css`) is used here. Known mismatch: the dark crimson is `#C4303E` in code; `B0/TOKENS.md` says `#C4303D`. White on it measures 5.47:1 either way.

## 1. Brand principles and anti-references

**Register:** product. **Users:** learners building a durable English vocabulary, including Bangladesh university-admission candidates. They study in short sessions on a phone. **Purpose:** turn vocabulary study into a reliable daily practice (active recall, spaced repetition, adaptive review, mastery feedback). Success is words remembered, not points collected.

**Personality:** scholarly, warm, quietly playful. Intelligent without being formal, childish or theatrical. "A premium dark reading instrument, not a colourful classroom game."

**Design principles (PRODUCT.md)**
1. Put the next learning action first.
2. Make mistakes diagnostic and emotionally safe.
3. Reward demonstrated retention, not empty activity.
4. Let delight mark meaningful progress without interrupting flow.
5. Behave like a dependable app on every platform and connection.

**Experience rules (DESIGN.md §2):** words are the heroes (serif); interface mechanics are restrained (sans); crimson is rare; gold means value earned; feedback is immediate; mobile (390px reference, 430px cap) is the primary composition.

**Anti-references**
- A Duolingo imitation: mascot-led pressure, a large virtual economy. (The "L" mark is deliberately not a character.)
- A generic analytics dashboard made of repeated cards.
- Decorative luxury that slows study or reduces clarity.
- Shame-based streak messaging, fake urgency, casino-like rewards.
- Also ruled out by stage decisions: coloured ambient glows, red used as decoration, porcelain-white 3D fields (glare on dark), neon or candy gradients.

**Accessibility baseline:** WCAG 2.2 AA on core journeys; zoom and Larger Text; screen readers; keyboard; Reduced Motion; colour-independent states; 44px touch targets; user-controlled sound and haptics.

## 2. Colour

Dark is the default theme (`:root` / `@theme`). Light is applied by the class `.lx-light` on the vocab layout root. Tokens are CSS variables named `--color-lx-<name>` (Tailwind utilities such as `bg-lx-surface` exist through `@theme inline`).

Contrast figures below are WCAG 2.x ratios computed from the values in this table (text token on base / surface / elevated). `B0/CONTRAST.md` holds the full original audit. Dark theme figures there predate the APCA lightness raise; the figures below are recomputed from current values.

### 2.1 Surfaces, text, structure

| Token | Dark | Light | Role and rule | Contrast (dark: base / surface / elevated) | Contrast (light: base / surface / elevated) |
|---|---|---|---|---|---|
| `base` | `#0E0E0D` | `#F6F5F2` | Page background | n/a | n/a |
| `surface` | `#191817` | `#FFFFFF` | Cards, sheets, bottom nav | n/a | n/a |
| `elevated` | `#242321` | `#EEEDE9` | Inputs, wells, selected rows, disabled fills | n/a | n/a |
| `border` | `#33322F` | `#E0DED8` | Decorative 1px hairline only. About 1.4:1 vs surface, so it must never be the only edge of a control. Input edges use `text-muted` | 1.51 / 1.38 / n/a | 1.23 / 1.35 / n/a |
| `text-primary` | `#EDEBE6` | `#161514` | Headings, active nav, selected state. Off-white, never pure white as text on dark | 16.21 / 14.88 / 13.18 | 16.73 / 18.24 / 15.57 |
| `text-secondary` | `#B9B5AE` | `#55534E` | Body copy, eyebrows, supporting text | 9.46 / 8.68 / 7.69 | 7.05 / 7.68 / 6.56 |
| `text-muted` | `#9E9C96` | `#64625D` | Metadata, inactive nav, input edges | 7.04 / 6.46 / 5.72 | 5.59 / 6.09 / 5.20 |
| `text-placeholder` | `#939089` | `#6C6A64` | Placeholder text | 6.06 / 5.57 / 4.93 | 4.96 / 5.41 / 4.62 |
| `text-disabled` | `#6B6863` | `#8F8C86` | Unavailable controls. Exempt from contrast minimums, so always pair with another cue | 3.48 / 3.20 / 2.83 | 3.08 / 3.35 / 2.86 |

Dark surfaces step by about 4.6 lightness points each (OKLCH L 16.3 / 21.0 / 25.6), all at one warm hue with chroma under 0.005.

### 2.2 Accents and feedback

| Token | Dark | Light | Role and rule | Contrast dark (base / surface / elevated) | Contrast light (base / surface / elevated) |
|---|---|---|---|---|---|
| `accent-red` (crimson) | `#C4303E` | `#B82A36` | A CTA fill for play, compete and upgrade only. Label is `on-accent`. Not for eyebrows, icons, selection, glows or focus | white label 5.47; fill vs surface 3.24 | white label 6.14; fill vs surface 6.14 |
| `danger` | `#F2787F` | `#B02A35` | Wrong answer, error text and outline, destructive actions. A text and outline colour, never a fill. Always with a ✕ icon or text | 7.14 / 6.56 / 5.81 | 5.97 / 6.50 / 5.55 |
| `accent-gold` | `#D9A441` | `#8C6302` | Rewards and earned value only: bonus points, milestones, gold tier, "claim" buttons. Small and brief | 8.59 / 7.88 / 6.98 | 4.94 / 5.38 / 4.60 |
| `accent-silver` | `#A9A6A0` | `#6C6A65` | Rank 2, silver tier | 7.95 / 7.30 / 6.47 | 4.96 / 5.40 / 4.61 |
| `accent-bronze` | `#B98352` | `#8F5B2B` | Rank 3, bronze tier | 5.91 / 5.43 / 4.81 | 5.21 / 5.68 / 4.85 |
| `success` | `#67BE84` | `#1C7948` | Correct, mastered | 8.53 / 7.83 / 6.94 | 4.97 / 5.42 / 4.62 |
| `warning` | `#DD9653` | `#985B1A` | Offline, caution, low-time timers (never red) | 7.87 / 7.23 / 6.40 | 5.01 / 5.46 / 4.66 |
| `mastery-learning` | `#D1815F` | `#A04E28` | Mastery stage 1 | 6.45 / 5.92 / 5.25 | 5.33 / 5.81 / 4.96 |
| `mastery-familiar` | `#86A8D2` | `#3A65A0` | Mastery stage 2 | 7.86 / 7.22 / 6.39 | 5.43 / 5.92 / 5.05 |
| `mastery-strong` | `#5FB9B9` | `#24766D` | Mastery stage 3 | 8.39 / 7.71 / 6.82 | 4.96 / 5.40 / 4.61 |
| `study` | `#86A8D2` | `#3A65A0` | Study accent. Same value as `mastery-familiar` | 7.86 / 7.22 / 6.39 | 5.43 / 5.92 / 5.05 |

Mastery mapping: new = `text-muted`, learning = `mastery-learning`, familiar = `mastery-familiar`, strong = `mastery-strong`, mastered = `success`. Never encode mastery, correctness or lock state by colour alone (pair with text, icon, shape or pattern).

Hue spacing is deliberate: warning (62°) sits at least 15° from learning (44°) and gold (80°); success (153°) and strong (195°) are 42° apart.

### 2.3 Role tokens (use a token only in its role)

| Token | Dark | Light | Role |
|---|---|---|---|
| `action` | `#EDEBE6` | `#161514` | Fill of the study CTA (ivory in dark, ink in light) |
| `on-action` | `#0E0E0D` | `#F6F5F2` | Label on the study CTA (16.21 / 16.73:1) |
| `indicator` | `#EDEBE6` | `#161514` | Selected tab, progress fill, active nav bar, progress "current" dot |
| `on-accent` | `#FFFFFF` | `#FFFFFF` | Label on a crimson fill |
| `focus` | `#EDEBE6` | `#161514` | Focus ring: 2px outline, 2px offset, neutral (3:1 minimum, measures 13 to 18:1) |

### 2.4 Colour roles (the four rules)

1. **Ivory is the study CTA** ("Btn-5"). Start review, Next question, Continue, onboarding steps: `action` fill, `on-action` label. Studying should feel safe, not urgent.
2. **Crimson is play, compete and upgrade only.** The daily game Play, in-game start and submit, sign-up, upgrade. At most one crimson button per screen. Everything that used to be red (eyebrows, active nav, selected options, tinted backgrounds, hover borders, glows) was demoted to `text-secondary`, `text-primary` (via `indicator`), `elevated` or `border`.
3. **Gold is rewards only.** Points bonus, milestones, gold-tier medallions, claim buttons (gold fill, `base` label). Never for paying, never for ordinary navigation. Gold glints and particles appear only at the celebrate tier.
4. **Danger is a text and outline colour for errors.** Wrong answers, error messages, destructive actions (transparent button, `danger` text and outline, always confirmed). Never a red fill. Urgency (low time, offline) uses `warning`, not red.

Button roles in full: primary study (ivory), primary play/compete/conversion (crimson), reward (gold), secondary (transparent, 1px `border`, primary text), destructive (outline `danger`), text (secondary text, still a 44px target), disabled (`elevated` fill, `text-disabled`, no motion).

### 2.5 Other colour tokens in `globals.css` (not part of the lx set)

`--form-*` form tokens exist for both themes (dark: surface `#1A1A1A`, field `#242424`, border `#3A3A3A`; light block uses `#FFFFFF` / `#FAFAFA` / `#D0D0D0`). They pre-date the B0 palette and the light-theme `--form-focus` still holds the old `#D62B38`. The Mental Math (`--color-math-*`), Online Tests (`--color-exam-*`), workbook (`--wb-*`) and VH brand (`--color-vh-*`) palettes belong to other products and are out of scope.

## 3. Typography

Two families, both SIL OFL (files in `pack/fonts/`):
- **Sora** (400, 500, 600, 700), variable `--font-lexi-ui`, fallback `system-ui, sans-serif`. Navigation, labels, controls, body copy, metadata, forms, explanations.
- **Cormorant Garamond** (400, 600, 700; roman and italic), variable `--font-lexi-word`, fallback `Georgia, serif`. Vocabulary words, definitions, names, large values, the wordmark, major headings, achievement moments. Classes: `.lx-root` sets Sora; `.lx-word` sets Cormorant.

Do not use the serif for long instructional paragraphs or button labels. Use tabular numerals where numbers change.

### 3.1 The 8-token scale (Stage B)

CSS vars on `:root`; used as `lxFs('var(--lx-fs-body)')` so the in-app "Larger text" setting (`--lx-text-scale` on `<html>`) scales them. Floor is 11px (before Stage B there were 35 sizes down to 8.8px).

| Token | rem / px | Face and weight | Line height | Usage |
|---|---|---|---|---|
| `--lx-fs-micro` | 0.6875 / 11 | Sora 500-600 | 1.55 | Eyebrows, legend labels, tab counts. Caps with 0.12em tracking, at most 3 per screen |
| `--lx-fs-caption` | 0.75 / 12 | Sora 400 | 1.55 | Meta lines, units, hints |
| `--lx-fs-small` | 0.8125 / 13 | Sora 400-500 | 1.55 | Secondary UI text, tabs, row subtitles |
| `--lx-fs-body` | 0.9375 / 15 | Sora 400-500 (Cormorant for definitions) | 1.55 | Body, buttons, list rows |
| `--lx-fs-title` | 1.125 / 18 | Sora 600, or Cormorant italic | 1.3 | Card and row titles |
| `--lx-fs-heading` | 1.5 / 24 | Cormorant 700 | 1.3 | Section headings, empty-state headings |
| `--lx-fs-display` | 2.25 / 36 | Cormorant 700 italic | 1 | Page titles, big word, stat figures |
| `--lx-fs-figure` | 3 / 48 | Cormorant 700 | 1 | One hero number per screen (the goal) |

Rules: figures at display and figure sizes use Cormorant; small figures use Sora with `tabular-nums`. `clamp()` headings were replaced by fixed tokens. Inputs are forced to at least 16px on touch devices (`pointer: coarse`) to stop iOS zoom. Other working sizes in `DESIGN.md` §5 (card word 32-45px, definitions 15-18px Cormorant, wordmark bold italic with tight tracking, descriptor "Vocabulary Engine" in tiny uppercase Sora with wide tracking) describe specific components that keep their own sizing.

## 4. Spacing, radius, elevation, borders

**Spacing:** 4px base. Used steps: 4, 8, 12, 16, 20, 24, 28, 32, 48, 64. Mobile gutter 20px (16px on dense screens), desktop 32px. Top padding 32-40px on mobile. Reserve 72px plus safe-area inset under content for the bottom nav.

**Layout:** canonical mobile 360-430px (QA at 390px); content is capped at 430px and centred up to 767px. At 768px the 220px sidebar replaces the bottom nav. At 1024px Home becomes two columns (about 940px wide, a ~300px right rail); reading and task screens cap at 640-720px. No horizontal scroll on the shell, ever. Safe-area insets are handled top and bottom.

**Radius (as used):** small pills 6-8px; buttons and inputs 10-16px (onboarding primary button uses `rounded-2xl`); standard cards 14-16px; flashcards, hero cards and sheets 16-20px; full circles only for avatars, progress rings, status icons and compact icon controls.

**Borders:** 1px `border` on cards, 1px for secondary buttons. Cards are used for distinct, actionable objects; ordinary grouping uses whitespace and dividers. Focus ring is 2px `focus` with 2px offset, scoped to `.lx-root`.

**Elevation:** hierarchy comes from surface steps (`base` < `surface` < `elevated`) and type, not light. Shadows are broad and dark (`0 16px 44px rgba(0,0,0,.16-.38)` on premium cards; `0 2rem 5rem rgb(0 0 0 / .55)` on the update modal). No coloured shadows, no glows, no radial gradients. A fixed monochrome noise texture at 0.025 opacity (128px tile) sits on the shell. Scrim behind modals: `rgb(8 8 8 / .82)`. No full-screen backdrop blur.

**Z-index (`LX_Z`):** nav 40-50, sheet 60, modal 70, celebration 80, toast 90.

**Touch targets:** 44px minimum; buttons 48-52px high. Bottom nav bar is 64px high with five tabs (Home, Study, Practice, Board, Games), labels 11px, 2px sliding indicator.

## 5. Motion

One direction: **"rise and settle."** Things arrive from slightly below and settle; rewards rise toward you; nothing slides in from the side except the next card. Full text: `C/MOTION-TOKENS.md` and `C/SPECS.md` (both in `pack/motion/`). CSS lives in `globals.css`; JS equivalents in `src/lib/vocab/motion.ts` (`DUR`, `EASE`, `SPRING`, `T`, `riseIn`, `cardEnter`, `sheetMotion`, `modalMotion`, `scrimMotion`, `staggerDelay`, `useLxReducedMotion`).

### 5.1 Principles
1. Feedback first: anything touched answers within 100ms.
2. Rise and settle: enters use y +8 to 0 with opacity; never `x` except card swap; never scale from 0.
3. Earned emphasis: press < answer < points < streak/combo < celebrate. Gold only at the top two tiers.
4. Final state first: numbers show their final value instantly; motion decorates.
5. Calm in study, play in games: study screens use press/quick/base; pop and celebrate belong to games and rewards.

Transform and opacity only. No `mode="wait"` on frequent swaps. Routine navigation never waits for animation.

### 5.2 Tiers and durations

| Tier / token | CSS var | Value | Used for |
|---|---|---|---|
| press | `--lx-dur-press` | 100ms | Button and option press |
| quick | `--lx-dur-quick` | 160ms | Card enter, correct/wrong feedback, chip pop, tab indicator |
| base | `--lx-dur-base` | 240ms | Flip, sheet close (220ms), toast in, progress fill |
| sheet | `--lx-dur-sheet` | 320ms | Sheet and modal open |
| reward | `--lx-dur-reward` | 480ms | +N float-up, ring ping, combo burst, count-in |
| celebrate | `--lx-dur-celebrate` | 900ms total cap | Badge unlock, achievement, quiz complete, new best streak |

Exits are about 25% faster than enters. Route change is an enter-only 120ms opacity fade (`PageTransition`).

### 5.3 Easings and springs

| Token | Value | Job |
|---|---|---|
| `--lx-ease-out` | `cubic-bezier(.23, 1, .32, 1)` | Default for enters and feedback |
| `--lx-ease-sheet` | `cubic-bezier(.32, .72, 0, 1)` | Sheets and drawers |
| `--lx-ease-pop` | `cubic-bezier(.34, 1.56, .64, 1)` | Rewards only; one small overshoot |
| `--lx-ease-release` | `cubic-bezier(.3, 1.45, .5, 1)` | Press release spring-back (260ms) |
| `SPRING.press` | stiffness 600, damping 32 | Press release in framer-motion; no visible bounce |
| `SPRING.pop` | stiffness 420, damping 18 | Badge and medal settle; celebrate tier only |

Nothing uses `linear` except progress loaders. Distances: rise 8px, card shift 12px, float 24px. Scales: press 0.97 (buttons), 0.98 (large cards), chip pop 1 to 1.12 to 1, badge arrival 0.9 to 1. Wrong-answer shake: X 0, -4, 4, -2, 0px.

### 5.4 Shared classes and keyframes
`.lx-press` (physical press: sinks 1px, scales to .97, shades to 90% brightness, springs back; `.lx-press-lg` for .98) on every tappable. Animation classes `.lx-anim-stamp` (correct, 1 to 1.02 to 1), `.lx-anim-shake`, `.lx-anim-pop`, `.lx-anim-pop-in`, `.lx-anim-rise-in`. Building blocks `.lx-roll-cell` / `.lx-roll-col` (digit roll), `.lx-float` (+N), `.lx-ring` (ping), `.lx-burst` (particles).

### 5.5 Choreography caps (what keeps it "not overwhelming")
- Stagger 40ms per item, maximum 5 items; item 6 and later arrive with item 5.
- Total UI motion per interaction up to 500ms; celebrations up to 900ms, then the screen is still.
- One celebrating element at a time; queue in the order streak, then badge.
- Gold glints and confetti only at the celebrate tier, at most 12 particles, gone by 900ms, never on everyday study answers.
- No infinite loops anywhere except loaders and the Word Charge low-time ring.

### 5.6 Reduced motion
Honoured from the OS (`prefers-reduced-motion`) and the in-app Reduce Motion toggle (`html[data-lx-motion="reduced" | "full"]`; an explicit in-app choice wins). Framer-motion reads the same state (`LexiMotionConfig`, `useLxReducedMotion()`). Under reduced motion:
- Dropped: translation, scale, rotation, flip, shake, float-up, particles, burst rings.
- Kept: colour and border state changes, icons, final values, and opacity fades of about 120ms. Pressed buttons show opacity .85 instead of scaling.
- Meaning is never removed: correct and wrong still change colour and icon; "+N" shows as static text (about 800ms); a badge still appears with its name.

### 5.7 Frozen-frame rule
Any single frame, including frame 0 and a stalled WebView frame, must read correctly. Final numbers and states are rendered from frame 0 (`RollingNumber` puts the final text in the DOM and rolls only changed digits). Nothing that matters starts at `opacity: 0` for longer than `quick` (160ms). Celebrations render their message statically; particles are extra. Haptics and sound are optional extras; every interaction works without them.

### 5.8 Interaction specs
`pack/motion/SPECS.md` defines S1 to S16 (press, option select, correct, wrong, points, quiz complete, streak/combo tick, daily streak, badge unlock, achievement toast, card forward/back, flip, sheet, route change, progress bar, game start/end), each with trigger, rules, feedback, reduced-motion and frozen-frame behaviour. `pack/motion/index.html` is the interactive lab.

## 6. Iconography and 3D assets

### 6.1 Direction
Decision (2026-12-09, auto-picked while the client was away): **3D-AD1, "Brass and ink."** Client brief: "Use 3D extensively, but high quality, great assets", with every asset designed individually and reviewed at phone size.

- Pre-rendered stills only: AVIF 3x plus WebP 1x/2x/3x. No runtime 3D in this stage. Transparent background, soft contact shadow only under things that stand, each asset checked on dark `base` and light `#F6F5F2`.
- Lighting: shared studio (RoomEnvironment, warm key high left, cool low fill, warm rim, ACES tone mapping).
- Materials map to lx tokens: brass (gold tier), pewter (silver), bronze, ink enamel fields (`surface`/`base`), ivory paper, gilt edges, cloth ribbons, matte graphite for locked, and small colour "inlays" for semantic icons (success `#67BE84`, warning `#DD9653`, danger `#F2787F`, study `#86A8D2`, strong `#5FB9B9`). Embers use the learning/warning hue family, never red. Crimson does not appear in the 3D set.
- **Tiers:** bronze (short-term badges), silver (mid-term), gold/brass (long-term), **obsidian** (the 4 ultimate badges only; dark body with brass relief and a faint ember). **Locked** = matte graphite twin (`-locked` renders; the app also applies `LOCKED_BADGE_FILTER`).
- Rejected: porcelain-and-gold-leaf (white glare on dark), black glass for common badges (vanishes at 48px), red enamel (reserved for play, unused).

### 6.2 Where 3D is used (kept moments, all stills)
Badge medallions (27 badges plus locked twins; unlock overlay and profile shelf), quiz-complete seals (solid 80%+, strong 90%+, perfect 100%; never below 80%), streak embers (3, 7, 30, 100 days), Word Hunt win key, leaderboard podium and Hall of Fame plaque, onboarding book, game covers (Word Hunt, Word Charge, Last Word), empty and error states (all caught up, nothing due, no results, offline, locked, error), and the replaced icon set (48-96px) across home, flashcards, games, help, quiz, review, study and others. Cut or deferred: runtime turnable objects, idle spin, tilt, floating loops, Word Charge combo 3D.

### 6.3 3D versus line icons
- **3D renders** carry meaning or reward: achievements, tiers, milestones, game identity, empty or error illustration, and the larger feature icons that used to be red (48-96px).
- **Line icons (SVG)** are for utility chrome: navigation (home, study, practice, board, games, back, close, search, filter, settings, sound, share, lock, and so on), frames, dividers, patterns and textures. They are monochrome with `currentColor`, rendered through `LexiIcon` as a CSS mask so they inherit the live text colour. They take state colour from tokens (`text-muted` inactive, `indicator` active), never crimson.
- Old red SVG versions of everything listed in `src/lib/vocab/render-assets.ts` (`RENDERED_ICONS`, 93 paths) are replaced by 3D and are not in the pack.
- Asset inventory columns (display size, safe zone, alt text) are in `public/lexicore-assets/asset-manifest.csv`. Art is decorative unless an `alt` is passed; text and controls stay outside the artwork.
- The logo `public/lexicore-logo.png` is a standalone stylised "L". Plain on dark, 36-96px, no halo, shadow, recolour or container. The wordmark is Cormorant bold italic.

## 7. Component inventory

All paths are under `src/components/vocab/`. "States" lists what the code handles; reduced motion is handled by every animated component through `useLxReducedMotion()` unless noted.

### 7.1 Shell and navigation

| Component | Purpose | Variants / props | States |
|---|---|---|---|
| `BottomNav` | Fixed 5-tab mobile nav (Home, Study, Practice, Board, Games), 64px plus safe area, max 430px, hidden at 768px and up | none | Active tab (indicator slides, `SPRING.press`); hidden inside quiz, flashcard session, Word Charge and Last Word. `/vocab/review` counts as Study |
| `DesktopSidebar` | 220px fixed sidebar at 768px and up, replaces bottom nav | none | Active route, hover, focus |
| `PageTransition` | Route wrapper: enter-only 120ms opacity fade | none | Reduced: no fade; skips animation if tab is hidden |
| `LexiMotionConfig` | Passes the in-app Reduce Motion setting to every framer-motion tree, including portals | children | n/a |
| `RouteSkeleton` | Loading skeleton matching card geometry, surface/elevated shimmer | `cards` (default 3) | Loading |
| `ConnectionStatus` | Fixed top banner (up to 480px) for connectivity, with retry | `ConnectionState`: online, degraded, offline, recovering | Online banner auto-hides after 2.6s; warning border for offline/degraded |
| `InstallPrompt` | PWA install nudge | platform `android` or `ios` | Time-boxed dismissal (2 weeks), hidden when installed |
| `AppUpdatePrompt` | "Update available" centred modal (gold icon tile, full-width action, "Later" when allowed) | none | Optional dismiss |
| `NativeAppBridge`, `LexiTelemetry` | Non-visual: Capacitor bridge, analytics | none | n/a (no UI) |

### 7.2 Study content and practice

| Component | Purpose | Variants / props | States |
|---|---|---|---|
| `LivingFlashcard` | The core card: true 3D flip, back face composed from the learner's card preferences | `word`, `prefs`, `isFlipped`, `onFlip`, `onFlipBack`, optional `onSwipeRate` (swipe right "got it", left "missed", 120px threshold, live tint overlays), `reduce`, `footerHint` | Front, back, dragging, reduced (crossfade, no rotation). Flip 240ms |
| `MasteryBar` | 2px underline showing share of words familiar or above | `pct`, `width`; colour from `masteryBarColor` (0 disabled, under 40 muted, 40-79 orange, 80+ gold) | `scaleX` fill. Note: the 40-79 band uses a hard-coded orange `#f97316`, not a token |
| `ProgressRing` | Circular progress (Home goal ring uses 116px, 8px stroke) | `percentage`, `size`, `strokeWidth`, `label` | Stroke animated |
| `SyllabusFilterRow` | Checkbox filter for syllabuses at the top of Study and Practice | `syllabuses`, `selectedIds` | Empty selection means no filter |
| `BriefingCards` (`BriefingSection`) | "Today's briefing" recommendation cards, same taxonomy and art as the Home recommendation | `BriefingCardData[]` | Per recommendation kind |
| `QuizConfigSheet` | Bottom sheet to configure a quiz | `onStart(config)`, `onCancel`; question count 10/15/20, timer 15/30/45/60s | Remembers last choice (`lx-quiz-config`) |
| `LockedUnitOverlay` | In-flow card shown in place of a locked unit, links to upgrade | `unitName` | Locked |
| `UnlockAllWordsBanner` | Banner offering the full word library | `lockedCount`, `unlockedCount` | Free-plan only |
| `AllWordsReviewedScreen` | Full-screen gold celebration when every visible theme is complete | `totalWords`, `masteredWords`, `totalPoints`, `onReviewDecks` | Three CTAs (review decks, practice, profile); plays `Celebration` on mount |

### 7.3 Feedback, rewards, overlays

| Component | Purpose | Variants / props | States |
|---|---|---|---|
| `BadgeCelebration` | Full-screen portal overlay for a newly earned badge (rise with one settle, one gold sheen, staggered text, 12-particle burst, all inside 900ms) | `badge`, `onDismiss`; gold accent for long-term and ultimate, neutral otherwise | Auto-dismiss or tap; queued one at a time; reduced: 120ms fade only |
| `Celebration` | In-session celebration: gold opacity flash plus a `Burst` | `active`, `intensity` (`subtle` or `full`), `anchor` (0-1 viewport coords, default 0.5/0.42), `onDone` | Done by 900ms; reduced: brief flash, no flecks. Plays no sound; callers do |
| `DailyDossier` | Full-screen daily note from "L", once per day | `message`, `onDismiss` | Auto-dismiss at 10s, Esc, backdrop, close, "Continue" |
| `DailyBrief` | Compact daily-message card above the nav (gold icon, italic serif excerpt) | `message`, `onOpen`, `onDismiss` | Open or dismissed |
| `DeadlineBanner` | Inline alert when the learner's deadline has passed | none | Rise-in |
| `FullAccessDeadlineModal` | Asks for a new target date after upgrade to full access | `onDone` | Submit via PATCH |
| `NewSyllabusesModal` | One-time "choose your syllabus" prompt | `syllabuses`, `onDone` | Submit via PATCH |
| `ReducedOnboardingModal` | Two-stage onboarding for old locked users (card style, then target) | `onDone` and related | Two stages |
| `UpgradeModal` | The single "free plan limit / upgrade" prompt for gated flashcard and quiz calls | `kind` (which daily limit), `onClose` | Crimson conversion CTA |
| `AccessRequestSheet` | Bottom sheet to request full access | `title`, `subtitle?`, `onClose` | Form, sending (spinner), sent |
| `VocabErrorState` | Full error state: 56px semantic icon tile, serif title, explanation, recovery actions | `title`, `description`, `onRetry`, `retryLabel` | Error |
| `PublicProfileSheet` | Bottom sheet showing another learner's public profile | `userId`, `onClose` | Loading, loaded, closed |
| `MiniLeaderboard` | Compact game leaderboard with tabs | `game` (`word-hunt` or `word-charge`), `data?` | Loading, failed, tab `top` and others |

### 7.4 Motion primitives (`motion/`)

| Component | Purpose | Props | States |
|---|---|---|---|
| `RollingNumber` | Number whose final value is always in the DOM; only changed digits roll up (200ms, CSS) | `value`, `format`, `className` | First mount never animates; reduced: plain swap |
| `AnimatedNumber` (in `vocab/`) | Wrapper kept for about 20 call sites; now delegates to `RollingNumber` | `value` | As above |
| `PointsFloat` | "+N" rising 24px and fading over 480ms; place in a `relative` parent next to the total | `amount`, `trigger`, `gold` (only for bonus), `className` | Never fires on first value; new float fades the old; reduced: static "+N" for 800ms |
| `StreakChip` | Streak tick and combo: number rolls, chip pops, ring pings every Nth, bonus label rises | `count`, `every` (5), `bonusLabel`, `gold`, `minShow`, `format` (`times` "x5" or `inarow` "5 in a row"), `pips`, `className` | Hidden below `minShow`; reset on miss fades to muted with no shake; Word Charge uses gold with "Combo +3"; study quiz chip is neutral from 3 in a row |
| `Burst` | Celebrate-tier particle burst, up to 12 squares from the centre of the nearest positioned parent | `trigger`, `count` (max 12), `radius` (56), `delay`, `colors` (gold, ivory, secondary) | Reduced: nothing |

### 7.5 Onboarding and wrap

| Component | Purpose | Props | States |
|---|---|---|---|
| `onboarding/L.tsx` (`LMark`, `LSays`) | "L" is the logo cropped tight, not a character. `LSays` shows one sentence (two at most) of observation | `LMark`: `size` (30). `LSays`: `children`, `delay` | Rise-in |
| `onboarding/ui.tsx` | `Fade` (enter-only step transition, no exit), `PrimaryButton` (ivory study CTA, full width, `rounded-2xl`), `CardStyleChips` (tap-words row to restyle the card), `LX_STATE_TRANSITION` string | `PrimaryButton`: `children`, `onClick`, `disabled` (opacity .5). `CardStyleChips`: `prefs`, `setPrefs` | Selected, disabled |
| `wrap/LexiWrap` | "LexiCore Wrap" seven-screen year-in-review (intro, guess, hard-won word, highlights, archetype, note from L) | `wrap`, `onClose` | Per-screen steps. Uses its own noise and one glow |
| `wrap/LexiWrapGate` | Auto-opens Wrap once per device during its window (until 5 Dec 2026, 18:00 Dhaka); a "Your Wrap" chip replays it | none | `?wrap=1` forces open |

### 7.6 Assets: `LexiAsset.tsx`

| Export | Purpose | Props | Notes |
|---|---|---|---|
| `LexiIcon` | Monochrome SVG drawn as a CSS mask so `currentColor` and state colours apply | `path`, `size` (24), `color` (`currentColor`), `className`, `label`, `style` | Decorative (`aria-hidden`) unless `label` is given |
| `LexiRender` | Pre-rendered 3D still, AVIF 3x plus WebP 1x/2x/3x; intrinsic width and height prevent layout shift | `name` (path under `3d/`), `size`, `alt`, `width`, `height`, `loading`, `style` | Decorative unless `alt` |
| `LexiBadge` | Medallion for one of 27 badges, rendered at 96px intrinsic | `badgeId`, `locked`, `size` (64), `alt`, `loading` | `locked` uses the matte `-locked` render plus `LOCKED_BADGE_FILTER` (`grayscale(1) brightness(.52) contrast(.72)`, opacity .9) |
| `LexiArtwork` | Responsive artwork by legacy SVG path; swaps to the 3D render automatically when the path is in `RENDERED_ICONS`, otherwise serves the SVG | `path`, `alt`, `width` (100%), `height` (auto), `loading`, `className` | Decorative unless `alt` |

## 8. Platform constraints

- **Surfaces:** one codebase serves a responsive website, an installable PWA, and a Capacitor-based Android app. Authenticated; new users go through onboarding.
- **Mobile first:** 360-430px; 390px is the QA reference; 430px content cap up to 767px. Bottom nav on mobile, sidebar at 768px and up. Not a phone mockup on desktop.
- **Safe areas:** top and bottom insets on notched phones and Android status/navigation bars (`env(safe-area-inset-*)`).
- **Native feel:** no pull-to-refresh or rubber-band (`overscroll-behavior-y: none`); long-press does not select button text or show a callout; taps do not flash; text inputs at 16px minimum on touch to avoid iOS zoom; `touch-action: manipulation` on pressables.
- **WebView risk:** frames can stall; the frozen-frame rule (section 5.7) exists for this. iOS WebKit has shown a flashcard back-face bleed-through, so the flip is instrumented. Avoid `mode="wait"` swaps and full-screen backdrop blur.
- **Performance:** animate transform and opacity only; 3D is pre-rendered images with a per-asset size budget (`3d/sizes.json`, 60 KB budget per badge render), lazy-loaded below the fold; no runtime Three.js in LexiCore stages so far.
- **Accessibility:** WCAG 2.2 AA; 44px targets; visible `:focus-visible`; keyboard and quiz shortcuts; live regions for answer feedback, points (throttled to once a second) and connection; zoom preserved; "Larger text" reflows rather than clips; never colour alone.
- **Sound and haptics:** optional, user-controlled, persisted. Vocabulary: tap, flip, correct, unsure, missed, complete, level-up (combo), badge. Audio unlocks after the first gesture; native haptics where available.
- **Fonts:** self-hosted woff2 (Sora, Cormorant Garamond roman and italic).
- **Offline and states:** connection banner, skeletons that match content geometry, empty states built from one 3D render plus one line plus one action.
- **Stack:** Next.js 15 App Router, React 19, TypeScript, Tailwind v4 (`@theme inline` exposes the `lx-*` colours), framer-motion for JS motion, CSS for compositor motion.

## 9. Known gaps (as of today)
- `MasteryBar` mid band uses hard-coded `#f97316`.
- Light-theme `--form-focus` is still the old `#D62B38` (the focus ring elsewhere uses `--color-lx-focus`).
- The CSS has no `:root` duration override for reduced motion; reduction is applied by the classes and the JS config (`MOTION-TOKENS.md` proposed a var override).
- `DESIGN.md` has not been updated to the 3D asset set in every section; `design-lab/lexicore/DECISIONS.md` is the log of what was picked and why. B0 colour picks and B-stage screen picks were auto-picked while the client was away.
- The loose raster illustrations under `public/lexicore-assets/*.webp` (states, onboarding, home, and others) are not in this pack; the 3D set supersedes them in the code paths listed in `RENDERED_ICONS`.
