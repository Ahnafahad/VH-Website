# LexiCore red audit (B0)

Read-only classification of every occurrence of `lx-accent-red` (176) and `#E63946` / `230, 57, 70` (183) under `src`. Red allowed only for (a) the single primary CTA fill, (b) errors / wrong answers / destructive. Everything else is demoted to an existing neutral token, or removed if it is a decorative glow/gradient/shadow.

## Summary

| Label | Count |
|---|---|
| KEEP-CTA | 28 |
| KEEP-ERROR | 58 |
| DEMOTE -> `--color-lx-text-primary` | 90 |
| DEMOTE -> `--color-lx-text-secondary` | 33 |
| DEMOTE -> `--color-lx-text-muted` | 3 |
| DEMOTE -> `--color-lx-border` | 23 |
| DEMOTE -> `--color-lx-elevated` | 44 |
| DEMOTE subtotal (tokens) | 193 |
| REMOVE (decorative glow/gradient/shadow) | 75 |
| EXCLUDE | 5 |
| **TOTAL** | **359** |

HARDCODED (hex / rgb / rgba literals, must become a var): **183** of 359. Token-form (`lx-accent-red`): 176.

Notes: `--color-lx-elevated` and `--color-lx-surface` are treated as one bucket ("plain surface"; elevated used throughout). EXCLUDE = 4 token definitions in globals.css (31 x2, 42, 269; these define the CTA/danger red and stay) + 1 vitest fixture. Alias rows (`C.red`, `LX.red`, `--lw-accent`) are one occurrence each; their row notes the downstream uses that differ. `grep -c` counts lines, so per-file checks below use occurrence counts (`grep -o | wc -l`).

Alpha tints are recorded in the element column as `(alpha N%)`. Row columns: `line | snippet | element | label | target | hardcoded`.

## Per-file

### `src/app/app/page.tsx` (1)

| line | snippet | element | label | target | HC |
|---|---|---|---|---|---|
| 96 | `background: '#E63946',` | Android APK download button bg (only action on /app page; LexiCore branded) | KEEP-CTA | - | yes |

### `src/app/globals.css` (25)

| line | snippet | element | label | target | HC |
|---|---|---|---|---|---|
| 31 | `--color-lx-accent-red:        #E63946;` | --color-lx-accent-red name (dark theme); definition stays as CTA red | EXCLUDE | token definition | no |
| 31 | `or-lx-accent-red:        #E63946;` | --color-lx-accent-red: #E63946 value (hex) | EXCLUDE | token definition | yes |
| 42 | `or-lx-danger:            #E63946;` | --color-lx-danger: #E63946 (dark theme value; stays) | EXCLUDE | token definition | yes |
| 101 | `--form-focus:         #E63946;` | --form-focus (focus colour, hex) | DEMOTE | --color-lx-text-primary | yes |
| 102 | `form-focus-ring:    rgba(230, 57, 70, 0.28);` | --form-focus-ring halo (alpha 28%) | DEMOTE | --color-lx-text-primary | yes |
| 269 | `--color-lx-accent-red:        #D62B38;` | --color-lx-accent-red name in light-theme block (#D62B38) | EXCLUDE | token definition | no |
| 313 | `e: 2px solid var(--color-lx-accent-red);` | .lx-root focus-visible outline | DEMOTE | --color-lx-text-primary | no |
| 334 | `ox-shadow: 0 0 16px rgba(230, 57, 70, 0.4); }` | .lx-glow-red box-shadow (alpha 40%); used by StepWelcome CTA | DEMOTE | remove | yes |
| 1224 | `background: var(--color-lx-accent-red); }` | .lx-onboarding-progress active segment | DEMOTE | --color-lx-text-primary | no |
| 1228 | `n: 0; color: var(--color-lx-accent-red); font: 600 calc(.78r` | .lx-onboarding-heading eyebrow p | DEMOTE | --color-lx-text-secondary | no |
| 1233 | `mix(in srgb, var(--color-lx-accent-red) 58%, var(--color-lx-` | .lx-goal-option/.lx-recall-option hover border (58% mix) | DEMOTE | --color-lx-border | no |
| 1234 | `mix(in srgb, var(--color-lx-accent-red) 45%, transparent); o` | option/primary focus-visible outline (45% mix) | DEMOTE | --color-lx-text-primary | no |
| 1238 | `5rem; color: var(--color-lx-accent-red); background: color-m` | .lx-goal-icon glyph colour + 10% bg tint -> --color-lx-elevated | DEMOTE | --color-lx-text-secondary | no |
| 1238 | `mix(in srgb, var(--color-lx-accent-red) 10%, transparent); }` | .lx-goal-icon glyph colour + 10% bg tint -> --color-lx-elevated | DEMOTE | --color-lx-text-secondary | no |
| 1241 | `all { color: var(--color-lx-accent-red); font: 600 calc(.75r` | .lx-starter-card small | DEMOTE | --color-lx-text-secondary | no |
| 1246 | `background: var(--color-lx-accent-red); color: white; font:` | .lx-onboarding-primary bg (also .lx-onboarding-error button) | KEEP-CTA | - | no |
| 1252 | `order-color: var(--color-lx-accent-red); }` | .lx-recall-option.is-wrong border | KEEP-ERROR | - | no |
| 1255 | `r: 1px solid var(--color-lx-accent-red); border-radius: .75r` | .lx-onboarding-submit-error border | KEEP-ERROR | - | no |
| 1269 | `mix(in srgb, var(--color-lx-accent-red) 34%, var(--color-lx-` | .lx-next-action border (34% mix) | DEMOTE | --color-lx-border | no |
| 1271 | `ild { color: var(--color-lx-accent-red); }` | .lx-next-action-topline label | DEMOTE | --color-lx-text-secondary | no |
| 1279 | `background: var(--color-lx-accent-red); color: white; font:` | .lx-next-action > button bg | KEEP-CTA | - | no |
| 1280 | `mix(in srgb, var(--color-lx-accent-red) 45%, transparent); o` | .lx-next-action button focus outline (45% mix) | DEMOTE | --color-lx-text-primary | no |
| 1294 | `e: 2px solid var(--color-lx-accent-red); outline-offset: 2px` | .lx-root textarea/select focus outline | DEMOTE | --color-lx-text-primary | no |
| 1344 | `background: var(--color-lx-accent-red); border: 1px solid c` | .lx-action-primary bg + border mix (70%) | KEEP-CTA | - | no |
| 1344 | `mix(in srgb, var(--color-lx-accent-red) 70%, #fff); }` | .lx-action-primary bg + border mix (70%) | KEEP-CTA | - | no |

### `src/app/lexicore/WelcomeFlow.tsx` (8)

| line | snippet | element | label | target | HC |
|---|---|---|---|---|---|
| 512 | `(circle at 22% 50%, rgba(230,57,70,0.38) 0%, rgba(230,57,70,` | radial glow behind BAD card (alpha 38%) | DEMOTE | remove | yes |
| 512 | `230,57,70,0.38) 0%, rgba(230,57,70,0.10) 40%, transparent 68` | radial glow behind BAD card (alpha 10%) | DEMOTE | remove | yes |
| 516 | `m'), color: 'var(--color-lx-accent-red)', letterSpacing: '0.` | "BAD" overlay label text on swipe card | DEMOTE | --color-lx-text-secondary | no |
| 535 | `6,204,113,0.12)' : 'rgba(230,57,70,0.12)',` | Bad ChoiceButton bg tint (alpha 12%) | DEMOTE | --color-lx-elevated | yes |
| 536 | `6,204,113,0.35)' : 'rgba(230,57,70,0.35)'}',` | Bad ChoiceButton border (alpha 35%) | DEMOTE | --color-lx-border | yes |
| 537 | `success)' : 'var(--color-lx-accent-red)',` | Bad ChoiceButton label text | DEMOTE | --color-lx-text-primary | no |
| 538 | `,0.1)' : '0 0 0 3px rgba(230,57,70,0.1)',` | Bad ChoiceButton box-shadow ring (alpha 10%) | DEMOTE | remove | yes |
| 631 | `{tone === 'flag' ? 'rgba(230,57,70,0.35)' : 'var(--color-lx-` | ReadMetric 'flag' card border (alpha 35%) | DEMOTE | --color-lx-border | yes |

### `src/app/lexicore/upgrade/UpgradeClient.tsx` (1)

| line | snippet | element | label | target | HC |
|---|---|---|---|---|---|
| 19 | `der)', red: 'var(--color-lx-accent-red)', gold: 'var(--color` | C.red alias: used for btnStyle CTA bg (l37) and error text (176,192,222,224) | KEEP-CTA | - | no |

### `src/app/vocab/(shell)/games/GamesHubScreen.tsx` (10)

| line | snippet | element | label | target | HC |
|---|---|---|---|---|---|
| 81 | `'var(--color-lx-accent-red)';` | badgeColor for 'not started' status badge | DEMOTE | --color-lx-text-secondary | no |
| 105 | `,255,255,0.05) 45%, rgba(230,57,70,0.05) 55%, transparent 10` | card sheen sweep gradient (alpha 5%) | DEMOTE | remove | yes |
| 113 | `l-gradient(ellipse, rgba(230,57,70,0.10) 0%, transparent 60%` | card corner radial glow (alpha 10%) | DEMOTE | remove | yes |
| 129 | `background: 'rgba(230,57,70,0.12)',` | icon chip bg tint (alpha 12%) | DEMOTE | --color-lx-elevated | yes |
| 131 | `color: 'var(--color-lx-accent-red)',` | icon chip glyph colour | DEMOTE | --color-lx-text-secondary | no |
| 189 | `background: 'var(--color-lx-accent-red)', color: '#fff',` | Last Word card play button bg | KEEP-CTA | - | no |
| 298 | `background: 'var(--color-lx-accent-red)', color: '#fff',` | Word Hunt card play button bg | KEEP-CTA | - | no |
| 439 | `background: 'var(--color-lx-accent-red)', color: '#fff',` | Word Charge card play button bg | KEEP-CTA | - | no |
| 603 | `background: 'rgba(230,57,70,0.06)', border: '1px soli` | loadError banner bg tint (alpha 6%) | KEEP-ERROR | - | yes |
| 603 | `border: '1px solid rgba(230,57,70,0.2)',` | loadError banner border (alpha 20%) | KEEP-ERROR | - | yes |

### `src/app/vocab/(shell)/games/word-charge/ChargeIntro.tsx` (1)

| line | snippet | element | label | target | HC |
|---|---|---|---|---|---|
| 326 | `background: 'var(--color-lx-accent-red)',` | Start charge button bg | KEEP-CTA | - | no |

### `src/app/vocab/(shell)/games/word-charge/ChargeResults.tsx` (5)

| line | snippet | element | label | target | HC |
|---|---|---|---|---|---|
| 220 | `background: 'rgba(230,57,70,0.06)', border: '1px soli` | save-failed banner bg tint (alpha 6%) | KEEP-ERROR | - | yes |
| 220 | `border: '1px solid rgba(230,57,70,0.2)',` | save-failed banner border (alpha 20%) | KEEP-ERROR | - | yes |
| 228 | `background: 'var(--color-lx-accent-red)', color: '#fff', bor` | Retry-save button inside error banner (fill red) | KEEP-ERROR | - | no |
| 312 | `,    color: 'var(--color-lx-accent-red)' },` | "Wrong" stat value colour | KEEP-ERROR | - | no |
| 381 | `background: 'var(--color-lx-accent-red)',` | Play-again button bg | KEEP-CTA | - | no |

### `src/app/vocab/(shell)/games/word-charge/ExplainSheet.tsx` (2)

| line | snippet | element | label | target | HC |
|---|---|---|---|---|---|
| 151 | `600, color: 'var(--color-lx-accent-red)', marginBottom: '0.7` | wrong-answer verdict text | KEEP-ERROR | - | no |
| 241 | `background: 'var(--color-lx-accent-red)',` | sheet Continue button bg | KEEP-CTA | - | no |

### `src/app/vocab/(shell)/games/word-charge/WordChargeScreen.tsx` (9)

| line | snippet | element | label | target | HC |
|---|---|---|---|---|---|
| 461 | `background: 'var(--color-lx-accent-red)',` | Pause overlay Resume button bg | KEEP-CTA | - | no |
| 789 | `background: 'rgba(230,57,70,0.06)', border: '1px soli` | load-error banner bg tint (alpha 6%) | KEEP-ERROR | - | yes |
| 789 | `border: '1px solid rgba(230,57,70,0.2)',` | load-error banner border (alpha 20%) | KEEP-ERROR | - | yes |
| 976 | `isLowTime ? 'var(--color-lx-accent-red)' : 'var(--color-lx-a` | timer ring stroke when <=5s low time (urgency; see judgment) | KEEP-ERROR | - | no |
| 989 | `isLowTime ? 'var(--color-lx-accent-red)' : 'var(--color-lx-t` | timer digits when low time | KEEP-ERROR | - | no |
| 1096 | `ll={alive ? 'var(--color-lx-accent-red)' : 'none'}` | lives heart fill (alive) | DEMOTE | --color-lx-text-primary | no |
| 1097 | `or={alive ? 'var(--color-lx-accent-red)' : 'var(--color-lx-t` | lives heart stroke (alive) | DEMOTE | --color-lx-text-primary | no |
| 1112 | `44,168,40,0.20) 0%, rgba(230,57,70,0.06) 42%, transparent 65` | ambient energy field radial gradient (alpha 6%) | DEMOTE | remove | yes |
| 1282 | `remainSecs) * 16}px rgba(230,57,70,${(0.10 + (5 - remainSecs` | low-time red vignette inset box-shadow (alpha 10-35%) | DEMOTE | remove | yes |

### `src/app/vocab/(shell)/games/word-hunt/ClueDossier.tsx` (1)

| line | snippet | element | label | target | HC |
|---|---|---|---|---|---|
| 58 | `color: 'var(--color-lx-accent-red)',` | dossier eyebrow label | DEMOTE | --color-lx-text-secondary | no |

### `src/app/vocab/(shell)/games/word-hunt/ClueFeed.tsx` (3)

| line | snippet | element | label | target | HC |
|---|---|---|---|---|---|
| 114 | `background: 'rgba(230,57,70,0.1)', border: '1px solid` | clue initial chip bg (alpha 10%) | DEMOTE | --color-lx-elevated | yes |
| 114 | `border: '1px solid rgba(230,57,70,0.28)',` | clue initial chip border (alpha 28%) | DEMOTE | --color-lx-border | yes |
| 117 | `m'), color: 'var(--color-lx-accent-red)', textTransform: 'up` | clue initial letter | DEMOTE | --color-lx-text-primary | no |

### `src/app/vocab/(shell)/games/word-hunt/WordHuntScreen.tsx` (10)

| line | snippet | element | label | target | HC |
|---|---|---|---|---|---|
| 57 | `background: 'rgba(230,57,70,0.08)', border: '1px soli` | error panel bg tint (alpha 8%) | KEEP-ERROR | - | yes |
| 57 | `border: '1px solid rgba(230,57,70,0.25)',` | error panel border (alpha 25%) | KEEP-ERROR | - | yes |
| 61 | `={30} color="var(--color-lx-accent-red)" />` | AlertTriangle icon in error panel | KEEP-ERROR | - | no |
| 71 | `m'), color: 'var(--color-lx-accent-red)', background: 'none'` | "Back" text button under error panel | DEMOTE | --color-lx-text-primary | no |
| 318 | `background: 'rgba(230,57,70,0.08)', border: '1px soli` | submit-error strip bg tint (alpha 8%) | KEEP-ERROR | - | yes |
| 318 | `border: '1px solid rgba(230,57,70,0.25)', borderRadius: 10,` | submit-error strip border (alpha 25%) | KEEP-ERROR | - | yes |
| 320 | `={13} color="var(--color-lx-accent-red)" /> : <AlertTriangle` | RotateCcw icon in submit error | KEEP-ERROR | - | no |
| 320 | `={13} color="var(--color-lx-accent-red)" />}` | AlertTriangle icon in submit error | KEEP-ERROR | - | no |
| 321 | `m'), color: 'var(--color-lx-accent-red)', margin: 0, flex: 1` | submit error message text | KEEP-ERROR | - | no |
| 369 | `canSubmit ? 'var(--color-lx-accent-red)' : 'var(--color-lx-e` | Submit clue button bg (when enabled) | KEEP-CTA | - | no |

### `src/app/vocab/(shell)/help/HelpScreen.tsx` (7)

| line | snippet | element | label | target | HC |
|---|---|---|---|---|---|
| 189 | `lor: open ? 'var(--color-lx-accent-red)' : 'var(--color-lx-t` | FAQ chevron when open | DEMOTE | --color-lx-text-primary | no |
| 301 | `or:         'var(--color-lx-accent-red)',` | section eyebrow label | DEMOTE | --color-lx-text-secondary | no |
| 344 | `ar-gradient(145deg, rgba(230,57,70,0.06) 0%, var(--color-lx-` | tour card gradient tint (alpha 6%) -> plain surface | DEMOTE | remove | yes |
| 351 | `background: 'rgba(230,57,70,0.12)',` | tour card icon circle bg (alpha 12%) | DEMOTE | --color-lx-elevated | yes |
| 352 | `color: 'var(--color-lx-accent-red)',` | tour card icon colour | DEMOTE | --color-lx-text-secondary | no |
| 384 | `ient(135deg, var(--color-lx-accent-red) 0%, #c42d39 100%)',` | Take-the-tour button gradient bg (token + #c42d39 stop) | KEEP-CTA | - | no |
| 391 | `Shadow: '0 2px 12px rgba(230,57,70,0.3)',` | tour button red box-shadow (alpha 30%) | DEMOTE | remove | yes |

### `src/app/vocab/(shell)/home/HomeScreen.tsx` (10)

| line | snippet | element | label | target | HC |
|---|---|---|---|---|---|
| 399 | `color:    'var(--color-lx-accent-red)',` | quiz session row accent (dot, hover tint, chevron) | DEMOTE | --color-lx-text-secondary | no |
| 493 | `background: 'rgba(230,57,70,0.08)', flexShrink: 0,` | skeleton circle bg (alpha 8%) | DEMOTE | --color-lx-elevated | yes |
| 544 | `p-shadow(0 2px 10px rgba(230,57,70,0.4))',` | logo drop-shadow glow (alpha 40%) | DEMOTE | remove | yes |
| 1014 | `44,168,40,0.06) 0%, rgba(230,57,70,0.04) 100%)',` | upgrade strip gradient stop (alpha 4%) | DEMOTE | remove | yes |
| 1188 | `l-gradient(ellipse, rgba(230,57,70,0.10) 0%, transparent 60%` | ambient glow behind progress ring (alpha 10%) | DEMOTE | remove | yes |
| 1324 | `'1.5px solid var(--color-lx-accent-red)',` | section-label underline (1.5px) | DEMOTE | --color-lx-border | no |
| 1351 | `background:     'rgba(230,57,70,0.05)',` | continue-studying card bg tint (alpha 5%) | DEMOTE | --color-lx-elevated | yes |
| 1352 | `'1px solid rgba(230,57,70,0.18)',` | continue-studying card border (alpha 18%) | DEMOTE | --color-lx-border | yes |
| 1383 | `stroke="var(--color-lx-accent-red)"` | continue-studying arrow icon stroke | DEMOTE | --color-lx-text-secondary | no |
| 1477 | `background: 'var(--color-lx-accent-red)', color: '#fff', fon` | Welcome modal Done button bg | KEEP-CTA | - | no |

### `src/app/vocab/(shell)/leaderboard/LeaderboardScreen.tsx` (18)

| line | snippet | element | label | target | HC |
|---|---|---|---|---|---|
| 78 | `ar-gradient(145deg, rgba(230,57,70,0.14) 0%, rgba(230,57,70,` | podium card 'me' gradient bg (alpha 14%->4%) | DEMOTE | --color-lx-elevated | yes |
| 78 | `230,57,70,0.14) 0%, rgba(230,57,70,0.04) 100%)'` | podium card 'me' gradient bg (alpha 14%->4%) | DEMOTE | --color-lx-elevated | yes |
| 80 | `isMe ? '1px solid rgba(230,57,70,0.4)' : m.border,` | podium card 'me' border (alpha 40%) | DEMOTE | --color-lx-text-primary | yes |
| 81 | `:  isMe ? '0 0 22px rgba(230,57,70,0.22)' : m.glow,` | podium card 'me' glow shadow (alpha 22%) | DEMOTE | remove | yes |
| 99 | `color:      isMe ? 'rgba(230,57,70,0.08)' : '${m.ring.replac` | podium rank watermark numeral (alpha 8%) | DEMOTE | --color-lx-border | yes |
| 121 | `background: isMe ? 'rgba(230,57,70,0.15)' : '${m.ring.replac` | podium rank chip bg for 'me' (alpha 15%) | DEMOTE | --color-lx-elevated | yes |
| 122 | `isMe ? 'var(--color-lx-accent-red)' : m.ring,` | podium rank chip text for 'me' | DEMOTE | --color-lx-text-primary | no |
| 161 | `isMe ? 'var(--color-lx-accent-red)' : m.ring,` | podium name text for 'me' | DEMOTE | --color-lx-text-primary | no |
| 207 | `ackground:  isMe ? 'rgba(230,57,70,0.07)' : 'var(--color-lx-` | list row 'me' bg tint (alpha 7%) | DEMOTE | --color-lx-elevated | yes |
| 208 | `? '3px solid var(--color-lx-accent-red)' : '3px solid transp` | list row 'me' left accent bar | DEMOTE | --color-lx-text-primary | no |
| 210 | `? '1px solid rgba(230,57,70,0.25)'` | list row 'me' border (alpha 25%) | DEMOTE | --color-lx-border | yes |
| 232 | `isMe ? 'var(--color-lx-accent-red)' : 'var(--color-lx-t` | list row rank number for 'me' | DEMOTE | --color-lx-text-primary | no |
| 244 | `isMe ? 'var(--color-lx-accent-red)' : 'var(--color-lx-t` | list row name for 'me' | DEMOTE | --color-lx-text-primary | no |
| 469 | `ar-gradient(135deg, rgba(230,57,70,0.12) 0%, rgba(230,57,70,` | my-rank bar gradient bg (alpha 12%->4%) | DEMOTE | --color-lx-elevated | yes |
| 469 | `230,57,70,0.12) 0%, rgba(230,57,70,0.04) 100%)',` | my-rank bar gradient bg (alpha 12%->4%) | DEMOTE | --color-lx-elevated | yes |
| 470 | `der:     '1px solid rgba(230,57,70,0.28)',` | my-rank bar border (alpha 28%) | DEMOTE | --color-lx-border | yes |
| 485 | `color:      'var(--color-lx-accent-red)',` | my-rank bar rank number | DEMOTE | --color-lx-text-primary | no |
| 557 | `al-gradient(circle, rgba(230,57,70,0.10) 0%, transparent 70%` | leaderboard hero radial glow (alpha 10%) | DEMOTE | remove | yes |

### `src/app/vocab/(shell)/practice/PracticeScreen.tsx` (19)

| line | snippet | element | label | target | HC |
|---|---|---|---|---|---|
| 53 | `background: 'var(--color-lx-accent-red)', borderRadius: 1,` | active tab underline indicator | DEMOTE | --color-lx-text-primary | no |
| 82 | `: 'var(--color-lx-accent-red)';` | masteryColor fallback (<40% mastery) progress colour | DEMOTE | --color-lx-text-muted | no |
| 117 | `ground: selected ? 'rgba(230,57,70,0.1)' : 'var(--color-lx-s` | letter chip selected bg tint (alpha 10%) | DEMOTE | --color-lx-elevated | yes |
| 118 | `cted ? '1.5px solid rgba(230,57,70,0.55)' : '1px solid var(-` | letter chip selected border (alpha 55%) | DEMOTE | --color-lx-text-primary | yes |
| 125 | `? 'inset 0 0 0 1px rgba(230,57,70,0.25), 0 1px 8px rgba(230` | letter chip selected inset ring + glow shadow (alpha 25%/12%) | DEMOTE | remove | yes |
| 125 | `70,0.25), 0 1px 8px rgba(230,57,70,0.12)'` | letter chip selected inset ring + glow shadow (alpha 25%/12%) | DEMOTE | remove | yes |
| 147 | `color="var(--color-lx-accent-red)"` | selected-letter decorative svg overlay (opacity .18) | DEMOTE | --color-lx-text-primary | no |
| 161 | `background: 'var(--color-lx-accent-red)',` | selected check badge bg | DEMOTE | --color-lx-text-primary | no |
| 177 | `selected ? 'var(--color-lx-accent-red)' : 'var(--color-lx-t` | selected letter glyph | DEMOTE | --color-lx-text-primary | no |
| 224 | `stroke="var(--color-lx-accent-red)"` | checkbox rect stroke | DEMOTE | --color-lx-text-primary | no |
| 228 | `fill: checked ? 'rgba(230,57,70,0.15)' : 'transparent',` | checkbox checked fill tint (alpha 15%) | DEMOTE | --color-lx-elevated | yes |
| 234 | `stroke="var(--color-lx-accent-red)"` | checkbox tick stroke | DEMOTE | --color-lx-text-primary | no |
| 289 | `rColor: selected ? 'rgba(230,57,70,0.35)' : 'var(--color-lx-` | theme row selected border (alpha 35%) | DEMOTE | --color-lx-text-primary | yes |
| 290 | `round:  selected ? 'rgba(230,57,70,0.05)' : 'transparent',` | theme row selected bg tint (alpha 5%) | DEMOTE | --color-lx-elevated | yes |
| 307 | `color="var(--color-lx-accent-red)"` | theme row selected-edge svg (opacity .18) | DEMOTE | --color-lx-text-primary | no |
| 318 | `background: 'var(--color-lx-accent-red)',` | theme row selected left bar | DEMOTE | --color-lx-text-primary | no |
| 807 | `e={{ color: 'var(--color-lx-accent-red)', fontFamily: "var(-` | "Select all" text button | DEMOTE | --color-lx-text-primary | no |
| 874 | `background: 'var(--color-lx-accent-red)', boxShadow: '0 4px` | Start practice button bg (token) | KEEP-CTA | - | no |
| 874 | `Shadow: '0 4px 24px rgba(230,57,70,0.4)', fontFamily: "var(-` | Start practice button drop shadow (alpha 40%) | DEMOTE | remove | yes |

### `src/app/vocab/(shell)/profile/ProfileScreen.tsx` (16)

| line | snippet | element | label | target | HC |
|---|---|---|---|---|---|
| 126 | `short_term: '#E63946',` | CATEGORY_ACCENT short_term badge accent (hex) | DEMOTE | --color-lx-text-secondary | yes |
| 127 | `mid_term:   '#E63946',` | CATEGORY_ACCENT mid_term badge accent (hex) | DEMOTE | --color-lx-text-secondary | yes |
| 133 | `ORY_ACCENT[category] ?? '#E63946';` | badgeAccent fallback (hex) | DEMOTE | --color-lx-text-secondary | yes |
| 212 | `t(from 0deg, var(--color-lx-accent-red), var(--color-lx-acce` | HexAvatar rotating conic-gradient ring (2 token stops + #E6394660 hex) | DEMOTE | remove | no |
| 212 | `nt 55%, transparent 65%, #E6394660, var(--color-lx-accent-re` | HexAvatar rotating conic-gradient ring (2 token stops + #E6394660 hex) | DEMOTE | remove | yes |
| 212 | `, #E6394660, var(--color-lx-accent-red))',` | HexAvatar rotating conic-gradient ring (2 token stops + #E6394660 hex) | DEMOTE | remove | no |
| 221 | `ground:     'var(--color-lx-accent-red)',` | HexAvatar inner hexagon fill | DEMOTE | --color-lx-elevated | no |
| 278 | `nge, disabled, accent = '#E63946' }: ToggleProps) {` | LuxToggle default accent (on-state) hex | DEMOTE | --color-lx-text-primary | yes |
| 724 | `'1.5px solid var(--color-lx-accent-red)',` | name-edit input bottom border | DEMOTE | --color-lx-text-primary | no |
| 740 | `round:      'var(--color-lx-accent-red)',` | name-edit animated underline | DEMOTE | --color-lx-text-primary | no |
| 863 | `color:      'var(--color-lx-accent-red)',` | word progress big number | DEMOTE | --color-lx-text-primary | no |
| 885 | `dient(90deg, var(--color-lx-accent-red), var(--color-lx-acce` | word progress bar fill (red->gold gradient; drop red stop) | DEMOTE | --color-lx-text-primary | no |
| 1070 | `background: 'var(--color-lx-accent-red)',` | unearned badge progress bar fill | DEMOTE | --color-lx-text-primary | no |
| 1137 | `? '1px solid var(--color-lx-accent-red)' : '1px solid transp` | level filter chip active border | DEMOTE | --color-lx-text-primary | no |
| 1876 | `dient(90deg, var(--color-lx-accent-red), var(--color-lx-acce` | badge progress bar fill (red->gold gradient; drop red stop) | DEMOTE | --color-lx-text-primary | no |
| 2232 | `12), color: 'var(--color-lx-accent-red)', margin: 0 }}>` | card-style save error message | KEEP-ERROR | - | no |

### `src/app/vocab/(shell)/review/ReviewScreen.tsx` (8)

| line | snippet | element | label | target | HC |
|---|---|---|---|---|---|
| 41 | `red:      'var(--color-lx-accent-red)',` | C.red alias: used for missed count(171) Missed label(500) alert(548) = error; also Done CTA bg(184) KEEP-CTA; back link(238) should DEMOTE to text-primary | KEEP-ERROR | - | no |
| 73 | `mastered: 'rgba(230,57,70,0.2)',` | LEVEL_BG mastered chip bg (alpha 20%) | DEMOTE | --color-lx-elevated | yes |
| 80 | `mastered: 'var(--color-lx-accent-red)',` | LEVEL_FG mastered chip text | DEMOTE | --color-lx-text-primary | no |
| 168 | `background: 'rgba(230,57,70,0.08)', border: '1px soli` | "Missed" session-summary stat box bg tint+border (alpha 8%/18%) | KEEP-ERROR | - | yes |
| 168 | `border: '1px solid rgba(230,57,70,0.18)',` | "Missed" session-summary stat box bg tint+border (alpha 8%/18%) | KEEP-ERROR | - | yes |
| 186 | `Shadow: '0 4px 20px rgba(230,57,70,0.3)',` | Done CTA drop shadow (alpha 30%) | DEMOTE | remove | yes |
| 493 | `background: 'rgba(230,57,70,0.08)',` | "Missed it" rating button bg tint (alpha 8%) | KEEP-ERROR | - | yes |
| 494 | `order: '1.5px solid rgba(230,57,70,0.25)',` | "Missed it" rating button border (alpha 25%) | KEEP-ERROR | - | yes |

### `src/app/vocab/(shell)/study/ReviewTab.tsx` (5)

| line | snippet | element | label | target | HC |
|---|---|---|---|---|---|
| 20 | `red:       'var(--color-lx-accent-red)',` | C.red alias: weak-meta chip(69) wrong-in-a-row(180) struggling count(396) = error; Quiz CTA bg(254) KEEP-CTA; part-of-speech italic(115) should DEMOTE to text-secondary | KEEP-ERROR | - | no |
| 32 | `mastered: 'rgba(230,57,70,0.15)',` | LEVEL_BG mastered chip bg (alpha 15%) | DEMOTE | --color-lx-elevated | yes |
| 39 | `mastered: 'var(--color-lx-accent-red)',` | LEVEL_FG mastered chip text | DEMOTE | --color-lx-text-primary | no |
| 72 | `: 'rgba(230,57,70,0.1)';` | weak-variant meta chip bg tint (alpha 10%) | KEEP-ERROR | - | yes |
| 260 | `Shadow: '0 3px 14px rgba(230,57,70,0.25)',` | Quiz CTA drop shadow (alpha 25%) | DEMOTE | remove | yes |

### `src/app/vocab/(shell)/study/StudyScreen.tsx` (9)

| line | snippet | element | label | target | HC |
|---|---|---|---|---|---|
| 50 | `: 'var(--color-lx-accent-red)';` | mastery fallback (<40%) progress colour | DEMOTE | --color-lx-text-muted | no |
| 190 | `background: 'var(--color-lx-accent-red)',` | Review tab count badge bg | DEMOTE | --color-lx-text-primary | no |
| 207 | `background: 'var(--color-lx-accent-red)',` | active tab underline indicator | DEMOTE | --color-lx-text-primary | no |
| 257 | `ar-gradient(180deg, rgba(230,57,70,0.06) 0%, transparent 100` | top-of-screen gradient wash (alpha 6%) | DEMOTE | remove | yes |
| 449 | `dient(90deg, var(--color-lx-accent-red) 0%, var(--color-lx-a` | overall progress bar fill (red->gold gradient) | DEMOTE | --color-lx-text-primary | no |
| 524 | `ar-gradient(135deg, rgba(230,57,70,0.1) 0%, rgba(230,57,70,0` | resume theme row gradient bg (alpha 10%->3%) | DEMOTE | --color-lx-elevated | yes |
| 524 | `(230,57,70,0.1) 0%, rgba(230,57,70,0.03) 100%)'` | resume theme row gradient bg (alpha 10%->3%) | DEMOTE | --color-lx-elevated | yes |
| 526 | `? '3px solid var(--color-lx-accent-red)' : '3px solid transp` | resume theme row left accent bar | DEMOTE | --color-lx-text-primary | no |
| 557 | `e={{ color: 'var(--color-lx-accent-red)', fontFamily: "var(-` | "Resume" label text | DEMOTE | --color-lx-text-secondary | no |

### `src/app/vocab/(shell)/study/[themeId]/FlashcardScreen.tsx` (9)

| line | snippet | element | label | target | HC |
|---|---|---|---|---|---|
| 102 | `warning)' : 'var(--color-lx-accent-red)'}` | results ring stroke when score <40% (see judgment) | KEEP-ERROR | - | no |
| 127 | `sed, color: 'var(--color-lx-accent-red)' },` | results "Missed" count colour | KEEP-ERROR | - | no |
| 151 | `background: 'var(--color-lx-accent-red)', color: '#fff', fon` | results Continue button bg | KEEP-CTA | - | no |
| 170 | `/>, color: 'var(--color-lx-accent-red)', bg: 'rgba(230,57,7` | "Missed" rating button glyph colour (token) + bg tint (alpha 12%) | KEEP-ERROR | - | no |
| 170 | `-accent-red)', bg: 'rgba(230,57,70,0.12)' },` | "Missed" rating button glyph colour (token) + bg tint (alpha 12%) | KEEP-ERROR | - | yes |
| 374 | `r)', color: 'var(--color-lx-accent-red)', fontFamily: "var(-` | save-failed alert text | KEEP-ERROR | - | no |
| 376 | `e={{ color: 'var(--color-lx-accent-red)', background: 'none'` | "Retry" button text in save-failed alert | KEEP-ERROR | - | no |
| 455 | `background: 'var(--color-lx-accent-red)', boxShadow: '0 0 8p` | card progress bar fill | DEMOTE | --color-lx-text-primary | no |
| 455 | `boxShadow: '0 0 8px rgba(230,57,70,0.5)', originX: 0 }}` | card progress bar glow (alpha 50%) | DEMOTE | remove | yes |

### `src/app/vocab/(shell)/study/[themeId]/quiz/QuizScreen.tsx` (22)

| line | snippet | element | label | target | HC |
|---|---|---|---|---|---|
| 126 | `red:        'var(--color-lx-accent-red)',` | C.red alias: mostly wrong/Incorrect/error uses (233,263,306,356-360,422,636,653,688,733-755,1409-1532); also CTA bg (565,1502,1553), selected state(345), progress bar(1320), weak-words btn(584) | KEEP-ERROR | - | no |
| 185 | `t(from 0deg, var(--color-lx-accent-red) 0%, transparent 35%,` | loading ring conic-gradient (2 token stops) | DEMOTE | remove | no |
| 185 | `sparent 65%, var(--color-lx-accent-red) 100%)',` | loading ring conic-gradient (2 token stops) | DEMOTE | remove | no |
| 287 | `background: 'rgba(230,57,70,0.08)',` | QuizError panel bg tint (alpha 8%) | KEEP-ERROR | - | yes |
| 288 | `border: '1px solid rgba(230,57,70,0.25)',` | QuizError panel border (alpha 25%) | KEEP-ERROR | - | yes |
| 342 | `der  = '1.5px solid rgba(230,57,70,0.85)';` | option SELECTED (pre-reveal) border (alpha 85%) | DEMOTE | --color-lx-text-primary | yes |
| 343 | `bg      = 'rgba(230,57,70,0.07)';` | option SELECTED bg tint (alpha 7%) | DEMOTE | --color-lx-elevated | yes |
| 344 | `hadow  = '0 0 0 3px rgba(230,57,70,0.12), 0 4px 20px rgba(23` | option SELECTED ring+glow shadows (alpha 12%/10%) | DEMOTE | remove | yes |
| 344 | `0,0.12), 0 4px 20px rgba(230,57,70,0.1)';` | option SELECTED ring+glow shadows (alpha 12%/10%) | DEMOTE | remove | yes |
| 357 | `bg      = 'rgba(230,57,70,0.07)';` | WRONG option bg tint (alpha 7%) | KEEP-ERROR | - | yes |
| 581 | `order: '1.5px solid rgba(230,57,70,0.35)',` | "Review N weak words" secondary button border (alpha 35%) | DEMOTE | --color-lx-border | yes |
| 647 | `6,204,113,0.15)' : 'rgba(230,57,70,0.12)',` | results list wrong-answer mark box bg (alpha 12%) | KEEP-ERROR | - | yes |
| 687 | `6,204,113,0.06)' : 'rgba(230,57,70,0.06)',` | results explanation block bg when wrong (alpha 6%) | KEEP-ERROR | - | yes |
| 721 | `? 'rgba(230,57,70,0.08)'` | results wrong-pick row bg (alpha 8%) | KEEP-ERROR | - | yes |
| 726 | `? '1px solid rgba(230,57,70,0.2)'` | results wrong-pick row border (alpha 20%) | KEEP-ERROR | - | yes |
| 786 | `: 'var(--color-lx-accent-red)';` | TimerBar colour when <=30% time (urgency; see judgment) | KEEP-ERROR | - | no |
| 1321 | `boxShadow: '0 0 6px rgba(230,57,70,0.5)',` | quiz progress bar glow (alpha 50%) | DEMOTE | remove | yes |
| 1367 | `radient(at 60% 30%, rgba(230,57,70,0.07) 0%, transparent 55%` | ambient radial gradient (alpha 7%) | DEMOTE | remove | yes |
| 1477 | `6,204,113,0.06)' : 'rgba(230,57,70,0.06)',` | typed-answer feedback bg when incorrect (alpha 6%) | KEEP-ERROR | - | yes |
| 1478 | `46,204,113,0.2)' : 'rgba(230,57,70,0.18)'}',` | typed-answer feedback border when incorrect (alpha 18%) | KEEP-ERROR | - | yes |
| 1508 | `Shadow: '0 4px 16px rgba(230,57,70,0.3)',` | typed Submit CTA drop shadow (alpha 30%) | DEMOTE | remove | yes |
| 1560 | `Shadow: '0 4px 16px rgba(230,57,70,0.3)',` | Confirm CTA drop shadow (alpha 30%) | DEMOTE | remove | yes |

### `src/app/vocab/(shell)/study/letter/[letter]/LetterStudyScreen.tsx` (4)

| line | snippet | element | label | target | HC |
|---|---|---|---|---|---|
| 32 | `red:      'var(--color-lx-accent-red)',` | C.red alias: only used for Start/Continue button bg (348) | KEEP-CTA | - | no |
| 46 | `mastered: 'rgba(230,57,70,0.15)',` | LEVEL_BG mastered chip bg (alpha 15%) | DEMOTE | --color-lx-elevated | yes |
| 329 | `dient(90deg, var(--color-lx-accent-red) 0%, var(--color-lx-a` | progress bar fill (red->gold gradient) | DEMOTE | --color-lx-text-primary | no |
| 351 | `Shadow: '0 3px 16px rgba(230,57,70,0.28)',` | CTA drop shadow (alpha 28%) | DEMOTE | remove | yes |

### `src/app/vocab/onboarding/OnboardingFlow.tsx` (13)

| line | snippet | element | label | target | HC |
|---|---|---|---|---|---|
| 155 | `if", color: 'var(--color-lx-accent-red)' }}>` | onboarding error message text | KEEP-ERROR | - | no |
| 259 | `t(from 0deg, var(--color-lx-accent-red) 0%, transparent 35%,` | loading ring conic-gradient (2 token stops) | DEMOTE | remove | no |
| 259 | `sparent 65%, var(--color-lx-accent-red) 100%)',` | loading ring conic-gradient (2 token stops) | DEMOTE | remove | no |
| 339 | `tone === 'wrong' ? 'rgba(230,57,70,0.12)'` | 'wrong' tone option bg (alpha 12%) | KEEP-ERROR | - | yes |
| 342 | `tone === 'wrong' ? 'rgba(230,57,70,0.4)'` | 'wrong' tone option border (alpha 40%) | KEEP-ERROR | - | yes |
| 345 | `wrong' ? '0 0 0 3px rgba(230,57,70,0.1)'` | 'wrong' tone ring shadow (alpha 10%) | DEMOTE | remove | yes |
| 442 | `{tone === 'flag' ? 'rgba(230,57,70,0.35)' : 'var(--color-lx-` | ReadMetric 'flag' border (alpha 35%) | DEMOTE | --color-lx-border | yes |
| 487 | `background: on ? 'rgba(230,57,70,0.10)' : 'var(--color-lx-` | goal option selected bg tint (alpha 10%) | DEMOTE | --color-lx-elevated | yes |
| 488 | `olid ${on ? 'var(--color-lx-accent-red)' : 'var(--color-lx-b` | goal option selected border | DEMOTE | --color-lx-text-primary | no |
| 489 | `ow: on ? '0 0 0 3px rgba(230,57,70,0.1)' : 'none',` | goal option selected ring shadow (alpha 10%) | DEMOTE | remove | yes |
| 564 | `background: on ? 'rgba(230,57,70,0.10)' : 'var(--color-lx-` | option selected bg tint (alpha 10%) | DEMOTE | --color-lx-elevated | yes |
| 565 | `olid ${on ? 'var(--color-lx-accent-red)' : 'var(--color-lx-b` | option selected border | DEMOTE | --color-lx-text-primary | no |
| 566 | `ow: on ? '0 0 0 3px rgba(230,57,70,0.1)' : 'none',` | option selected ring shadow (alpha 10%) | DEMOTE | remove | yes |

### `src/app/vocab/onboarding/demo/DemoInstruction.tsx` (3)

| line | snippet | element | label | target | HC |
|---|---|---|---|---|---|
| 40 | `: 'rgba(230,57,70,0.08)',` | instruction pill bg tint (alpha 8%) | DEMOTE | --color-lx-elevated | yes |
| 41 | `34,197,94,0.25)' : 'rgba(230,57,70,0.2)'}',` | instruction pill border (alpha 20%) | DEMOTE | --color-lx-border | yes |
| 57 | `e={{ color: 'var(--color-lx-accent-red)', flexShrink: 0 }}` | pointer hand icon | DEMOTE | --color-lx-text-secondary | no |

### `src/app/vocab/onboarding/demo/DemoProgress.tsx` (1)

| line | snippet | element | label | target | HC |
|---|---|---|---|---|---|
| 27 | `? 'var(--color-lx-accent-red)'` | current-step progress dot (active pill) | DEMOTE | --color-lx-text-primary | no |

### `src/app/vocab/onboarding/demo/DemoSlideLayout.tsx` (5)

| line | snippet | element | label | target | HC |
|---|---|---|---|---|---|
| 20 | `ar-gradient(145deg, rgba(230,57,70,0.06) 0%, rgba(26,26,26,0` | demo zone background gradient stop (alpha 6%) | DEMOTE | remove | yes |
| 40 | `background: 'rgba(230,57,70,0.12)',` | slide header icon circle bg (alpha 12%) | DEMOTE | --color-lx-elevated | yes |
| 41 | `color:      'var(--color-lx-accent-red)',` | slide header icon colour | DEMOTE | --color-lx-text-secondary | no |
| 131 | `ient(135deg, var(--color-lx-accent-red) 0%, #c42d39 100%)',` | demo Continue button gradient bg (token + #c42d39 stop) | KEEP-CTA | - | no |
| 135 | `none' : '0 4px 20px rgba(230,57,70,0.35)',` | demo Continue button drop shadow (alpha 35%) | DEMOTE | remove | yes |

### `src/app/vocab/onboarding/demo/PulseRing.tsx` (1)

| line | snippet | element | label | target | HC |
|---|---|---|---|---|---|
| 14 | `color = 'var(--color-lx-accent-red)',` | PulseRing default colour (tap-hint ring) | DEMOTE | --color-lx-text-primary | no |

### `src/app/vocab/onboarding/demo/slides/SlideFlashcards.tsx` (4)

| line | snippet | element | label | target | HC |
|---|---|---|---|---|---|
| 14 | `It', color: 'var(--color-lx-accent-red)', points: '+0' },` | "Missed It" rating label colour | KEEP-ERROR | - | no |
| 117 | `ar-gradient(135deg, rgba(230,57,70,0.08) 0%, rgba(230,57,70,` | flashcard back-face gradient bg (alpha 8%->2%) | DEMOTE | --color-lx-elevated | yes |
| 117 | `230,57,70,0.08) 0%, rgba(230,57,70,0.02) 100%)',` | flashcard back-face gradient bg (alpha 8%->2%) | DEMOTE | --color-lx-elevated | yes |
| 118 | `border: '1px solid rgba(230,57,70,0.25)',` | flashcard back-face border (alpha 25%) | DEMOTE | --color-lx-border | yes |

### `src/app/vocab/onboarding/demo/slides/SlideHome.tsx` (4)

| line | snippet | element | label | target | HC |
|---|---|---|---|---|---|
| 76 | `yle={{ background: 'rgba(230,57,70,0.18)' }}` | stat icon box bg (alpha 18%) | DEMOTE | --color-lx-elevated | yes |
| 83 | `color: 'var(--color-lx-accent-red)',` | stat label text | DEMOTE | --color-lx-text-secondary | no |
| 103 | `background: 'var(--color-lx-accent-red)' }}` | row accent bar | DEMOTE | --color-lx-text-primary | no |
| 173 | `'1.5px solid var(--color-lx-accent-red)' }}` | tap-feedback flash ring border | DEMOTE | --color-lx-text-primary | no |

### `src/app/vocab/onboarding/demo/slides/SlideLetters.tsx` (4)

| line | snippet | element | label | target | HC |
|---|---|---|---|---|---|
| 66 | `? 'rgba(230,57,70,0.1)'` | selected letter chip bg tint (alpha 10%) | DEMOTE | --color-lx-elevated | yes |
| 68 | `${letter === 'M' ? 'rgba(230,57,70,0.3)' : 'var(--color-lx-b` | selected letter chip border (alpha 30%) | DEMOTE | --color-lx-text-primary | yes |
| 74 | `? 'var(--color-lx-accent-red)'` | selected letter glyph | DEMOTE | --color-lx-text-primary | no |
| 114 | `color: 'var(--color-lx-accent-red)',` | letter heading glyph | DEMOTE | --color-lx-text-primary | no |

### `src/app/vocab/onboarding/demo/slides/SlidePointsStreaks.tsx` (4)

| line | snippet | element | label | target | HC |
|---|---|---|---|---|---|
| 12 | `10, color: 'var(--color-lx-accent-red)' },` | "Flashcard" points step colour | DEMOTE | --color-lx-text-secondary | no |
| 125 | `+ streakDay * 2}px rgba(230,57,70,${0.2 + streakDay * 0.08}` | streak flame drop-shadow glow (alpha 20-76%) | DEMOTE | remove | yes |
| 134 | `color: 'var(--color-lx-accent-red)',` | streak flame glyph | DEMOTE | --color-lx-text-primary | no |
| 151 | `color: 'var(--color-lx-accent-red)',` | streak day number | DEMOTE | --color-lx-text-primary | no |

### `src/app/vocab/onboarding/demo/slides/SlideReview.tsx` (4)

| line | snippet | element | label | target | HC |
|---|---|---|---|---|---|
| 130 | `? 'rgba(230,57,70,0.06)'` | tapped 'struggling' section bg tint (alpha 6%) | DEMOTE | --color-lx-elevated | yes |
| 134 | `? 'rgba(230,57,70,0.3)'` | tapped 'struggling' section border (alpha 30%) | DEMOTE | --color-lx-text-primary | yes |
| 148 | `color: 'var(--color-lx-accent-red)',` | 'Struggling' section label text | KEEP-ERROR | - | no |
| 178 | `color: 'var(--color-lx-accent-red)',` | struggling word meta text | KEEP-ERROR | - | no |

### `src/app/vocab/onboarding/demo/slides/SlideScoring.tsx` (6)

| line | snippet | element | label | target | HC |
|---|---|---|---|---|---|
| 27 | `45', color: 'var(--color-lx-accent-red)', isYou: true },` | leaderboard 'You' row colour | DEMOTE | --color-lx-text-primary | no |
| 146 | `ed.has('badges') ? 'rgba(230,57,70,0.06)' : 'var(--color-lx-` | tapped badges card bg tint (alpha 6%) | DEMOTE | --color-lx-elevated | yes |
| 147 | `ed.has('badges') ? 'rgba(230,57,70,0.3)' : 'var(--color-lx-b` | tapped badges card border (alpha 30%) | DEMOTE | --color-lx-text-primary | yes |
| 192 | `s('leaderboard') ? 'rgba(230,57,70,0.06)' : 'var(--color-lx-` | tapped leaderboard card bg tint (alpha 6%) | DEMOTE | --color-lx-elevated | yes |
| 193 | `s('leaderboard') ? 'rgba(230,57,70,0.3)' : 'var(--color-lx-b` | tapped leaderboard card border (alpha 30%) | DEMOTE | --color-lx-text-primary | yes |
| 227 | `row.isYou ? 'var(--color-lx-accent-red)' : 'var(--color-lx-t` | 'You' leaderboard row text | DEMOTE | --color-lx-text-primary | no |

### `src/app/vocab/onboarding/demo/slides/SlideSessions.tsx` (3)

| line | snippet | element | label | target | HC |
|---|---|---|---|---|---|
| 29 | `barColor: 'var(--color-lx-accent-red)',` | quiz session bar colour | DEMOTE | --color-lx-text-secondary | no |
| 68 | `? 'rgba(230,57,70,0.06)'` | tapped session card bg tint (alpha 6%) | DEMOTE | --color-lx-elevated | yes |
| 71 | `tapped === s.id ? 'rgba(230,57,70,0.3)' : 'var(--color-lx-b` | tapped session card border (alpha 30%) | DEMOTE | --color-lx-text-primary | yes |

### `src/app/vocab/onboarding/demo/slides/SlideThemes.tsx` (3)

| line | snippet | element | label | target | HC |
|---|---|---|---|---|---|
| 49 | `ground: expanded ? 'rgba(230,57,70,0.06)' : 'var(--color-lx-` | expanded theme card bg tint (alpha 6%) | DEMOTE | --color-lx-elevated | yes |
| 50 | `solid ${expanded ? 'rgba(230,57,70,0.3)' : 'var(--color-lx-b` | expanded theme card border (alpha 30%) | DEMOTE | --color-lx-text-primary | yes |
| 121 | `background: 'var(--color-lx-accent-red)' }}` | theme word bullet dot | DEMOTE | --color-lx-text-primary | no |

### `src/app/vocab/onboarding/steps/StepWelcome.tsx` (8)

| line | snippet | element | label | target | HC |
|---|---|---|---|---|---|
| 22 | `al-gradient(circle, rgba(230,57,70,0.18) 0%, transparent 70%` | ambient blurred orb (alpha 18%) | DEMOTE | remove | yes |
| 29 | `al-gradient(circle, rgba(230,57,70,0.12) 0%, transparent 70%` | ambient blurred orb (alpha 12%) | DEMOTE | remove | yes |
| 52 | `yle={{ background: 'rgba(230,57,70,0.28)' }}` | logo halo blur (alpha 28%) | DEMOTE | remove | yes |
| 69 | `p-shadow(0 2px 16px rgba(230,57,70,0.55)) drop-shadow(0 0 32` | logo drop-shadow glows (alpha 55% + 25%) | DEMOTE | remove | yes |
| 69 | `rop-shadow(0 0 32px rgba(230,57,70,0.25))',` | logo drop-shadow glows (alpha 55% + 25%) | DEMOTE | remove | yes |
| 104 | `e={{ color: 'var(--color-lx-accent-red)' }}>exam day is comi` | headline accent span "exam day is coming." | DEMOTE | --color-lx-text-primary | no |
| 140 | `yle={{ background: 'rgba(230,57,70,0.45)' }}` | CTA blurred glow behind button (alpha 45%) | DEMOTE | remove | yes |
| 149 | `ient(135deg, var(--color-lx-accent-red) 0%, #c42d39 100%)',` | Welcome primary button gradient bg (token + #c42d39 stop) | KEEP-CTA | - | no |

### `src/components/vocab/AccessRequestSheet.tsx` (2)

| line | snippet | element | label | target | HC |
|---|---|---|---|---|---|
| 329 | `e={{ color: 'var(--color-lx-accent-red)' }}>*</span>` | required-field asterisk (validation marker; see judgment) | KEEP-ERROR | - | no |
| 408 | `color:      'var(--color-lx-accent-red)',` | form error message text | KEEP-ERROR | - | no |

### `src/components/vocab/AllWordsReviewedScreen.tsx` (2)

| line | snippet | element | label | target | HC |
|---|---|---|---|---|---|
| 347 | `e={{ color: 'var(--color-lx-accent-red)' }}` | points Zap icon | DEMOTE | --color-lx-text-secondary | no |
| 355 | `color:      'var(--color-lx-accent-red)',` | total points number | DEMOTE | --color-lx-text-primary | no |

### `src/components/vocab/BadgeCelebration.tsx` (2)

| line | snippet | element | label | target | HC |
|---|---|---|---|---|---|
| 81 | `: '#E63946';` | accentFor() hex for short/mid-term badge (drives glows/rings/text) | DEMOTE | --color-lx-text-secondary | yes |
| 353 | `0deg, #F4A828, #FFD700, #E63946 40%, transparent 55%, trans` | ultimate-badge conic-gradient ring stop (hex) | DEMOTE | remove | yes |

### `src/components/vocab/BottomNav.tsx` (7)

| line | snippet | element | label | target | HC |
|---|---|---|---|---|---|
| 75 | `60% 50% at 50% 0%, rgba(230,57,70,0.18) 0%, transparent 70%` | active tab radial glow (alpha 18%) | DEMOTE | remove | yes |
| 76 | `hadow:  '0 -1px 0 0 rgba(230,57,70,0.5) inset',` | active tab inset top-line shadow (alpha 50%) | DEMOTE | remove | yes |
| 87 | `background: 'var(--color-lx-accent-red)', boxShadow: '0 0 8p` | active tab limelight bar bg | DEMOTE | --color-lx-text-primary | no |
| 87 | `ow: '0 0 8px var(--color-lx-accent-red)' }}` | active tab limelight bar glow shadow | DEMOTE | remove | no |
| 102 | `{isActive ? 'var(--color-lx-accent-red)' : 'var(--color-lx-t` | active tab icon colour | DEMOTE | --color-lx-text-primary | no |
| 104 | `drop-shadow(0 0 6px rgba(230,57,70,0.6))' : 'none',` | active tab icon drop-shadow glow (alpha 60%) | DEMOTE | remove | yes |
| 117 | `isActive ? 'var(--color-lx-accent-red)' : 'var(--color-lx-t` | active tab label colour | DEMOTE | --color-lx-text-primary | no |

### `src/components/vocab/BriefingCards.tsx` (2)

| line | snippet | element | label | target | HC |
|---|---|---|---|---|---|
| 26 | `:           'var(--color-lx-accent-red)',` | BRIEFING_ACCENT resume card accent (border/tint/text via alpha hex) | DEMOTE | --color-lx-text-secondary | no |
| 27 | `_offenders: 'var(--color-lx-accent-red)',` | BRIEFING_ACCENT repeat_offenders card accent (words repeatedly missed) | KEEP-ERROR | - | no |

### `src/components/vocab/Celebration.tsx` (1)

| line | snippet | element | label | target | HC |
|---|---|---|---|---|---|
| 43 | `const RED    = '#E63946';` | RED confetti fleck colour constant (drop from FLECK_COLORS; also ambient ${RED}08 line 153) | DEMOTE | remove | yes |

### `src/components/vocab/DailyDossier.tsx` (8)

| line | snippet | element | label | target | HC |
|---|---|---|---|---|---|
| 125 | `(circle at 50% 30%, rgba(230,57,70,0.18), rgba(15,15,15,0.82` | dossier backdrop radial gradient (alpha 18%) | DEMOTE | remove | yes |
| 148 | `:        '1px solid rgba(230,57,70,0.22)',` | dossier card border (alpha 22%) | DEMOTE | --color-lx-border | yes |
| 151 | `'0 60px 120px -30px rgba(230,57,70,0.28), 0 30px 60px -20px` | dossier card large red drop-shadow (alpha 28%) | DEMOTE | remove | yes |
| 162 | `nsparent 0%, var(--color-lx-accent-red) 30%, var(--color-lx-` | dossier top rule gradient (2 token stops) | DEMOTE | remove | no |
| 162 | `t-gold) 50%, var(--color-lx-accent-red) 70%, transparent 100` | dossier top rule gradient (2 token stops) | DEMOTE | remove | no |
| 238 | `ckground:   'var(--color-lx-accent-red)',` | dossier eyebrow status dot | DEMOTE | --color-lx-text-secondary | no |
| 239 | `hadow:    '0 0 12px rgba(230,57,70,0.65)',` | dossier status dot glow (alpha 65%) | DEMOTE | remove | yes |
| 281 | `erLeft:  '2px solid rgba(230,57,70,0.55)',` | dossier blockquote left rule (alpha 55%) | DEMOTE | --color-lx-border | yes |

### `src/components/vocab/DeadlineBanner.tsx` (2)

| line | snippet | element | label | target | HC |
|---|---|---|---|---|---|
| 64 | `e={{ color: 'var(--color-lx-accent-red)' }}` | deadline banner icon | DEMOTE | --color-lx-text-secondary | no |
| 110 | `or:         'var(--color-lx-accent-red)',` | "Update deadline" chip text (its bg uses rgba(214,43,56,.12), uncounted) | DEMOTE | --color-lx-text-primary | no |

### `src/components/vocab/DesktopSidebar.tsx` (7)

| line | snippet | element | label | target | HC |
|---|---|---|---|---|---|
| 74 | `al-gradient(circle, rgba(230,57,70,0.28) 0%, transparent 68%` | logo radial glow (alpha 28%) | DEMOTE | remove | yes |
| 86 | `op-shadow(0 1px 6px rgba(230,57,70,0.35))',` | logo drop-shadow (alpha 35%) | DEMOTE | remove | yes |
| 156 | `? '3px solid var(--color-lx-accent-red)'` | active nav item left border | DEMOTE | --color-lx-text-primary | no |
| 167 | `80% 60% at 10% 50%, rgba(230,57,70,0.10) 0%, transparent 70%` | active nav item radial gradient (alpha 10%) | DEMOTE | remove | yes |
| 178 | `color="var(--color-lx-accent-red)"` | active-edge svg | DEMOTE | --color-lx-text-primary | no |
| 193 | `{isActive ? 'var(--color-lx-accent-red)' : 'var(--color-lx-t` | active nav icon colour | DEMOTE | --color-lx-text-primary | no |
| 195 | `drop-shadow(0 0 5px rgba(230,57,70,0.5))' : 'none',` | active nav icon drop-shadow (alpha 50%) | DEMOTE | remove | yes |

### `src/components/vocab/FullAccessDeadlineModal.tsx` (3)

| line | snippet | element | label | target | HC |
|---|---|---|---|---|---|
| 122 | `background: 'var(--color-lx-accent-red)', color: '#fff', fon` | selected-date display pill bg (non-interactive div, white text) | DEMOTE | --color-lx-elevated | no |
| 156 | `color:      'var(--color-lx-accent-red)',` | days-remaining number | DEMOTE | --color-lx-text-primary | no |
| 180 | `ient(135deg, var(--color-lx-accent-red) 0%, #c42d39 100%)',` | modal confirm button gradient bg (token + #c42d39 stop) | KEEP-CTA | - | no |

### `src/components/vocab/InstallPrompt.tsx` (4)

| line | snippet | element | label | target | HC |
|---|---|---|---|---|---|
| 125 | `background:     'rgba(230,57,70,0.12)',` | install icon box bg (alpha 12%) | DEMOTE | --color-lx-elevated | yes |
| 126 | `'1px solid rgba(230,57,70,0.25)',` | install icon box border (alpha 25%) | DEMOTE | --color-lx-border | yes |
| 132 | `one" stroke="var(--color-lx-accent-red)" strokeWidth="1.8" s` | install icon stroke | DEMOTE | --color-lx-text-secondary | no |
| 169 | `background: 'var(--color-lx-accent-red)',` | Install button bg | KEEP-CTA | - | no |

### `src/components/vocab/LivingFlashcard.tsx` (11)

| line | snippet | element | label | target | HC |
|---|---|---|---|---|---|
| 192 | `background: 'rgba(230,57,70,0.18)',` | MISSED swipe overlay bg tint (alpha 18%) | KEEP-ERROR | - | yes |
| 193 | `border: '2px solid rgba(230,57,70,0.5)',` | MISSED swipe overlay border (alpha 50%) | KEEP-ERROR | - | yes |
| 197 | `m'), color: 'var(--color-lx-accent-red)', letterSpacing: '0.` | "MISSED" overlay label text | KEEP-ERROR | - | no |
| 253 | `al-gradient(circle, rgba(230,57,70,0.08) 0%, transparent 70%` | card ambient radial glow (alpha 8%) | DEMOTE | remove | yes |
| 332 | `border: '1px solid rgba(230,57,70,0.25)',` | card back-face border (alpha 25%) | DEMOTE | --color-lx-border | yes |
| 364 | `ic', color: 'var(--color-lx-accent-red)', fontWeight: 600, o` | word-again italic heading on back face | DEMOTE | --color-lx-text-primary | no |
| 448 | `yle={{ background: 'rgba(230,57,70,0.1)', color: 'var(--colo` | synonym pill bg tint (alpha 10%) | DEMOTE | --color-lx-elevated | yes |
| 448 | `border: '1px solid rgba(230,57,70,0.35)', fontFamily: "var(` | synonym pill border (alpha 35%) | DEMOTE | --color-lx-border | yes |
| 471 | `6,204,113,0.12)' : 'rgba(230,57,70,0.12)',` | negative-connotation pill bg (alpha 12%) | DEMOTE | --color-lx-elevated | yes |
| 472 | `success)' : 'var(--color-lx-accent-red)',` | negative-connotation pill text | DEMOTE | --color-lx-text-secondary | no |
| 473 | `6,204,113,0.28)' : 'rgba(230,57,70,0.28)'}',` | negative-connotation pill border (alpha 28%) | DEMOTE | --color-lx-border | yes |

### `src/components/vocab/MasteryBar.tsx` (1)

| line | snippet | element | label | target | HC |
|---|---|---|---|---|---|
| 16 | `return 'var(--color-lx-accent-red)';` | mastery bar fallback (<40%) colour | DEMOTE | --color-lx-text-muted | no |

### `src/components/vocab/MiniLeaderboard.tsx` (5)

| line | snippet | element | label | target | HC |
|---|---|---|---|---|---|
| 33 | `ackground:  isMe ? 'rgba(230,57,70,0.07)' : 'var(--color-lx-` | 'me' row bg tint (alpha 7%) | DEMOTE | --color-lx-elevated | yes |
| 34 | `? '3px solid var(--color-lx-accent-red)' : '3px solid transp` | 'me' row left accent bar | DEMOTE | --color-lx-text-primary | no |
| 35 | `isMe ? '1px solid rgba(230,57,70,0.25)' : '1px solid var(-` | 'me' row border (alpha 25%) | DEMOTE | --color-lx-border | yes |
| 50 | `isMe ? 'var(--color-lx-accent-red)' : 'var(--color-lx-t` | 'me' rank number | DEMOTE | --color-lx-text-primary | no |
| 60 | `lor: isMe ? 'var(--color-lx-accent-red)' : 'var(--color-lx-t` | 'me' name | DEMOTE | --color-lx-text-primary | no |

### `src/components/vocab/NewSyllabusesModal.tsx` (4)

| line | snippet | element | label | target | HC |
|---|---|---|---|---|---|
| 124 | `background: on ? 'rgba(230,57,70,0.10)' : 'var(--color-lx-` | syllabus option selected bg tint (alpha 10%) | DEMOTE | --color-lx-elevated | yes |
| 125 | `olid ${on ? 'var(--color-lx-accent-red)' : 'var(--color-lx-b` | syllabus option selected border | DEMOTE | --color-lx-text-primary | no |
| 126 | `ow: on ? '0 0 0 3px rgba(230,57,70,0.1)' : 'none',` | syllabus option selected ring shadow (alpha 10%) | DEMOTE | remove | yes |
| 148 | `ient(135deg, var(--color-lx-accent-red) 0%, #c42d39 100%)',` | modal confirm button gradient bg (token + #c42d39 stop) | KEEP-CTA | - | no |

### `src/components/vocab/ProgressRing.tsx` (1)

| line | snippet | element | label | target | HC |
|---|---|---|---|---|---|
| 66 | `stopColor="var(--color-lx-accent-red)"  />` | progress arc gradient start stop (red->gold) | DEMOTE | --color-lx-text-primary | no |

### `src/components/vocab/PublicProfileSheet.tsx` (8)

| line | snippet | element | label | target | HC |
|---|---|---|---|---|---|
| 35 | `short_term: '#E63946',` | CATEGORY_ACCENT short_term badge accent (hex) | DEMOTE | --color-lx-text-secondary | yes |
| 36 | `mid_term:   '#E63946',` | CATEGORY_ACCENT mid_term badge accent (hex) | DEMOTE | --color-lx-text-secondary | yes |
| 42 | `ORY_ACCENT[category] ?? '#E63946';` | badgeAccent fallback (hex) | DEMOTE | --color-lx-text-secondary | yes |
| 206 | `background:    'rgba(230,57,70,0.1)',` | rank chip bg tint (alpha 10%) | DEMOTE | --color-lx-elevated | yes |
| 207 | `:        '1px solid rgba(230,57,70,0.3)',` | rank chip border (alpha 30%) | DEMOTE | --color-lx-border | yes |
| 215 | `or:         'var(--color-lx-accent-red)',` | rank chip text | DEMOTE | --color-lx-text-secondary | no |
| 237 | `'0 0 0 2px var(--color-lx-accent-red)',` | avatar ring (2px box-shadow) | DEMOTE | --color-lx-border | no |
| 245 | `color:      'var(--color-lx-accent-red)',` | avatar initials | DEMOTE | --color-lx-text-primary | no |

### `src/components/vocab/QuizConfigSheet.tsx` (4)

| line | snippet | element | label | target | HC |
|---|---|---|---|---|---|
| 56 | `red:       'var(--color-lx-accent-red)',` | C.red alias: Start CTA bg (357) KEEP-CTA; segmented active pill (133) + toggle on (167,168) should DEMOTE to text-primary | KEEP-CTA | - | no |
| 134 | `Shadow: '0 2px 12px rgba(230,57,70,0.28)',` | segmented active pill shadow (alpha 28%) | DEMOTE | remove | yes |
| 173 | `w: on ? '0 2px 10px rgba(230,57,70,0.28)' : 'none',` | toggle-on shadow (alpha 28%) | DEMOTE | remove | yes |
| 366 | `Shadow: '0 4px 20px rgba(230,57,70,0.35)',` | Start CTA drop shadow (alpha 35%) | DEMOTE | remove | yes |

### `src/components/vocab/ReducedOnboardingModal.tsx` (3)

| line | snippet | element | label | target | HC |
|---|---|---|---|---|---|
| 177 | `background: on ? 'rgba(230,57,70,0.10)' : 'var(--color-lx-` | option selected bg tint (alpha 10%) | DEMOTE | --color-lx-elevated | yes |
| 178 | `olid ${on ? 'var(--color-lx-accent-red)' : 'var(--color-lx-b` | option selected border | DEMOTE | --color-lx-text-primary | no |
| 179 | `ow: on ? '0 0 0 3px rgba(230,57,70,0.1)' : 'none',` | option selected ring shadow (alpha 10%) | DEMOTE | remove | yes |

### `src/components/vocab/SyllabusFilterRow.tsx` (5)

| line | snippet | element | label | target | HC |
|---|---|---|---|---|---|
| 90 | `background: on ? 'rgba(230,57,70,0.10)' : 'var(--color-lx-` | filter chip on bg tint (alpha 10%) | DEMOTE | --color-lx-elevated | yes |
| 91 | `olid ${on ? 'var(--color-lx-accent-red)' : 'var(--color-lx-b` | filter chip on border | DEMOTE | --color-lx-text-primary | no |
| 92 | `ow: on ? '0 0 0 3px rgba(230,57,70,0.08)' : 'none',` | filter chip on ring shadow (alpha 8%) | DEMOTE | remove | yes |
| 102 | `round: on ? 'var(--color-lx-accent-red)' : 'transparent',` | filter chip checkbox fill when on | DEMOTE | --color-lx-text-primary | no |
| 103 | `olid ${on ? 'var(--color-lx-accent-red)' : 'var(--color-lx-t` | filter chip checkbox border when on | DEMOTE | --color-lx-text-primary | no |

### `src/components/vocab/UpgradeModal.tsx` (2)

| line | snippet | element | label | target | HC |
|---|---|---|---|---|---|
| 20 | `red:      'var(--color-lx-accent-red)',` | C.red alias: only used for Upgrade link CTA bg (84) | KEEP-CTA | - | no |
| 85 | `Shadow: '0 4px 18px rgba(230,57,70,0.3)',` | Upgrade CTA drop shadow (alpha 30%) | DEMOTE | remove | yes |

### `src/components/vocab/onboarding/ui.tsx` (1)

| line | snippet | element | label | target | HC |
|---|---|---|---|---|---|
| 41 | `background: 'var(--color-lx-accent-red)',` | PrimaryButton bg | KEEP-CTA | - | no |

### `src/components/vocab/wrap/LexiWrap.tsx` (4)

| line | snippet | element | label | target | HC |
|---|---|---|---|---|---|
| 20 | `muted: '#B0B0B0', red: '#E63946', gold: '#F4A828',` | LX.red hex alias: Btn CTA bg (38); other uses are glows/slider/emblem (75,81,109,151,202,215) should DEMOTE/remove | KEEP-CTA | - | yes |
| 38 | `'0 10px 30px -12px rgba(230,57,70,.7)' }}` | Wrap CTA drop shadow (alpha 70%) | DEMOTE | remove | yes |
| 47 | `rop-shadow-[0_0_8px_rgba(230,57,70,.6)]" />` | Wrap logo drop-shadow glow (alpha 60%) | DEMOTE | remove | yes |
| 84 | `op-shadow-[0_0_24px_rgba(230,57,70,.9)]" />` | Wrap intro logo drop-shadow glow (alpha 90%) | DEMOTE | remove | yes |

### `src/features/last-word/__tests__/asset-checks.test.ts` (1)

| line | snippet | element | label | target | HC |
|---|---|---|---|---|---|
| 175 | `text>A</text><path fill="#E63946"/></svg>', { currentColor:` | vitest asserts hard-coded hex in a bad-SVG fixture string; not UI | EXCLUDE | test fixture | yes |

### `src/features/last-word/last-word.css` (1)

| line | snippet | element | label | target | HC |
|---|---|---|---|---|---|
| 5 | `d: #B0B0B0; --lw-accent: #E63946; --lw-gold: #F4A828;` | --lw-accent definition (hex). Drives focus/selection/eyebrow (demote) AND .lw-primary CTA (44) + incorrect states (156,165,166): split into --lw-cta / --lw-danger | DEMOTE | --color-lx-text-primary | yes |

### `src/features/last-word/presentation/SemanticChamber.tsx` (2)

| line | snippet | element | label | target | HC |
|---|---|---|---|---|---|
| 30 | `nst CRIMSON = new Color('#E63946');` | CRIMSON THREE.Color for 3D node/lights (hex; WebGL needs literal ivory #F5F5F5) | DEMOTE | --color-lx-text-primary | yes |
| 201 | `scale={[1, 3, 1]} color="#E63946" />` | Lightformer rim-light colour in fallback environment (hex) | DEMOTE | remove | yes |

## Judgment calls

- **Games hub: three red play buttons** (GamesHubScreen 189/298/439, Last Word / Word Hunt / Word Charge cards) all labelled KEEP-CTA, but a screen should have one primary CTA. Recommend one red (today's round) and the other two demoted to elevated/secondary buttons.
- **Active nav (BottomNav, DesktopSidebar, StudyScreen/PracticeScreen tab underline)**: demoted to `--color-lx-text-primary`; glows/drop-shadows removed. Not CTA, not error.
- **Timers at low time (WordChargeScreen 976/989, Quiz TimerBar 786) and the Word Charge red vignette (1282)**: ring/digits kept as KEEP-ERROR (urgency/danger), vignette removed. Could be demoted if "danger" is read strictly as wrong-answer only.
- **Result rings / "Missed" counts (FlashcardScreen 102/127/170, ReviewScreen "Missed it", ChargeResults "Wrong")**: KEEP-ERROR because they represent wrong/missed answers. FlashcardScreen 102 (score <40% ring) is the weakest case.
- **Selected/chosen states (practice letters/themes, onboarding options, syllabus chips, filter chips, tapped demo cards)**: red was used as "selected". Demoted to `--color-lx-text-primary` border + `--color-lx-elevated` bg; ring shadows removed. Quiz option SELECTED (pre-reveal) is demoted, WRONG option stays KEEP-ERROR.
- **Leaderboard "me" highlight and rank 1/2/3 podium** (LeaderboardScreen, MiniLeaderboard, SlideScoring): all demoted to text-primary/border/elevated. Gold/silver podium colours untouched.
- **Streak flame, hearts (lives), mastered chip, progress bars/rings (red->gold gradients)**: all DEMOTE (flame/progress -> text-primary, alive heart -> text-primary, mastered chip -> elevated + text-primary, low-mastery fallback -> text-muted). Progress gradients lose the red stop.
- **Struggling / repeat-offender surfaces (ReviewTab alias+72, BriefingCards 27, SlideReview 148/178)**: KEEP-ERROR on the premise they list wrong answers; arguably should demote to text-secondary. `lx-accent-red` alias rows (ReviewScreen 41, ReviewTab 20, QuizScreen 126, QuizConfigSheet 56, LexiWrap 20, UpgradeClient 19, UpgradeModal 20, last-word.css 5) mix CTA/error/demote uses; the non-counted `C.red` call sites need per-site decisions (listed in each row).
- **Confetti / celebration (Celebration.tsx 43 RED fleck, BadgeCelebration 81/353, StepWelcome orbs/halo)**: red removed (confetti colour dropped from FLECK_COLORS; glows removed). Badge accent for short/mid-term becomes text-secondary.
- **Required-field asterisk (AccessRequestSheet 329)** kept as KEEP-ERROR (validation marker); **Last Word (`--lw-accent`, SemanticChamber CRIMSON)**: one variable currently serves CTA, focus, selection and incorrect, so it is labelled DEMOTE and must be split into cta/danger variables; the 3D scene needs a literal ivory hex. `src/app/app/page.tsx` read: it is the LexiCore APK download page (uses `lx-word`, LexiCore fonts), so counted as LexiCore; its single red button is KEEP-CTA.
