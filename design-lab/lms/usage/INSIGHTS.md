# LMS usage — what students and staff need (last 90 days)

Source: `usage.json` (aggregated counts, pulled 2026-12-13 by the local agent). Population: 223 students, 5 instructors, 4 admins, 1 super admin. 105 students opened the LMS dashboard.

## Students

| Signal | Number | What it means |
|---|---|---|
| Median time on `/dashboard` | **5 s** | The dashboard is a **launcher**, not a place to read. People land, pick, leave. |
| Top exits from the dashboard | Mocks 590 · Sprint 582 · subjects ~1,570 combined · Leaderboard 322 · Essays 257 · Redline 204 · Tests 158 · a class 150 · LexiCore 135 | The big tools sit at the **bottom** of today's page ("study tools & support"). They must be at the top. |
| Materials | **2,873 views**, 61 users open one; flow is dashboard → subject → material → subject → next material | Reading lecture sheets is the core job. Subject pages (median 3–5 s) are only a menu. Students need **"continue reading"** and **one tap to a subject's latest sheets**. |
| Subjects used | Math 650 · Business Studies 642 · English 547 · Economics 436 · Accounting 420 · Analytical 98 | FBS subjects are as big as IBA ones. The subject list is product-specific and must stay prominent. |
| Leaderboard | 355 views, 49 users, 12 s dwell | Popular and read. Keep a compact snippet. |
| Progress page | 36 views, but **32 s** dwell | Few go there, but those who do read it. Reachable, not on home. |
| Homework | 2 assignments in 90 days, 13 submissions | **Barely used.** Show only when something is due. |
| Recordings | 61 watch rows, **all under 10 %** | Practically unused (or tracking broken — check). Do not feature. |
| Classes | 72 present offline vs 14 online | Classes are **mostly in person**. A big countdown with a "Join" button helps few. Show next class as one line; "Join" only when it is online and live. |
| Booking / attendance pages | 16 / 34 views | Low. A link in the nav is enough. |
| Device | **desktop 67 %**, mobile 22 %, tablet 10 % | **Change from the plan:** design desktop first, phone second (still good). |
| Hours (Dhaka) | peaks 14–16 h and 21–23 h, busy until 1 am | Late-night study. The dark theme is right. |
| Return | 46 of 105 came on ≤ 2 days; ~45 came back on 7–33 days | A real core of daily users. They need speed and "where was I". |
| Errors | `material_load_failed` 23 (12 users), `client_error` 90 (20 users) | Material reliability matters more than decoration. |

## Staff

| Signal | Number | What it means |
|---|---|---|
| Top pages | Today 378 · Overview 331 (3 users) · Tests 266 · Classes 255 · **Essays 529 combined** (list 139, detail 186, mark 204) · Materials 188 · Mocks 96 · Homework 88 · Sprint live 63 | Essay marking is the **biggest single workflow**. Today and Classes are the daily base. |
| Top flows | essay mark ↔ essay detail 265 · Today → Classes 125 · Tests → a test 105 · Classes → Materials 53 · Materials → Homework 29 | Staff bounce between list and detail. They need a **work queue** with "next item" and direct links, not a menu. |
| Actions | class_updated 64 · material_uploaded 53 | Updating classes and uploading sheets are the main writes. |
| Device | **desktop 76 %** | Desktop first. Phone only for quick checks. |
| Hours | 12–17 h | Daytime work. |
| Roles | 5 instructors 1,167 views · 2 admins 1,316 · 1 super admin 801 | Instructors land on Today (`INSTRUCTOR_HOME`). Admins on Overview. |

## Design rules that follow

**Student home:** 1) Continue reading (last material) · 2) Subjects → latest sheets · 3) The tools students actually leave for (Mocks, Sprint, Tests, Essays, Redline, LexiCore) as a top row · 4) Next class as one line, Join only if online + live · 5) Leaderboard snippet · 6) Homework/announcements only when present. Cut: stat band, recordings tile, big countdown.

**Staff home:** a **work queue** — essays to mark (count + "mark next"), today's classes (attendance + upload sheet inline), tests/attempts to review, then quick actions (upload material, update class). Overview counts move below the queue.

**Three.js:** keep one horizon moment on the student home. With 67 % desktop it can be a wider band; still poster-first and skipped on slow devices.

## Caveats
- Recording watch data shows only 0–9 % bands; tracking may be broken. Verify before cutting recordings for good.
- 90-day window during one term; FBS/IBA mix may change by season.
