# 3D moments: keep or cut

Skill step: design-motion-principles (audit). Input: the picked direction (3D-AD1) and `C/SPECS.md` (rise and settle, one celebration at a time, 900 ms cap, transform and opacity only). Rule for this file: **each moment has one job and nothing fires on every tap.** All assets are pre-rendered images. Runtime Three.js is not built in this stage.

| ID | Moment | Verdict | Form | Trigger and frequency | Job | Frozen frame / Reduce Motion |
|---|---|---|---|---|---|---|
| 3D-1a | Badge unlock (`BadgeCelebration`) | **Keep** | Still medallion + existing rise, settle and one sheen (C11a). A turnable runtime object is deferred. | On new badge, a few per user per month | Make the rare win feel earned | Still medallion at rest; Reduce Motion = 120 ms fade, no sheen, no burst |
| 3D-1b | Badge shelf (profile, earned) | **Keep** | Still | On profile open, no motion | Show what you own | The still itself |
| 3D-1c | Badge shelf (locked) | **Keep** | Matte still twin | Same | Show what is next, quietly | The still itself |
| 3D-2 | LexiWrap hero (turnable) | **Defer** | Needs runtime `<Lexi3D>` | Once a year | Shareable wow | Not built here. Poster would be a still of the book |
| 3D-3 | Onboarding hero (book) | **Keep** | Still, no parallax | Once per user, welcome flow | Set the tone: scholarly, warm | Still. No motion in either mode |
| 3D-4 | Quiz-complete seal | **Keep, high scores only** | Still seal in 3 grades | 80%+ solid (bronze), 90%+ strong (silver), 100% perfect (gold); never below 80% | Reward without noise | Still; Reduce Motion = 120 ms fade |
| 3D-5 | Streak ember (3, 7, 30, 100) | **Keep, at milestones only** | Still. Home keeps its small 2D ember for the daily state. | Shown when the milestone is reached and on the streak detail card, not on every home load | Show the streak growing | Still; no flicker loop (loops are cut project-wide) |
| 3D-6 | Word Hunt win key | **Keep** | Still, with the existing reveal rise | On a Word Hunt win | Mark the solve | Still; Reduce Motion = fade |
| 3D-7a | Leaderboard podium | **Keep** | Still, shown above the top 3 on the weekly tab | On leaderboard open | Give the top 3 a place | Still |
| 3D-7b | Hall of Fame plaque | **Keep** | Still, hall tab header | Tab open | Mark the all-time list | Still |
| 3D-8 | Word Charge combo burst | **Cut** (unchanged) | n/a | Fires too often; the 2D burst already works | | |
| 3D-9 | Last Word upkeep | **Defer** | Code fixes, after approval | n/a | | |
| 3D-10 | Icon set | **Keep** | Stills 48-96 px; no motion beyond existing press states | Everywhere an old red icon was | One style across the app | Stills |
| 3D-11 | Game covers | **Keep** | Still on the games hub cards | Hub open | Make each game recognisable at a glance | Stills |
| 3D-12 | Empty and error states | **Keep** | Stills | When the state occurs | Calm, not alarming | Stills |
| extra | Tilt on touch, idle spin, floating loops | **Cut** | n/a | Loops are cut project-wide; touch tilt needs runtime 3D | | |

Cut reasons are the stage C reasons: loops burn battery and carry no meaning, and anything that can fire on every tap trains users to ignore it.
