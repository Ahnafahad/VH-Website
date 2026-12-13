# S1 tokens: student LMS colour tokens

Source of truth: `src/components/lms/tokens.ts`. Pure values, no `use client`. Scope: `src/components/lms/**`, `src/app/dashboard/**`. Use counts are literal occurrences before the S2 refactor (411 hex + 174 rgba). Case variants and `0.5`/`0.50` are merged.

Tailwind arbitrary classes (`text-[#A86E58]`) cannot read TS constants, so they keep their hex; after S2, 279 hex + 2 rgba remain, all inside `[...]` classes. Each matches a token below.

## Token table

| Token | Value | Uses | Role |
|---|---|---|---|
| PAGE_BG | #1A0507 | 42 | Dark page background of every student LMS screen; also the dark ink on light surfaces (alias INK_ON_LIGHT) |
| INK | #FAF5EF | 65 | Primary text on the dark page; also the cream paper / input fill on light surfaces (alias PAPER) |
| ACCENT | #D4B094 | 61 | Beige accent: emphasis text, primary button fill, active borders (on dark) |
| ACCENT_HOVER | #C9A07E | 2 | Hover fill of the beige primary button |
| ACCENT_DIM | #C4A08A | 3 | Small helper text on light cards (near-duplicate of ACCENT) |
| MUTED | #A86E58 | 62 | Secondary / label text on light surfaces |
| MUTED_DEEP | #6F4A43 | 2 | Body-ish message text on light surfaces |
| MUTED_SOFT | #8B655D | 1 | Helper text on light surfaces |
| INK_SOFT | #3D1A0E | 4 | Body text on light cards (booking) |
| INK_SOFT_ALT | #3D1517 | 1 | Body text on light cards (assignment); near-duplicate of INK_SOFT |
| BRAND_RED | #760F13 | 40 | Brand red: links, buttons, focus on light surfaces |
| BRAND_RED_DARK | #5A0B0F | 33 | Hover state of brand red |
| RECORD_RED | #D62B38 | 1 | Recording-player icon |
| RULE | #E8DDD5 | 37 | Hairline / border on light surfaces |
| RULE_SOFT | #F0E8E0 | 8 | Faint divider on light surfaces |
| BORDER_FIELD | #E1D4CB | 2 | Form field / ghost button border on light surfaces |
| BORDER_STRONG | #D8C7BA | 2 | Outlined button border on light surfaces |
| SURFACE_PAPER | #F7F4F0 | 2 | Light page background (recording player) |
| SURFACE_TINT | #F5EDE3 | 2 | Light chip / hover fill |
| SURFACE_HOVER | #F4ECE5 | 2 | Light hover fill (outlined button) |
| SURFACE_VIEWER | #F2EBE3 | 2 | Material viewer page background |
| OK | #7DDFA3 | 10 | Success / reviewed / live (on dark) |
| DANGER | #FF8A8F | 4 | Error / overdue / urgent (on dark) |
| SUBJECT_ENGLISH | #8FAED1 | 2 | Subject accent: English |
| SUBJECT_MATH | #8FCBB0 | 2 | Subject accent: Math |
| SUBJECT_ANALYTICAL | #D4956E | 2 | Subject accent: Analytical |
| SUBJECT_ACCOUNTING | #D1B98F | 2 | Subject accent: Accounting |
| SUBJECT_ECONOMICS | #B18FD1 | 2 | Subject accent: Economics |
| SUBJECT_BUSINESS | #D18FA8 | 2 | Subject accent: Business Studies |
| PEN_YELLOW | #FFD500 | 1 | Material viewer pen colour |
| PEN_GREEN | #22C55E | 1 | Material viewer pen colour |
| PEN_BLUE | #3B82F6 | 1 | Material viewer pen colour |
| PEN_PINK | #EC4899 | 1 | Material viewer pen colour |
| PEN_BLUE_DEEP | #1D4ED8 | 1 | Material viewer pen swatch (blue) |
| PEN_GREEN_DEEP | #15803D | 1 | Material viewer pen swatch (green) |
| SLATE_INK | #0F172A | 2 | Attendance panel text (generic slate, light-theme leftover) |
| SLATE_MUTED | #6B7280 | 1 | Attendance panel label (generic slate) |
| SLATE_FAINT | #9CA3AF | 1 | Attendance panel empty text (generic slate) |
| SLATE_RULE | #E5E7EB | 1 | Attendance panel card border (generic slate) |
| RULE_16 | rgba(212,176,148,0.16) | 46 | Hairline rule on the dark page |
| ACCENT_08 | rgba(212,176,148,0.08) | 3 | Active chip fill |
| ACCENT_10 | rgba(212,176,148,0.10) | 2 | Selected row fill |
| ACCENT_24 | rgba(212,176,148,0.24) | 2 | Dashed / idle chip border |
| ACCENT_30 | rgba(212,176,148,0.30) | 1 | Locked banner border |
| ACCENT_32 | rgba(212,176,148,0.32) | 2 | Banner / highlighted row border |
| ACCENT_40 | rgba(212,176,148,0.40) | 5 | Accent at 40% |
| ACCENT_50 | rgba(212,176,148,0.50) | 4 | Calendar dot / focus border |
| INK_64 | rgba(250,245,239,0.64) | 44 | Secondary text on the dark page |
| INK_60 | rgba(250,245,239,0.60) | 1 | Secondary text variant (near-duplicate of INK_64) |
| INK_50 | rgba(250,245,239,0.50) | 1 | Tertiary text on the dark page |
| INK_40 | rgba(250,245,239,0.40) | 38 | Tertiary / disabled text on the dark page |
| INK_28 | rgba(250,245,239,0.28) | 1 | Separator dot between text |
| INK_24 | rgba(250,245,239,0.24) | 1 | Calendar faint text |
| SURFACE | rgba(250,245,239,0.04) | 7 | Card / tile fill on the dark page |
| SURFACE_03 | rgba(250,245,239,0.03) | 3 | Input / segmented control fill on the dark page |
| PAGE_BG_92 | rgba(26,5,7,0.92) | 2 | Sticky header scrim |
| PAGE_BG_05 | rgba(26,5,7,0.05) | 1 | Header shadow on light surfaces |
| BRAND_RED_DARK_06 | rgba(90,11,15,0.06) | 6 | Card shadow on light surfaces |
| HIGHLIGHT_YELLOW | rgba(255,213,0,0.35) | 1 | Highlighter fill |
| HIGHLIGHT_GREEN | rgba(34,197,94,0.30) | 1 | Highlighter fill |
| HIGHLIGHT_BLUE | rgba(59,130,246,0.30) | 1 | Highlighter fill |
| HIGHLIGHT_PINK | rgba(236,72,153,0.30) | 1 | Highlighter fill |

Aliases: `INK_ON_LIGHT = PAGE_BG`, `PAPER = INK`. No `WARN` token: the codebase has no amber/warning colour in these folders, so none was invented.

## Contrast table (text on its rendered background)

Ratios are WCAG 2.x relative-luminance, computed from the token values. Alpha tokens are composited over the background first. Body threshold 4.5, large text / UI 3.0. Pairs are token-level (role pairs actually used); where a token sits on both white and #FAF5EF both are listed. Nothing was fixed.

| Foreground | Background | Type | Ratio | Need | Result | Where |
|---|---|---|---|---|---|---|
| INK | PAGE_BG | body | 18.13 | 4.5 | **PASS** | all body copy, titles |
| INK_64 (blended) | PAGE_BG | body | 7.60 | 4.5 | **PASS** | secondary / tertiary text; INK_28 separator dot, INK_24 calendar faint |
| INK_60 (blended) | PAGE_BG | body | 6.75 | 4.5 | **PASS** | secondary / tertiary text; INK_28 separator dot, INK_24 calendar faint |
| INK_50 (blended) | PAGE_BG | body | 4.96 | 4.5 | **PASS** | secondary / tertiary text; INK_28 separator dot, INK_24 calendar faint |
| INK_40 (blended) | PAGE_BG | body | 3.54 | 4.5 | **FAIL** | secondary / tertiary text; INK_28 separator dot, INK_24 calendar faint |
| INK_28 (blended) | PAGE_BG | ui | 2.29 | 3.0 | **FAIL** | secondary / tertiary text; INK_28 separator dot, INK_24 calendar faint |
| INK_24 (blended) | PAGE_BG | ui | 1.99 | 3.0 | **FAIL** | secondary / tertiary text; INK_28 separator dot, INK_24 calendar faint |
| INK_64 (blended) | PAGE_BG+SURFACE | body | 7.36 | 4.5 | **PASS** | text inside tiles |
| INK_40 (blended) | PAGE_BG+SURFACE | body | 3.59 | 4.5 | **FAIL** | text inside tiles |
| ACCENT | PAGE_BG | body | 9.77 | 4.5 | **PASS** | status / emphasis text |
| OK | PAGE_BG | body | 12.12 | 4.5 | **PASS** | status / emphasis text |
| DANGER | PAGE_BG | body | 8.69 | 4.5 | **PASS** | status / emphasis text |
| SUBJECT_ENGLISH | PAGE_BG | ui | 8.56 | 3.0 | **PASS** | subject icon |
| SUBJECT_MATH | PAGE_BG | ui | 10.61 | 3.0 | **PASS** | subject icon |
| SUBJECT_ANALYTICAL | PAGE_BG | ui | 7.79 | 3.0 | **PASS** | subject icon |
| SUBJECT_ACCOUNTING | PAGE_BG | ui | 10.34 | 3.0 | **PASS** | subject icon |
| SUBJECT_ECONOMICS | PAGE_BG | ui | 7.22 | 3.0 | **PASS** | subject icon |
| SUBJECT_BUSINESS | PAGE_BG | ui | 7.68 | 3.0 | **PASS** | subject icon |
| PAGE_BG | ACCENT | body | 9.77 | 4.5 | **PASS** | primary button label |
| PAGE_BG | ACCENT_HOVER | body | 8.25 | 4.5 | **PASS** | primary button label (hover) |
| INK_ON_LIGHT | PAPER (#FAF5EF) | body | 18.13 | 4.5 | **PASS** | light-surface text |
| MUTED | PAPER (#FAF5EF) | body | 3.85 | 4.5 | **FAIL** | light-surface text |
| MUTED_DEEP | PAPER (#FAF5EF) | body | 7.08 | 4.5 | **PASS** | light-surface text |
| MUTED_SOFT | PAPER (#FAF5EF) | body | 4.71 | 4.5 | **PASS** | light-surface text |
| INK_SOFT | PAPER (#FAF5EF) | body | 14.32 | 4.5 | **PASS** | light-surface text |
| INK_SOFT_ALT | PAPER (#FAF5EF) | body | 14.70 | 4.5 | **PASS** | light-surface text |
| BRAND_RED | PAPER (#FAF5EF) | body | 10.48 | 4.5 | **PASS** | light-surface text |
| BRAND_RED_DARK | PAPER (#FAF5EF) | body | 13.01 | 4.5 | **PASS** | light-surface text |
| ACCENT_DIM | PAPER (#FAF5EF) | body | 2.22 | 4.5 | **FAIL** | light-surface text |
| INK_ON_LIGHT | white | body | 19.65 | 4.5 | **PASS** | light-surface text |
| MUTED | white | body | 4.17 | 4.5 | **FAIL** | light-surface text |
| MUTED_DEEP | white | body | 7.67 | 4.5 | **PASS** | light-surface text |
| MUTED_SOFT | white | body | 5.10 | 4.5 | **PASS** | light-surface text |
| INK_SOFT | white | body | 15.53 | 4.5 | **PASS** | light-surface text |
| INK_SOFT_ALT | white | body | 15.93 | 4.5 | **PASS** | light-surface text |
| BRAND_RED | white | body | 11.36 | 4.5 | **PASS** | light-surface text |
| BRAND_RED_DARK | white | body | 14.10 | 4.5 | **PASS** | light-surface text |
| ACCENT_DIM | white | body | 2.40 | 4.5 | **FAIL** | light-surface text |
| BRAND_RED | SURFACE_TINT | body | 9.80 | 4.5 | **PASS** | count chip |
| MUTED | SURFACE_PAPER | body | 3.80 | 4.5 | **FAIL** | recording player |
| MUTED | SURFACE_VIEWER | body | 3.53 | 4.5 | **FAIL** | material viewer |
| INK_ON_LIGHT | SURFACE_VIEWER | body | 16.63 | 4.5 | **PASS** | material viewer |
| RECORD_RED | SURFACE_PAPER | ui | 4.49 | 3.0 | **PASS** | recording icon |
| SLATE_INK | PAGE_BG | body | 1.10 | 4.5 | **FAIL** | StudentAttendancePanel on dark page: stat values / card titles |
| SLATE_MUTED | PAGE_BG | body | 4.06 | 4.5 | **FAIL** | StudentAttendancePanel on dark page: stat labels |
| SLATE_FAINT | PAGE_BG | body | 7.74 | 4.5 | **PASS** | StudentAttendancePanel on dark page: empty message |
| SLATE_RULE | PAGE_BG | ui | 15.87 | 3.0 | **PASS** | attendance card border |

## Failures: 12

- SLATE_INK on PAGE_BG: 1.10 (need 4.5) — StudentAttendancePanel on dark page: stat values / card titles
- INK_24 (blended) on PAGE_BG: 1.99 (need 3.0) — secondary / tertiary text; INK_28 separator dot, INK_24 calendar faint
- ACCENT_DIM on PAPER (#FAF5EF): 2.22 (need 4.5) — light-surface text
- INK_28 (blended) on PAGE_BG: 2.29 (need 3.0) — secondary / tertiary text; INK_28 separator dot, INK_24 calendar faint
- ACCENT_DIM on white: 2.40 (need 4.5) — light-surface text
- MUTED on SURFACE_VIEWER: 3.53 (need 4.5) — material viewer
- INK_40 (blended) on PAGE_BG: 3.54 (need 4.5) — secondary / tertiary text; INK_28 separator dot, INK_24 calendar faint
- INK_40 (blended) on PAGE_BG+SURFACE: 3.59 (need 4.5) — text inside tiles
- MUTED on SURFACE_PAPER: 3.80 (need 4.5) — recording player
- MUTED on PAPER (#FAF5EF): 3.85 (need 4.5) — light-surface text
- SLATE_MUTED on PAGE_BG: 4.06 (need 4.5) — StudentAttendancePanel on dark page: stat labels
- MUTED on white: 4.17 (need 4.5) — light-surface text

Known failure confirmed: `StudentAttendancePanel.tsx` uses dark slate text (#0F172A, #6B7280, #9CA3AF) on the dark `PAGE_BG`; it is effectively unreadable. Fix is a later step.
