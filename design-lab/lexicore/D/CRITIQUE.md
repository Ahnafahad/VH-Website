# LexiCore D critique (B2 merged screens, 390px, dark + light)

Method: audit-ai-design-slop, unslop-anything (review), critique-visual-hierarchy, critique-affordance, impeccable (critique/distill), read against the client brief (calm, premium, minimal, native, Duolingo-style sections, never overwhelming) and B0 colour roles. Based on `B2/merged/*.png` plus the code. Verdict: the IA is now right (one action per screen). What remains is card-in-card boxiness, repeated identical rows, and a few redundant labels.

## High
1. **Play hub: three identical cards, three identical crimson "Play" pills** (`games/GamesHubScreen.tsx`). Reads as a repeated template and makes crimson the loudest thing in the app. Fix (proposed): make the whole card the tap target, keep one crimson pill only on the card with a live state (today's Word Hunt), render the others as a quiet chevron row. Also unify the three 3D covers' scale and perspective (Word Hunt is small and tilted, Word Charge is a flat coin).
2. **Learn > Path: every unit is a bordered card, and the current node has two CTAs** (the ivory play dot and the "Continue" button) (`study/StudyScreen.tsx`). Fix (proposed): collapsed units become flat rows with a hairline divider (like Home's rows), only the open unit keeps a surface; make the node a plain marker so "Continue" is the one action.
3. **Leaderboard: card per rank row (6+ bordered boxes) plus a podium of 3 more cards** (`leaderboard/LeaderboardScreen.tsx`). The most dashboard-like screen left. Fix (proposed): flat rows with hairlines, highlight only the "you" row. Tab labels are crowded ("Hall of Fame" touches the edge, each tab carries a tiny icon): drop the icons.

## Medium
4. **Settings: every row has an icon tile** (`profile/settings/SettingsScreen.tsx`, `profile/me-ui.tsx`). Icon-per-row is a generated-UI tell and adds noise to 8 near-identical rows. Fix (proposed): drop icon tiles on toggles, keep them on navigational rows only.
5. **Practice > Build sheet: unit row has a chevron plus a checkbox split by a divider** (`components/vocab/QuizConfigSheet.tsx`, `practice/PracticeScreen.tsx`). Two targets in one row, the checkbox visually under 44px. The disabled "Start Practice" is a large grey slab with a second explanation line. Fix (proposed): one row = one toggle target, expand via the chevron only; dim the disabled button instead of greying it with sub-copy.
6. **Review segment repeats the count three times** (tab badge "12", hero "12", "words due for review") (`study/ReviewTab.tsx`). Fix (proposed): keep the badge and the numeral, drop the restating line or the badge.
7. **Home: the two rows below the hero have unequal weight** ("12 words to review" has no hint, "Daily Word Hunt" has "Play" before a chevron). "Play" beside a chevron is redundant and implies a button. Fix (proposed): drop the hint, or use a status ("New") only.
8. **Me: Sign out sits in its own full-width card**, same weight as the whole row list (`profile/ProfileScreen.tsx`). Fix (proposed): demote to a borderless text row at the foot.
9. **Me: streak numeral block uses a 3D flame in a different art style from the badge shelf**, so the two compete. Fix (proposed): flat flame glyph, or smaller.

## Low
10. **Home hero has four text layers above the CTA** (eyebrow "Today", "About 5 min", reason sentence, "5 of 14 words today"), with "today" said twice. Fixed: second "today" removed. Proposed: drop the italic reason line when the title already says it.
11. **Home progress bar used gold**, a reward-only colour (B0 role rule). Fixed: now the secondary text token (success green when done is kept).
12. **Leaderboard "RANKING" tracked-uppercase divider** labelled an obvious list. Fixed: removed.
13. **"Cards done" status note on the path** is app jargon; use "In progress" or no note (`study/StudyScreen.tsx:40`). Proposed.
14. **Leaderboard "you" row shows both "· you" text and an avatar icon.** Keep one. Proposed.
15. **Learn header filter icon button has no visible label.** Fine if aria-label exists (not verified); confirm.

## Already right (don't touch)
Home hero + two rows with a calm empty lower half, ivory study CTAs, 4-tab bar with solid active state, Review hero, Quick practice, badge shelf with a clipped last item as scroll cue.

## Applied in this pass
- `src/app/vocab/(shell)/home/HomeScreen.tsx`: "words today" to "words" (10), progress fill gold to secondary text (11).
- `src/app/vocab/(shell)/leaderboard/LeaderboardScreen.tsx`: removed the "Ranking" divider (12).
