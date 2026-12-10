# LexiCore visual QA and break-ui (stage D)

Status: partial. Run live on a lab DB copy (never the real DB), signed in as the lab learner, dark theme, widths 320/360/390/430/1440, 10 routes plus 4 sheets (Learn filter, Practice picks/build/exam). Light theme, Play game screens and the quiz flows were not exercised.

Worst-case data (lab DB only): 60-char name with Bangla and a hyphenated word, streak 1234, points 9,876,543, weekly 1,234,567, 0 badges, a 110-char theme name with Bangla. "0 due words" was not set up (the lab learner had 12 due), so that empty state is unverified.

Method: Playwright geometry probe (off-screen, clipped text, targets under 43px) plus the key screenshots opened and inspected. No horizontal page scroll at any width on any route.

## Findings (ranked)

| # | Sev | Where | Defect | Fix |
|---|---|---|---|---|
| 1 | Major | Learn > Path, current theme row (`study/StudyScreen.tsx`, theme node) | A long theme name widened the grid column past the card, so the "Continue" button was cut off at 320-390px. | Grid column `minmax(0,1fr)`, name clamped to 3 lines with break-word, button wraps under the text when narrow. |
| 2 | Major | Leaderboard podium (`leaderboard/LeaderboardScreen.tsx`) | 7-digit points clipped to ",234,567 pt" at 320; long hyphenated name hard-cut ("Muhami") with no ellipsis. | Compact format from 1M ("1.2M"); name `overflow-wrap:anywhere` so the 2-line clamp ellipsizes. |
| 3 | Moderate | Home header (`home/HomeScreen.tsx`) | At 320-390 the streak/points chip left the name about 70px: "Mu...". | Header wraps, chip drops under the name; name is a 2-line clamp, not nowrap ellipsis. |
| 4 | Moderate | Practice > Today's picks sheet (`components/vocab/BriefingCards.tsx`) | Title and subtitle were single-line ellipsis, hiding "14 words/day on pace" at 320-390. | 2-line clamp. |
| 5 | Minor | Leaderboard ranks 4+ | Long names truncate with ellipsis. Intended; no change. | none |
| 6 | Minor | Me | 0 badges still shows the locked shelf ("0 of 23"); streak and points scale correctly at 320. | none |

Tap targets: no sub-44px interactive elements flagged on any route/width.

## Evidence
Before/after full-page 320px captures are in `shots/`: home, leaderboard, study, Today's picks sheet, plus the Me page before. "Before" shows the branch base commit. They are plain captures, not drawn-on annotations.

## Not verified / proposed
- Light theme, 0 due words, Play game screens, quiz flows. Help, settings and progress passed the geometry probe only.
- In full-page captures the fixed bottom nav overlays list rows (Me at 320). This is a capture artefact, not a layout defect.
