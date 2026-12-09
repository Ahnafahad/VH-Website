| Family | Assets | Largest 3x WebP | Mean 3x WebP | Sum 1x+2x+3x WebP | Sum AVIF 3x | Budget | Result |
|---|---|---|---|---|---|---|---|
| badge | 54 | 15.7 KB | 9.7 KB | 1019 KB | 318 KB | 60 KB | pass |
| hero | 1 | 15.9 KB | 15.9 KB | 30 KB | 6 KB | 60 KB | pass |
| seal | 3 | 17.4 KB | 17.0 KB | 94 KB | 36 KB | 60 KB | pass |
| ember | 4 | 24.8 KB | 21.6 KB | 157 KB | 49 KB | 60 KB | pass |
| win | 1 | 22.4 KB | 22.4 KB | 42 KB | 15 KB | 60 KB | pass |
| podium | 2 | 24.6 KB | 23.3 KB | 88 KB | 22 KB | 60 KB | pass |
| cover | 3 | 52.9 KB | 32.5 KB | 173 KB | 69 KB | 60 KB | pass |
| empty | 6 | 30.5 KB | 20.2 KB | 231 KB | 63 KB | 60 KB | pass |
| badges | 15 | 6.5 KB | 5.1 KB | 152 KB | 57 KB | 20 KB | pass |
| core | 1 | 6.1 KB | 6.1 KB | 12 KB | 4 KB | 20 KB | pass |
| flashcards | 5 | 6.2 KB | 5.2 KB | 52 KB | 20 KB | 20 KB | pass |
| games | 27 | 5.8 KB | 5.0 KB | 268 KB | 96 KB | 20 KB | pass |
| help | 7 | 5.7 KB | 5.0 KB | 70 KB | 24 KB | 20 KB | pass |
| home | 6 | 6.2 KB | 5.4 KB | 64 KB | 24 KB | 20 KB | pass |
| leaderboard | 7 | 5.5 KB | 4.9 KB | 69 KB | 24 KB | 20 KB | pass |
| practice | 3 | 4.8 KB | 4.1 KB | 25 KB | 9 KB | 20 KB | pass |
| profile | 6 | 5.4 KB | 4.7 KB | 57 KB | 20 KB | 20 KB | pass |
| quiz | 9 | 6.2 KB | 5.2 KB | 93 KB | 34 KB | 20 KB | pass |
| review | 4 | 5.6 KB | 5.3 KB | 42 KB | 14 KB | 20 KB | pass |
| states | 1 | 4.4 KB | 4.4 KB | 9 KB | 3 KB | 20 KB | pass |
| study | 2 | 5.6 KB | 4.7 KB | 19 KB | 7 KB | 20 KB | pass |
| **All** | 167 | | | **2764 KB** | **913 KB** | | |

## Reading the numbers
- **Nothing is over budget.** Largest 3x still is a game cover (52.9 KB, the glowing Word Charge coin), under 60 KB. Largest icon is 6.5 KB against 20 KB.
- A phone downloads **one** density, not all three. At 2x (most phones) a badge is about 7 KB, so the full 27-badge shelf (unlocked, 2x) is roughly 190 KB, fetched lazily as the profile section scrolls in. Locked twins cost the same again only if the user has locked badges.
- AVIF 3x is about 33% of the WebP total in the table above (913 KB vs 2764 KB for all densities), so browsers with AVIF get lighter files; the `<picture>` falls back to WebP.
- Masters (1024 px PNG) are not committed: most are over the 400 KB limit and they regenerate from `3D/kit/manifests/*.cjs`.
- Total added to `public/`: 668 files, about 3.6 MB on disk, of which a user will fetch only the few they see.
- Not run: Lighthouse, real-device decode timing. Decoding a 3x WebP of this size is cheap on a mid-range Android; to be confirmed in the phone test on the Vercel preview.
