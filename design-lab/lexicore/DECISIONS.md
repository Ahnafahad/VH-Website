# LexiCore design decisions

## B0 · Colour tokens (2026-12-09)
- Plan approved, with: the wider scope (demote non-CTA red in components), hard-coded red swapped for tokens, mastery colours quietened, neutral focus rings.
- Contact sheet: `B0/index.html`, offering Colour B0-1, B0-2 ⭐, B0-3, B0-4 (plus Now and B0-2 light). Round 1 picks: none yet. The client asked for more colour options grounded in theory.
- Round 2 (`B0/r2.html`): Neutrals N1–N5, Accents A1–A6, Feedback F1–F4, plus a placement direction from round 1 (B0-1…B0-4). **Picks: pending.**
- Round 3 (client request, over the kit's limit): button colour systems Btn-1…Btn-4 (`B0/r3.html`). **Picks: pending.**
- Client note: "Start review shouldn't be intimidating red." Added Btn-5 (ivory study CTA, crimson only for play). Now recommended.
- **Picked (2026-12-09): Btn-5.** The rest was not named, so the recommended set applies: N1 Warm ink + A1 Crimson + F1 Muted earth + B0-2 placement, and amber low-time timers. Built on `claude/lexicore-B0`.
- Rejected: B0-1, B0-3, B0-4, N2–N5, A2–A6, F2–F4, Btn-1–Btn-4.

## C, step 3 (2026-12-09)
- Client: animate most things (press, answers, points, combos, streaks, badges, achievements, quiz complete), in one direction: premium, sleek, noticeable, not overwhelming.
- Chosen direction "rise and settle", with tiers press < answer < points < streak/combo < celebrate (≤900ms). Loops are still cut.
- Combos exist only in Word Charge (every 5 in a row). A quiz "in a row" chip will be a separate tile for approval (new UI, no scoring change).

## C picks (2026-12-09)
- Client picked **C1b** (physical press), **C4b** (digit roll, over my C4a), **C11a** (full badge), and "Yes", read as yes to **Game C2** (quiz in-a-row chip).
- Everything else built as starred: C2, C3, C5–C10, C12 (applied to existing toast-like surfaces; there is no small-win trigger to hang new ones on), Game C1, Game C3.
- §9 cut list and PERF.md build risks applied in the same build.

## Client direction (2026-12-09): assets
- "Ensure each asset is designed with attention and care." Every illustration, badge, 3D render or icon made or recoloured in later stages is designed individually (not batch-recoloured blindly), reviewed at real size on a phone, and shown on a contact sheet before it ships.

## 3D direction (2026-12-09)
- Client: "Use 3D extensively, but high quality, great assets." This lifts the kit's Three.js limit for LexiCore, under these conditions: assets ship as pre-rendered images by default; runtime 3D only in 2–3 moments, behind a lazy wrapper with a still fallback and a device check; every asset is designed individually.
- Plan: `3D/PLAN.md` (waiting for approval).

## 3D round 1 (2026-12-09, auto-picked, client away)
- Sheet: `3D/index.html` shows 3D-AD1 Brass & ink, 3D-AD2 Porcelain & gold leaf, 3D-AD3 Obsidian & ember on the same medallion, seal and book, at 390px phone scale on the dark base, plus a light-theme check.
- **Auto-picked, client away: 3D-AD1 Brass & ink.** Reason: at 48-96px on the dark UI it has the best contrast (bright rim and relief against an ink field), it matches the scholarly, warm brand in `PRODUCT.md`, and it needs no glow or white to read. AD2's white discs glare on the dark base; AD3's black bodies disappear at small sizes. AD3's obsidian is kept for the 4 ultimate badges only.
- Rejected for the set: 3D-AD2, 3D-AD3 (except obsidian ultimates). Fixes applied before the sheet: book turned to show the gilt fore-edge and framed larger, bookmark is a short tab, seal ribbons are cloth, medallion numeral bigger, every render auto-framed.
- Tiers: bronze (short-term), silver (mid), gold (long), obsidian (4 ultimate). Locked = matte graphite.

## B contact sheet (2026-12-09, auto-picked, client away)
- Sheet: `B/index.html` (shots `B/shots/sheet-*.png`). Audit `B/AUDIT.md`, type scale `B/TYPE.md`. Step 7 (red icons) skipped: done by 3D-10.
- **Auto-picked, client away:** Screen B2 (Home level 2), B4 (Study), B5 (Practice), B6 (Profile), B7 (Leaderboard), B8 (Review); Home B-H1 (action first); Nav B-N1 (five tabs, solid, 11px labels); Type B-T1 (8 tokens, 11px floor); Empty B-E1 (render + one line); Asset B-A1 (locked twins via CSS, already built and checked on a 27-badge montage).
- Reasons: each recommended tile removes things and leaves one primary action (or none on read-only screens). B3 (Home max cut) drops the streak, the retention hook. N2 and N3 move or hide navigation (breaks Games path, fails labelled-target rule). T2 flattens hierarchy; T3 keeps 8 sizes under 11px. E2/E3 drop the 3D asset or add a second path. A2 gives the same look at the cost of 27 re-renders.
- Rejected: B1, B3, Home B-H2, B-H3, N2, N3, T2, T3, E2, E3, A2.
- Help screen: kept at §1 level (tour row demoted, eyebrow cut); Help link moves to Profile > Settings.

## Declutter, upgrades and Word Hunt (2026-12-10, auto-picked, client away)
- **Declutter picks (auto-picked):** Play hub: only today's Word Hunt keeps a crimson Play pill; the other games are quiet chevron rows. Learn path: collapsed units are flat rows, only the open unit keeps a surface. Leaderboard: flat hairline rows with the podium cards removed, only your row highlighted, tab icons dropped. Settings: no icon tiles on toggles. Me: Sign out demoted to a text row. Reason: each removes repeated boxes or competing actions (`D/CRITIQUE.md` items 1 to 4, 8). Rejected: leaving the identical card templates.
- **Upgrades closed (auto-picked):** paid access ended 5 Dec 2026, so the free-limit sheet and `/lexicore/upgrade` show a closed state with no payment form or Upgrade button. Pricing and claim logic untouched. Stays until Q8 is decided.
- **Word Hunt swaps (auto-picked):** Servile to Sycophant, Fastidious to Painstaking, Flout to Unconscionable in the 89 rounds (PR #7). Reason: the three originals were already answers in rounds-a, so they would have repeated. Needs a human skim and a seed before 2 Jan 2027.
