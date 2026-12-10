# LexiCore: Designer Brief

For: a professional UX planner / information architect.
Purpose: you read this pack and come back with a plan. This is the master document; read it first.

---

## 1. What LexiCore is

LexiCore is a vocabulary-learning product built around spaced repetition, flashcards, quizzes and short daily games. Today it serves one market: Bangladeshi students preparing for university admission tests (IBA, BUP, FBS), with a curated list of roughly 800 words organised Unit > Theme > Word, plus a smaller SAT/GRE word set. Tomorrow it should serve many exams (IELTS, GRE, SAT and others) and many word lists under one roof. It ships three ways from one codebase: an Android app (Capacitor wrapper), an installable PWA, and desktop web. Most users are on mid- and low-end Android phones on uneven mobile data.

## 1a. Who uses it

- **Primary learner:** a school-leaver or first-year student in Bangladesh preparing for an admission test, usually on a mid- or low-end Android phone, often on mobile data, studying in short sessions between classes or coaching.
- **Next learners:** self-studying test-takers for IELTS, GRE, SAT and similar, in Bangladesh first and later elsewhere.
- **Staff and teachers:** use an admin area that is out of scope for this brief. Their features appear in `03` only where they change what a learner sees.
- Sign-in today is Google only; email code and Apple sign-in exist behind flags (see `03`).

## 1b. Facts worth knowing before you plan

- Day boundaries (streaks, daily quotas, the daily word game) follow the Dhaka calendar day.
- Study content is Unit > Theme > Word. Every word is open to every user; the free plan limits daily flashcard ratings and quizzes, not content.
- Learning features: flashcards, theme and letter quizzes, a spaced-repetition review queue, an adaptive practice builder, an exam-style mode, and three games (Last Word, Word Hunt, Word Charge).
- Motivation features: points, streaks, badges, a leaderboard (weekly, all-time, hall of fame), a daily brief and a year-end recap.
- Some built screens are unmounted (see `02` section 0). Do not plan around them unless you want to revive them.

## 2. Goals

**Business**
- Retain learners daily and turn free users into paying ones (free plan caps flashcard ratings and quizzes per day).
- Add new exams and word lists without redesigning the app each time.
- Keep the app fast and cheap to run on low-end devices; reduce support load.

**Learner**
- Always know the one next thing to do, and do it in two taps.
- Remember words long-term (review at the right time), not just collect points.
- Feel capable and calm, never shamed or rushed.

## 3. The problem, in the client's words

The client's feedback on the current app, summarised:
- "The home screen is overwhelming, there are too many points and numbers."
- "The menu is clunky and cluttered. There are too many options."
- "Screens feel overwhelming."

What the client wants instead:
- Calm, premium, minimal, native-feeling.
- "Duolingo-style sections so it's never overwhelming": one clear path, content revealed in digestible chunks. (We do not want a Duolingo imitation; see anti-references below.)
- Fast on cheap Android phones.

## 4. What we are asking for: deliverables

1. **Feature prioritisation.** Sort every feature in `03` into core / secondary / hide (reachable but not promoted) / cut, with a short rationale for each.
2. **Information architecture and navigation model.** Where things live, how users move, what is always visible, what is one level down.
3. **Full screen list.** Each screen's purpose and its primary and secondary actions. Include sheets, modals and overlays.
4. **Key user flows.** At least: first run (signed out to first word learned), daily loop, review, play, upgrade, exam switch, offline.
5. **Content hierarchy per screen.** Low-fi wireframes or annotated lists: what is shown, in what order, what is demoted or removed.
6. **Rules for notifications, celebrations and interruptions.** What may interrupt a learner, when, how often, and how it is dismissed.
7. **A plan for scaling from one exam to many.** Exam picker, per-exam progress, shared vs per-exam features, copy that stops assuming Bangladesh/IBA.
8. **Open questions back to us.** Anything you need decided or measured.

**The planner decides the HOW.** Nothing in the current UI is sacred except the hard constraints below. You may merge, rename, move or remove screens and features, including the tab structure.

## 4a. How we will judge the plan

- A new learner reaches their first learned word in a few taps, with no wall of choices.
- Home answers one question: "what should I do now?" Everything else is one step away, not on the page.
- A returning learner can finish a daily loop (review due words, learn new ones, optionally play) without hunting through menus.
- Adding a second exam is a configuration of the same screens, not a new app.
- Every screen can be described in one sentence and has at most one primary action.
- The plan is buildable by a small team in staged releases; say what ships first.

## 4b. What the deliverables should look like

- **Prioritisation:** a table (feature, tier, rationale, effect on the daily loop, effort guess if you can).
- **IA and navigation:** a sitemap diagram plus a note on tab count, what lives in each tab, and how deep any task is (taps from Home).
- **Screens:** a list or table; one row per screen with purpose, primary action, secondary actions, entry points, exit points.
- **Flows:** diagrams or numbered steps, including the failure paths (offline, session expired, limit reached, empty states).
- **Wireframes:** low fidelity is enough. We want order and weight of content, not visual design. Visual design follows in a later stage using `04`.
- **Rules:** a table of every interruption type (toast, modal, celebration, badge, update prompt, install prompt, push notification) with trigger, frequency cap, dismissal and priority when two collide.
- **Scaling plan:** how the exam choice appears, how progress and points are kept per exam, which features are exam-specific, and how copy and onboarding adapt.
- Plain document, slides, Figma or Miro are all fine; say which in your reply.

## 5. Hard constraints (non-negotiable)

- **Performance on low-end Android.** Small bundles, few simultaneous animations, lazy images. Plans that need heavy rendering per screen will not ship.
- **Accessibility to WCAG 2.2 AA.** 44px touch targets, contrast per `04`, screen-reader and keyboard support, zoom and large text, colour-independent states.
- **Colour-role rules.** Ivory is the study action; crimson is only for play / compete / upgrade, one crimson button per screen at most; gold is only for earned rewards; red is never a fill for errors. Details in `04` section 2.
- **Motion uses transform and opacity only,** and reduced motion must be supported everywhere. Direction: "rise and settle" (see `pack/motion/`).
- **Anti-references.** Not a Duolingo imitation (no mascot-led pressure, no large virtual economy); not a generic analytics dashboard of repeated cards; no decorative luxury that slows study; no shame-based streak messaging, fake urgency or casino-like rewards.
- **Dark and light themes** both supported; dark is the default.
- **Brand fonts and 3D assets** (Sora, Cormorant Garamond, the "Brass and ink" 3D set) are reusable but optional. Use as much or as little as the plan needs.

## 5a. Things we would like you to challenge

- Is a points system needed on Home at all, or only after a session?
- Are Practice and Study really separate, or one "Learn" area with modes?
- Which of the three games earns a place, and where should games live?
- How many tabs, and should Profile and Help stay outside them?
- Do streaks, leaderboards and badges help retention here, or add noise for this audience?
- What belongs in a first session versus what is revealed later?

## 6. Current state and in-flight work

- The current app has 5 bottom tabs (Home, Study, Practice, Board, Games), with Profile and Help outside the tab bar. Full inventory in `02`.
- A UI calm-down pass is happening in parallel: 4 tabs (Home / Learn / Play / Me) and a slimmer Home. Your plan may confirm, refine or replace it.
- Screenshots in `pack/screens-current/` and `pack/screens-before/` are the pre-polish stage-B state, so they do not show the calm-down pass.
- Treat the current UI as reference, not as a requirement.
- Some features are behind flags or are built but unmounted; `02` and `03` mark these. Paid upgrades are currently closed, so the upgrade flow is partly a placeholder.

## 7. How to read this pack

Suggested order: 01, then 02, 03, 04, then browse `pack/`.

| File / folder | What it is |
|---|---|
| `00-README.md` | Short orientation and file list. |
| `01-DESIGNER-BRIEF.md` | This document: goals, problem, deliverables, constraints. |
| `02-SCREENS.md` | Inventory of every screen, sheet and overlay: routes, purpose, states, actions, copy, dependencies. |
| `03-FEATURES-FLOWS-RULES.md` | Every feature, the user flows, business rules (plans, limits, points, streaks, notifications), and known gaps. |
| `04-DESIGN-SYSTEM.md` | The written design system as it exists in code: colour, type, spacing, motion, 3D assets, components, accessibility. |
| `tokens.json` | Design tokens (colours for both themes, type, spacing, radius, motion) in machine-readable form. |
| `pack/README.md` | Index of the pack folder. |
| `pack/screens-current/` | Screenshots at 390px, dark and light, plus fold crops. |
| `pack/screens-before/` | Earlier "before" screenshots of the same screens. |
| `pack/contact-sheets/` | Key design decision sheets (colour, motion, 3D direction). |
| `pack/assets/` | 3D stills (WebP) and SVG icons and marks. |
| `pack/fonts/` | Sora and Cormorant Garamond (OFL licence included). |
| `pack/motion/` | Interactive motion lab, motion tokens, micro-interaction specs. |
| `pack/tokens/` | Token JSON and the CSS token blocks. |

## 7a. Out of scope

- Visual redesign and final UI design (a later stage; the system in `04` is the starting point).
- The admin and staff area, other VH products (Mental Math, Online Tests) and the marketing site.
- Backend, payments and pricing decisions. Where a flow depends on them (upgrade, plans), design for the intended behaviour and flag assumptions.
- Content authoring: you may assume new exams arrive as word lists with the same Unit > Theme > Word shape unless you tell us otherwise.

## 7b. What to send back

1. Your deliverables (section 4) in one shared document or board.
2. A one-page summary: the five biggest changes you recommend and why.
3. A staged release suggestion (what ships first, what waits).
4. The open questions list, ordered by how much each blocks you.

## 8. Timeline and format

[owner to fill]

## 9. Contact

[owner to fill]
