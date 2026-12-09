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
