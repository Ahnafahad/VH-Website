# LexiCore: tools and checks that could not run in the cloud session

This lists every skill, MCP server, script or check that this Linux cloud session could not use, what was done instead, and how to run it on the Windows machine. Each stage adds to it. **Tick an item when it has been run on Windows.**

## Skills and plugins

| ☐ | Item | Why it failed here | Done instead | Run on Windows |
|---|---|---|---|---|
| ☐ | `impeccable` (launcher script) | Permission denied when running its launcher in the sandbox | Read `PRODUCT.md` and `DESIGN.md` directly | In Claude Code at `D:\VH Website\vh-website`: `/impeccable critique` on `/vocab/home`, `/vocab/study`, a quiz and a game |
| ☐ | `review-animations` | Named in the kit and in the C plan, but **not installed** (absent from the skill list) | Used `design-motion-principles` (audit mode) + `transitions-polish` + the `motion-check.sh` grep gate on the C diff instead | Install it (check `.claude/skills/LEXICORE-KIT.md` for its source), then run it on the stage C PR diff |
| ☐ | Design plugin connectors (Figma, Notion, Linear, Slack…) | Need OAuth; cannot be started from the cloud | Not needed so far | Only if you want designs pushed to Figma: connect in claude.ai connector settings |

## MCP servers (local-scope, Windows only)

| ☐ | Item | Why | Done instead | Run on Windows |
|---|---|---|---|---|
| ☐ | `turso` MCP | Registered only on your machine (it holds a live DB token) | No DB checks needed for B0/C | Check that badge, streak and points data shapes match the C specs (S5, S8, S9): `streakDays`, badge unlock payloads |
| ☐ | `context7` MCP | Local-only registration | Used framer-motion knowledge plus the installed package in `node_modules` | Check the framer-motion version's `useReducedMotion` and `MotionConfig reducedMotion="user"` behaviour |

## Live app checks

| ☐ | Item | Why | Done instead | Run on Windows / phone |
|---|---|---|---|---|
| ☐ | Signed-in screens (`/vocab/**`) | No sign-in possible here (you said to skip it for now) | Code-level audit; contact sheets use real LexiCore content and assets | `bash scripts/dev-login.sh 6960` (gitignored, local only), then walk home → study → quiz → results → games → profile in light and dark |
| ☐ | Vercel preview links | Behind Vercel SSO (302) | Local Chromium screenshots | Open the PR preview while logged in to Vercel |
| ☐ | Real Android phone / Capacitor WebView | No device here | Chromium with 4× CPU throttle (stage C step 6) | Install the debug APK, then check press feel, haptics (`src/lib/vocab/haptics.ts`), and that a stalled frame still reads correctly |
| ☐ | Low-end Android GPU recording of tiles C10, C11a (particles + scrim) and the BottomNav indicator | CPU throttle can't model a weak GPU | `C/PERF.md` lab run | Chrome DevTools remote debugging → Performance panel on a cheap Android phone |
| ☐ | Local dev server for `/vocab/**` | Needs Turso + Google sign-in; ran a temporary dev-only page against a throwaway local SQLite file to test the motion components in Chromium | Component-level checks only | Run the phone checklist in the stage C PR on a real login |
| ☐ | Pre-push index hook + `.claude/index/` | Not in this checkout | Session notes in `design-lab/lexicore/DECISIONS.md` | Add a SESSIONS.md entry for B0 and C when you next push from Windows |

## Issues found here that need a fix later (not in the current stage's scope)

| ☐ | Issue | Where | Notes |
|---|---|---|---|
| ☐ | **114 illustration SVGs still use the old red `#E63946`** (195 uses), e.g. badges like `streak-7.svg`, which shows a red flame | `public/lexicore-assets/**` | B0 changed tokens only. Re-colour to the B0 palette (crimson `#C4303E` only where it means "play"; otherwise neutral/gold) in a later asset stage, or as a batch script. Visible in contact sheet tiles C9 and C11 |
