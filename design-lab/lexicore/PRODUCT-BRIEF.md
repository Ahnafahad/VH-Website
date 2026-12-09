# LexiCore: Product Brief for Competitor Analysis

**Version:** v2 (2026-12-09). Every row was checked against the code (file references are in the appendix). v1 got a few things wrong; they're corrected here and listed at the end.
**Who it's for:** anyone comparing LexiCore with other vocabulary apps (Magoosh, Vocabulary.com, Quizlet, Anki, Memrise, Duolingo, Manhattan/Kaplan GRE flashcards, IELTS apps), and anyone planning the move from one Bangladeshi exam to every vocabulary exam.

**How to read it:**
- Part 1: what LexiCore is and why it's good.
- Part 2: every feature, with how it works, its status and a recommendation.
- Part 3: things to fix now, whatever the expansion plan.
- Part 4: going multi-exam (IELTS, GRE, SAT and more): readiness, gaps and the step-by-step plan.
- Part 5: questions for the market analyst.

Status key:
- **Live:** shipped to users.
- **Partial:** works, with known limits.
- **Staff-only:** admin screen or command-line script.
- **Expired:** built for a dated campaign that has ended.

---

## 1. What LexiCore is

LexiCore is a mobile-first vocabulary trainer. It runs on the web, as an installable app (PWA) and as an Android app. It was built for Bangladeshi university-admission candidates (IBA DU, BUP, DU FBS) and launched to them in November 2026.

- **The word bank:** about 1,000 words. That is 805 from the original "WordSmart" course plus 203 new SAT/GRE words. The exact live count still needs to be confirmed from the database.
- **Each word has:** a definition, synonyms, antonyms, an example sentence and part of speech. Most also have a plain-English short definition, a "don't confuse it with…" note and a positive/negative tone tag.
- **One memory engine** (spaced repetition plus a mastery score per word) is fed by flashcards, reviews, AI-written quizzes and two of the three games.
- **The brand:** "scholarly, warm, quietly playful". It deliberately avoids Duolingo-style guilt and casino-style rewards. The design is dark-first, with a serif for words. It was redesigned in stage C with a premium, performance-budgeted motion system.

### Why it's good: claims we can defend today

1. **Real learning science under the hood.**
   - It uses an Anki-style (SM-2) spaced-repetition scheduler and a 5-level mastery score per word that slowly fades if you stop practising.
   - Quiz answers and Word Charge play also move the memory record, not just flashcards.
   - Most game-style apps don't connect play to retention. Most serious SRS apps have no play at all.
2. **Exam-date-aware scheduling.** Review intervals are capped by the learner's exam date, so nothing is scheduled for after the exam. Anki and most consumer apps don't do this.
3. **It learns your personal mistakes.**
   - Every time you pick the wrong word, the app records the pair.
   - Once you've answered 10 questions, those exact words become the wrong options in your future quizzes.
   - Few competitors personalise the wrong options this way.
4. **Smart wrong options for everyone.** The app picks wrong options in tiers: same theme, overlapping synonyms, same part of speech, then same unit. A quality gate makes sure questions are never trivially easy.
5. **Recall, not just recognition.** Words you know well switch about half their questions to typed answers. Typed answers allow one typo for longer words.
6. **Seven question types with explanations.**
   - The types are fill-in-the-blank, analogy, correct usage, synonym, antonym, typed cloze and typed word-from-meaning.
   - Every question explains its answer afterwards.
   - The question mix gets harder as the learner advances.
   - An "Exam Mode" mimics a real test section.
7. **A genuinely original game.** Last Word is a near-synonym judgment game. A story unfolds in beats, and the best word changes as details change. Its content set is large (200 sets, about 1,570 chains) with its own mastery model and review ladder. It is the closest thing on the market to GRE sentence-equivalence training disguised as play.
8. **Its data improves the app.** About 19,000 Word Charge answers were used to measure real word difficulty, which now powers the onboarding diagnostic.
9. **Ready for several exams in the database.**
   - Words link to syllabuses many-to-many.
   - WordSmart, SAT and GRE syllabuses already exist.
   - Learners can follow several syllabuses.
   - Admins can lock a cohort to one syllabus, which suits coaching centres.
10. **Respectful motivation.** Streaks, points, 27 badges, weekly leaderboards and a Hall of Fame are all there, with no shaming messages.
11. **Built for cheap phones.** It has a strict motion and performance budget, works on a low-end Android WebView, and offers Reduce Motion and Larger Text options. That matters for the biggest IELTS growth markets (South Asia, Africa, Southeast Asia).
12. **Very low price point.** The launch plan was BDT 200 (about USD 1.70) for unlimited use. The free tier included every word, capped at 20 flashcard ratings and 2 quizzes a day.

---

## 2. Feature inventory

### 2.1 Learning engine

| Feature | How it works | Status | Recommendation |
|---|---|---|---|
| Spaced repetition | SM-2 variant with three ratings (got it / unsure / missed). Ease ranges 1.3–3.0. Intervals grow by ease. A miss resets to 1 day. Correct quiz answers count as "got it". | Live | Market it plainly. Anki users trust SM-2. Add sub-day steps for new words (today the minimum is 1 day). |
| Exam-date cap | Intervals never pass the exam date. After the date: 180-day cap. No date: 365. | Live | A headline feature. Few competitors have it. |
| Mastery score (5 levels) | A score per word from 0 to 200+: new, learning, familiar, strong, mastered. It rises with correct answers (with a bonus for recall after 30+ days) and falls with errors. It fades 2% a day after 7 idle days. | Live | Show it per exam once there are several. |
| Next-word priority | Chooses what to show next from: days since seen (30%), low accuracy (30%), overdue (20%), mastery (15%) and low exposure (5%). | Live | — |
| Confusion pairs | Records the wrong word you picked. Your past confusions become your hardest wrong options. Staff see a confusion chart. | Live | Turn it into a visible "words you mix up" drill. |
| "Don't confuse it with…" | One look-alike word per word, with a short gloss and type (sounds-alike, overlapping meaning, common misuse). 888 entries. | Partial. All are AI-drafted and unreviewed, yet they are shown to learners. | Review them before a wider launch (see part 3). |
| Short plain definition | A second, very short definition per word (805, AI-drafted, approved by script). Learners can switch to it. | Live | Good for IELTS and non-native learners. |
| Question types (7) | Fill-in-the-blank, analogy, correct usage (pick the right sentence of 3), synonym, antonym, typed cloze, typed word-from-meaning. Points from 5 to 20 by difficulty. | Live | See part 4 for the exam-specific types still needed. |
| Level-based mix | Beginner gets all fill-in-the-blank. Intermediate adds analogies. Advanced adds correct usage. Strong words switch about half their questions to typed answers. | Live | The in-quiz difficulty adjuster exists but is not wired up. Either wire it or delete it. |
| Exam Mode | Unlocks at 70% of themes. Cycles synonym, sentence completion, analogy, antonym. Labelled "IBA Style". | Live | Becomes a template for "GRE mode", "SAT mode" and so on. |
| AI question writing | One AI call writes a whole quiz, using DeepSeek with Gemini as backup and fixed templates as a last resort. A loading screen hides the wait, and generation starts early while the learner picks settings. | Live | Costs money on every quiz. Move to a reviewed, cached question bank (part 4). |
| Pronunciation | The phone's built-in speech voice (en-US, slowed slightly). | Live (basic) | Add IPA and recorded or neural audio, plus a UK voice for IELTS. |

### 2.2 Study modes

| Feature | How it works | Status | Recommendation |
|---|---|---|---|
| Study library | Units, then themes, each marked not started, cards done, quiz pending or complete. Also an A–Z letter index, a resume card and "briefing" cards ("Repeat Offenders", "Deadline File"). | Live | Add "browse by exam" and "by frequency". |
| Flashcards | A flip card with 3 ratings. Resumes where you left off. A speaker button. Learners choose what the card shows: definition style, example, synonyms, tone, look-alike. | Live | — |
| Letter study | Words by first letter, with mastery tiles and letter-only quizzes. | Live | Latin alphabet only. Fine for English exams. |
| Review | The daily due queue (up to 30 words), plus "Weak words" (missed repeatedly or low accuracy). Re-rating a word that isn't due earns no points, which stops farming. | Live | — |
| Practice builder | Choose units, themes or letters. A 10/15/20-question quiz weighted to your weakest words. | Live | Add "practice by exam section". |
| Quiz settings and runner | 10/15/20 questions. Optional timer of 15/30/45/60 seconds per question. A score ring, pass/fail (pass mark set by admin, default 70%), and a per-question explanation review. | Live | — |
| Completion bonuses | Theme quiz pass +25 (otherwise +10). Practice +10. Finishing a unit +50, once. | Live | — |

### 2.3 Games

| Game | Rules and scoring | Status | Recommendation |
|---|---|---|---|
| **Word Hunt** (daily, Wordle-style) | Guess the hidden word in 6 tries. Each guess must be used in your own sentence, which AI judges. Every wrong guess unlocks a richer clue: a distinction, then characteristics, a context sentence, the first letter, and finally multiple choice. Each guess gets closeness feedback (very close / related / same topic / opposite). Points from 500 down to 50 by the winning guess, plus up to 20 for a good sentence. Past days can be played for a quarter of the points. | Live, but **content runs out on 1 Jan 2027** (167 hand-written rounds) | Urgent: write more rounds (part 3). Very shareable, so add share cards. |
| **Word Charge** | Swipe each word as positive or negative before a 30-second timer or 3 lives run out. A "help" option shows the meaning. +1 per correct answer and +3 for every 5 in a row. It moves word mastery. 595 tone-tagged words. | Live | The server doesn't check round time (part 3). Positive/negative tone has no clear IELTS equivalent, so keep it as a general game. |
| **Last Word** | A 3D "chamber". A situation unfolds in 1–5 beats, and you pick which of 2–5 near-synonyms fits best as details shift the answer. There are best and defensible answers, hints, and a daily points cap. It has its own pair-mastery model and review ladder (7/21/60/120 days). 200 approved sets. | Live, the headline game | Link its words to the main word bank so play counts toward SRS. Build a staff screen for its content. Its format maps directly onto GRE and SAT item types. |

### 2.4 Motivation and retention

| Feature | How it works | Status | Recommendation |
|---|---|---|---|
| Points | Every source is computed on the server: daily login +5, flashcards, quizzes, games, bonuses. A per-source breakdown lives only in each feature's own tables. | Live | Keep it modest. It's on-brand. |
| Day streak | Consecutive days with any study. Tracks longest streak. A daily job resets broken streaks and sends a "streak lost" email to those who opted in. | Live | Add a gentle "streak freeze". It fits the no-shame brand. |
| Badges (27) | 4 short-term, 11 mid-term, 8 long-term and 4 hidden "ultimate" badges (e.g. 10,000 correct answers, a 90-day streak, mastering every word). Each gets a celebration animation and a queue. | Live | Several assume the WordSmart course ("The 800 Club", "8 units"). Make them per-exam. Add Last Word and Word Charge badges. |
| Leaderboards | Weekly top 20, all-time top 20, and a Hall of Fame (top 3 each week). Mini boards per game. Public profile cards. | Live | Shows real Google names, with no nickname option. Add nicknames, plus per-exam and per-country leagues, before going global. |
| Daily note from "L" | A once-a-day personal message from the app's tutor persona, written by AI from your stats (with template fallback). Shown as a "dossier". | Live | **The persona is based on "L" from the anime *Death Note*.** That's a copyright and trademark risk for a global product. Rename or rework it. |
| LexiWrap | A 7-screen year-in-review story with a learner "archetype" and a closing letter. | Expired (opened 4–5 Dec 2026 only) | Make it a yearly or exam-day feature. Good for organic sharing. |
| Reminders | Android: a 19:30 streak reminder and a "reviews due" reminder. Email: a weekly summary and streak-lost. Web push exists but only staff can send it manually. | Partial | Automate push. Use the learner's own time zone. |

### 2.5 Onboarding

| Feature | How it works | Status | Recommendation |
|---|---|---|---|
| Pre-signup funnel | Before signing in, the learner designs their own flashcard on a demo word, plays a 30–60-second adaptive tone diagnostic, reads L's verdict, then signs in. | Live | A strong "show value before signup" pattern. Keep it. |
| After signup | Restudy the words you missed, take a short repair quiz, pick an exam date, words per day and syllabuses. | Live | The diagnostic only tests word tone. Exam-specific diagnostics are needed. |
| Product tour and help | A 9-slide tour and a help FAQ. | Live | The copy says "800 words" and "IBA/BUP" throughout. |
| Funnel analytics | Tracks drop-off and time per onboarding step, with traffic source (Facebook, Instagram, WhatsApp) and device. | Staff-only | Built for the November launch window. Make the dates configurable. |

### 2.6 Access and money

| Feature | How it works | Status |
|---|---|---|
| Free plan | Every word, with 20 flashcard ratings and 2 quizzes a day (the day resets on Dhaka time). | Live |
| Unlimited plan | BDT 200 (promo codes give BDT 100), paid by bKash. The learner submits a transaction ID and screenshot, gets access right away, and staff approve or reject later. No recurring billing, receipts or other currencies. | **Expired: paid access ended 5 Dec 2026 and new upgrades are closed.** |
| Coaching-course access | Students on VH's IBA/FBS courses, and the IBA 2026-27 batch, get full access automatically. | Live, Bangladesh-specific |
| Syllabus lock | Staff can fix a cohort to one syllabus. | Live, a good base for B2B |
| Abuse limits | Hourly, daily and weekly caps on quiz generation. | Live. The limit counter lives in each server instance's memory, so it is weak at scale. |
| Sign-in | Google only, and **only @gmail.com addresses** (work and school Google accounts are refused). The Android app has native Google sign-in. | Live |

### 2.7 Platform and quality

| Feature | Status | Notes |
|---|---|---|
| Installable web app (PWA) | Live | Pages always load from the network, so there is **no offline study**. Only Last Word content is cached. |
| Android app | Partial | A thin shell that loads the website. Version 1.0, not yet on the Play Store (signing and store listing are still open). No iOS. |
| Connection handling | Live | Online, degraded and offline states, automatic retries, and database-conflict retries. |
| Haptics and sound | Live | Synthesised sound effects (Last Word has real audio files). User toggles. |
| Accessibility | Live | Reduce Motion, Larger Text, 44 px touch targets, light and dark themes. WCAG 2.2 AA is the target, not yet audited. |
| Motion system | Live (stage C) | A press, answer, points, streak, celebrate hierarchy with a strict performance budget. |
| Monitoring | Live | In-house performance and client-error telemetry, plus server error logs. No third-party analytics. |
| Tests | Partial | 22 unit-test files for vocab and Last Word. No end-to-end test of the core study loop. |

### 2.8 Staff tools

| Screen | What staff can do |
|---|---|
| Words admin | Import words by CSV or JSON. Edit units, themes and words (core fields only). |
| Users | See vocab progress. Approve access requests. |
| Payment claims | Review and approve or reject bKash claims. |
| Leaderboard | View and reset. |
| Error logs | Quiz generation, API and client errors. |
| Analytics | Daily, weekly and monthly active users, retention, churn, words studied and mastered, hardest words, confusion pairs, mastery spread, accuracy by question type, feature usage. |
| LexiCore launch dashboard | Funnel, traffic sources, devices, plus settings (quiz pass mark, ultimate badges on or off). |
| **Missing** | No screen for short definitions, look-alike words, syllabus membership, word tone, Word Hunt rounds or Last Word content. All of that is command-line only. No per-exam reports. |

---

## 3. Fix now, whatever the expansion plan

These are the most time-sensitive issues the sweep found. All are small next to the expansion.

| # | Issue | Why it matters | Effort |
|---|---|---|---|
| F1 | **Word Hunt runs out of daily puzzles on 1 Jan 2027** (23 days away). | The daily game goes blank. Habit loops break. | Content: write about 90 more rounds (3 months). |
| F2 | **Paid access ended 5 Dec 2026 and upgrades are closed.** | No revenue path until a new plan is set. | A decision plus a small code change. |
| F3 | **The weekly-summary email shows no rank, and probably 0 points.** The table it reads is never written, and the email runs after the weekly reset. | Learners get a misleading email every Sunday. | Small. |
| F4 | **AI-drafted "don't confuse it with…" notes are shown without review.** | A wrong note teaches a wrong word. That's a trust risk. | Review the 888 notes, or hide drafts. |
| F5 | **Word Charge doesn't check round time on the server.** | Scores and the leaderboard can be faked. | Small. |
| F6 | **The "800 words" copy and old word-pool numbers** drive the "words remaining" and pace figures. | The numbers learners see are wrong (the bank is about 1,000). | Small. |
| F7 | **Gmail-only sign-in.** | Blocks school and work Google accounts. | Small. |
| F8 | **The "L" persona is from *Death Note*.** | An IP risk, which grows with reach. | A brand decision. |

---

## 4. Going multi-exam: IELTS, GRE, SAT and beyond

### 4.1 What's already in place
- **The data model:** words link to syllabuses many-to-many, and learners follow one or more syllabuses (chosen in onboarding, editable later, or locked by staff).
- **SAT and GRE syllabuses exist.** 203 new words were added. They were AI-drafted, run through an automatic quality check and placed into existing themes. Words already in the bank were tagged rather than duplicated.
- **Existing users are asked about new syllabuses** automatically when the catalogue changes.
- **Content scripts exist:** dedupe, quality check, seeding, short-definition generation and approval. The Last Word pipeline (Gemini writer plus a Gemini critic, then editorial states) is the most mature content process and a model to copy.

### 4.2 What's missing (the gaps)

| # | Gap | Detail |
|---|---|---|
| G1 | **No "exam" concept** | The only concept is "syllabus". There is no per-exam goal, target score, exam date (one date per user), progress or leaderboard. |
| G2 | **The course structure is WordSmart's** | Each word sits in exactly one WordSmart unit and theme. SAT/GRE words are sprinkled through it. Study navigation, student level, the Exam Mode unlock, unit bonuses and unit badges all depend on that structure. A GRE learner gets a WordSmart course with GRE words mixed in. |
| G3 | **No IELTS or TOEFL list** | IELTS is the largest market. It tests usage, collocation, word forms and topic vocabulary, not rare words, so its list and question types look very different from GRE's. |
| G4 | **Thin word data** | Missing: IPA, audio, CEFR or band level, exam frequency, collocations, register, multiple senses (GRE often tests second meanings), word family, translations, and source or licence. The difficulty field is effectively unused (689 of 722 words have the same value). |
| G5 | **No exam-specific question types** | GRE text completion (1–3 blanks) and sentence equivalence (pick 2 of 6) need multi-blank and multi-select answers, which the answer table can't store today. SAT words-in-context needs passages. IELTS needs collocation, word-form, paraphrase and listening or spelling items. |
| G6 | **Questions are freshly AI-written every time** | No reviewed question bank, no measured item difficulty. Quality varies and cost grows with users. |
| G7 | **Bangladesh is hard-coded** | Dhaka time for every "day" (streaks, limits, Word Hunt, weekly reset). The quiz prompt says "Bangladeshi university entrance (IBA, BUP, FBS)". Help and tour copy. bKash and BDT. WhatsApp required for access requests. Cohort rules keyed to IBA batches. |
| G8 | **Payments are manual and BDT-only** | A global launch needs instant checkout, regional pricing, receipts and (for store apps) Play and App Store billing. |
| G9 | **Sign-in and apps** | Gmail only. No email or Apple sign-in. No iOS app. Android isn't on the Play Store yet. |
| G10 | **Scale** | The whole word bank loads as one cached object (fine at 1,000 words, not at 10,000). The nightly decay and weekly reset are full-table updates. The review event log grows forever. Rate limiting is in-memory. AI model names are hard-coded in 5 places. Every quiz, Word Hunt guess and daily note is a paid AI call. |
| G11 | **Content tools are scripts, not screens** | Only core word fields can be edited in the admin. A multi-exam bank of 5,000–10,000 words needs an in-app draft, check, review and publish workflow. |
| G12 | **English-only interface** | No translation layer. First-language explanations would be a big advantage in IELTS markets. |
| G13 | **Legal** | Content licence ("WordSmart" is a published book series, and the provenance of the 805 words is unverified). The *Death Note* persona. Real names on leaderboards. Retention of payment screenshots (GDPR-style rules). |

### 4.3 The plan: how it proceeds

**Phase 0: decide (1–2 weeks, no code).**
- Pick the launch exam(s). Recommendation: **IELTS first and GRE second.**
  - IELTS is the biggest market, matches our South Asia base and cheap-phone strength, and has little premium competition.
  - GRE fits our current word style and Last Word's format, and its learners pay more.
- Settle content licences for every list, the brand persona (F8) and the product name or domain outside VH.
- Choose the model and pricing: consumer subscription with regional prices, coaching-centre licences (syllabus lock is ready), or both.
- Get the competitor analysis back (part 5) to confirm positioning and price.

**Phase 1: foundations (4–6 weeks).**
- Add an **exam entity**: exam, target, date and course. Each exam owns its own course structure (units, themes, order, "core" and "advanced") instead of borrowing WordSmart's (G1, G2).
- Add the **missing word fields** (G4): IPA, audio link, CEFR or band level, frequency per exam, collocations, multiple senses and examples, source or licence.
- Build an **in-app content workflow** (G11): import → AI draft → automatic checks (extend the existing QA script) → human review screen → publish. Cover every field, look-alikes and tone included.
- Fix the scale basics (G10): load words per exam, put AI models behind one setting, use a shared rate limiter and batched jobs.

**Phase 2: content and exam practice (4–8 weeks; content runs alongside).**
- **Content:**
  - IELTS core of about 1,500–2,000 words, grouped by topic with collocations.
  - GRE restructured to about 1,000–1,500 words.
  - SAT about 1,000 words.
- **Question types (G5):**
  - GRE: text completion and sentence equivalence.
  - SAT: words-in-context with short passages.
  - IELTS: collocation, word-form, paraphrase and gap-fill.
- **Pre-generated, reviewed question banks** (G6), so AI is no longer needed live for every quiz.
- **Per-exam pieces:** a diagnostic, a mastery dashboard ("you know 62% of GRE core"), an Exam Mode, and badges per exam.
- Link Last Word words to the main bank and draft GRE/SAT-flavoured sets.

**Phase 3: go global (4–6 weeks, can overlap phase 2).**
- A time zone per learner for days, streaks, reminders and leaderboards (G7).
- Checkout with regional pricing (G8).
- Email and Apple sign-in. A Play Store release, then iOS (Capacitor makes this mostly packaging) (G9).
- Neutral copy and brand. "Bangladesh admissions" becomes one syllabus among many.
- Leaderboard nicknames and per-exam and per-country leagues.
- Optional: first-language explanations for the top 3–5 markets (G12).

**Phase 4: launch and learn.**
- Soft launch in 1–2 markets (for example India or Nepal for IELTS).
- Track day-7 and day-30 retention, words mastered per week, quiz cost per active user, and trial-to-paid conversion. The in-house analytics already covers most of this.
- Add the next exams (TOEFL, PTE, Duolingo English Test, GMAT, CAT) as syllabuses. After phase 1, each new exam is mostly a content job, not an engineering job.

### 4.4 Effort shape
- **Engineering:** the database idea ("words belong to exams") is already done. What's left is the exam entity and per-exam courses, richer word data, new question types, a content workflow and global basics (time, money, login, apps).
- **Content is the longest task, and it's the moat.** Carefully checked words, look-alikes and Last Word-style judgment items are what AI-only apps and shared Anki decks lack.

---

## 5. Questions for the competitor analyst

1. For each target exam (IELTS, GRE, SAT, TOEFL), who are the top 5 vocabulary apps? Record their price, word count, rating, platforms, offline support and question types.
2. Which competitors have:
   - exam-date-aware SRS
   - personal confusion tracking
   - "don't confuse it with" notes
   - exam-format questions (text completion, sentence equivalence, words-in-context, collocations)
   - games that feed SRS
   - first-language explanations
3. What do the 1–3-star reviews of Magoosh, Vocabulary.com, Quizlet, Anki and Duolingo complain about? That's our opening.
4. What do learners pay for exam prep in each region (India, Nepal, Pakistan, Bangladesh, Nigeria, Vietnam, the Gulf, the US)? Which payment methods do they use?
5. How big is the B2B opportunity: coaching centres buying cohort access?
6. Which IELTS and GRE word lists are standard, and what are their licence terms?
7. Does "calm and premium, no guilt" win in these markets, or do learners want harder gamification?
8. How important is offline study to the target learners? Today we have none.

---

## Appendix A: corrections from v1

| v1 said | v2 says |
|---|---|
| Unlimited plan is live | The paid window ended 5 Dec 2026, and upgrades are closed. |
| 30+ badges | 27 badges. |
| Short definitions "not read anywhere yet" | They are shown. Learners can switch to them. |
| Offline: partial | No offline study. Only Last Word content is cached. |
| Sign-in: Google only | Google, and only @gmail.com addresses. |
| Push notifications live | Only Android local reminders are automatic. Web push is sent by staff manually. |
| Android app live | Android is a website shell, version 1.0, not yet on the Play Store. |

## Appendix B: evidence (key file references, all under `src/` unless stated)

- **SRS:** `lib/vocab/srs/engine.ts:27`, `lib/vocab/srs/deadline-cap.ts`
- **Mastery:** `lib/vocab/mastery-score.ts:34-67`, `app/api/vocab/cron/decay/route.ts`
- **Confusion pairs and wrong options:** `app/api/vocab/quiz/answer/route.ts` (~322-340), `lib/vocab/distractor-selector.ts`
- **Priority:** `lib/vocab/priority-score.ts:101-113`
- **Question types and generation:** `lib/vocab/quiz-generator.ts` (types, level mix :499, typed upgrade :530, AI chain :308-350, Bangladesh prompt ~:239); points `quiz/answer/route.ts:43-51`
- **Exam Mode:** `app/api/vocab/quiz/generate/route.ts` (~:405-410, :664)
- **Syllabuses:** `lib/db/schema.ts` (`vocab_syllabuses`, `vocab_word_syllabuses`, `vocab_user_syllabuses`); `scripts/seed-sat-gre-syllabus-tags.mjs`, `scripts/seed-new-syllabus-words.mjs`, `lib/vocab/syllabus-prompt.ts`
- **Word fields:** `lib/db/schema.ts` (`vocab_words`, `vocab_word_alt_definitions`, `vocab_word_contrasts`)
- **Word Hunt:** `lib/vocab/game/*`; content end date `scripts/seed-game-rounds.mjs:30`
- **Word Charge:** `app/vocab/(shell)/games/word-charge/WordChargeScreen.tsx`, `app/api/vocab/word-charge/finish/route.ts`
- **Last Word:** `features/last-word/core/learning.ts`, `content/last-word/sets/`
- **Badges:** `lib/vocab/badges/definitions.ts`
- **Leaderboards:** `lib/vocab/leaderboard-data.ts`, `app/api/vocab/cron/weekly-reset/route.ts`, `app/api/cron/weekly-summary/route.ts`
- **Plan and payment:** `lib/vocab/plan.ts` (:14-19, :32), `lib/vocab/plan-claims.ts`
- **Sign-in:** `lib/auth.ts` (~:124-130)
- **Time:** `lib/vocab/dhaka-time.ts`
- **PWA and Android:** `next.config.ts` (~:85-140), `capacitor.config.ts`, `android/app/build.gradle`
- **Daily note:** `lib/vocab/daily-message.ts`

*Figures marked "about" are estimates. The live word count per syllabus needs one database query, which this environment can't run. A script on the Windows machine can confirm it.*
