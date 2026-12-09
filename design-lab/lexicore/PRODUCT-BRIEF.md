# LexiCore: Product Brief for Competitor Analysis

**Version:** v1 (2026-12-09). Written fast from the codebase. A v2 with file-level evidence for every claim is in progress.
**Who this is for:** anyone comparing LexiCore with other vocabulary apps (Magoosh, Vocabulary.com, Quizlet, Anki, Memrise, Duolingo, Kaplan/Manhattan GRE flashcards, IELTS apps), and anyone planning the move from one Bangladeshi exam to every vocabulary exam.
**How to read it:** part 1 is what LexiCore is. Part 2 lists every feature with its status and a recommendation. Part 3 covers going multi-exam (IELTS, GRE, SAT and more). Part 4 is the questions the analyst should answer.

---

## 1. What LexiCore is, in one paragraph

LexiCore is a mobile-first vocabulary trainer: a web app, an installable PWA and an Android app. It was built for Bangladeshi university-admission candidates (IBA DU, BUP, FBS) and is already used by them. It combines four things that competitors usually sell separately:
- **A real memory engine:** spaced repetition, a mastery score per word, confusion-pair tracking and adaptive quizzes.
- **Curated content:** about 1,000 words. Each has a definition, synonyms, antonyms, an example sentence, part of speech and difficulty. A second, plain-English definition and word contrasts are added on top.
- **Daily games** that reuse the same words.
- **A calm, premium design:** "scholarly, warm, quietly playful". It deliberately avoids Duolingo-style guilt streaks and casino rewards.

### Positioning claims we can defend today
1. **Learning science first, games second.** Every game, quiz and flashcard feeds the same per-word memory record. Most game-style apps don't connect play to retention. Most serious SRS apps (Anki) have no play at all.
2. **Exam-aware content model.** One word bank can belong to several syllabuses at once (many-to-many). A GRE learner and an SAT learner share overlapping words without duplicating them. **WordSmart, SAT and GRE syllabuses already exist in the database.**
3. **Deadline-aware spaced repetition.** Review intervals are capped by the learner's exam date, so nothing is scheduled for after the exam. Anki doesn't do this out of the box. Few consumer apps do.
4. **Confusion tracking.** The app records which words a learner mixes up, and it stores curated "word contrasts" (for example *affect / effect*-type pairs) to teach the difference.
5. **Respectful motivation.** Streaks, points, badges and leaderboards exist, but the brand forbids shaming. This is a real differentiator for adult learners and for parents.
6. **Cheap-phone performance.** It is built and tested to run smoothly on low-end Android. That matters in South Asia, Africa and Southeast Asia, the biggest growth markets for IELTS.
7. **Low price.** The unlimited plan costs BDT 200 (about USD 1.70), and the free tier is generous. Competitors charge USD 10–30 a month.

---

## 2. Feature inventory

Status key:
- **Live:** shipped to users.
- **Partial:** works, with known limits.
- **Internal:** admin- or script-only.

### 2.1 Learning engine

| Feature | What it does | Why it's good | Status | Recommendation |
|---|---|---|---|---|
| Spaced repetition (SRS) | Schedules each word's next review from past answers. | Proven memory method. It is the core value. | Live | Publish the algorithm in plain words. It's a trust signal in GRE/IELTS circles, where Anki is the benchmark. |
| Deadline cap | Caps review intervals at the days left before your exam (180 days after the exam passes, 365 if no date is set). | No wasted reviews after the exam. Strong for exam learners. | Live | Market this. Few competitors have it. |
| Mastery score | A per-word score that drives the home histogram and decides what to study next. | Learners see real progress, not just "cards seen". | Live | Show mastery per exam once there are several syllabuses. |
| Priority score | Ranks which words to show next (due date, weakness, difficulty). | Study time goes where it helps most. | Live | — |
| Confusion pairs | Records words a learner mixes up. | Targets the exact mistakes that cost exam marks. | Live | Turn it into a visible "words you confuse" drill. That's a marketable feature. |
| Word contrasts | Curated explanations of how two similar words differ. | Teaches nuance. GRE and SAT test exactly this. | Live (seeded by script) | Extend to every new exam's word list. |
| Alternate definitions | A second, simpler definition per word, reviewed before use. | Helps weaker readers and non-native speakers. | Partial: mostly draft, "not read anywhere yet" per the schema | Approve and show it. Valuable for IELTS learners. |
| Smart distractors | Picks wrong MCQ options that are plausibly confusable. | Harder, fairer questions than random options. | Live | — |
| Typed answers | Accepts typed recall with tolerant matching. | Active recall beats recognition. | Live | — |
| Pronunciation | Text-to-speech for words. | Useful for IELTS speaking and for non-native learners. | Live (device TTS) | Add recorded or neural audio plus IPA for a premium feel. |

### 2.2 Study modes

| Feature | What it does | Status | Recommendation |
|---|---|---|---|
| Study library | Browse by unit → theme, or by letter. | Live | Add "browse by exam" and "browse by frequency" once exams are added. |
| Flashcards | A themed card that flips, with self-rating that feeds the SRS. | Live | — |
| Review | A daily due-words queue with a consecutive-wrong guard. | Live | — |
| Practice builder | Choose units or letters, then quiz on them. | Live | Add "practice by exam section" (GRE verbal, SAT reading). |
| Adaptive quiz | An AI-generated MCQ quiz from your words, with a timer, a pass threshold and bonus points. | Live | Generation uses external LLMs (DeepSeek, with Gemini as fallback). Track cost per quiz before scaling. |
| Onboarding diagnostic | A short recall test that places the learner and picks a starting level. | Live | Per-exam diagnostics will be needed. |

### 2.3 Games (all reuse the learner's own words)

| Game | What it is | Status | Recommendation |
|---|---|---|---|
| Word Hunt | Daily puzzle: guess the word from clues. | Live | A "Wordle for vocabulary". Good for sharing and virality. Add share cards. |
| Word Charge | Swipe-speed game on word connotation (positive/negative), with lives, a timer and combos. | Live | Connotation is hand-curated per word. New exam words need this field filled in. |
| Last Word | A 3D chamber game with content sets and difficulty tiers. | Live | It is the showpiece. Needs a low-end-device fallback check before a global launch. |

### 2.4 Motivation and retention

| Feature | Status | Notes and recommendation |
|---|---|---|
| Points | Live | Earned from study, quizzes and games. Kept modest by design. |
| Daily streak | Live | Has evening reminders and a weekly digest. No guilt messaging. Keep it that way: it's on-brand and a differentiator. |
| Badges (30+) | Live | Short-, mid- and long-term, plus "ultimate" tiers. They were just redesigned with premium animation (stage C). |
| Weekly leaderboard + Hall of Fame | Live | Add per-exam and per-country leagues for a global audience. |
| Public profiles | Live | — |
| Daily note from "L" | Live | A short daily message from the app's tutor persona. A warm, distinctive touch. |
| LexiWrap | Live | A year-in-review story, like Spotify Wrapped. Strong for organic sharing. |
| Push / local notifications | Live | Times currently assume Dhaka. See part 3. |

### 2.5 Access and money

| Feature | Status | Notes |
|---|---|---|
| Free plan | Live | Every word, but 20 flashcard ratings and 2 quizzes a day. |
| Unlimited plan | Live | BDT 200, with promo codes. Payment and upgrade go through a request that staff approve (manual). |
| Syllabus lock | Live | Admins can fix a cohort to one syllabus (for example a coaching batch). Strong for B2B and institutes. |
| Trial word budget per syllabus | Live | Each syllabus unlocks a set number of words on trial, in whole themes. |
| Full-access deadlines and batches | Live | Time-boxed access for coaching cohorts. |

### 2.6 Platform and quality

| Feature | Status | Notes |
|---|---|---|
| PWA install + Android app (Capacitor) | Live | Includes an in-app update prompt. No iOS app yet. |
| Offline / connection status | Partial | Shows connection state. Full offline study is not confirmed. |
| Haptics and sound | Live | User-toggleable. |
| Accessibility | Live | Reduce motion, large text, WCAG 2.2 AA target, light and dark themes. |
| Motion system | Live (stage C) | A press/answer/points/streak/celebrate hierarchy, kept under a strict performance budget. |
| Telemetry + error logs | Live | In-house. No third-party analytics. |
| Admin LMS | Internal | Staff tools for users, access, content and settings. |

---

## 3. Going multi-exam: IELTS, GRE, SAT and beyond

### 3.1 Where we are today (more ready than you might expect)
- **The data model is already multi-exam.** Words link to syllabuses many-to-many. Users follow one or more syllabuses, chosen in onboarding and editable later.
- **Syllabuses in the database:** WordSmart (805 words, the original course), **SAT** and **GRE**. 203 new SAT/GRE words were added. They were AI-drafted, then checked mechanically for quality and placed into the existing themes. Words that already existed were tagged rather than duplicated.
- **Existing users get asked about new syllabuses.** A catalogue-version check detects when a syllabus is added and asks existing users whether they want it.
- **Content tooling exists** as scripts: dedupe, QA check, seeding, alt-definition approval.

### 3.2 What blocks a global launch (the gaps)

| # | Gap | Why it matters |
|---|---|---|
| G1 | **IELTS and TOEFL don't exist yet.** | IELTS is the largest market by learner count. It tests usage, collocation and topic vocabulary (environment, education, health…), not rare words. Its list looks very different from GRE's. |
| G2 | **The structure is WordSmart's.** New words were slotted into WordSmart's units and themes. | A GRE learner sees a WordSmart course with GRE words sprinkled in, not a GRE course. Each exam needs its own path: its own order, units and "core 500 / advanced". |
| G3 | **Word fields are thin for other exams.** | Missing: IPA, audio, collocations, CEFR level (key for IELTS), frequency per exam, more than one example per word, and multiple senses (GRE often tests a word's second meaning). |
| G4 | **Question types are generic MCQ.** | GRE needs text completion and sentence equivalence. SAT needs words in context. IELTS needs collocations, gap-fills and paraphrase. These are what make an app feel exam-specific. |
| G5 | **Bangladesh is hard-coded.** | Dhaka time for daily limits and reminders, BDT pricing, manual payment approval, IBA/BUP/FBS copy, admission-cohort features. |
| G6 | **Payments are manual.** | Global users need instant card, Apple/Google, or local-wallet checkout with regional pricing. |
| G7 | **Sign-in is Google only.** | Add email (magic link) and Apple. Apple is required for an iOS app. |
| G8 | **No iOS app.** | GRE and SAT learners skew iPhone (US, India's top tier, the Gulf). |
| G9 | **Content cost and quality at scale.** | 1,000 words were checked by hand. A multi-exam bank is 5,000–10,000 words. That needs an AI-draft → automatic QA → human review pipeline with an admin UI, not scripts. |
| G10 | **Quiz generation calls an LLM per quiz.** | Cost and latency grow with users. Pre-generate and cache question banks per word. |
| G11 | **English-only interface.** | Explanations in the learner's first language (Hindi, Arabic, Vietnamese, Spanish, Bangla…) are a big edge for IELTS markets. |
| G12 | **Licensing.** | Check that word lists and any WordSmart-derived content can be used commercially worldwide. The "WordSmart" name is a published book series. |

### 3.3 The plan: how it proceeds

**Phase 0: decide (1–2 weeks, no code).**
- Pick the launch exam(s). Recommendation: **IELTS first.** It is the biggest market, a natural fit for our South Asia base and cheap-phone strength, and the least served by premium design. **GRE second.** Our current word style already fits it, and learners pay more.
- Confirm the content licence for every list (G12).
- Decide pricing per region and the business model (B2C subscription vs B2B for coaching centres; the syllabus lock already supports B2B).
- Run the competitor analysis (part 4) to confirm the positioning.

**Phase 1: content foundation (3–6 weeks).**
- Add the missing word fields (G3): IPA, collocations, CEFR, per-exam frequency rank, more examples, senses.
- Give each syllabus its own course structure (G2): a syllabus-owned unit/theme order instead of WordSmart's.
- Build the content pipeline (G9): AI draft → automatic QA (the existing QA script, extended) → human review in an admin screen → publish.
- Produce the IELTS core list (about 1,500–2,000 words, topic-grouped). Finish and properly structure GRE (about 1,000–1,500) and SAT (about 1,000).

**Phase 2: exam-specific practice (3–5 weeks).**
- New question types per exam (G4): GRE text completion and sentence equivalence; SAT words in context; IELTS collocation, gap-fill and paraphrase.
- Pre-generated, cached question banks (G10).
- Per-exam diagnostic and per-exam mastery dashboard ("you know 62% of GRE core").

**Phase 3: go global (3–6 weeks, can run alongside phase 2).**
- Timezone-aware days, reminders and leaderboards (G5).
- Automated payments with regional pricing (G6).
- Email and Apple sign-in (G7), then an iOS build (G8). Capacitor makes this mostly packaging.
- Neutral branding and copy. Remove the Bangladesh-only wording and keep a "Bangladesh admissions" syllabus as one option among many.
- Optional: first-language explanations for the top 3–5 markets (G11).

**Phase 4: launch and learn.**
- Soft launch in 1–2 markets (for example India or Nepal for IELTS).
- Measure day-7 and day-30 retention, words mastered per week and trial-to-paid conversion. The in-house telemetry already exists.
- Add the next exams (TOEFL, PTE, Duolingo English Test, GMAT, CAT) as syllabuses. After phase 1, each new exam is mostly a content job, not an engineering job.

### 3.4 Effort shape
- Engineering is mostly done for "words belong to exams". What's left is **per-exam structure, richer word data, exam-specific question types, and global plumbing (time, money, login, iOS).**
- **Content is the long pole.** Quality per word is the moat: it is what Anki decks and AI-only apps lack.

---

## 4. Questions for the competitor analyst

1. For each target exam (IELTS, GRE, SAT, TOEFL), who are the top 5 vocabulary apps? Record their price, word count, rating, platforms and question types.
2. Which competitors have: deadline-aware SRS, confusion tracking, word contrasts, exam-specific question types, games tied to SRS, and first-language explanations?
3. What do the 1–3-star reviews of Magoosh, Vocabulary.com, Quizlet and Anki complain about? Those complaints are our opening.
4. What do learners pay in each region (India, Nepal, Pakistan, Nigeria, Vietnam, Gulf, US)?
5. How big is the B2B opportunity: coaching centres buying cohort access (we already have cohort locking)?
6. Which IELTS word lists are standard (the Academic Word List, Cambridge and similar), and what are their licence terms?
7. Is "calm and premium, no guilt" a message that wins, or do learners in these markets want harder gamification?

---

*Sources for v1: schema (`src/lib/db/schema.ts` vocab tables), `src/lib/vocab/*` (srs, plan, quiz-generator, syllabus-prompt), `scripts/seed-*-syllabus*`, `PRODUCT.md`, and stage A–C work in this branch. Figures marked "about" are estimates. v2 will confirm word counts per syllabus from the live database and add file references for every row.*
