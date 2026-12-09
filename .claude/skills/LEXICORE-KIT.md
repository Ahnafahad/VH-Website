# LexiCore redesign kit

Playbook for the LexiCore (vocab app) polish and motion pass. Every skill named here sits in this folder and loads automatically in Claude Code.

## Client feedback driving this

1. **More minimal, simpler.** Fewer things per screen. Cut, don't add.
2. **Less dominant colour.** Red (`--color-lx-accent-red`) is too loud. Make it a rare accent: primary CTA and errors only. Lean on near-black, off-white text, and one quiet neutral scale. Points gold / success green stay, but smaller and briefer.
3. **More interactive.** The app has very little motion. Add purposeful micro-interactions and feedback, especially in games.

## Hard limits (from `PRODUCT.md` — these win over any skill's own taste)

- Keep the `lx-*` token system and the Sora + Cormorant Garamond pairing. Change token *values*, don't fork the system.
- Stall-proof motion: transform + opacity only, opacity-only page wrappers, visible frozen states, no meaning carried by motion alone. Must survive PWA/WebView freezes.
- Mid-range Android first. No GSAP, Three.js, scroll-jacking or heavy libraries. framer-motion (already installed) + CSS only.
- `prefers-reduced-motion` respected everywhere (`useReducedMotion`).
- 44px+ targets, contrast ≥ 4.5:1 on body text.
- No Duolingo-style mascots or candy colours. No glassmorphism or SaaS gradients.
- Vibration/sound are enhancements only.

## Plan first, then one skill at a time (mandatory)

Every session opens with a plan, and the client approves it before any work starts.

1. **Write the plan** to `design-lab/lexicore/<stage>/PLAN.md`. It is an ordered list of steps, with **one skill per step**:
   `Step N · <skill> · input (files/screens) · output (file or finding) · done when (a check you can verify)`
   Take the skills from this kit's stage list. Say why each one is in that order, and name any kit skill you are leaving out, with the reason.
2. **Show the plan in chat and STOP** until the client approves or edits it.
3. **Run the steps in order, one at a time.** Load only that step's skill, use it, write its output, tick the step in `PLAN.md` with a one-line result, then load the next skill. Never load several skills together, and never skip or merge steps on your own.
4. **If a step shows the plan is wrong,** stop. Propose the change in chat, update `PLAN.md` only after the client agrees, and then go on.
5. Each reply starts with a progress line: `Step 3/7 done (impeccable quieter) → next: Step 4 (color-system)`.

The contact sheet is the last planned step(s) before the client picks. It brings together what the earlier skill steps found.

## Contact sheet before every stage (mandatory)

Like a photographer's contact sheet: show ideas small, get picks, then build. **No production code for a stage until the client has picked from that stage's sheet.**

At the start of each stage (B, C, D, A), and again whenever a reply proposes new UI:

1. Build a design lab at `design-lab/lexicore/<stage>/index.html` — plain HTML/CSS/JS, self-contained, outside `src/` and `public/` (never shipped). Use real lx tokens, Sora + Cormorant, and real LexiCore content (actual words, definitions, points, streaks).
2. Show **meaningfully different** directions, not tints of one idea. Give every tile an ID the client can quote: `Screen B1`, `Colour B4`, `Motion C2`, `Game C7`, `Funnel A3`. Fit the categories to the stage, e.g.:
   - B: colour restraint levels (how far red recedes), screen density, typography hierarchy, navigation, home layout, empty states.
   - C: playable micro-interactions (correct, wrong, streak, points, card flip, sheet open), game feedback, page transitions; each one live and clickable, with a reduced-motion version beside it.
   - D: findings shown as annotated before/after crops, ranked.
   - A: funnel step layouts, CTA treatments, copy variants.
3. Show each idea inside a 390px phone frame. Add a desktop frame only where the layout really changes.
4. Each tile: ID, one-line idea, which skill shaped it, and a ⭐ on your recommendation.
5. Commit the lab, take screenshots at 390px and 1440px, and put them **in the reply**. Then **stop** and ask the client to pick by ID. Keep a short `design-lab/lexicore/DECISIONS.md` (picked IDs, rejected IDs, client notes) and treat picks as binding.

**Review method (client choice, 2026-12-09): screenshots in chat, then a phone test on the Vercel preview.** The client does not open lab files. So:
- Screenshots must carry the whole sheet. One image per category, IDs readable.
- Motion tiles cannot be judged from one still. For each, show a **frame strip** (4–5 frames across the motion, with timings), and state duration and easing in words.
- After a build, open a PR and give the **Vercel preview URL** plus a short phone checklist: which screens to open, what to tap, what should move, and what should stay still. Note that LexiCore needs sign-in, so say which pages work signed out.

**One stage per session and per PR.** Start with **B0 — colour tokens only** (new `lx-*` values, red as rare accent), so every later sheet uses the calm palette. Max 2 contact-sheet rounds and 3 fix rounds per stage.

Every reply ends with a short "What I am building next" block: the IDs being built, the files touched, and what will come back for review.

## Order of work

### B — App screens (home, study, review, profile, leaderboard, help)
- `impeccable` — lead. Use its `quieter` and `distill` modes; it reads `PRODUCT.md`.
- `unslop-anything` — find what looks generated or website-like on a phone and fix it.
- `color-system`, `dark-mode-design`, `better-colors` — rework `lx-*` colour token values so red recedes.
- `better-typography`, `better-interface`, `critique-visual-hierarchy` — calmer hierarchy.
- `mobile-native` — native-feel fixes (tap highlight, sticky hover, safe areas).

### C — Games and app motion (Word Hunt, Word Charge, Last Word, quizzes, celebrations)
- `design-motion-principles` — lead. Run **audit** mode first (motion-gap analysis), then **create** mode. Weight Emil (restraint) for study screens, Jhey (play) for game feedback.
- `transitions-dev`, `transitions-polish` — ready CSS transitions: number pop-in, success check, error shake, sheets, page forward/back, toggles, counters.
- `cast` (genjutsu, sub-skills in `_jutsu/`) — one interaction at a time; approve the thesis before code.
- `choreograph`, `motion-system`, `animation-principles`, `micro-interaction-spec`, `vercel-react-view-transitions`.
- `animation-performance`, `remove-animations`, `review-animations` — keep it smooth on cheap phones; cut motion that has no job.

### D — Audit (after B and C)
- `design-motion-principles` (audit), `unslop-anything` (review), `impeccable` critique, `audit-ai-design-slop`.
- `frontend-visual-qa`, `better-accessibility`, `responsive-design`, `critique-affordance`, `critique-color`, `break-ui`.

### A — Funnel (`/lexicore` welcome flow, `/lexicore/upgrade`)
- `happy-path-audit`, `flow-test`, `unhappy-paths`, `instrument-feature` — count taps to sign-up and payment; tests with a tap budget. Drop-off data already exists at `/admin/super/lexicore` (`lx_step` events).
- `ux-copy`, `better-writing`, `humanizer` — plain, short copy.

## Not for LexiCore
`apple-design`, `magic-ui`, `ui-ux-pro-max` presets — checklist use only; their styles fight `lx-*`. No GSAP/Three.js skills.

## Libraries worth considering (not skills, ask before adding)
- `motion` micro-interaction recipes: github.com/ddoemonn/interior (copy-in hooks, uses motion)
- Haptics: github.com/lochie/web-haptics (`useWebHaptics`, React)
