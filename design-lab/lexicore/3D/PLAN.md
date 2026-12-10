# Stage 3D: plan

**Client direction (2026-12-09):** "Use 3D extensively, but high quality, great assets." This answers open question 1 in `3D-OPPORTUNITIES.md`: 3D is allowed well beyond Last Word. Quality comes before quantity, and every asset is designed one by one (asset direction, 2026-12-09).

**Status: waiting for client approval. No step runs until the client approves.**

## How the assets get made (checked on 2026-12-09)

- There is no Blender in this cloud container. Three.js is already installed, and headless Chromium renders physically based materials (metal, clear-coat, enamel), studio lighting and reflections correctly.
- Proof: `shots/probe-medallion.png`, a rough 10-minute test object, not a design.
- **Pipeline:** each object is modelled in code (Three.js: lathe, extrude, bevelled text, procedural textures), lit in a studio scene, then **rendered offline to WebP/AVIF** at 1×, 2× and 3×, plus short sprite strips where something needs to move.
- **What ships:**
  - Most assets ship as **images: zero 3D code on the phone**, and they stay fast on cheap Android.
  - Runtime 3D (an object you can turn with a finger) only in 2–3 moments, inside one shared lazy `<Lexi3D>` wrapper. It has a still-image fallback and a device check (memory, GPU, Reduce Motion, battery saver).
- **What code-made 3D does well:** coins, medallions, seals, gems, embers, books, keys, podiums, abstract hero objects.
- **What it does badly:** people, animals, organic sculpture. Those would need Blender or an artist on the Windows machine. They are logged in `BLOCKED-TOOLS.md` and not planned here.

## Steps (one skill per step)

| Step | Skill | Input | Output | Done when |
|---|---|---|---|---|
| 1 | (pipeline, no skill) | Three.js, Playwright | `3D/kit/`: studio scene, a shared material library, and a render script producing WebP/AVIF at 1/2/3× plus sprite strips, with a size report | One object renders at all three sizes, and the 3× file is under 60 KB |
| 2 | `color-system` | B0 tokens (warm ink, ivory, gold; crimson only for play) | `3D/MATERIALS.md`: material palette mapped onto the lx tokens | Every material maps to a token, and nothing reads as candy or casino |
| 3 | Contact sheet, round 1: **art direction** | Steps 1–2 | `3D/index.html` + screenshots: **3D-AD1 Brass & ink**, **3D-AD2 Porcelain & gold leaf**, **3D-AD3 Obsidian & ember**, each shown on the same 3 objects (badge, seal, hero) | **STOP for the client's pick**, so we don't make 60 assets in the wrong style |
| 4 | `design-motion-principles` (audit) | The picked direction + `C/SPECS.md` | `3D/MOMENTS.md`: every moment marked keep or cut, still or moving or turnable | Each moment has one job, and nothing fires on every tap |
| 5 | `animation-performance` | Last Word + a runtime `<Lexi3D>` test | `3D/PERF.md`: frame times at 4× CPU throttle, JS size, GPU memory after closing | p95 ≤ 20 ms, 0 frames over 33 ms, memory back to baseline |
| 6 | `micro-interaction-spec` | Kept moments | `3D/SPECS.md`: trigger, frames, Reduce Motion version and frozen frame for each | Every spec has a Reduce Motion version and a still frame |
| 7 | (production, asset by asset) | All of the above | Every family below, each asset reviewed at real phone size | Each asset gets its own check, plus a still shown at 390px |
| 8 | Contact sheet, round 2: **assets** | Step 7 | `3D/index.html` (round 2) + frame strips | **STOP for picks**, then build and PR |

## Asset families (tile IDs)

| ID | Family | How it ships | Count | Star |
|---|---|---|---|---|
| 3D-1 | **Badge medallions**: all 27 badges, in tiers (bronze, silver, gold; obsidian for the 4 hidden "ultimate" badges); locked versions; profile shelf | Stills + a short sheen sprite; **turnable** on unlock | 27 × 2 states | ⭐ |
| 3D-2 | **LexiWrap hero**: a year-in-review object | **Turnable** + still poster | 1 | ⭐ |
| 3D-3 | **Onboarding hero** (welcome flow) | Still + gentle parallax | 1–2 | ⭐ |
| 3D-4 | **Quiz-complete seal** (only for high scores) | Sprite strip | 1 (3 grades) | ⭐ |
| 3D-5 | **Streak ember**: grows at 3, 7, 30 and 100 days | Stills | 4 | ⭐ |
| 3D-6 | **Word Hunt win object** (an opened dossier or key) | Still + sprite | 1 | ⭐ |
| 3D-7 | **Leaderboard podium + Hall of Fame plaque** | Stills | 2 | optional |
| 3D-10 | **3D icon set**: replaces the 114 icons still in the old red (games, home, quiz, profile, help, leaderboard and more) with small rendered icons in one style | Stills, 48–96 px | about 60 unique (merges stage B step 7) | ⭐ ask |
| 3D-11 | **Game covers**: Word Hunt, Word Charge, Last Word cards in the games hub | Stills | 3 | ⭐ |
| 3D-12 | **Empty and error states**: no reviews due, offline, all caught up | Stills | 4–6 | optional |
| 3D-9 | **Last Word upkeep**: device-memory tiers, stop rendering when idle | Code fixes | — | after approval |
| 3D-8 | Word Charge combo burst | — | — | ✗ still rejected: fires too often, and the 2D burst already works |

**Runtime 3D only in:** 3D-1 badge unlock, 3D-2 LexiWrap, and (if it earns it) 3D-6. Everything else is images.

## Decisions for the client
1. **Approve this plan.**
2. **3D-10: should the 3D icon set replace stage B step 7 (redrawing the 114 red icons in 2D)?** Recommended: yes, so the whole app has one style.
3. Run 3D before or alongside stage B? Recommended: alongside. Its round 1 (art direction) shapes the look of stage B's screens too.

## Limits
- At most 2 contact-sheet rounds (art direction, then assets).
- No production code before picks.
- Files are budgeted per asset: 3× still ≤ 60 KB, sprite strip ≤ 150 KB.
- The runtime `<Lexi3D>` chunk loads only when it's used and never on first paint.
