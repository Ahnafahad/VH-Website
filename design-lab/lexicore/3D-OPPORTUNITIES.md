# LexiCore: 3D opportunities (research, no build)

Client ask: "look into opportunities for 3D assets using Three.js".
Status: research only. Nothing here is approved. Per `LEXICORE-KIT.md`, the next step is a plan, then a contact sheet (3D-n tiles), then client picks, then build.

Evidence notes: file:line refs are from the repo at 2026-12-09. Anything marked (est.) is an estimate, not a measurement. No `.next` build output contains a three chunk (grep for `WebGLRenderer` in `.next/static/chunks` found none), so bundle numbers are estimated from `node_modules` and prior knowledge.

## Bottom line

- The kit currently says "No GSAP, Three.js ..." for LexiCore (`LEXICORE-KIT.md`, hard limits). Yet Last Word already ships runtime Three.js. So the honest question is not "may we?" but "where does a second use earn its cost?". The kit line needs a client-approved carve-out ("celebrate-tier only, lazy, with a static fallback") before any build.
- Best value for the cost is **pre-rendered 3D** (Blender renders to WebP/AVIF or a short sprite sheet; zero runtime JS). Runtime Three.js should be reserved for one or two moments where the object must react to the user (drag/tilt).
- Recommended first prototypes: **3D-1 badge medallion (pre-rendered, upgrade path to runtime)**, **3D-2 LexiWrap hero (runtime, shared `<Lexi3D>`)**, **3D-3 onboarding hero (pre-rendered)**.

---

## A) Current state

### What 3D exists

Only Last Word. Nothing else in `src/` imports `three` or `@react-three` (grep of `src` for the packages hits only `SemanticChamber.tsx` and a dev smoke page `src/app/dev/last-word-stack/StackSmoke.tsx`; other grep hits were the word "three" in prose/JSON).

| Piece | Where | Notes |
|---|---|---|
| Main scene (`SemanticChamber`) | `src/features/last-word/presentation/SemanticChamber.tsx:215` | R3F `<Canvas>`: word tiles, lock ring, fulcrum, evidence panes, drei `Environment`, `Float`, `Sparkles` |
| Backdrop scene (`ChamberBackdrop`) | `SemanticChamber.tsx:239` | Second `<Canvas>`, `frameloop="demand"`, dpr 1, antialias off. So a game screen holds **two WebGL contexts** |
| GLB models | `public/last-word/assets/models/*.glb` | 8 files, 17-209 KB each, ~684 KB total (full and standard variants). Manifest lists Draco/meshopt as allowed extensions (`src/features/last-word/assets/asset-manifest.json:54-55`) |
| Asset gating | `src/features/last-word/assets/runtime.ts` | Only assets listed in `available.json` are used; missing ones fall back to procedural meshes (`Model`/`Fallback`, `SemanticChamber.tsx:41-52`) |
| Spring runtime | `@react-spring/three` 10.1.2 | A second animation library alongside framer-motion |

### Packages (package.json)

`three` 0.186.1, `@react-three/fiber` 9.8.1, `@react-three/drei` 10.7.9, `@react-spring/three` 10.1.2, `@types/three` 0.186.0, `framer-motion` ^12.38.0.

### Performance safeguards present

- **Lazy load:** `dynamic(() => import('./presentation/SemanticChamber'), { ssr: false })` for both scenes (`LastWordGame.tsx:27-28`). Three only loads on the Last Word route, never on Home/Study/Review.
- **Tiering:** `PresentationTier = 'full' | 'standard' | 'lite'` (`tokens.ts:11`). In-app setting "Automatic / Full 3D / Standard / Lite" (`LastWordGame.tsx:406-407`). Lite renders no canvas at all (`LastWordGame.tsx:373, 465`) and uses CSS textures.
- **Reduced motion:** `settings.reducedMotion || useReducedMotion()` (`LastWordGame.tsx:97`). Effects: `frameloop='demand'` (`SemanticChamber.tsx:218`), springs `immediate`, no `Float`, no evidence panes, no `Sparkles` (lines 123, 205, 208).
- **Power:** `powerPreference: 'low-power'` on both canvases (lines 219, 239); DPR `[1, 1.75]` on full and 1 otherwise (line 217).
- **Failure handling:** `webglcontextlost` listener (line 222) and a `ChamberBoundary` error boundary drop the game to Lite (`LastWordGame.tsx:29-34, 351`).
- **Asset fallback:** a failed GLB load shows a procedural placeholder.

### Gaps against this kit's rules (findings, not fixes)

1. **Auto tier is not device-aware.** `detectTier()` returns `'full'` for any WebGL2 device (`tokens.ts:14-21`); it does not read `deviceMemory` or `hardwareConcurrency`. A cheap Android gets Full.
2. **Main canvas runs `frameloop='always'`** unless reduced motion is on (`SemanticChamber.tsx:218`), plus `Float` idle drift (line 123). That is a continuous GPU loop for the whole round, outside the kit's "rise and settle, then still" rule.
3. **No pause when the tab or WebView is hidden.** `visibilitychange` is not referenced in `src/features/last-word`.
4. **Two contexts, one is pure backdrop.** Costs memory on low-RAM phones for a static image.
5. **No Draco/KTX2 evidence.** The manifest allows Draco/meshopt, but nothing in `src/features/last-word` sets up a decoder (grep for draco/ktx2/meshopt in code: no hits outside the manifest). `useGLTF(url, false, false)` (`SemanticChamber.tsx:50`) explicitly disables the Draco CDN and meshopt. So GLBs must ship uncompressed geometry. Fine at 17-209 KB, but it is a constraint on any new model.
6. Tier defaults are tuned for "the game's identity", per the comment at `tokens.ts:19`. That is a product decision for Last Word, not a precedent for the rest of LexiCore.

### Bundle cost (estimate)

No build output with a three chunk exists, so these are estimates (est.):

| Piece | Source size (node_modules) | Est. gzip in the lazy chunk |
|---|---|---|
| `three` (tree-shaken through R3F) | `three.module.js` 663 KB + `three.core.js` 1.46 MB raw, unminified | ~130-180 KB gzip (est.) |
| `@react-three/fiber` | 2.6 MB package, small runtime | ~25-40 KB gzip (est.) |
| `@react-three/drei` (only 6 named imports, tree-shakes partly; `Environment`, `useGLTF` pull loaders) | 3.0 MB package | ~15-50 KB gzip (est.) |
| `@react-spring/three` | n/a | ~15 KB gzip (est.) |
| **Total, Last Word 3D chunk** | | **~200-280 KB gzip (est.)**, on top of the 684 KB of GLBs when all are fetched |

Verify with `ANALYZE`/`next build` output before quoting to the client. On a cheap phone, 200-280 KB gz of JS parses to roughly 800 KB-1 MB (est.) and costs on the order of a second of main-thread time (est., 4x throttle will show it).

Current code-split: the chunk is route-scoped by `dynamic(..., {ssr:false})`. For celebrations that appear on many routes (badge unlock fires after a quiz), the same chunk would be pulled in mid-session, so any new runtime 3D must share the Last Word chunk or be skipped (see C).

### Existing 2D/asset inventory relevant to 3D

- `public/lexicore-assets/` is 11 MB, 199 SVGs. 114 of them still contain the old red `#E63946` (grep count). B0 made crimson play-CTA-only and gold rewards-only (`DECISIONS.md`), so these assets conflict with the palette. Example: `badges/streak-7.svg` uses `#E63946` for the disc stroke and flame.
- 35 files in `badges/` (the `kit-*` ones are composable frames: round/diamond/shield outers, disc/facet/bookplate inners, ribbons, tabs). 250-line `asset-manifest.csv`.
- Streak ember: `home/streak-ember.svg`, used at `HomeScreen.tsx:1103`.
- Raster hero art exists as WebP: `games/word-charge.webp` (895 KB), `games/word-hunt.webp` (1.0 MB), `leaderboard/podium.webp` (53 KB), `onboarding/welcome.webp` (37 KB).
- BadgeCelebration draws badges with Lucide icons (`BADGE_ICONS`, `BadgeCelebration.tsx:49, 108`), not the SVG badge art. So a medallion upgrade is not a swap of an existing hero image; it is new art.
- Existing celebrate-tier machinery: `Burst.tsx` (max 12 particles, 480ms), `BadgeCelebration.tsx` timeline to 900ms (`BadgeCelebration.tsx:85-93`).

---

## B) Ranked opportunities

Scoring: 1 = skip, 5 = do. "Pre" = pre-rendered (Blender render to WebP/AVIF or sprite frames, no runtime Three.js). "Run" = runtime Three.js. JS costs are (est.). GPU figures are order-of-magnitude (est.).

### Ranked summary

| Rank | ID | Opportunity | Rec. | Score |
|---|---|---|---|---|
| 1 | 3D-1 | Badge medallion: unlock + profile shelf | Pre first; Run optional later | 5 |
| 2 | 3D-2 | LexiWrap year-in-review hero | Run (shared wrapper) with Pre poster | 4 |
| 3 | 3D-3 | Onboarding welcome hero | Pre | 4 |
| 4 | 3D-4 | Quiz-complete trophy / results seal | Pre (reuse 3D-1 set) | 4 |
| 5 | 3D-5 | Streak ember milestone (7/30/100) | Pre sprite, Home stays 2D | 3 |
| 6 | 3D-6 | Word Hunt win reveal object | Pre | 3 |
| 7 | 3D-7 | Leaderboard podium | Pre, static only | 2 |
| 8 | 3D-8 | Word Charge combo burst | Reject (keep CSS burst) | 1 |
| 9 | 3D-9 | Last Word polish (fix existing tiers) | Maintenance, not new 3D | 3 |

### Per-row detail

**3D-1 Badge medallion (BadgeCelebration + profile shelf) — score 5**
- Value/moment: S9 in `SPECS.md`. Rare (a handful per user per month, est.), emotionally high, matches client ask "badges beautifully animated". The shelf (ProfileScreen) is browsed often but needs only a still.
- Recommendation: **Pre.** Render each of ~35 badge types once as a transparent AVIF/WebP at 2 sizes (e.g. 160 and 320 px). The unlock "turn" is a short 12-16 frame sprite sheet, or just the still plus the existing rise-and-settle and sheen (`BadgeCelebration.tsx:93`). Runtime tilt-with-finger is a nice-to-have, not required.
- Perf: Pre: 0 KB JS, ~8-25 KB per still (est.), sprite sheet ~60-120 KB per badge (est., only fetch on unlock). Run variant: ~200-280 KB gz chunk, 1 draw call per mesh, ~5-10 meshes, ~5-15 MB GPU (est.).
- Fallback: the still image is the fallback and the primary. Reduced motion: still, 120ms fade (already specified).
- Frozen frame: perfect; the end state is the still.
- Pipeline: Blender (bevelled disc, metallic gold/ivory, ribbon from the `kit-*` shapes), consistent lighting rig, batch render script; export AVIF with WebP fallback. Models made by a 3D artist or generated in Blender from the existing SVG kit (extrude + bevel), est. 1-3 days for a template plus 35 recolours.
- Risk: low. Main risk is style drift from B0 (no red, gold only for reward), so re-render, do not reuse the 114 old-red SVGs.

**3D-2 LexiWrap year-in-review hero — score 4**
- Value/moment: once a year per user; highest shareability (screenshot/share). This is where the client's "wow" can live without hurting daily flow.
- Recommendation: **Run**, because this surface can afford one lazy chunk and a drag-to-rotate object (e.g. a lexicon "book" or a faceted word-gem sized by words mastered). Ship a Pre poster first.
- Perf: shares the ~200-280 KB gz chunk (est.), mounted once on one screen; 1 canvas, DPR cap 1.5, frameloop demand with a manual invalidate on drag, ~5-20 draw calls (est.), 10-30 MB GPU (est.).
- Fallback: poster WebP (same render, the first frame). Reduced motion: poster, no auto-rotate, drag still allowed (user-initiated).
- Frozen frame: the poster equals the resting pose.
- Pipeline: Blender to GLB, Draco or meshopt for geometry, KTX2 for any texture (needs decoders; today they are disabled, `SemanticChamber.tsx:50`). Pre-bake lighting; use a small env map.
- Risk: medium. LexiWrap exists (`src/components/vocab/wrap/LexiWrap.tsx`; corrected by the supervisor, as the research pass missed it). The hero would slot into its intro screen.

**3D-3 Onboarding welcome hero — score 4**
- Value/moment: first impression, every new user once; `onboarding/welcome.webp` is only 37 KB, so the first-load budget is tight. Funnel stage A, not C/B.
- Recommendation: **Pre.** One hero render (lexicon/book or orbit ring object, matching `core/orbit-ring.svg`), 2 widths, AVIF + WebP. Optional 1-2 s looping video is NOT recommended (battery, autoplay quirks in WebView).
- Perf: 0 JS; ~15-40 KB (est.) per image; first paint stays on the funnel's budget.
- Fallback: the image is the asset. Reduced motion: identical; any parallax is CSS transform only and disabled.
- Frozen frame: perfect.
- Pipeline: Blender stills; art direction needed.
- Risk: low. Risk of over-decorating a funnel screen; check against "Put the next learning action first" (`PRODUCT.md`).

**3D-4 Quiz-complete trophy / results seal — score 4**
- Value/moment: S6 in `SPECS.md`, after each quiz, daily frequency. High frequency means it must be cheap and rarely loud (only for >=80% or personal best, as specced).
- Recommendation: **Pre**, reuse the 3D-1 medallion render set (a "seal" tier). Never runtime here: this fires after submit, when the main thread is busiest (`PERF.md` build risk 3).
- Perf: 0 JS; one 10-25 KB image (est.), fits the 900ms cap with the existing rise/sheen.
- Fallback: the still; reduced = fade.
- Frozen frame: perfect.
- Pipeline: same as 3D-1.
- Risk: low. Risk of reward inflation (anti-reference: "casino-like rewards"), so gate by score.

**3D-5 Streak ember on Home at milestones — score 3**
- Value/moment: S8; milestones (3, 7, 14, 30, 100 days) are rare per user, but Home is the most-viewed screen, so nothing may run idle there.
- Recommendation: **Pre.** Render a small ember in 3-5 growth stages (3/7/30/100). Show the still in the streak chip; a short one-shot sprite on milestone only. Keep daily increments as the 2D flame tick already specced. **Reject runtime on Home**: it would pull the Three chunk into the hottest route.
- Perf: 0 JS; ~5-15 KB per stage (est.).
- Fallback: current `home/streak-ember.svg` (recolour; it carries old red). Reduced: static.
- Frozen frame: a still ember reads as an ember.
- Pipeline: Blender (emissive, glow baked), or keep 2D art. Value over today's SVG is modest.
- Risk: low; value moderate.

**3D-6 Word Hunt reveal/win object — score 3**
- Value/moment: win moment of a daily game (frequent). Today's win is a sheen (kept per `MOTION-TOKENS.md`).
- Recommendation: **Pre.** A rendered "sealed dossier opens / wax seal" still pair (closed to open), cross-faded. `home/dossier-closed.webp` shows the dossier theme already exists in 2D, so this is a render upgrade, not a new concept. Runtime not justified for a ~1 s moment on an already busy game screen.
- Perf: 0 JS; two images ~30-60 KB (est.).
- Fallback: the open-state still; reduced = crossfade.
- Frozen frame: the open state reads as "won".
- Pipeline: Blender; needs art direction to match the dossier set.
- Risk: medium (style match with existing dossier art).

**3D-7 Leaderboard podium — score 2**
- Value/moment: weekly check; browsing screen, not a celebration. Kit says 3D not for UI chrome; a podium is a card layout in `LeaderboardScreen.tsx:129`.
- Recommendation: **Pre, static only**, if at all (replace `leaderboard/podium.webp`, 53 KB). No runtime: it would be permanent chrome on a scrolling screen.
- Perf/fallback/frozen: trivial (still image).
- Risk: low value; skip unless a free by-product of 3D-1.

**3D-8 Word Charge combo burst — score 1 (reject)**
- Moment: every 5 in a row, in a timed game (`SPECS.md` S7). It is the exact case where runtime 3D hurts: the game is timed, the main thread is busy, and S7 already specifies a CSS ring ping plus "Combo +3" text under 480ms.
- A pre-rendered sprite would add weight for no gain over the specced ring. Keep CSS.

**3D-9 Last Word: bring the existing 3D inside the rules — score 3 (maintenance)**
- Not new 3D, but any new 3D inherits its weaknesses, and it is the only place the client can already see Three.js. Candidates (see A gaps): device-aware Auto tier, `frameloop='demand'` with invalidate on interaction, pause on `visibilitychange`, drop the second context (render the backdrop once to a static image), and decide whether idle `Float` stays.
- Fallback already exists (Lite). Pipeline: none.
- Risk: touches a shipped game; needs its own plan and approval (`DECISIONS.md` does not cover Last Word).

### Pre-rendered vs runtime, in one table

| | Pre-rendered (Blender to AVIF/WebP/sprite) | Runtime Three.js |
|---|---|---|
| JS cost | 0 | ~200-280 KB gz (est.), shared once |
| First frame | Instant (image) | Chunk + GLB + shader compile (est. 0.5-2 s on cheap Android) |
| Interaction | None (or sprite scrub) | Drag/tilt/lighting that reacts |
| Stall-proof | Yes, it is an image | Needs poster, context-loss handling |
| Reduced motion / frozen frame | Trivial | Needs explicit branches |
| Palette changes (B0 tweaks) | Re-render | Change a colour constant |
| Best for | Badges, trophies, onboarding, ember, reveal | One-off hero where touch interaction sells it |

Recommendation: default to Pre. Allow Run only when (a) the object must respond to touch, (b) the moment is rare or once-a-year, and (c) a Pre poster exists as the fallback.

---

## C) Recommended approach

### Principles

1. Pre-render first; a runtime scene must justify itself against its poster.
2. Runtime 3D is mounted only for celebrate-tier or hero moments, never for chrome, lists, or Home idle.
3. Every 3D surface ships a poster image that is also the frozen frame and the reduced-motion state.
4. One shared chunk, one canvas at a time. Never a second concurrent WebGL context (Last Word's backdrop is the counter-example).
5. Colour literals in WebGL mirror B0 tokens (Last Word already does this: `SemanticChamber.tsx:30-33`, ivory `#EDEBE6`, gold `#D9A441`). Crimson is never an object colour; gold only on reward objects.

### Shared `<Lexi3D>` wrapper (design, not code)

```
<Lexi3D
  poster="/lexicore-assets/3d/badge-streak-7.avif"   // always rendered first, also the fallback
  scene={() => import('./scenes/BadgeMedallion')}    // dynamic import, ssr:false
  moment="celebrate" | "hero"                        // celebrate = <=900ms then static
  aspect={1}  maxDpr={1.5}
  onSettled={...}
/>
```

Behaviour:
- **Poster first.** An `<img>` (or `next/image`) renders from frame 0 at final size. The canvas fades in over it only after the scene reports ready; if it never does, the poster stays. No layout shift (fixed aspect box).
- **Lazy mount.** `next/dynamic`/`import()` triggered by the moment (badge unlock event, wrap screen entering view), not by route. Never prefetch on Home/Study. Optionally `requestIdleCallback` prefetch the chunk only after a quiz is >=80% done on a Pro device tier.
- **Tier gate** (`useLexi3DTier()`), all must pass to use runtime, else poster only:
  - WebGL2 available (as `tokens.ts:14-21`).
  - `navigator.deviceMemory >= 4` (when available; undefined, as on iOS/Safari, counts as unknown, not fail).
  - `navigator.hardwareConcurrency >= 6` (est. threshold; tune on devices).
  - Not `prefers-reduced-data`/`saveData`.
  - In-app setting: reuse the Last Word idea (Automatic / Full / Lite) as one global LexiCore "Visual effects" switch (needs client decision, see E).
  - Not reduced motion for any auto-playing animation (user-driven drag is allowed).
- **Render loop.** `frameloop="demand"`; animate by calling `invalidate()` for the celebrate window, then stop. DPR `[1, 1.5]` cap (Last Word uses up to 1.75, `SemanticChamber.tsx:217`; cheaper phones should be 1). `antialias` off on low tier, `powerPreference:'low-power'`.
- **Lifecycle.** Pause on `document.hidden` and on Capacitor `appStateChange`; dispose geometry/materials/textures and call `gl.dispose()` + `WEBGL_lose_context` on unmount; handle `webglcontextlost` by swapping back to the poster (same as `SemanticChamber.tsx:222`).
- **Timing.** `moment="celebrate"`: animation total <=900ms (`MOTION-TOKENS.md`), then the scene holds the last pose and renders nothing further. `moment="hero"`: idle is a static pose; motion only on touch.
- **One at a time.** Queue with the existing S6 to S8 to S9 queue (`SPECS.md` checks).
- **Telemetry.** Log tier decision, ready time, and context-lost count to the existing event pipeline so the client can see how many devices actually take the 3D path.

### Asset pipeline

- Model in Blender; export GLB; run `gltf-transform` (dedupe, prune, quantize, **meshopt or Draco**, **KTX2/Basis** for textures). Needs decoders enabled; today `useGLTF(url, false, false)` disables them (`SemanticChamber.tsx:50`), so the first runtime model beyond Last Word's means wiring a self-hosted decoder (do not use CDN: offline and Bangladesh network).
- Budgets per model: <=1 MB over the wire, <=20k triangles (badge: <=5k), <=1 material, textures <=512 px KTX2, baked lighting where possible.
- Render stills from the same .blend (consistent camera and lights) so Pre poster, Pre stills and Run scene match exactly.
- Output: AVIF (primary) + WebP (fallback), 2 sizes; sprite sheets only for unlock turns (<=16 frames, <=120 KB).
- Who makes the models: needs a 3D artist or an agreed template workflow. Cannot be produced by this repo's tooling alone (no Blender in the environment; see `BLOCKED-TOOLS.md` for what else is blocked).

### Perf budget for cheap Android (proposed targets)

| Budget | Target |
|---|---|
| Runtime 3D JS (new, lazy) | <=250 KB gz total, shared; 0 KB on Home/Study/Review |
| Model + textures per scene | <=1 MB transferred; <=5k tris badge, <=20k tris hero |
| Draw calls | <=15 per frame |
| GPU memory | <=30 MB for a scene (est.) |
| Concurrent WebGL contexts | 1 |
| Time to first interactive 3D frame | <=1.5 s after trigger, and the poster is on screen at 0 ms |
| Frame time at 4x CPU throttle | p95 <=20 ms during the 900 ms window, 0 frames >33 ms |
| Idle cost after settle | 0 frames rendered (demand) |
| Memory after unmount | returns to baseline (no leaked textures/contexts) |
| Poster stills | <=40 KB each (AVIF), <=100 KB hero |

If a scene fails any target on the real-device recording, ship the poster only.

---

## D) Proposed contact-sheet plan

Follows the kit's process: plan (this doc), approve, contact sheet at `design-lab/lexicore/3D/index.html`, client picks by ID, then build. One stage per session and PR.

### Proposed steps (one skill per step, per the kit rule)

| Step | Skill | Input | Output | Done when |
|---|---|---|---|---|
| 1 | design-motion-principles (audit) | this doc, `SPECS.md` | which moments really need 3D vs the specced 2D | each tile below marked keep or cut |
| 2 | animation-performance | `PERF.md`, Last Word safeguards | measured baseline of Last Word on 4x throttle | frame-time table in `3D/PERF.md` |
| 3 | micro-interaction-spec | chosen tiles | specs 3D-1..3D-n with RM + frozen frame | each spec has both |
| 4 | contact sheet (lab) | all above | `3D/index.html` + screenshots | frame strips + still posters shown |

### Tiles (IDs the client can quote)

| ID | Tile | Shows | Star |
|---|---|---|---|
| 3D-1a | Badge medallion, pre-rendered still + CSS rise/sheen | the unlock beat as a frame strip (0/60/300/420/900 ms) | recommended |
| 3D-1b | Badge medallion, runtime tilt (lab-only Three.js) | same, with drag | compare only |
| 3D-1c | Profile shelf, 6 medallion stills, locked vs earned | static grid | recommended |
| 3D-2 | LexiWrap hero: poster vs runtime object | poster + drag state | recommended |
| 3D-3 | Onboarding hero stills (2 art directions) | 390px frame | recommended |
| 3D-4 | Quiz-complete seal (gated by score) | frame strip | recommended |
| 3D-5 | Ember stages 3/7/30/100 | still row | optional |
| 3D-6 | Word Hunt open dossier pair | before/after | optional |
| 3D-7 | Podium still | static | optional |

Each tile shows its reduced-motion twin beside it and a frozen frame 0. Mockups in the lab can use quick Blender/Three.js placeholder renders (lab is plain HTML, never shipped, so loading Three.js there is fine). Use B0 neutrals and gold; no crimson on objects.

### Prototype first, and how to measure

Prototype order: **3D-1 (a, then b)**, **3D-3**, **3D-2**.

Measurement protocol:
1. Chromium via Playwright, 390x844 at 2x DPR, **CDP 4x CPU throttle** (same as `PERF.md`), 2.6 s window, sample rAF intervals: p50/p95/max and count of frames >20 ms. Pass: p95 <=20 ms, 0 frames >33 ms.
2. Record JS: build the lab scene with the real app bundler config and report gz size of the new chunk (replace this doc's estimates with numbers).
3. GPU/memory: Chrome task manager GPU memory and `renderer.info` (draw calls, triangles, textures, geometries) after unmount; confirm they return to baseline.
4. **Real low-end Android recording** inside the Capacitor WebView (already logged as pending in `PERF.md` and `BLOCKED-TOOLS.md`): screen-record the unlock 10 times, one run with Battery Saver on, one with 3 background apps. Count dropped frames and time to first 3D frame. Compare Pre vs Run on the same phone.
5. Cold-start check: the unlock fired right after a quiz submit (worst main-thread contention, `PERF.md` build risk 3).

---

## E) Open questions for the client

1. **Carve-out.** The kit says no Three.js for LexiCore. Is the exception "celebrate and hero moments only, lazy, with static fallback" acceptable? Last Word already uses it, so is Last Word meant to be the only 3D forever?
2. **Pre-rendered or runtime?** Is a rendered 3D look (still images with a 2D rise and sheen) good enough for badges and trophies, or does the client want objects the user can turn with a finger?
3. **Who makes the models?** Is there a 3D artist, or do we brief one? Without Blender models, only the Pre route via an artist or purchased/licensed assets is possible. Any licence needs checking (`THIRD-PARTY.md`).
4. **Which moments?** Rank: badge unlock, shelf, quiz complete, LexiWrap, onboarding, ember, Word Hunt win. Cut any. Is the podium worth a render?
5. **LexiWrap.** It exists (`components/vocab/wrap/LexiWrap.tsx`). When does it run (year end / exam end), and is a share image wanted?
6. **Audience devices.** What are the common phones (RAM, Android version)? Any analytics on `deviceMemory`/GPU would let us pick tier thresholds with data rather than guesses.
7. **Global "Visual effects" setting.** Add one Auto/Full/Lite switch for all of LexiCore (extending Last Word's), or keep per-game?
8. **Last Word.** May we plan fixes to its Auto tier, idle loop, and second context (Section A gaps), or leave the shipped game alone?
9. **Old assets.** 114 SVGs still use `#E63946`. Treat the 3D renders as the chance to retire the red badge art entirely, or only recolour?
10. **Download weight.** Is a ~1 MB one-time download for a hero scene acceptable on mobile data, or must every 3D surface be under 100 KB?
