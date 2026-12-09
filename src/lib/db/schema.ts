import { integer, real, sqliteTable, text, unique, uniqueIndex, index } from 'drizzle-orm/sqlite-core';
import { sql } from 'drizzle-orm';

// Last Word is a separate learning graph; curriculum source rows are never mutated.
export const lastWordSessions = sqliteTable('last_word_sessions', {
  id: integer('id').primaryKey({ autoIncrement: true }),
  userId: integer('user_id').notNull().references(() => users.id, { onDelete: 'cascade' }),
  clientId: text('client_id').notNull(),
  startedAt: integer('started_at', { mode: 'timestamp_ms' }).notNull(),
  completedAt: integer('completed_at', { mode: 'timestamp_ms' }).notNull(),
  score: integer('score').notNull(),
  decisionCount: integer('decision_count').notNull(),
  submission: text('submission').notNull(),
}, (t) => [unique().on(t.userId, t.clientId), index('last_word_sessions_user_idx').on(t.userId)]);

export const lastWordNodeMastery = sqliteTable('last_word_node_mastery', {
  id: integer('id').primaryKey({ autoIncrement: true }),
  userId: integer('user_id').notNull().references(() => users.id, { onDelete: 'cascade' }),
  word: text('word').notNull(),
  data: text('data').notNull(), // Versioned pure-core NodeMastery JSON.
  updatedAt: integer('updated_at', { mode: 'timestamp_ms' }).notNull(),
}, (t) => [unique().on(t.userId, t.word)]);

export const lastWordEdgeMastery = sqliteTable('last_word_edge_mastery', {
  id: integer('id').primaryKey({ autoIncrement: true }),
  userId: integer('user_id').notNull().references(() => users.id, { onDelete: 'cascade' }),
  edgeId: text('edge_id').notNull(),
  data: text('data').notNull(), // Versioned pure-core EdgeMastery JSON.
  updatedAt: integer('updated_at', { mode: 'timestamp_ms' }).notNull(),
}, (t) => [unique().on(t.userId, t.edgeId)]);

export const lastWordReviews = sqliteTable('last_word_reviews', {
  id: integer('id').primaryKey({ autoIncrement: true }),
  userId: integer('user_id').notNull().references(() => users.id, { onDelete: 'cascade' }),
  edgeId: text('edge_id').notNull(),
  dueAt: integer('due_at', { mode: 'timestamp_ms' }).notNull(),
  intervalDays: real('interval_days').notNull(),
  data: text('data').notNull(),
}, (t) => [unique().on(t.userId, t.edgeId), index('last_word_reviews_due_idx').on(t.userId, t.dueAt)]);

export const lastWordDecisions = sqliteTable('last_word_decisions', {
  id: integer('id').primaryKey({ autoIncrement: true }),
  userId: integer('user_id').notNull().references(() => users.id, { onDelete: 'cascade' }),
  sessionId: integer('session_id').notNull().references(() => lastWordSessions.id, { onDelete: 'cascade' }),
  clientId: text('client_id').notNull(),
  setId: text('set_id').notNull(),
  edgeId: text('edge_id').notNull(),
  scenarioId: text('scenario_id').notNull(),
  beatId: text('beat_id').notNull(),
  presentedWords: text('presented_words').notNull(),
  selectedWord: text('selected_word').notNull(),
  bestWord: text('best_word').notNull(),
  semanticFit: real('semantic_fit').notNull(),
  correctness: text('correctness').notNull(),
  reactionTimeMs: integer('reaction_time_ms').notNull(),
  changedSelection: integer('changed_selection', { mode: 'boolean' }).notNull(),
  previousSelection: text('previous_selection'),
  hintLevel: integer('hint_level').notNull(),
  confidence: text('confidence'),
  misconceptionTag: text('misconception_tag'),
  contentDifficulty: text('content_difficulty').notNull(),
  reviewIntervalDays: real('review_interval_days').notNull(),
  score: integer('score').notNull(),
  evidenceWeight: real('evidence_weight').notNull(),
  occurredAt: integer('occurred_at', { mode: 'timestamp_ms' }).notNull(),
  data: text('data').notNull(),
}, (t) => [unique().on(t.sessionId, t.clientId), unique().on(t.sessionId, t.scenarioId, t.beatId), index('last_word_decisions_edge_idx').on(t.userId, t.edgeId)]);

// ─── Users ────────────────────────────────────────────────────────────────────

export const users = sqliteTable('users', {
  id:        integer('id').primaryKey({ autoIncrement: true }),
  email:     text('email').notNull().unique(),
  name:      text('name').notNull(),
  // 'super_admin' | 'admin' | 'instructor' | 'student'
  role:      text('role').notNull().default('student'),
  // 'active' | 'inactive' | 'pending'
  status:    text('status').notNull().default('active'),
  studentId: text('student_id').unique(),
  batch:     text('batch'),
  class:     text('class'),
  notes:     text('notes'),
  whatsapp:          text('whatsapp'),
  isTeaching:        integer('is_teaching', { mode: 'boolean' }).default(false),
  // Read-only staff: can open every admin page but every write request is rejected (src/middleware.ts).
  readOnly:          integer('read_only', { mode: 'boolean' }).notNull().default(false),
  // Super admin "force sign-out": any JWT issued before this instant is rejected (lib/auth.ts jwt callback).
  sessionsInvalidatedAt: integer('sessions_invalidated_at', { mode: 'timestamp' }),
  // ── Avatars ────────────────────────────────────────────────────────────────
  // Exclusivity is enforced by a UNIQUE INDEX on this column (SQLite allows many
  // NULLs under a unique index), so two students can never hold the same character.
  avatarCharacterId:   integer('avatar_character_id').references(() => avatarCharacters.id, { onDelete: 'set null' }),
  // Free-text write-in when none of the offered characters appeal. Not guaranteed —
  // granted on review and availability, which is stated to the student at selection time.
  avatarCustomRequest: text('avatar_custom_request'),
  // 'pending' | 'approved' | 'rejected' — only meaningful when avatarCustomRequest is set
  avatarRequestStatus: text('avatar_request_status'),
  onboardingSkips:   integer('onboarding_skips').notNull().default(0),
  onboardedAt:       integer('onboarded_at', { mode: 'timestamp' }),
  // Site-wide push notifications (distinct from the vocab-specific
  // vocab_user_progress.pushSubscription, which is LexiCore-only).
  pushSubscription:    text('push_subscription'),
  notifyMaterials:     integer('notify_materials', { mode: 'boolean' }).notNull().default(true),
  notifyAnnouncements: integer('notify_announcements', { mode: 'boolean' }).notNull().default(true),
  notifyCommentReply:  integer('notify_comment_reply', { mode: 'boolean' }).notNull().default(true),
  // ── Global readiness (LexiCore multi-exam, spec §6.1) ─────────────────────
  // IANA zone captured from the browser (Intl…resolvedOptions().timeZone).
  // NULL = legacy user → treated as 'Asia/Dhaka' (see src/lib/time/user-time.ts).
  timezone:            text('timezone'),
  // Public leaderboard display name. NULL = fall back to a masked real name.
  nickname:            text('nickname'),
  // ISO 3166-1 alpha-2, for per-country leagues. NULL = unknown.
  countryCode:         text('country_code'),
  createdAt: integer('created_at', { mode: 'timestamp' }).notNull().default(sql`(unixepoch())`),
  updatedAt: integer('updated_at', { mode: 'timestamp' }).notNull().default(sql`(unixepoch())`),
});

// ─── User Access ──────────────────────────────────────────────────────────────
// Each row = one product a user has access to.
// Products: 'iba' | 'fbs' | 'fbs_detailed'
//   iba         → DU IBA + BUP IBA mocks
//   fbs         → DU FBS + BUP FBS mocks + accounting game
//   fbs_detailed → FBS detailed content

export const userAccess = sqliteTable('user_access', {
  id:        integer('id').primaryKey({ autoIncrement: true }),
  userId:    integer('user_id').notNull().references(() => users.id, { onDelete: 'cascade' }),
  product:   text('product').notNull(),
  active:    integer('active', { mode: 'boolean' }).notNull().default(true),
  grantedAt: integer('granted_at', { mode: 'timestamp' }).notNull().default(sql`(unixepoch())`),
  grantedBy: integer('granted_by').references(() => users.id),
}, (t) => [unique().on(t.userId, t.product)]);

// ─── Batches ──────────────────────────────────────────────────────────────────
// Reference table for named batches (e.g. '2026-27'), scoped per product.
// DB-backed replacement for the hardcoded BATCHES constant in
// src/lib/naming/taxonomy.ts (that constant stays until Wave 2 migrates the
// UI dropdowns off it — do not remove it here).

export const batches = sqliteTable('batches', {
  id:        integer('id').primaryKey({ autoIncrement: true }),
  name:      text('name').notNull(),                          // e.g. '2026-27'
  // 'iba' | 'fbs' | 'fbs_detailed' — matches userAccess.product
  product:   text('product').notNull(),
  // 'active' | 'archived'
  status:    text('status').notNull().default('active'),
  createdAt: integer('created_at', { mode: 'timestamp' }).notNull().default(sql`(unixepoch())`),
  updatedAt: integer('updated_at', { mode: 'timestamp' }).notNull().default(sql`(unixepoch())`),
}, (t) => [unique().on(t.name, t.product)]);

export type Batch       = typeof batches.$inferSelect;
export type NewBatch    = typeof batches.$inferInsert;
export type BatchStatus = 'active' | 'archived';

// ─── Avatar Characters ────────────────────────────────────────────────────────
// The catalogue students pick from. Each character is exclusive to one student —
// enforced by a unique index on users.avatar_character_id, not here.
// Artwork is added later; imageUrl stays NULL until then.

export const avatarCharacters = sqliteTable('avatar_characters', {
  id:        integer('id').primaryKey({ autoIncrement: true }),
  name:      text('name').notNull().unique(),
  // 'male' | 'female' — how the list is organised. Not a restriction on who may pick.
  gender:    text('gender').notNull(),
  // 'anime' | 'movie' | 'tv'
  source:    text('source').notNull(),
  // Where the character is from, e.g. 'Death Note'. Display only.
  origin:    text('origin'),
  imageUrl:  text('image_url'),
  // 'available' | 'retired' — retired characters stay selectable by whoever holds them
  status:    text('status').notNull().default('available'),
  createdAt: integer('created_at', { mode: 'timestamp' }).notNull().default(sql`(unixepoch())`),
});

export type AvatarCharacter    = typeof avatarCharacters.$inferSelect;
export type NewAvatarCharacter = typeof avatarCharacters.$inferInsert;

// ─── Math Scores ──────────────────────────────────────────────────────────────

export const mathScores = sqliteTable('math_scores', {
  id:                integer('id').primaryKey({ autoIncrement: true }),
  playerEmail:       text('player_email').notNull(),
  playerName:        text('player_name'),
  score:             integer('score').notNull(),
  questionsCorrect:  integer('questions_correct').notNull(),
  questionsAnswered: integer('questions_answered').notNull(),
  accuracy:          real('accuracy'),
  difficulty:        text('difficulty'),
  operations:        text('operations'),   // JSON array
  timeLimit:         real('time_limit'),
  isAdmin:           integer('is_admin', { mode: 'boolean' }).default(false),
  playedAt:          integer('played_at', { mode: 'timestamp' }).notNull().default(sql`(unixepoch())`),
});

// ─── Math Sessions ────────────────────────────────────────────────────────────
// One row per started game. Replaces math_scores for new flow but math_scores
// is still dual-written for legacy leaderboard compatibility.

export const mathSessions = sqliteTable('math_sessions', {
  id:                integer('id').primaryKey({ autoIncrement: true }),
  userId:            integer('user_id').notNull().references(() => users.id, { onDelete: 'cascade' }),
  operations:        text('operations').notNull(),      // JSON string[]
  startDifficulty:   real('start_difficulty').notNull(),
  adaptive:          integer('adaptive', { mode: 'boolean' }).notNull().default(false),
  timeLimit:         real('time_limit').notNull(),      // minutes
  totalScore:        integer('total_score').notNull().default(0),
  questionsAnswered: integer('questions_answered').notNull().default(0),
  questionsCorrect:  integer('questions_correct').notNull().default(0),
  endingSkill:       text('ending_skill'),              // JSON { addition: 2.8, ... }
  // 'in_progress' | 'complete' | 'abandoned'
  status:            text('status').notNull().default('in_progress'),
  startedAt:         integer('started_at',  { mode: 'timestamp' }).notNull().default(sql`(unixepoch())`),
  finishedAt:        integer('finished_at', { mode: 'timestamp' }),
}, (t) => [
  index('idx_math_sessions_user_started').on(t.userId, t.startedAt),
]);

// ─── Math Question Attempts ───────────────────────────────────────────────────
// One row per question answered/skipped within a session.

export const mathQuestionAttempts = sqliteTable('math_question_attempts', {
  id:             integer('id').primaryKey({ autoIncrement: true }),
  sessionId:      integer('session_id').notNull().references(() => mathSessions.id, { onDelete: 'cascade' }),
  userId:         integer('user_id').notNull().references(() => users.id, { onDelete: 'cascade' }),
  operation:      text('operation').notNull(),
  difficulty:     real('difficulty').notNull(),
  num1:           integer('num1').notNull(),
  num2:           integer('num2').notNull(),
  correctAnswer:  integer('correct_answer').notNull(),
  userAnswer:     integer('user_answer'),
  isCorrect:      integer('is_correct',   { mode: 'boolean' }).notNull(),
  wasSkipped:     integer('was_skipped',  { mode: 'boolean' }).notNull().default(false),
  responseTimeMs: integer('response_time_ms').notNull(),
  wasSuspicious:  integer('was_suspicious', { mode: 'boolean' }).notNull().default(false),
  pointsEarned:   integer('points_earned').notNull().default(0),
  answeredAt:     integer('answered_at', { mode: 'timestamp' }).notNull().default(sql`(unixepoch())`),
}, (t) => [
  index('idx_mqa_user_op_time').on(t.userId, t.operation, t.answeredAt),
  index('idx_mqa_session').on(t.sessionId),
]);

// ─── Math User Progress ───────────────────────────────────────────────────────
// Per-user rollup: totals, adaptive skill state, settings.

export const mathUserProgress = sqliteTable('math_user_progress', {
  id:                  integer('id').primaryKey({ autoIncrement: true }),
  userId:              integer('user_id').notNull().unique().references(() => users.id, { onDelete: 'cascade' }),
  totalGames:          integer('total_games').notNull().default(0),
  totalQuestions:      integer('total_questions').notNull().default(0),
  totalCorrect:        integer('total_correct').notNull().default(0),
  overallAccuracy:     real('overall_accuracy').notNull().default(0),
  bestScore:           integer('best_score').notNull().default(0),
  skillAddition:       real('skill_addition').notNull().default(2.5),
  skillSubtraction:    real('skill_subtraction').notNull().default(2.5),
  skillMultiplication: real('skill_multiplication').notNull().default(2.5),
  skillDivision:       real('skill_division').notNull().default(2.5),
  preferredDifficulty: real('preferred_difficulty').notNull().default(2.5),
  soundEnabled:        integer('sound_enabled',   { mode: 'boolean' }).notNull().default(true),
  hapticsEnabled:      integer('haptics_enabled', { mode: 'boolean' }).notNull().default(true),
  createdAt:           integer('created_at', { mode: 'timestamp' }).notNull().default(sql`(unixepoch())`),
  updatedAt:           integer('updated_at', { mode: 'timestamp' }).notNull().default(sql`(unixepoch())`),
});

// ─── Vocab Scores ─────────────────────────────────────────────────────────────

export const vocabScores = sqliteTable('vocab_scores', {
  id:                integer('id').primaryKey({ autoIncrement: true }),
  playerEmail:       text('player_email').notNull(),
  playerName:        text('player_name'),
  questionsAnswered: integer('questions_answered').notNull(),
  questionsCorrect:  integer('questions_correct').notNull(),
  totalSections:     integer('total_sections'),
  selectedSections:  text('selected_sections'),  // JSON array
  difficulty:        text('difficulty'),
  isAdmin:           integer('is_admin', { mode: 'boolean' }).default(false),
  playedAt:          integer('played_at', { mode: 'timestamp' }).notNull().default(sql`(unixepoch())`),
});

// ─── Accounting Scores ────────────────────────────────────────────────────────

export const accountingScores = sqliteTable('accounting_scores', {
  id:                    integer('id').primaryKey({ autoIncrement: true }),
  playerEmail:           text('player_email').notNull(),
  playerName:            text('player_name'),
  simpleScore:           real('simple_score').notNull(),
  dynamicScore:          real('dynamic_score').notNull(),
  totalSpeedBonus:       real('total_speed_bonus').default(0),
  lectureCoverageBonus:  real('lecture_coverage_bonus').default(0),
  questionsAnswered:     integer('questions_answered').notNull(),
  correctAnswers:        integer('correct_answers'),
  wrongAnswers:          integer('wrong_answers'),
  skippedAnswers:        integer('skipped_answers'),
  accuracy:              real('accuracy'),
  selectedLectures:      text('selected_lectures'),  // JSON array
  timeTaken:             integer('time_taken'),
  isAdmin:               integer('is_admin', { mode: 'boolean' }).default(false),
  playedAt:              integer('played_at', { mode: 'timestamp' }).notNull().default(sql`(unixepoch())`),
});

// ─── Accounting Progress ──────────────────────────────────────────────────────

export const accountingProgress = sqliteTable('accounting_progress', {
  id:                integer('id').primaryKey({ autoIncrement: true }),
  playerEmail:       text('player_email').notNull().unique(),
  masteredQuestions: text('mastered_questions').notNull().default('[]'),  // JSON array of question IDs
  lectureProgress:   text('lecture_progress').notNull().default('{}'),    // JSON map
  totalMastered:     integer('total_mastered').notNull().default(0),
  totalQuestions:    integer('total_questions').notNull().default(281),
  lastUpdated:       integer('last_updated', { mode: 'timestamp' }).notNull().default(sql`(unixepoch())`),
  createdAt:         integer('created_at', { mode: 'timestamp' }).notNull().default(sql`(unixepoch())`),
  updatedAt:         integer('updated_at', { mode: 'timestamp' }).notNull().default(sql`(unixepoch())`),
});

// ─── Registrations ────────────────────────────────────────────────────────────

export const registrations = sqliteTable('registrations', {
  id:                   integer('id').primaryKey({ autoIncrement: true }),
  name:                 text('name').notNull(),
  email:                text('email').notNull(),
  phone:                text('phone').notNull(),
  educationType:        text('education_type'),       // 'hsc' | 'alevels'
  hscYear:              text('hsc_year'),
  sscYear:              text('ssc_year'),
  aLevelYear:           text('a_level_year'),
  oLevelYear:           text('o_level_year'),
  programMode:          text('program_mode'),          // 'mocks' | 'full'
  selectedMocks:        text('selected_mocks'),        // JSON array
  mockIntent:           text('mock_intent'),           // 'trial' | 'full'
  selectedFullCourses:  text('selected_full_courses'), // JSON array
  pricingSubtotal:      real('pricing_subtotal'),
  pricingDiscount:      real('pricing_discount'),
  pricingFinalPrice:    real('pricing_final_price'),
  referralName:         text('referral_name'),
  referralInstitution:  text('referral_institution'),
  referralBatch:        text('referral_batch'),
  // 'pending' | 'contacted' | 'enrolled' | 'cancelled'
  status:               text('status').notNull().default('pending'),
  notes:                text('notes'),
  // Email delivery tracking — 'sent' | 'failed' | null (null = not attempted yet)
  studentEmailStatus:   text('student_email_status'),
  adminEmailStatus:     text('admin_email_status'),
  createdAt:            integer('created_at', { mode: 'timestamp' }).notNull().default(sql`(unixepoch())`),
  updatedAt:            integer('updated_at', { mode: 'timestamp' }).notNull().default(sql`(unixepoch())`),
});

// ─── Free Signups ─────────────────────────────────────────────────────────────
// Path A registrations — users who want free games/resources access only.
// Row in `users` is created simultaneously; this table stores the WhatsApp contact.

export const freeSignups = sqliteTable('free_signups', {
  id:        integer('id').primaryKey({ autoIncrement: true }),
  userId:    integer('user_id').references(() => users.id, { onDelete: 'cascade' }),
  name:      text('name').notNull(),
  email:     text('email').notNull().unique(),
  whatsapp:  text('whatsapp').notNull(),
  createdAt: integer('created_at', { mode: 'timestamp' }).notNull().default(sql`(unixepoch())`),
});

// ─── Type exports ─────────────────────────────────────────────────────────────

export type User         = typeof users.$inferSelect;
export type NewUser      = typeof users.$inferInsert;
export type UserAccess   = typeof userAccess.$inferSelect;
export type Registration = typeof registrations.$inferSelect;
export type FreeSignup   = typeof freeSignups.$inferSelect;
export type NewFreeSignup = typeof freeSignups.$inferInsert;

export type UserProduct = 'iba' | 'fbs' | 'fbs_detailed';
export type UserRole    = 'super_admin' | 'admin' | 'instructor' | 'student';
export type UserStatus  = 'active' | 'inactive' | 'pending';

export type MathSession         = typeof mathSessions.$inferSelect;
export type NewMathSession      = typeof mathSessions.$inferInsert;
export type MathQuestionAttempt = typeof mathQuestionAttempts.$inferSelect;
export type NewMathAttempt      = typeof mathQuestionAttempts.$inferInsert;
export type MathUserProgress    = typeof mathUserProgress.$inferSelect;
export type NewMathUserProgress = typeof mathUserProgress.$inferInsert;
export type MathOperation       = 'addition' | 'subtraction' | 'multiplication' | 'division';
export type MathSessionStatus   = 'in_progress' | 'complete' | 'abandoned';

export interface UserWithProducts extends User {
  products: UserProduct[];
  /** Holds the "Mock Access" product. Kept out of `products` so no LMS product switch/scope ever sees it. */
  mockAccess?: boolean;
  /** Holds the "FBS Mocks" product: FBS tests + mocks (and their essays), no class materials. Kept out of `products` for the same reason. */
  fbsMocks?: boolean;
}

// ══════════════════════════════════════════════════════════════════════════════
// LEXICORE — Vocabulary Learning App
// ══════════════════════════════════════════════════════════════════════════════

// ─── Content ──────────────────────────────────────────────────────────────────

export const vocabUnits = sqliteTable('vocab_units', {
  id:          integer('id').primaryKey({ autoIncrement: true }),
  name:        text('name').notNull(),
  description: text('description'),
  order:       integer('order').notNull().default(0),
  createdAt:   integer('created_at', { mode: 'timestamp' }).notNull().default(sql`(unixepoch())`),
});

export const vocabThemes = sqliteTable('vocab_themes', {
  id:        integer('id').primaryKey({ autoIncrement: true }),
  unitId:    integer('unit_id').notNull().references(() => vocabUnits.id, { onDelete: 'cascade' }),
  name:      text('name').notNull(),
  order:     integer('order').notNull().default(0),
  createdAt: integer('created_at', { mode: 'timestamp' }).notNull().default(sql`(unixepoch())`),
});

export const vocabWords = sqliteTable('vocab_words', {
  id:              integer('id').primaryKey({ autoIncrement: true }),
  themeId:         integer('theme_id').notNull().references(() => vocabThemes.id, { onDelete: 'cascade' }),
  unitId:          integer('unit_id').notNull().references(() => vocabUnits.id, { onDelete: 'cascade' }),
  word:            text('word').notNull(),
  definition:      text('definition').notNull(),
  synonyms:        text('synonyms').notNull().default('[]'),      // JSON string[]
  antonyms:        text('antonyms').notNull().default('[]'),      // JSON string[]
  exampleSentence: text('example_sentence').notNull(),
  partOfSpeech:    text('part_of_speech').notNull(),
  difficultyBase:  integer('difficulty_base').notNull().default(3), // 1–5
  // Word Charge connotation: 'positive' | 'negative' | 'inapplicable' | NULL
  connotation:     text('connotation'),
  // ── Multi-exam enrichment (spec §3.2). All nullable / defaulted so the
  // existing 1,000+ rows stay valid without a backfill.
  ipaUk:           text('ipa_uk'),
  ipaUs:           text('ipa_us'),
  audioUkUrl:      text('audio_uk_url'),
  audioUsUrl:      text('audio_us_url'),
  cefrLevel:       text('cefr_level'),       // 'A2' | 'B1' | 'B2' | 'C1' | 'C2'
  register:        text('register'),         // 'academic' | 'formal' | 'neutral' | 'informal'
  wordFamily:      text('word_family'),      // JSON {"noun":"analysis","verb":"analyse",...}
  collocations:    text('collocations'),     // JSON string[]
  sourceList:      text('source_list'),      // provenance/licence, e.g. 'WORDSMART' | 'NAWL-CC-BY-SA-4.0' | 'ORIGINAL'
  // 'draft' | 'approved' | 'published' | 'rejected'. Default 'published' so the
  // existing curated bank stays visible; new imports are written as 'draft'.
  reviewStatus:    text('review_status').notNull().default('published'),
  createdAt:       integer('created_at', { mode: 'timestamp' }).notNull().default(sql`(unixepoch())`),
  updatedAt:       integer('updated_at', { mode: 'timestamp' }).notNull().default(sql`(unixepoch())`),
}, (t) => [
  index('idx_vocab_words_theme_id').on(t.themeId),
]);

// Alternate (Vocabulary.com-style) definition per word, generated separately.
// Does NOT replace vocab_words.definition — additive only, not read anywhere yet.
export const vocabWordAltDefinitions = sqliteTable('vocab_word_alt_definitions', {
  id:                  integer('id').primaryKey({ autoIncrement: true }),
  wordId:              integer('word_id').notNull().unique().references(() => vocabWords.id, { onDelete: 'cascade' }),
  altDefinition:       text('alt_definition').notNull(),
  // General semantic valence, distinct from vocab_words.connotation (which is
  // curated for the Word Charge game and uses pos/neg/inapplicable).
  generalConnotation:  text('general_connotation').notNull(), // 'positive' | 'negative' | 'neutral'
  status:              text('status').notNull().default('draft'), // 'draft' | 'approved'
  createdAt:           integer('created_at', { mode: 'timestamp' }).notNull().default(sql`(unixepoch())`),
  updatedAt:           integer('updated_at', { mode: 'timestamp' }).notNull().default(sql`(unixepoch())`),
});

// ─── Syllabuses ───────────────────────────────────────────────────────────────
// A word can belong to one, several, or all syllabuses (many-to-many). Existing
// 805 words all belong to the 'WordSmart' syllabus (backfilled via seed script).
// unitId/themeId on vocabWords is unrelated — that's WordSmart's own study
// structure, not a syllabus assignment.

export const vocabSyllabuses = sqliteTable('vocab_syllabuses', {
  id:        integer('id').primaryKey({ autoIncrement: true }),
  name:      text('name').notNull(),
  slug:      text('slug').notNull().unique(),
  description: text('description'),
  // Trial (phase 2) allowance: themes unlock in course order until this many of
  // the syllabus's words are reachable (whole themes only, never a half-open
  // one). SAT/GRE words are sprinkled across many WordSmart themes, so a theme
  // count would unlock 4-5 words for them; a word budget doesn't.
  trialWordCount: integer('trial_word_count').notNull().default(40),
  order:     integer('order').notNull().default(0),
  createdAt: integer('created_at', { mode: 'timestamp' }).notNull().default(sql`(unixepoch())`),
});

export const vocabWordSyllabuses = sqliteTable('vocab_word_syllabuses', {
  id:          integer('id').primaryKey({ autoIncrement: true }),
  wordId:      integer('word_id').notNull().references(() => vocabWords.id, { onDelete: 'cascade' }),
  syllabusId:  integer('syllabus_id').notNull().references(() => vocabSyllabuses.id, { onDelete: 'cascade' }),
  createdAt:   integer('created_at', { mode: 'timestamp' }).notNull().default(sql`(unixepoch())`),
}, (t) => [
  unique().on(t.wordId, t.syllabusId),
  index('idx_vocab_word_syllabuses_syllabus_id').on(t.syllabusId),
]);

// A user can follow several syllabuses at once (chosen in onboarding, editable later).
export const vocabUserSyllabuses = sqliteTable('vocab_user_syllabuses', {
  id:         integer('id').primaryKey({ autoIncrement: true }),
  userId:     integer('user_id').notNull().references(() => users.id, { onDelete: 'cascade' }),
  syllabusId: integer('syllabus_id').notNull().references(() => vocabSyllabuses.id, { onDelete: 'cascade' }),
  createdAt:  integer('created_at', { mode: 'timestamp' }).notNull().default(sql`(unixepoch())`),
}, (t) => [
  unique().on(t.userId, t.syllabusId),
  index('idx_vocab_user_syllabuses_user_id').on(t.userId),
]);

// ─── Word Contrasts ───────────────────────────────────────────────────────────
// "Don't confuse it with…" — a genuine confusable (paronym / overlapping sense /
// common misuse), not an antonym. Generated in bulk, approved before display.
export const vocabWordContrasts = sqliteTable('vocab_word_contrasts', {
  id:            integer('id').primaryKey({ autoIncrement: true }),
  wordId:        integer('word_id').notNull().unique().references(() => vocabWords.id, { onDelete: 'cascade' }),
  contrastWord:  text('contrast_word').notNull(),
  contrastGloss: text('contrast_gloss').notNull(),
  confusionType: text('confusion_type').notNull(), // 'paronym' | 'overlapping' | 'misuse'
  status:        text('status').notNull().default('draft'), // 'draft' | 'approved'
  createdAt:     integer('created_at', { mode: 'timestamp' }).notNull().default(sql`(unixepoch())`),
});

// ─── User Progress ────────────────────────────────────────────────────────────
// One row per user — overall stats, streak, points, deadline, phase.

export const vocabUserProgress = sqliteTable('vocab_user_progress', {
  id:                   integer('id').primaryKey({ autoIncrement: true }),
  userId:               integer('user_id').notNull().unique().references(() => users.id, { onDelete: 'cascade' }),
  // 1 = full access (phase 1 / admin-upgraded), 2 = limited (Units 1–8 only)
  phase:                integer('phase').notNull().default(2),
  totalPoints:          integer('total_points').notNull().default(0),
  weeklyPoints:         integer('weekly_points').notNull().default(0),
  streakDays:           integer('streak_days').notNull().default(0),
  longestStreak:        integer('longest_streak').notNull().default(0),
  lastStudyDate:        integer('last_study_date', { mode: 'timestamp' }),
  deadline:             integer('deadline', { mode: 'timestamp' }),
  // Set once the student has set (or dismissed) a target date after being
  // upgraded to full access (phase 1). Null = still needs to be asked.
  fullAccessDeadlineSetAt: integer('full_access_deadline_set_at', { mode: 'timestamp' }),
  dailyTarget:          integer('daily_target').notNull().default(10),
  learningGoal:         text('learning_goal').notNull().default('general'),
  // Flashcard style — chosen in onboarding, editable in vocab settings.
  cardDefinitionVariant: text('card_definition_variant').notNull().default('standard'), // 'standard' | 'alt'
  cardShowExample:      integer('card_show_example', { mode: 'boolean' }).notNull().default(true),
  cardShowSynonyms:     integer('card_show_synonyms', { mode: 'boolean' }).notNull().default(true),
  cardShowConnotation:  integer('card_show_connotation', { mode: 'boolean' }).notNull().default(sql`0`),
  cardShowContrast:     integer('card_show_contrast', { mode: 'boolean' }).notNull().default(sql`0`),
  onboardingComplete:   integer('onboarding_complete', { mode: 'boolean' }).notNull().default(false),
  onboardingCompletedAt: integer('onboarding_completed_at', { mode: 'timestamp' }),
  activatedAt:          integer('activated_at', { mode: 'timestamp' }),
  notificationsEnabled: integer('notifications_enabled', { mode: 'boolean' }).notNull().default(false),
  emailSummaryEnabled:  integer('email_summary_enabled', { mode: 'boolean' }).notNull().default(true),
  pushSubscription:     text('push_subscription'), // JSON string of PushSubscriptionJSON
  dailyMessage:         text('daily_message'),
  dailyMessageDate:     text('daily_message_date'),  // ISO date string "2026-04-15"
  // Syllabus catalog version (see syllabus-prompt.ts) this user last saw the
  // "new syllabus" prompt for. Null = never seen one.
  lastAnnouncementSeen: text('last_announcement_seen'),
  // True = this user's vocab_user_syllabuses selection is fixed by an admin
  // action (e.g. cohort restricted to one syllabus) and the Study/Practice
  // checkbox filter must not let them change it.
  syllabusLocked:       integer('syllabus_locked', { mode: 'boolean' }).notNull().default(false),
  createdAt:            integer('created_at', { mode: 'timestamp' }).notNull().default(sql`(unixepoch())`),
  updatedAt:            integer('updated_at', { mode: 'timestamp' }).notNull().default(sql`(unixepoch())`),
});

// ─── Per-Word Mastery ─────────────────────────────────────────────────────────
// One row per (user × word) pair — mastery score, SRS state, accuracy stats.

export const vocabUserWordRecords = sqliteTable('vocab_user_word_records', {
  id:                    integer('id').primaryKey({ autoIncrement: true }),
  userId:                integer('user_id').notNull().references(() => users.id, { onDelete: 'cascade' }),
  wordId:                integer('word_id').notNull().references(() => vocabWords.id, { onDelete: 'cascade' }),
  // Mastery
  masteryScore:          real('mastery_score').notNull().default(0),
  // 'new' | 'learning' | 'familiar' | 'strong' | 'mastered'
  masteryLevel:          text('mastery_level').notNull().default('new'),
  // SRS (SM-2)
  srsIntervalDays:       integer('srs_interval_days').notNull().default(1),
  srsEaseFactor:         real('srs_ease_factor').notNull().default(2.5),
  srsNextReviewDate:     integer('srs_next_review_date', { mode: 'timestamp' }),
  srsRepetitions:        integer('srs_repetitions').notNull().default(0),
  inSrsPool:             integer('in_srs_pool', { mode: 'boolean' }).notNull().default(false),
  // Sub-day learning steps (spec §3.4). NULL = graduated (normal SM-2 review);
  // 0..n = index into LEARNING_STEPS in src/lib/vocab/srs/engine.ts.
  srsLearningStep:       integer('srs_learning_step'),
  // Quiz stats
  totalAttempts:         integer('total_attempts').notNull().default(0),
  correctAttempts:       integer('correct_attempts').notNull().default(0),
  accuracyRate:          real('accuracy_rate').notNull().default(0),
  consecutiveCorrect:    integer('consecutive_correct').notNull().default(0),
  consecutiveWrong:      integer('consecutive_wrong').notNull().default(0),
  timesAsDistractor:     integer('times_as_distractor').notNull().default(0),
  exposureCount:         integer('exposure_count').notNull().default(0),
  exposurePoints:        real('exposure_points').notNull().default(0),  // cap 10
  // Flashcard self-assessment counts
  flashcardGotItCount:   integer('flashcard_got_it_count').notNull().default(0),
  flashcardUnsureCount:  integer('flashcard_unsure_count').notNull().default(0),
  flashcardMissedCount:  integer('flashcard_missed_count').notNull().default(0),
  // Timestamps
  lastInteractionAt:     integer('last_interaction_at', { mode: 'timestamp' }),
  lastSeenAt:            integer('last_seen_at', { mode: 'timestamp' }),
  lastCorrectAt:         integer('last_correct_at', { mode: 'timestamp' }),
  longGapCorrect:        integer('long_gap_correct', { mode: 'boolean' }).notNull().default(false),
  createdAt:             integer('created_at', { mode: 'timestamp' }).notNull().default(sql`(unixepoch())`),
  updatedAt:             integer('updated_at', { mode: 'timestamp' }).notNull().default(sql`(unixepoch())`),
}, (t) => [
  unique().on(t.userId, t.wordId),
  index('idx_uwr_srs_due').on(t.userId, t.inSrsPool, t.srsNextReviewDate),
  index('idx_uwr_mastery').on(t.userId, t.masteryLevel),
]);

// ─── Confusion Pairs ──────────────────────────────────────────────────────────
// Tracks which words a user confuses with which other words.

export const vocabConfusionPairs = sqliteTable('vocab_confusion_pairs', {
  id:        integer('id').primaryKey({ autoIncrement: true }),
  userId:    integer('user_id').notNull().references(() => users.id, { onDelete: 'cascade' }),
  wordAId:   integer('word_a_id').notNull().references(() => vocabWords.id, { onDelete: 'cascade' }),
  wordBId:   integer('word_b_id').notNull().references(() => vocabWords.id, { onDelete: 'cascade' }),
  count:     integer('count').notNull().default(1),
  updatedAt: integer('updated_at', { mode: 'timestamp' }).notNull().default(sql`(unixepoch())`),
}, (t) => [unique().on(t.userId, t.wordAId, t.wordBId)]);

// ─── Flashcard Sessions ───────────────────────────────────────────────────────
// One active session per (user × theme) — supports resume.

export const vocabFlashcardSessions = sqliteTable('vocab_flashcard_sessions', {
  id:               integer('id').primaryKey({ autoIncrement: true }),
  userId:           integer('user_id').notNull().references(() => users.id, { onDelete: 'cascade' }),
  themeId:          integer('theme_id').notNull().references(() => vocabThemes.id, { onDelete: 'cascade' }),
  currentCardIndex: integer('current_card_index').notNull().default(0),
  totalCards:       integer('total_cards').notNull(),
  // JSON: { [wordId]: 'got_it' | 'unsure' | 'missed_it' }
  ratings:          text('ratings').notNull().default('{}'),
  // 'in_progress' | 'complete'
  status:           text('status').notNull().default('in_progress'),
  startedAt:        integer('started_at', { mode: 'timestamp' }).notNull().default(sql`(unixepoch())`),
  completedAt:      integer('completed_at', { mode: 'timestamp' }),
}, (t) => [unique().on(t.userId, t.themeId)]);

// ─── Quiz Sessions ────────────────────────────────────────────────────────────

export const vocabQuizSessions = sqliteTable('vocab_quiz_sessions', {
  id:             integer('id').primaryKey({ autoIncrement: true }),
  userId:         integer('user_id').notNull().references(() => users.id, { onDelete: 'cascade' }),
  // null for practice quiz (spans multiple themes)
  themeId:        integer('theme_id').references(() => vocabThemes.id),
  // 'study' | 'practice'
  sessionType:    text('session_type').notNull(),
  // JSON: array of generated question objects
  questions:      text('questions').notNull().default('[]'),
  // 'in_progress' | 'complete'
  status:         text('status').notNull().default('in_progress'),
  totalQuestions: integer('total_questions').notNull(),
  correctAnswers: integer('correct_answers').notNull().default(0),
  score:          integer('score'),
  passed:         integer('passed', { mode: 'boolean' }),
  // 'beginner' | 'intermediate' | 'advanced'
  difficultyLevel: text('difficulty_level').notNull().default('beginner'),
  // Quiz config (from QuizConfigSheet)
  questionCount:    integer('question_count'),
  timedMode:        integer('timed_mode', { mode: 'boolean' }),
  secondsPerQuestion: integer('seconds_per_question'),
  // Letter-based sessions (null = theme-based or practice)
  letterGroup:      text('letter_group'),
  // Multi-exam (spec §3.1) — NULL = legacy / no exam context.
  examId:           integer('exam_id'),
  // Where the questions came from (spec §4 / §7 telemetry): 'bank' | 'live_llm' | 'mixed' | 'template'
  questionSource:   text('question_source'),
  startedAt:      integer('started_at', { mode: 'timestamp' }).notNull().default(sql`(unixepoch())`),
  completedAt:    integer('completed_at', { mode: 'timestamp' }),
}, (t) => [
  index('idx_quiz_sessions_user_status').on(t.userId, t.status, t.sessionType),
]);

// ─── Quiz Answers ─────────────────────────────────────────────────────────────

export const vocabQuizAnswers = sqliteTable('vocab_quiz_answers', {
  id:             integer('id').primaryKey({ autoIncrement: true }),
  sessionId:      integer('session_id').notNull().references(() => vocabQuizSessions.id, { onDelete: 'cascade' }),
  userId:         integer('user_id').notNull().references(() => users.id, { onDelete: 'cascade' }),
  wordId:         integer('word_id').notNull().references(() => vocabWords.id, { onDelete: 'cascade' }),
  selectedWordId: integer('selected_word_id').references(() => vocabWords.id),
  isCorrect:      integer('is_correct', { mode: 'boolean' }).notNull(),
  pointsEarned:   integer('points_earned').notNull().default(0),
  // See VocabQuestionType in src/lib/vocab/quiz-generator.ts
  questionType:   text('question_type').notNull(),
  // Structured answer for multi-part types (spec §3.3), JSON. e.g.
  // gre_text_completion {"blanks":["a","b"]}, gre_sentence_equiv {"answers":["a","b"]}.
  answerPayload:  text('answer_payload'),
  answeredAt:     integer('answered_at', { mode: 'timestamp' }).notNull().default(sql`(unixepoch())`),
}, (t) => [
  unique('uq_vocab_quiz_answer_session_word').on(t.sessionId, t.wordId),
]);

// ─── SRS Events (audit trail) ────────────────────────────────────────────────
// One row per flashcard rating or quiz answer. Lets us trace how each word's
// SRS interval and mastery evolve over time — essential for validating the
// spaced-repetition engine against real user data.

export const vocabSrsEvents = sqliteTable('vocab_srs_events', {
  id:               integer('id').primaryKey({ autoIncrement: true }),
  userId:           integer('user_id').notNull().references(() => users.id, { onDelete: 'cascade' }),
  wordId:           integer('word_id').notNull().references(() => vocabWords.id, { onDelete: 'cascade' }),
  // 'flashcard' | 'quiz'
  eventType:        text('event_type').notNull(),
  // flashcard: 'got_it' | 'unsure' | 'missed_it'  /  quiz: 'correct' | 'wrong'
  rating:           text('rating').notNull(),
  masteryBefore:    real('mastery_before').notNull(),
  masteryAfter:     real('mastery_after').notNull(),
  intervalBefore:   real('interval_before').notNull(),   // srs_interval_days before
  intervalAfter:    real('interval_after').notNull(),    // srs_interval_days after
  repetitionsBefore: integer('repetitions_before').notNull(),
  repetitionsAfter:  integer('repetitions_after').notNull(),
  nextReviewBefore: integer('next_review_before', { mode: 'timestamp' }),
  nextReviewAfter:  integer('next_review_after',  { mode: 'timestamp' }),
  createdAt:        integer('created_at', { mode: 'timestamp' }).notNull().default(sql`(unixepoch())`),
}, (t) => [
  index('idx_srs_events_user_word').on(t.userId, t.wordId),
  index('idx_srs_events_user_time').on(t.userId, t.createdAt),
]);

// ─── Badges ───────────────────────────────────────────────────────────────────
// One row per (user × badge) — tracks progress and earned status.

export const vocabUserBadges = sqliteTable('vocab_user_badges', {
  id:        integer('id').primaryKey({ autoIncrement: true }),
  userId:    integer('user_id').notNull().references(() => users.id, { onDelete: 'cascade' }),
  // slug: 'first_step' | 'quiz_starter' | 'on_a_roll' | 'week_warrior' | ...
  badgeId:   text('badge_id').notNull(),
  progress:  integer('progress').notNull().default(0),
  earnedAt:  integer('earned_at', { mode: 'timestamp' }),
  createdAt: integer('created_at', { mode: 'timestamp' }).notNull().default(sql`(unixepoch())`),
}, (t) => [unique().on(t.userId, t.badgeId)]);

// ─── Weekly Leaderboard ───────────────────────────────────────────────────────

export const vocabWeeklyLeaderboard = sqliteTable('vocab_weekly_leaderboard', {
  id:        integer('id').primaryKey({ autoIncrement: true }),
  userId:    integer('user_id').notNull().references(() => users.id, { onDelete: 'cascade' }),
  weekStart: integer('week_start', { mode: 'timestamp' }).notNull(),
  points:    integer('points').notNull().default(0),
  updatedAt: integer('updated_at', { mode: 'timestamp' }).notNull().default(sql`(unixepoch())`),
}, (t) => [unique().on(t.userId, t.weekStart)]);

// ─── Hall of Fame ─────────────────────────────────────────────────────────────

export const vocabHallOfFame = sqliteTable('vocab_hall_of_fame', {
  id:           integer('id').primaryKey({ autoIncrement: true }),
  sessionLabel: text('session_label').notNull(),
  rank:         integer('rank').notNull(),                 // 1 | 2 | 3
  userId:       integer('user_id').references(() => users.id, { onDelete: 'set null' }),
  displayName:  text('display_name').notNull(),
  points:       integer('points').notNull(),
  weekEndDate:  integer('week_end_date', { mode: 'timestamp' }).notNull(),
  createdAt:    integer('created_at', { mode: 'timestamp' }).notNull().default(sql`(unixepoch())`),
});

// ─── Admin Settings ───────────────────────────────────────────────────────────
// Key-value store for configurable settings.
// Keys: 'phase_cutoff_date' | 'quiz_pass_threshold' | 'ultimate_achievements_visible'

export const vocabAdminSettings = sqliteTable('vocab_admin_settings', {
  id:        integer('id').primaryKey({ autoIncrement: true }),
  key:       text('key').notNull().unique(),
  value:     text('value').notNull(),
  updatedAt: integer('updated_at', { mode: 'timestamp' }).notNull().default(sql`(unixepoch())`),
});

// ─── Upgrade Interest (WTP) ───────────────────────────────────────────────────
// Non-VH-students expressing willingness-to-pay for full access.

export const vocabUpgradeRequests = sqliteTable('vocab_upgrade_requests', {
  id:             integer('id').primaryKey({ autoIncrement: true }),
  userId:         integer('user_id').notNull().references(() => users.id, { onDelete: 'cascade' }),
  // 'tutor' | 'printing' | 'notebook' | 'nothing'
  selectedOption: text('selected_option').notNull(),
  submittedAt:    integer('submitted_at', { mode: 'timestamp' }).notNull().default(sql`(unixepoch())`),
}, (t) => [unique().on(t.userId)]);

// ─── Access Requests ──────────────────────────────────────────────────────────
// Phase-2 users requesting full (phase-1) access.

export const vocabAccessRequests = sqliteTable('vocab_access_requests', {
  id:        integer('id').primaryKey({ autoIncrement: true }),
  userId:    integer('user_id').notNull().references(() => users.id, { onDelete: 'cascade' }),
  whatsapp:  text('whatsapp'),
  message:   text('message'),
  // 'pending' | 'approved' | 'rejected'
  status:    text('status').notNull().default('pending'),
  createdAt: integer('created_at', { mode: 'timestamp' }).notNull().default(sql`(unixepoch())`),
  updatedAt: integer('updated_at', { mode: 'timestamp' }).notNull().default(sql`(unixepoch())`),
});

// ─── Workbook Tables ──────────────────────────────────────────────────────────

export const workbookChapterProgress = sqliteTable('workbook_chapter_progress', {
  id:          integer('id').primaryKey({ autoIncrement: true }),
  userId:      integer('user_id').notNull().references(() => users.id, { onDelete: 'cascade' }),
  chapterSlug: text('chapter_slug').notNull(),
  // 'not_started' | 'in_progress' | 'completed'
  status:      text('status').notNull().default('not_started'),
  lastAnchor:  text('last_anchor'),
  percentRead: integer('percent_read').notNull().default(0),
  createdAt:   integer('created_at', { mode: 'timestamp' }).notNull().default(sql`(unixepoch())`),
  updatedAt:   integer('updated_at', { mode: 'timestamp' }).notNull().default(sql`(unixepoch())`),
  completedAt: integer('completed_at', { mode: 'timestamp' }),
}, (t) => [
  unique().on(t.userId, t.chapterSlug),
  index('idx_wcp_user_id').on(t.userId),
]);

export const workbookBookmarks = sqliteTable('workbook_bookmarks', {
  id:          integer('id').primaryKey({ autoIncrement: true }),
  userId:      integer('user_id').notNull().references(() => users.id, { onDelete: 'cascade' }),
  chapterSlug: text('chapter_slug').notNull(),
  anchor:      text('anchor').notNull(),
  label:       text('label'),
  createdAt:   integer('created_at', { mode: 'timestamp' }).notNull().default(sql`(unixepoch())`),
}, (t) => [
  index('idx_wb_user_chapter').on(t.userId, t.chapterSlug),
]);

export const workbookMcqAttempts = sqliteTable('workbook_mcq_attempts', {
  id:             integer('id').primaryKey({ autoIncrement: true }),
  userId:         integer('user_id').notNull().references(() => users.id, { onDelete: 'cascade' }),
  chapterSlug:    text('chapter_slug').notNull(),
  questionId:     text('question_id').notNull(),
  selectedOption: text('selected_option').notNull(),
  isCorrect:      integer('is_correct', { mode: 'boolean' }).notNull(),
  attemptedAt:    integer('attempted_at', { mode: 'timestamp' }).notNull().default(sql`(unixepoch())`),
}, (t) => [
  index('idx_wma_user_chapter').on(t.userId, t.chapterSlug),
]);

export type WorkbookChapterProgress = typeof workbookChapterProgress.$inferSelect;
export type WorkbookBookmark        = typeof workbookBookmarks.$inferSelect;
export type WorkbookMcqAttempt      = typeof workbookMcqAttempts.$inferSelect;
export type WorkbookProgressStatus  = 'not_started' | 'in_progress' | 'completed';

// ─── Error Logs ───────────────────────────────────────────────────────────────
// Server-side LexiCore failure log: quiz generation AI failures, API 5xx errors,
// and merged client_error/unhandled_rejection analytics events (source='client').
// Rows older than 30 days are pruned on each admin fetch.

export const vocabErrorLogs = sqliteTable('vocab_error_logs', {
  id:        integer('id').primaryKey({ autoIncrement: true }),
  createdAt: text('created_at').notNull().default(sql`(strftime('%Y-%m-%dT%H:%M:%SZ', 'now'))`),
  // 'quiz_generation' | 'api' | 'client'
  source:    text('source').notNull(),
  // 'error' | 'warning'
  severity:  text('severity').notNull().default('error'),
  context:   text('context').notNull(),   // route path or operation name
  message:   text('message').notNull(),
  detail:    text('detail'),              // JSON string, max 8000 chars
  userEmail: text('user_email'),
}, (t) => [
  index('idx_vocab_error_logs_created_at').on(t.createdAt),
]);

// ─── Word Hunt Game ────────────────────────────────────────────────────────────
// Daily Wordle-style vocabulary guessing game. One round per calendar day
// (Dhaka/UTC+6). content stores the JSON-serialized RoundContent (see
// src/lib/vocab/game/types.ts) — clues, accepted answers, teaching feedback.

export const vocabGameRounds = sqliteTable('vocab_game_rounds', {
  id:        integer('id').primaryKey({ autoIncrement: true }),
  roundDate: text('round_date').notNull().unique(),   // ISO 'YYYY-MM-DD', Dhaka calendar day
  wordId:    integer('word_id').notNull().references(() => vocabWords.id, { onDelete: 'cascade' }),
  content:   text('content').notNull(),               // JSON RoundContent
  createdAt: integer('created_at', { mode: 'timestamp' }).notNull().default(sql`(unixepoch())`),
  updatedAt: integer('updated_at', { mode: 'timestamp' }).notNull().default(sql`(unixepoch())`),
});

export const vocabGameSessions = sqliteTable('vocab_game_sessions', {
  id:             integer('id').primaryKey({ autoIncrement: true }),
  userId:         integer('user_id').notNull().references(() => users.id, { onDelete: 'cascade' }),
  roundId:        integer('round_id').notNull().references(() => vocabGameRounds.id, { onDelete: 'cascade' }),
  // 'in_progress' | 'won' | 'lost'
  status:         text('status').notNull().default('in_progress'),
  guessCount:     integer('guess_count').notNull().default(0),      // consumed attempts (1-6)
  wordPoints:     integer('word_points').notNull().default(0),
  sentencePoints: integer('sentence_points').notNull().default(0),
  isCatchUp:      integer('is_catch_up', { mode: 'boolean' }).notNull().default(false),
  startedAt:      integer('started_at', { mode: 'timestamp' }).notNull().default(sql`(unixepoch())`),
  completedAt:    integer('completed_at', { mode: 'timestamp' }),
}, (t) => [
  unique().on(t.userId, t.roundId),
  index('idx_game_sessions_user_status').on(t.userId, t.status),
]);

export const vocabGameGuesses = sqliteTable('vocab_game_guesses', {
  id:                   integer('id').primaryKey({ autoIncrement: true }),
  sessionId:            integer('session_id').notNull().references(() => vocabGameSessions.id, { onDelete: 'cascade' }),
  userId:               integer('user_id').notNull().references(() => users.id, { onDelete: 'cascade' }),
  guessNumber:          integer('guess_number').notNull(),   // 1-6
  word:                 text('word').notNull(),
  normalizedWord:       text('normalized_word').notNull(),
  sentence:             text('sentence').notNull(),          // latest submitted sentence
  // 'pending' | 'accepted_clear' | 'accepted_basic' | 'accepted_revised' | 'rejected'
  sentenceStatus:       text('sentence_status').notNull().default('pending'),
  revisionCount:        integer('revision_count').notNull().default(0),
  sentenceFeedback:     text('sentence_feedback'),            // latest judge explanation
  // 'correct' | 'very_close' | 'related' | 'same_topic' | 'opposite' | 'unrelated'
  relation:             text('relation'),
  relationFeedback:     text('relation_feedback'),
  sentencePointsEarned: integer('sentence_points_earned').notNull().default(0),
  createdAt:            integer('created_at', { mode: 'timestamp' }).notNull().default(sql`(unixepoch())`),
  updatedAt:            integer('updated_at', { mode: 'timestamp' }).notNull().default(sql`(unixepoch())`),
}, (t) => [
  unique().on(t.sessionId, t.guessNumber),
]);

// ─── Word Charge Rounds ───────────────────────────────────────────────────────
// One row per started round. wordIds/answers are JSON-serialised arrays.

export const vocabChargeRounds = sqliteTable('vocab_charge_rounds', {
  id:           integer('id').primaryKey({ autoIncrement: true }),
  userId:       integer('user_id').notNull().references(() => users.id, { onDelete: 'cascade' }),
  // 'active' | 'finished'
  status:       text('status').notNull().default('active'),
  wordIds:      text('word_ids').notNull(),      // JSON int[] — order preserved
  answers:      text('answers'),                  // JSON ChargeAnswer[] | null until finish
  correctCount: integer('correct_count').notNull().default(0),
  wrongCount:   integer('wrong_count').notNull().default(0),
  helpedCount:  integer('helped_count').notNull().default(0),
  skippedCount: integer('skipped_count').notNull().default(0),
  bestStreak:   integer('best_streak').notNull().default(0),
  pointsEarned: integer('points_earned').notNull().default(0),
  startedAt:    integer('started_at',  { mode: 'timestamp' }).notNull().default(sql`(unixepoch())`),
  finishedAt:   integer('finished_at', { mode: 'timestamp' }),
}, (t) => [
  index('idx_charge_rounds_user').on(t.userId, t.startedAt),
]);

// ─── LexiCore Type Exports ────────────────────────────────────────────────────

export type VocabUnit             = typeof vocabUnits.$inferSelect;
export type VocabTheme            = typeof vocabThemes.$inferSelect;
export type VocabWord             = typeof vocabWords.$inferSelect;
export type VocabUserProgress     = typeof vocabUserProgress.$inferSelect;
export type VocabUserWordRecord   = typeof vocabUserWordRecords.$inferSelect;
export type VocabFlashcardSession = typeof vocabFlashcardSessions.$inferSelect;
export type VocabQuizSession      = typeof vocabQuizSessions.$inferSelect;
export type VocabQuizAnswer       = typeof vocabQuizAnswers.$inferSelect;
export type VocabSrsEvent         = typeof vocabSrsEvents.$inferSelect;
export type VocabUserBadge        = typeof vocabUserBadges.$inferSelect;
export type VocabGameRound        = typeof vocabGameRounds.$inferSelect;
export type VocabGameSession      = typeof vocabGameSessions.$inferSelect;
export type VocabGameGuess        = typeof vocabGameGuesses.$inferSelect;
export type VocabChargeRound      = typeof vocabChargeRounds.$inferSelect;
export type NewVocabChargeRound   = typeof vocabChargeRounds.$inferInsert;

export type VocabErrorLog     = typeof vocabErrorLogs.$inferSelect;
export type NewVocabErrorLog  = typeof vocabErrorLogs.$inferInsert;

export type VocabMasteryLevel = 'new' | 'learning' | 'familiar' | 'strong' | 'mastered';
export type VocabPhase        = 1 | 2;
export type VocabSessionType  = 'study' | 'practice';
// Recognition (MCQ): fill_blank, analogy, correct_usage, synonym, antonym.
// Production (typed recall): type_word (definition → type the word),
// type_cloze (sentence with blank → type the word).
export type VocabQuestionType =
  | 'fill_blank' | 'analogy' | 'correct_usage'
  | 'synonym' | 'antonym'
  | 'type_word' | 'type_cloze'
  // Exam-specific (spec §3.3), built/graded in src/lib/vocab/exam-questions.ts
  | 'collocation_cloze' | 'word_form' | 'gre_text_completion'
  | 'gre_sentence_equiv' | 'sat_words_in_context';
export type VocabRating       = 'got_it' | 'unsure' | 'missed_it';

// ══════════════════════════════════════════════════════════════════════════════
// ANALYTICS — Behavioral / clickstream tracking (anonymous + logged-in)
// ══════════════════════════════════════════════════════════════════════════════

// ─── Analytics Sessions ───────────────────────────────────────────────────────
// One row per visit. A "session" is a continuous period of activity from one
// device/tab group. anonId is a stable per-browser id (localStorage); userId is
// attached once the visitor authenticates (may stay null for anonymous visits).

export const analyticsSessions = sqliteTable('analytics_sessions', {
  id:              text('id').primaryKey(),                 // client-generated uuid
  anonId:          text('anon_id').notNull(),               // stable per-browser id
  userId:          integer('user_id').references(() => users.id, { onDelete: 'set null' }),
  isAuthenticated: integer('is_authenticated', { mode: 'boolean' }).notNull().default(false),
  entryPath:       text('entry_path'),
  exitPath:        text('exit_path'),
  referrer:        text('referrer'),
  utmSource:       text('utm_source'),
  utmMedium:       text('utm_medium'),
  utmCampaign:     text('utm_campaign'),
  device:          text('device'),                          // 'mobile' | 'tablet' | 'desktop'
  userAgent:       text('user_agent'),
  pageCount:       integer('page_count').notNull().default(0),
  eventCount:      integer('event_count').notNull().default(0),
  durationMs:      integer('duration_ms').notNull().default(0),
  startedAt:       integer('started_at',  { mode: 'timestamp' }).notNull().default(sql`(unixepoch())`),
  lastSeenAt:      integer('last_seen_at', { mode: 'timestamp' }).notNull().default(sql`(unixepoch())`),
}, (t) => [
  index('idx_an_sessions_started').on(t.startedAt),
  index('idx_an_sessions_user').on(t.userId, t.startedAt),
  index('idx_an_sessions_anon').on(t.anonId),
]);

// ─── Analytics Events ─────────────────────────────────────────────────────────
// One row per tracked event. Pageviews, page-exits (carry time-on-page in
// durationMs), feature clicks, and arbitrary custom events.

export const analyticsEvents = sqliteTable('analytics_events', {
  id:         integer('id').primaryKey({ autoIncrement: true }),
  sessionId:  text('session_id').notNull(),
  anonId:     text('anon_id').notNull(),
  userId:     integer('user_id').references(() => users.id, { onDelete: 'set null' }),
  // 'pageview' | 'page_exit' | 'feature' | 'click' | 'custom'
  type:       text('type').notNull(),
  // 'site' | 'vocab' | 'math' | 'accounting' | 'workbook' | 'auth' | 'admin'
  module:     text('module'),
  path:       text('path'),
  name:       text('name'),                                 // feature/event name
  props:      text('props'),                                // JSON blob
  durationMs: integer('duration_ms'),                       // time-on-page for page_exit
  createdAt:  integer('created_at', { mode: 'timestamp' }).notNull().default(sql`(unixepoch())`),
}, (t) => [
  index('idx_an_events_created').on(t.createdAt),
  index('idx_an_events_type_created').on(t.type, t.createdAt),
  index('idx_an_events_module_created').on(t.module, t.createdAt),
  index('idx_an_events_user_created').on(t.userId, t.createdAt),
  index('idx_an_events_session').on(t.sessionId),
  index('idx_an_events_name').on(t.name),
]);

export type AnalyticsSession    = typeof analyticsSessions.$inferSelect;
export type NewAnalyticsSession = typeof analyticsSessions.$inferInsert;
export type AnalyticsEvent      = typeof analyticsEvents.$inferSelect;
export type NewAnalyticsEvent   = typeof analyticsEvents.$inferInsert;

export type AnalyticsEventType = 'pageview' | 'page_exit' | 'feature' | 'click' | 'custom';
export type AnalyticsModule    = 'site' | 'vocab' | 'math' | 'accounting' | 'workbook' | 'auth' | 'admin' | 'lms';

// ══════════════════════════════════════════════════════════════════════════════
// ONLINE TESTS — Reusable MCQ test templates, timed windows, attempts, results
// ══════════════════════════════════════════════════════════════════════════════

// ─── Tests ────────────────────────────────────────────────────────────────────
// One row per reusable test template (imported from LaTeX via the test-import
// skill). Access: allowedProducts NULL → every logged-in user; later set a JSON
// array of products (e.g. ["iba"]) to restrict per course without migration.

export const tests = sqliteTable('tests', {
  id:              integer('id').primaryKey({ autoIncrement: true }),
  slug:            text('slug').notNull().unique(),
  title:           text('title').notNull(),
  // 'iba' | 'du_fbs'
  bucket:          text('bucket').notNull(),
  description:     text('description'),
  // 'draft' | 'published' | 'archived'
  status:          text('status').notNull().default('draft'),
  allowedProducts: text('allowed_products'),                 // JSON string[] | null = everyone
  // true = FBS public diagnostic; hidden from normal /tests listing
  isDiagnostic:    integer('is_diagnostic', { mode: 'boolean' }).notNull().default(false),
  totalQuestions:  integer('total_questions').notNull().default(0),
  totalMarks:      real('total_marks').notNull().default(0),
  // Set to force-publish results before every window has closed (admin override)
  resultsPublishedAt: integer('results_published_at', { mode: 'timestamp' }),
  sourceFile:      text('source_file'),                      // original .tex filename
  syllabus:        text('syllabus'),                         // LMS: topics covered by this test
  // Admin library grouping, chosen by staff. NULL = "Unsorted".
  category:        text('category'),
  // Mock exam (see lib/mocks): a normal test that is shown on /mocks, not /tests, and whose results
  // stay hidden until resultsPublishedAt is set (scanned-OMR scores are the official ones).
  isMock:          integer('is_mock', { mode: 'boolean' }).notNull().default(false),
  mockBatch:       text('mock_batch'),                       // null = every batch; else users.batch must match
  // Elective-subject mocks (Pre-Mock): the sitter answers every "English" section plus exactly this many of
  // the other sections, chosen at start (stored on the attempt as chosenSections). null = whole paper.
  electiveCount:   integer('elective_count'),
  examCode:        text('exam_code'),                        // printed on paper + OMR, e.g. '9001'
  essaySeriesId:   integer('essay_series_id'),               // Part 2 essays live in the essays module
  solutionPdfKey:  text('solution_pdf_key'),                 // R2 key; released with the official results
  createdBy:       integer('created_by').references(() => users.id),
  createdAt:       integer('created_at', { mode: 'timestamp' }).notNull().default(sql`(unixepoch())`),
  updatedAt:       integer('updated_at', { mode: 'timestamp' }).notNull().default(sql`(unixepoch())`),
}, (t) => [
  index('idx_tests_bucket_status').on(t.bucket, t.status),
]);

// ─── Test Sections ────────────────────────────────────────────────────────────
// Scoring is per section: IBA defaults +1 / −0.25; DU FBS configurable later.

export const testSections = sqliteTable('test_sections', {
  id:               integer('id').primaryKey({ autoIncrement: true }),
  testId:           integer('test_id').notNull().references(() => tests.id, { onDelete: 'cascade' }),
  order:            integer('order').notNull(),
  title:            text('title').notNull(),
  totalQuestions:   integer('total_questions').notNull().default(0),
  totalMarks:       real('total_marks').notNull().default(0),
  marksPerCorrect:  real('marks_per_correct').notNull().default(1),
  penaltyPerWrong:  real('penalty_per_wrong').notNull().default(0.25),
  thresholdPercent: real('threshold_percent'),               // section pass mark, nullable
}, (t) => [
  index('idx_test_sections_test').on(t.testId, t.order),
]);

// ─── Test Question Groups ─────────────────────────────────────────────────────
// Shared context rendered above the questions that reference it: reading
// passages, analytical scenarios, instruction blocks, or shared option sets
// (e.g. data-sufficiency A–E).

export const testQuestionGroups = sqliteTable('test_question_groups', {
  id:            integer('id').primaryKey({ autoIncrement: true }),
  sectionId:     integer('section_id').notNull().references(() => testSections.id, { onDelete: 'cascade' }),
  order:         integer('order').notNull(),
  // 'instruction' | 'passage' | 'scenario' | 'shared_options'
  kind:          text('kind').notNull(),
  title:         text('title'),
  content:       text('content').notNull(),                  // HTML (KaTeX for math)
  sharedOptions: text('shared_options'),                     // JSON [{key,text}] | null
});

// ─── Test Questions ───────────────────────────────────────────────────────────

export const testQuestions = sqliteTable('test_questions', {
  id:          integer('id').primaryKey({ autoIncrement: true }),
  sectionId:   integer('section_id').notNull().references(() => testSections.id, { onDelete: 'cascade' }),
  groupId:     integer('group_id').references(() => testQuestionGroups.id, { onDelete: 'set null' }),
  order:       integer('order').notNull(),                   // position within section
  number:      integer('number').notNull(),                  // displayed question number
  // 'mcq' for now; schema extensible to other types later
  type:        text('type').notNull().default('mcq'),
  stem:        text('stem').notNull(),                       // HTML (KaTeX for math)
  options:     text('options').notNull(),                    // JSON [{key:'A',text:string}]
  correctKey:  text('correct_key'),                          // nullable until key is loaded
  imageUrl:    text('image_url'),                            // diagram under /tests/{slug}/
  explanation: text('explanation'),
  tag:         text('tag'),                                  // question type / math topic, values in lib/mocks/question-tags.ts
}, (t) => [
  index('idx_test_questions_section').on(t.sectionId, t.order),
]);

// ─── Test Windows ─────────────────────────────────────────────────────────────
// A scheduled sitting of a test in one mode. Online: window + durationMinutes
// (e.g. 3:00–5:00, 90 min). Offline: the window itself is the answer-entry
// slot (e.g. 3:40–3:50), durationMinutes null.
// Effective state: 'closed' status always wins; 'open' forces open until
// closesAt; 'scheduled' follows opensAt/closesAt automatically.

export const testWindows = sqliteTable('test_windows', {
  id:              integer('id').primaryKey({ autoIncrement: true }),
  testId:          integer('test_id').notNull().references(() => tests.id, { onDelete: 'cascade' }),
  // 'online' | 'offline'
  mode:            text('mode').notNull(),
  opensAt:         integer('opens_at',  { mode: 'timestamp' }).notNull(),
  closesAt:        integer('closes_at', { mode: 'timestamp' }).notNull(),
  durationMinutes: integer('duration_minutes'),
  // Explicit link to the class this sitting belongs to. Lives on the WINDOW, not the
  // test, because a test can span several sittings on different days (the FBS tests ran
  // Jul 21→31) — a test-level link would map every attempt to one wrong session.
  // NULL = not linked; attendance auto-pull falls back to same-calendar-date matching.
  classSessionId:  integer('class_session_id').references(() => classSessions.id, { onDelete: 'set null' }),
  // 'scheduled' | 'open' | 'closed'
  status:          text('status').notNull().default('scheduled'),
  createdBy:       integer('created_by').references(() => users.id),
  createdAt:       integer('created_at', { mode: 'timestamp' }).notNull().default(sql`(unixepoch())`),
}, (t) => [
  index('idx_test_windows_test').on(t.testId, t.opensAt),
]);

// ─── Test Attempts ────────────────────────────────────────────────────────────
// One attempt per student per test (unique) — the row is always reused, never
// duplicated. Reset (2nd tab-leave) wipes answers and bumps resetCount but
// keeps the row. Score fields are computed at submit; rank/percentile are
// computed on demand once results are visible.
//
// Staff exception (admin/super_admin/instructor) on FBS diagnostics: they may
// retake after submitting. A retake reuses the same row (still one row per
// user+test) and resets it to in_progress, stashing the prior score+answers
// in bestSnapshot until the next submit — which keeps whichever of the two is
// better and discards the other. Everyone else is one-and-done.

export const testAttempts = sqliteTable('test_attempts', {
  id:               integer('id').primaryKey({ autoIncrement: true }),
  testId:           integer('test_id').notNull().references(() => tests.id, { onDelete: 'cascade' }),
  userId:           integer('user_id').notNull().references(() => users.id, { onDelete: 'cascade' }),
  windowId:         integer('window_id').notNull().references(() => testWindows.id),
  // 'online' | 'offline'
  mode:             text('mode').notNull(),
  // 'in_progress' | 'submitted' | 'banned'
  status:           text('status').notNull().default('in_progress'),
  startedAt:        integer('started_at',   { mode: 'timestamp' }).notNull().default(sql`(unixepoch())`),
  submittedAt:      integer('submitted_at', { mode: 'timestamp' }),
  bannedAt:         integer('banned_at',    { mode: 'timestamp' }),
  tabLeaveCount:    integer('tab_leave_count').notNull().default(0),
  resetCount:       integer('reset_count').notNull().default(0),
  totalScore:       real('total_score'),
  totalCorrect:     integer('total_correct'),
  totalWrong:       integer('total_wrong'),
  totalUnattempted: integer('total_unattempted'),
  sectionScores:    text('section_scores'),                  // JSON per-section breakdown
  // Diagnostic elective mechanic: JSON int[] of the section ids the taker will
  // attempt (2 compulsory English + 2 chosen electives = 4). Null for normal tests.
  chosenSections:   text('chosen_sections'),
  // Staff-only diagnostic retakes: while a retake is in_progress, this JSON
  // snapshot (BestSnapshot, see lib/tests/best-snapshot.ts) holds the prior
  // submission's score + answers so submit can keep whichever is better and
  // restore the loser. Null once resolved — the row's own fields are always
  // the current best. Never set for non-staff or non-diagnostic attempts.
  bestSnapshot:     text('best_snapshot'),
  // 'self' = answers the student entered/took themselves; 'omr' = overwritten from the scanned
  // OMR sheet (the official source for mocks). Only mocks ever read this.
  resultSource:     text('result_source').notNull().default('self'),
  // OMR review (station): null | 'accepted' | 'rejected' (rejected = excluded from the rank);
  // R2 key of the marked sheet image; JSON audit trail.
  omrStatus:        text('omr_status'),
  omrImageKey:      text('omr_image_key'),
  omrMeta:          text('omr_meta'),
}, (t) => [
  unique().on(t.testId, t.userId),
  index('idx_test_attempts_user').on(t.userId),
  index('idx_test_attempts_test_status').on(t.testId, t.status),
]);

// ─── Test Answers ─────────────────────────────────────────────────────────────

export const testAnswers = sqliteTable('test_answers', {
  id:          integer('id').primaryKey({ autoIncrement: true }),
  attemptId:   integer('attempt_id').notNull().references(() => testAttempts.id, { onDelete: 'cascade' }),
  questionId:  integer('question_id').notNull().references(() => testQuestions.id, { onDelete: 'cascade' }),
  selectedKey: text('selected_key'),                         // null = cleared
  flagged:     integer('flagged', { mode: 'boolean' }).notNull().default(false),
  answeredAt:  integer('answered_at', { mode: 'timestamp' }).notNull().default(sql`(unixepoch())`),
}, (t) => [
  unique().on(t.attemptId, t.questionId),
  index('idx_test_answers_question').on(t.questionId),
]);

// ─── Test Violations ──────────────────────────────────────────────────────────
// Audit log of anti-cheat events; the escalation ladder (warn → reset → ban)
// is enforced server-side from testAttempts.tabLeaveCount.

export const testViolations = sqliteTable('test_violations', {
  id:        integer('id').primaryKey({ autoIncrement: true }),
  attemptId: integer('attempt_id').notNull().references(() => testAttempts.id, { onDelete: 'cascade' }),
  // 'tab_leave'
  type:      text('type').notNull().default('tab_leave'),
  // 'warning' | 'reset' | 'ban'
  action:    text('action').notNull(),
  createdAt: integer('created_at', { mode: 'timestamp' }).notNull().default(sql`(unixepoch())`),
}, (t) => [
  index('idx_test_violations_attempt').on(t.attemptId),
]);

// ─── Online Tests Type Exports ────────────────────────────────────────────────

export type Test              = typeof tests.$inferSelect;
export type TestSection       = typeof testSections.$inferSelect;
export type TestQuestionGroup = typeof testQuestionGroups.$inferSelect;
export type TestQuestion      = typeof testQuestions.$inferSelect;
export type TestWindow        = typeof testWindows.$inferSelect;
export type TestAttempt       = typeof testAttempts.$inferSelect;
export type TestAnswer        = typeof testAnswers.$inferSelect;

// ══════════════════════════════════════════════════════════════════════════════
// MATH MARATHON — Multi-day chapter drills (IBA). Same taking mechanics as the
// online tests module above (KaTeX/markdown stems, MCQ options, one attempt per
// student per day) but with three deliberate differences driving the extra
// tables below: (1) a day unlocks on a schedule, not a window; (2) per-question
// time is tracked live via client heartbeats, accumulating across revisits,
// because the whole point is time-management coaching; (3) a self-serve pause
// (max 2) replaces the tab-leave ban ladder — this is practice, not a proctored
// exam. No negative marking. Full design: docs/marathon-module.md.
// ══════════════════════════════════════════════════════════════════════════════

// ─── Chapters ─────────────────────────────────────────────────────────────────
// One row per chapter (e.g. "Number System"). Days/questions are imported
// together from one canonical JSON via scripts/import-marathon.mjs.

export const marathonChapters = sqliteTable('marathon_chapters', {
  id:              integer('id').primaryKey({ autoIncrement: true }),
  slug:            text('slug').notNull().unique(),
  title:           text('title').notNull(),
  subject:         text('subject').notNull().default('math'),   // LmsSubject
  product:         text('product').notNull().default('iba'),
  totalDays:       integer('total_days').notNull(),
  questionsPerDay: integer('questions_per_day').notNull().default(30),
  // 'draft' | 'published' — draft chapters can't be assigned to a batch
  status:          text('status').notNull().default('draft'),
  createdBy:       integer('created_by').references(() => users.id),
  createdAt:       integer('created_at', { mode: 'timestamp' }).notNull().default(sql`(unixepoch())`),
}, (t) => [
  index('idx_marathon_chapters_product').on(t.product, t.status),
]);

// ─── Days ───────────────────────────────────────────────────────────────────

export const marathonDays = sqliteTable('marathon_days', {
  id:             integer('id').primaryKey({ autoIncrement: true }),
  chapterId:      integer('chapter_id').notNull().references(() => marathonChapters.id, { onDelete: 'cascade' }),
  dayNumber:      integer('day_number').notNull(),
  totalQuestions: integer('total_questions').notNull().default(0),
}, (t) => [
  unique().on(t.chapterId, t.dayNumber),
  index('idx_marathon_days_chapter').on(t.chapterId, t.dayNumber),
]);

// ─── Questions ────────────────────────────────────────────────────────────────
// stem/options/solution: markdown + $...$ math (RichText format, same as
// testQuestions). solution is nullable — null renders as "solution coming
// soon" until authored; the answer key itself is always available at submit.
// Tags come from the source content's subtopic taxonomy (e.g. "1.1.2" /
// "Lecture 1.1 — Consecutive Integers") and drive the per-subtopic weakness
// report — deliberately absent from the plain tests module, present here.

export const marathonQuestions = sqliteTable('marathon_questions', {
  id:                integer('id').primaryKey({ autoIncrement: true }),
  dayId:             integer('day_id').notNull().references(() => marathonDays.id, { onDelete: 'cascade' }),
  number:            integer('number').notNull(),           // 1..N, position within the day
  stem:              text('stem').notNull(),
  options:           text('options').notNull(),             // JSON [{key,text}]
  correctKey:        text('correct_key').notNull(),
  solution:          text('solution'),                      // markdown explanation; null = not authored yet
  imageUrl:          text('image_url'),
  primaryTagCode:    text('primary_tag_code'),               // e.g. '1.1.2'
  primaryTagLabel:   text('primary_tag_label'),               // e.g. 'Lecture 1.1 — Consecutive Integers'
  secondaryTagCode:  text('secondary_tag_code'),
  secondaryTagLabel: text('secondary_tag_label'),
}, (t) => [
  unique().on(t.dayId, t.number),
  index('idx_marathon_questions_day').on(t.dayId, t.number),
]);

// ─── Assignments ──────────────────────────────────────────────────────────────
// One row = "this chapter is live for this batch, Day 1 unlocks on startDate".
// batch NULL = every student with access to `product`. Day N's unlock date is
// startDate + (N-1) calendar days (see lib/marathon/unlock.ts); once unlocked a
// day stays open indefinitely — students catch up at their own pace, later days
// keep unlocking on schedule regardless of who has or hasn't finished earlier
// ones.

export const marathonAssignments = sqliteTable('marathon_assignments', {
  id:         integer('id').primaryKey({ autoIncrement: true }),
  chapterId:  integer('chapter_id').notNull().references(() => marathonChapters.id, { onDelete: 'cascade' }),
  product:    text('product').notNull().default('iba'),
  batch:      text('batch'),                                 // null = all batches on this product
  startDate:  integer('start_date', { mode: 'timestamp' }).notNull(), // Day 1 unlock date
  assignedBy: integer('assigned_by').references(() => users.id),
  createdAt:  integer('created_at', { mode: 'timestamp' }).notNull().default(sql`(unixepoch())`),
}, (t) => [
  index('idx_marathon_assignments_chapter').on(t.chapterId),
  index('idx_marathon_assignments_product_batch').on(t.product, t.batch),
]);

// ─── Attempts ─────────────────────────────────────────────────────────────────
// One per (day, user). Free navigation within the day — students can revisit
// skipped/answered questions before submitting. Stopwatch semantics: elapsed
// wall-clock time minus totalPausedMs is the attempt's active time; pauseCount
// is capped at 2 and enforced server-side (see api/marathon/.../pause).
// Scoring: plain correct-count out of the day's question total — no negative
// marking (this is mastery practice, not a scored test).

export const marathonAttempts = sqliteTable('marathon_attempts', {
  id:            integer('id').primaryKey({ autoIncrement: true }),
  dayId:         integer('day_id').notNull().references(() => marathonDays.id, { onDelete: 'cascade' }),
  userId:        integer('user_id').notNull().references(() => users.id, { onDelete: 'cascade' }),
  // 'in_progress' | 'submitted'
  status:        text('status').notNull().default('in_progress'),
  startedAt:     integer('started_at', { mode: 'timestamp' }).notNull().default(sql`(unixepoch())`),
  submittedAt:   integer('submitted_at', { mode: 'timestamp' }),
  pauseCount:    integer('pause_count').notNull().default(0),      // 0..2
  pausedAt:      integer('paused_at', { mode: 'timestamp' }),      // set while currently paused
  totalPausedMs: integer('total_paused_ms').notNull().default(0),
  totalActiveMs: integer('total_active_ms'),                       // computed at submit
  totalCorrect:  integer('total_correct'),
  totalWrong:    integer('total_wrong'),
  totalSkipped:  integer('total_skipped'),
}, (t) => [
  unique().on(t.dayId, t.userId),
  index('idx_marathon_attempts_user').on(t.userId),
]);

// ─── Answers ──────────────────────────────────────────────────────────────────
// One per (attempt, question). timeSpentMs accumulates across multiple visits
// (free navigation) via periodic client heartbeats while the question is on
// screen and the attempt isn't paused — see api/marathon/.../time.

export const marathonAnswers = sqliteTable('marathon_answers', {
  id:             integer('id').primaryKey({ autoIncrement: true }),
  attemptId:      integer('attempt_id').notNull().references(() => marathonAttempts.id, { onDelete: 'cascade' }),
  questionId:     integer('question_id').notNull().references(() => marathonQuestions.id, { onDelete: 'cascade' }),
  selectedKey:    text('selected_key'),                       // null = unanswered/skipped
  visited:        integer('visited', { mode: 'boolean' }).notNull().default(false),
  timeSpentMs:    integer('time_spent_ms').notNull().default(0),
  visitCount:     integer('visit_count').notNull().default(0),
  firstVisitedAt: integer('first_visited_at', { mode: 'timestamp' }),
  lastVisitedAt:  integer('last_visited_at', { mode: 'timestamp' }),
}, (t) => [
  unique().on(t.attemptId, t.questionId),
  index('idx_marathon_answers_question').on(t.questionId),
]);

// ─── Pause events ─────────────────────────────────────────────────────────────
// Audit trail, mirrors testViolations.

export const marathonPauseEvents = sqliteTable('marathon_pause_events', {
  id:        integer('id').primaryKey({ autoIncrement: true }),
  attemptId: integer('attempt_id').notNull().references(() => marathonAttempts.id, { onDelete: 'cascade' }),
  pausedAt:  integer('paused_at', { mode: 'timestamp' }).notNull(),
  resumedAt: integer('resumed_at', { mode: 'timestamp' }),
}, (t) => [
  index('idx_marathon_pause_events_attempt').on(t.attemptId),
]);

// ─── Math Marathon Type Exports ────────────────────────────────────────────────

export type MarathonChapter    = typeof marathonChapters.$inferSelect;
export type MarathonDay        = typeof marathonDays.$inferSelect;
export type MarathonQuestion   = typeof marathonQuestions.$inferSelect;
export type MarathonAssignment = typeof marathonAssignments.$inferSelect;
export type MarathonAttempt    = typeof marathonAttempts.$inferSelect;
export type MarathonAnswer     = typeof marathonAnswers.$inferSelect;
export type MarathonPauseEvent = typeof marathonPauseEvents.$inferSelect;
export type TestViolation     = typeof testViolations.$inferSelect;

export type TestBucket        = 'iba' | 'du_fbs';
export type TestMode          = 'online' | 'offline';
export type TestStatus        = 'draft' | 'published' | 'archived';
export type TestWindowStatus  = 'scheduled' | 'open' | 'closed';
// 'practice'/'practice_done': an unranked try at a published mock (lib/mocks/state.ts). Never counted as a submission.
export type TestAttemptStatus = 'in_progress' | 'submitted' | 'banned' | 'practice' | 'practice_done';
export type TestGroupKind     = 'instruction' | 'passage' | 'scenario' | 'shared_options';
export type TestOption        = { key: string; text: string };

// ══════════════════════════════════════════════════════════════════════════════
// LMS — Live Classes, Recordings, Materials, Homework, Booking
// ══════════════════════════════════════════════════════════════════════════════

// ─── Class Schedules ─────────────────────────────────────────────────────────
// Recurring rules: generator materialises class_sessions 14 days ahead.
// subject: see LmsSubject below (english/math/analytical for iba, accounting/
// economics/business_studies for fbs)
// dayOfWeek: 0 = Sunday … 6 = Saturday (Dhaka local)
// timeOfDay: 'HH:mm' Dhaka local

export const classSchedules = sqliteTable('class_schedules', {
  id:              integer('id').primaryKey({ autoIncrement: true }),
  titleTemplate:   text('title_template').notNull(),
  subject:         text('subject').notNull(),
  product:         text('product').notNull().default('iba'),
  batch:           text('batch'),                             // null = all batches
  dayOfWeek:       integer('day_of_week').notNull(),          // 0=Sun..6=Sat
  timeOfDay:       text('time_of_day').notNull(),             // 'HH:mm' Dhaka
  durationMinutes: integer('duration_minutes').notNull(),
  active:          integer('active', { mode: 'boolean' }).notNull().default(true),
  createdBy:       integer('created_by').notNull().references(() => users.id),
  createdAt:       integer('created_at', { mode: 'timestamp' }).notNull().default(sql`(unixepoch())`),
});

// ─── Class Sessions ───────────────────────────────────────────────────────────
// One row per live class (either from generator or created manually).
// status: 'draft' | 'scheduled' | 'live' | 'completed' | 'cancelled'

export const classSessions = sqliteTable('class_sessions', {
  id:              integer('id').primaryKey({ autoIncrement: true }),
  scheduleId:      integer('schedule_id').references(() => classSchedules.id, { onDelete: 'set null' }),
  title:           text('title').notNull(),
  description:     text('description'),
  subject:         text('subject').notNull(),
  product:         text('product').notNull().default('iba'),
  batch:           text('batch'),                             // null = all batches
  scheduledAt:     integer('scheduled_at', { mode: 'timestamp' }).notNull(),
  durationMinutes: integer('duration_minutes').notNull(),
  // 'draft' | 'scheduled' | 'live' | 'completed' | 'cancelled'
  status:          text('status').notNull().default('scheduled'),
  meetLink:        text('meet_link'),
  googleEventId:   text('google_event_id'),
  recallBotId:     text('recall_bot_id'),
  instructorId:    integer('instructor_id').references(() => users.id),
  topic:           text('topic'),
  classNumber:     integer('class_number'),
  // Set once, on the first attendance save. NULL = attendance never taken (legacy rule:
  // no row = absent). NOT NULL = no row counts as present until marked absent.
  attendanceTakenAt: integer('attendance_taken_at', { mode: 'timestamp' }),
  createdBy:       integer('created_by').notNull().references(() => users.id),
  createdAt:       integer('created_at', { mode: 'timestamp' }).notNull().default(sql`(unixepoch())`),
}, (t) => [
  index('idx_class_sessions_scheduled_at').on(t.scheduledAt),
  index('idx_class_sessions_status').on(t.status, t.scheduledAt),
  index('idx_class_sessions_product_batch').on(t.product, t.batch),
]);

// ─── Class Attendance ─────────────────────────────────────────────────────────
// One row per (session × user) — inserted on first Join click.

export const classAttendance = sqliteTable('class_attendance', {
  id:        integer('id').primaryKey({ autoIncrement: true }),
  sessionId: integer('session_id').notNull().references(() => classSessions.id, { onDelete: 'cascade' }),
  userId:    integer('user_id').notNull().references(() => users.id, { onDelete: 'cascade' }),
  joinedAt:  integer('joined_at', { mode: 'timestamp' }).notNull().default(sql`(unixepoch())`),
  // 'online' | 'offline' — how the student attended
  mode:      text('mode').notNull().default('offline'),
  // How this row came to exist. 'manual' = an instructor marked it, 'join' = the student
  // clicked Join on the class, 'pulled' = inferred from a test/quiz submission on the same
  // date. Instructors see 'pulled' rows flagged as inferred and can correct them.
  source:    text('source').notNull().default('manual'),
  // 'present' | 'absent'. An explicit 'absent' row is a staff decision; no row = not marked.
  // See src/lib/lms/attendance-effective.ts for how this counts.
  status:    text('status').notNull().default('present'),
}, (t) => [
  unique().on(t.sessionId, t.userId),
]);

// ─── Recordings ───────────────────────────────────────────────────────────────
// One row per session. status: 'pending' | 'processing' | 'available' | 'failed' | 'expired'

export const recordings = sqliteTable('recordings', {
  id:               integer('id').primaryKey({ autoIncrement: true }),
  classSessionId:   integer('class_session_id').notNull().references(() => classSessions.id, { onDelete: 'cascade' }),
  r2Key:            text('r2_key').notNull(),
  fileSize:         integer('file_size'),
  durationSeconds:  integer('duration_seconds'),
  // 'pending' | 'processing' | 'available' | 'failed' | 'expired'
  status:           text('status').notNull().default('pending'),
  source:           text('source').notNull().default('recall'),
  errorMessage:     text('error_message'),
  // Live bot progress from the provider's status webhooks (all nullable; the
  // Today cockpit's recorder strip reads these). botStatus is the raw provider
  // status string; botJoinedAt/botRecordingAt are set on the first webhook that
  // reports the bot inside the meeting / actively recording.
  botStatus:        text('bot_status'),
  botStatusAt:      integer('bot_status_at', { mode: 'timestamp' }),
  botJoinedAt:      integer('bot_joined_at', { mode: 'timestamp' }),
  botRecordingAt:   integer('bot_recording_at', { mode: 'timestamp' }),
  createdAt:        integer('created_at', { mode: 'timestamp' }).notNull().default(sql`(unixepoch())`),
}, (t) => [
  unique().on(t.classSessionId),
  index('idx_recordings_status').on(t.status),
]);

// ─── Recording Access Grants ──────────────────────────────────────────────────
// Extension mechanism: userId null = whole batch.

export const recordingAccessGrants = sqliteTable('recording_access_grants', {
  id:          integer('id').primaryKey({ autoIncrement: true }),
  recordingId: integer('recording_id').notNull().references(() => recordings.id, { onDelete: 'cascade' }),
  userId:      integer('user_id').references(() => users.id, { onDelete: 'cascade' }),
  expiresAt:   integer('expires_at', { mode: 'timestamp' }).notNull(),
  grantedBy:   integer('granted_by').notNull().references(() => users.id),
  createdAt:   integer('created_at', { mode: 'timestamp' }).notNull().default(sql`(unixepoch())`),
}, (t) => [
  index('idx_rag_recording_user').on(t.recordingId, t.userId),
]);

// ─── Recording Watch Progress ─────────────────────────────────────────────────
// 30s heartbeat upsert from the player. UNIQUE(recordingId, userId).

export const recordingWatchProgress = sqliteTable('recording_watch_progress', {
  id:                   integer('id').primaryKey({ autoIncrement: true }),
  recordingId:          integer('recording_id').notNull().references(() => recordings.id, { onDelete: 'cascade' }),
  userId:               integer('user_id').notNull().references(() => users.id, { onDelete: 'cascade' }),
  secondsWatched:       integer('seconds_watched').notNull().default(0),
  lastPositionSeconds:  integer('last_position_seconds').notNull().default(0),
  completedPercent:     integer('completed_percent').notNull().default(0),
  updatedAt:            integer('updated_at', { mode: 'timestamp' }).notNull().default(sql`(unixepoch())`),
}, (t) => [
  unique().on(t.recordingId, t.userId),
]);

// ─── Materials ────────────────────────────────────────────────────────────────
// PDFs (Vercel Blob) or links, scoped to subject/product/batch.
// type: 'pdf' | 'html' | 'link'

export const materials = sqliteTable('materials', {
  id:             integer('id').primaryKey({ autoIncrement: true }),
  title:          text('title').notNull(),
  // 'pdf' | 'html' | 'link'
  type:           text('type').notNull(),
  blobUrl:        text('blob_url').notNull(),
  fileName:       text('file_name'),
  fileSize:       integer('file_size'),
  subject:        text('subject').notNull(),
  product:        text('product').notNull().default('iba'),
  batch:          text('batch'),
  // 'lecture' | 'solution' | 'question_paper' | 'notes' | 'homework' | 'practice' — see src/lib/naming/taxonomy.ts.
  // Distinct from `type` (pdf | link) above — do not confuse the two.
  docType:        text('doc_type'),
  number:         text('number'),
  topic:          text('topic'),
  classSessionId: integer('class_session_id').references(() => classSessions.id, { onDelete: 'set null' }),
  uploadedBy:     integer('uploaded_by').notNull().references(() => users.id),
  // Free-text instructions for students, and an editable "Added by" display
  // name (prefilled with the signed-in user's name in the Today cockpit).
  instructions:   text('instructions'),
  addedByName:    text('added_by_name'),
  createdAt:      integer('created_at', { mode: 'timestamp' }).notNull().default(sql`(unixepoch())`),
}, (t) => [
  index('idx_materials_session').on(t.classSessionId),
  index('idx_materials_product_batch').on(t.product, t.batch),
]);

// ─── Material Highlights ──────────────────────────────────────────────────────
// Private per-user highlights + notes on PDF materials.

export const materialHighlights = sqliteTable('material_highlights', {
  id:           integer('id').primaryKey({ autoIncrement: true }),
  userId:       integer('user_id').notNull().references(() => users.id, { onDelete: 'cascade' }),
  materialId:   integer('material_id').notNull().references(() => materials.id, { onDelete: 'cascade' }),
  pageNumber:   integer('page_number').notNull(),
  position:     text('position').notNull(),                   // JSON from react-pdf-highlighter
  selectedText: text('selected_text').notNull(),
  note:         text('note'),
  color:        text('color').notNull().default('yellow'),
  updatedAt:    integer('updated_at', { mode: 'timestamp' }).notNull().default(sql`(unixepoch())`),
}, (t) => [
  index('idx_mh_user_material').on(t.userId, t.materialId),
]);

// Private per-user freehand drawings on PDF materials. One row per page —
// `strokes` holds the full stroke array (points normalized 0–1 to page
// width/height so they replay correctly at any zoom level).
export const materialDrawings = sqliteTable('material_drawings', {
  id:         integer('id').primaryKey({ autoIncrement: true }),
  userId:     integer('user_id').notNull().references(() => users.id, { onDelete: 'cascade' }),
  materialId: integer('material_id').notNull().references(() => materials.id, { onDelete: 'cascade' }),
  pageNumber: integer('page_number').notNull(),
  strokes:    text('strokes').notNull().default('[]'),         // JSON: { points: {x,y}[], color, width }[]
  updatedAt:  integer('updated_at', { mode: 'timestamp' }).notNull().default(sql`(unixepoch())`),
}, (t) => [
  unique('uq_md_user_material_page').on(t.userId, t.materialId, t.pageNumber),
]);

// ─── Assignments ──────────────────────────────────────────────────────────────
// Homework tasks scoped to subject/product/batch.

export const assignments = sqliteTable('assignments', {
  id:             integer('id').primaryKey({ autoIncrement: true }),
  title:          text('title').notNull(),
  description:    text('description').notNull(),
  attachmentUrl:  text('attachment_url'),
  materialId:     integer('material_id'),                           // soft FK → materials.id (nullable)
  solutionMaterialId: integer('solution_material_id'),               // soft FK → materials.id (nullable) — instructor's answer key
  subject:        text('subject').notNull(),
  product:        text('product').notNull().default('iba'),
  batch:          text('batch'),
  classSessionId: integer('class_session_id').references(() => classSessions.id, { onDelete: 'set null' }),
  dueAt:          integer('due_at', { mode: 'timestamp' }).notNull(),
  createdBy:      integer('created_by').notNull().references(() => users.id),
  createdAt:      integer('created_at', { mode: 'timestamp' }).notNull().default(sql`(unixepoch())`),
}, (t) => [
  index('idx_assignments_due').on(t.dueAt),
  index('idx_assignments_product_batch').on(t.product, t.batch),
]);

// ─── Assignment Submissions ───────────────────────────────────────────────────
// UNIQUE(assignmentId, userId). "pending" = no row exists.
// status: 'submitted' | 'reviewed'
// mode: 'file' (uploaded a PDF) | 'offline' (will show physical work in next class)
// offlineChecked: instructor's own tracking mark for mode='offline' rows — does NOT gate solution access

export const assignmentSubmissions = sqliteTable('assignment_submissions', {
  id:                integer('id').primaryKey({ autoIncrement: true }),
  assignmentId:      integer('assignment_id').notNull().references(() => assignments.id, { onDelete: 'cascade' }),
  userId:            integer('user_id').notNull().references(() => users.id, { onDelete: 'cascade' }),
  // 'submitted' | 'reviewed'
  status:            text('status').notNull().default('submitted'),
  // 'file' | 'offline'
  mode:              text('mode').notNull().default('file'),
  offlineChecked:    integer('offline_checked', { mode: 'boolean' }).notNull().default(false),
  fileUrl:           text('file_url'),
  note:              text('note'),
  instructorComment: text('instructor_comment'),
  submittedAt:       integer('submitted_at', { mode: 'timestamp' }).notNull().default(sql`(unixepoch())`),
  reviewedAt:        integer('reviewed_at', { mode: 'timestamp' }),
}, (t) => [
  unique().on(t.assignmentId, t.userId),
  index('idx_asub_assignment_status').on(t.assignmentId, t.status),
]);

// ─── Class Questions ──────────────────────────────────────────────────────────
// Per-class Q&A thread. parentId != null ⇒ an answer.

export const classQuestions = sqliteTable('class_questions', {
  id:        integer('id').primaryKey({ autoIncrement: true }),
  sessionId: integer('session_id').notNull().references(() => classSessions.id, { onDelete: 'cascade' }),
  userId:    integer('user_id').notNull().references(() => users.id, { onDelete: 'cascade' }),
  // parentId != null ⇒ this row is an answer to that question
  parentId:  integer('parent_id'),
  body:      text('body').notNull(),
  createdAt: integer('created_at', { mode: 'timestamp' }).notNull().default(sql`(unixepoch())`),
}, (t) => [
  index('idx_cq_session').on(t.sessionId),
  index('idx_cq_parent').on(t.parentId),
]);

// ─── Booking Slots ────────────────────────────────────────────────────────────
// Instructor-published 1-on-1 slots.
// mode: 'online' | 'offline'   status: 'open' | 'booked' | 'cancelled'

export const bookingSlots = sqliteTable('booking_slots', {
  id:             integer('id').primaryKey({ autoIncrement: true }),
  instructorId:   integer('instructor_id').notNull().references(() => users.id),
  subject:        text('subject').notNull(),
  product:        text('product').notNull().default('iba'),
  batch:          text('batch'),
  startAt:        integer('start_at', { mode: 'timestamp' }).notNull(),
  endAt:          integer('end_at',   { mode: 'timestamp' }).notNull(),
  // 'online' | 'offline'
  mode:           text('mode').notNull(),
  topic:          text('topic'),
  // 'open' | 'booked' | 'cancelled'
  status:         text('status').notNull().default('open'),
  meetLink:       text('meet_link'),
  googleEventId:  text('google_event_id'),
  bookedByUserId: integer('booked_by_user_id').references(() => users.id, { onDelete: 'set null' }),
  bookedAt:       integer('booked_at', { mode: 'timestamp' }),
  createdAt:      integer('created_at', { mode: 'timestamp' }).notNull().default(sql`(unixepoch())`),
}, (t) => [
  index('idx_bslots_start').on(t.startAt, t.status),
]);

// ─── Session Requests ─────────────────────────────────────────────────────────
// Student-initiated requests for a 1-on-1 session.
// status: 'pending' | 'approved' | 'declined' | 'scheduled'

export const sessionRequests = sqliteTable('session_requests', {
  id:              integer('id').primaryKey({ autoIncrement: true }),
  userId:          integer('user_id').notNull().references(() => users.id, { onDelete: 'cascade' }),
  subject:         text('subject').notNull(),
  product:         text('product').notNull().default('iba'),
  batch:           text('batch'),
  topic:           text('topic').notNull(),
  // 'online' | 'offline' | 'either'
  preferredMode:   text('preferred_mode').notNull(),
  durationMinutes: integer('duration_minutes').notNull(),
  notes:           text('notes'),
  // 'pending' | 'approved' | 'declined' | 'scheduled'
  status:          text('status').notNull().default('pending'),
  resolvedSlotId:  integer('resolved_slot_id').references(() => bookingSlots.id, { onDelete: 'set null' }),
  staffNote:       text('staff_note'),
  createdAt:       integer('created_at', { mode: 'timestamp' }).notNull().default(sql`(unixepoch())`),
  // ── Negotiation (src/lib/booking) ──────────────────────────────────────────
  // status flow: pending → (proposed ⇄ pending) → scheduled | declined | cancelled
  // JSON array of epoch-ms start times the student can do.
  preferredTimes:  text('preferred_times').notNull().default('[]'),
  // JSON array of { startAt, endAt? } (epoch ms) the instructor offered; endAt present = a range.
  proposals:       text('proposals').notNull().default('[]'),
  // Instructor who claimed the request (null until someone acts on it).
  instructorId:    integer('instructor_id').references(() => users.id, { onDelete: 'set null' }),
  // Final mode ('online' | 'offline') — needed because preferredMode can be 'either'.
  mode:            text('mode'),
  location:        text('location'),
  // Set once both sides have agreed.
  startAt:         integer('start_at', { mode: 'timestamp' }),
  endAt:           integer('end_at',   { mode: 'timestamp' }),
  meetLink:        text('meet_link'),
  googleEventId:   text('google_event_id'),
  updatedAt:       integer('updated_at', { mode: 'timestamp' }),
}, (t) => [
  index('idx_sreq_user_status').on(t.userId, t.status),
  index('idx_sreq_status_product').on(t.status, t.product),
]);

// ─── Instructor Products ──────────────────────────────────────────────────────
// Which product(s) an instructor teaches — decides who is emailed about a
// session request. An instructor tagged both 'iba' and 'fbs' has two rows.

export const instructorProducts = sqliteTable('instructor_products', {
  id:      integer('id').primaryKey({ autoIncrement: true }),
  userId:  integer('user_id').notNull().references(() => users.id, { onDelete: 'cascade' }),
  // 'iba' | 'fbs'
  product: text('product').notNull(),
}, (t) => [
  uniqueIndex('uq_instructor_products').on(t.userId, t.product),
]);

// ─── LMS Announcements ────────────────────────────────────────────────────────
// Name avoids clash with existing email-announcements feature.

export const lmsAnnouncements = sqliteTable('lms_announcements', {
  id:        integer('id').primaryKey({ autoIncrement: true }),
  title:     text('title').notNull(),
  body:      text('body').notNull(),
  subject:   text('subject').notNull(),
  product:   text('product').notNull().default('iba'),
  batch:     text('batch'),
  // JSON array of user ids when the announcement targets named individuals instead of
  // a product/batch cohort. NULL = cohort-targeted (use product/batch above).
  targetUserIds: text('target_user_ids'),
  pinned:    integer('pinned', { mode: 'boolean' }).notNull().default(false),
  createdBy: integer('created_by').notNull().references(() => users.id),
  createdAt: integer('created_at', { mode: 'timestamp' }).notNull().default(sql`(unixepoch())`),
}, (t) => [
  index('idx_lms_ann_product_batch').on(t.product, t.batch),
]);

// ─── Google Credentials ───────────────────────────────────────────────────────
// Exactly one row in practice (the host). Separate from NextAuth OAuth tokens.

export const googleCredentials = sqliteTable('google_credentials', {
  id:           integer('id').primaryKey({ autoIncrement: true }),
  userId:       integer('user_id').notNull().unique().references(() => users.id, { onDelete: 'cascade' }),
  accessToken:  text('access_token').notNull(),
  refreshToken: text('refresh_token').notNull(),
  expiresAt:    integer('expires_at', { mode: 'timestamp' }).notNull(),
  scope:        text('scope').notNull(),
  updatedAt:    integer('updated_at', { mode: 'timestamp' }).notNull().default(sql`(unixepoch())`),
});

// ─── Session Materials (junction) ─────────────────────────────────────────────
// Many-to-many: one material can be linked to multiple sessions,
// one session can have multiple materials.

export const sessionMaterials = sqliteTable('session_materials', {
  id:         integer('id').primaryKey({ autoIncrement: true }),
  sessionId:  integer('session_id').notNull().references(() => classSessions.id, { onDelete: 'cascade' }),
  materialId: integer('material_id').notNull().references(() => materials.id, { onDelete: 'cascade' }),
  addedAt:    integer('added_at', { mode: 'timestamp' }).notNull().default(sql`(unixepoch())`),
}, (t) => [
  unique().on(t.sessionId, t.materialId),
  index('idx_sm_session').on(t.sessionId),
  index('idx_sm_material').on(t.materialId),
]);

// ─── LMS Settings ─────────────────────────────────────────────────────────────
// Generic key-value store for LMS feature flags and configuration.
// key: string PK (e.g. 'meet_auto_create')
// value: text (e.g. 'true' | 'false' | JSON)

export const lmsSettings = sqliteTable('lms_settings', {
  key:       text('key').primaryKey(),
  value:     text('value').notNull(),
  updatedAt: integer('updated_at', { mode: 'timestamp' }).notNull().default(sql`(unixepoch())`),
});

export type LmsSettingsRow = typeof lmsSettings.$inferSelect;

// ─── LMS Type Exports ─────────────────────────────────────────────────────────

export type ClassSchedule            = typeof classSchedules.$inferSelect;
export type NewClassSchedule         = typeof classSchedules.$inferInsert;
export type ClassSession             = typeof classSessions.$inferSelect;
export type NewClassSession          = typeof classSessions.$inferInsert;
export type ClassAttendance          = typeof classAttendance.$inferSelect;
export type Recording                = typeof recordings.$inferSelect;
export type NewRecording             = typeof recordings.$inferInsert;
export type RecordingAccessGrant     = typeof recordingAccessGrants.$inferSelect;
export type RecordingWatchProgress   = typeof recordingWatchProgress.$inferSelect;
export type Material                 = typeof materials.$inferSelect;
export type NewMaterial              = typeof materials.$inferInsert;
export type MaterialHighlight        = typeof materialHighlights.$inferSelect;
export type MaterialDrawing          = typeof materialDrawings.$inferSelect;
export type Assignment               = typeof assignments.$inferSelect;
export type NewAssignment            = typeof assignments.$inferInsert;
export type AssignmentSubmission     = typeof assignmentSubmissions.$inferSelect;
export type ClassQuestion            = typeof classQuestions.$inferSelect;
export type BookingSlot              = typeof bookingSlots.$inferSelect;
export type SessionRequest           = typeof sessionRequests.$inferSelect;
export type LmsAnnouncement          = typeof lmsAnnouncements.$inferSelect;
export type GoogleCredential         = typeof googleCredentials.$inferSelect;
export type SessionMaterial          = typeof sessionMaterials.$inferSelect;
export type NewSessionMaterial       = typeof sessionMaterials.$inferInsert;

export type LmsSubject               = 'english' | 'math' | 'analytical' | 'accounting' | 'economics' | 'business_studies';
export type ClassSessionStatus       = 'draft' | 'scheduled' | 'live' | 'completed' | 'cancelled';
export type RecordingStatus          = 'pending' | 'processing' | 'available' | 'failed' | 'expired';
export type MaterialType             = 'pdf' | 'html' | 'link';
export type AssignmentSubmissionStatus = 'submitted' | 'reviewed';
export type BookingSlotStatus        = 'open' | 'booked' | 'cancelled';
export type SessionRequestStatus     = 'pending' | 'proposed' | 'approved' | 'declined' | 'scheduled' | 'cancelled';
export type InstructorProduct        = typeof instructorProducts.$inferSelect;
export type BookingMode              = 'online' | 'offline';
export type SessionPreferredMode     = 'online' | 'offline' | 'either';

// ══════════════════════════════════════════════════════════════════════════════
// AUDIT LOG — generic audit trail scaffold (Wave 1). Not wired into any
// mutation route yet — later waves call recordAudit() (src/lib/audit-log.ts)
// from attendance/role/suspension/marks mutations.
// ══════════════════════════════════════════════════════════════════════════════

export const auditLog = sqliteTable('audit_log', {
  id:          integer('id').primaryKey({ autoIncrement: true }),
  actorUserId: integer('actor_user_id').references(() => users.id, { onDelete: 'set null' }),
  action:      text('action').notNull(),        // e.g. 'attendance.update' | 'role.change' | 'user.suspend' | 'marks.edit'
  entityType:  text('entity_type').notNull(),    // e.g. 'user' | 'class_attendance' | 'test_attempt'
  entityId:    integer('entity_id'),             // soft FK — target row id, varies by entityType
  before:      text('before'),                   // JSON snapshot pre-change, null on create
  after:       text('after'),                    // JSON snapshot post-change, null on delete
  createdAt:   integer('created_at', { mode: 'timestamp' }).notNull().default(sql`(unixepoch())`),
}, (t) => [
  index('idx_audit_log_entity').on(t.entityType, t.entityId),
  index('idx_audit_log_actor').on(t.actorUserId, t.createdAt),
]);

export type AuditLog    = typeof auditLog.$inferSelect;
export type NewAuditLog = typeof auditLog.$inferInsert;

// ══════════════════════════════════════════════════════════════════════════════
// SPRINT — in-class FBS question sets (Accounting/Economics/Business Studies).
// A set is a single-sitting round of MCQs: students see a stopwatch per
// question (display only, no forced advance), answer or skip, and immediately
// see the correct key + explanation (if authored) before moving on. One
// attempt per student per set. Top-5 leaderboard per set, ranked by accuracy
// then total time. No calendar unlock/windows — a set is simply visible once
// its status is 'active'.
// ══════════════════════════════════════════════════════════════════════════════

export const sprintSets = sqliteTable('sprint_sets', {
  id:        integer('id').primaryKey({ autoIncrement: true }),
  subject:   text('subject').notNull(),   // LmsSubject — accounting | economics | business_studies
  title:     text('title').notNull(),
  // 'draft' | 'active' — draft sets are admin-only, invisible to students.
  status:    text('status').notNull().default('draft'),
  createdBy: integer('created_by').references(() => users.id),
  createdAt: integer('created_at', { mode: 'timestamp' }).notNull().default(sql`(unixepoch())`),
}, (t) => [
  index('idx_sprint_sets_subject_status').on(t.subject, t.status),
]);

export const sprintQuestions = sqliteTable('sprint_questions', {
  id:          integer('id').primaryKey({ autoIncrement: true }),
  setId:       integer('set_id').notNull().references(() => sprintSets.id, { onDelete: 'cascade' }),
  number:      integer('number').notNull(),      // 1..N, position within the set
  stem:        text('stem').notNull(),
  options:     text('options').notNull(),        // JSON [{key,text}]
  correctKey:  text('correct_key').notNull(),
  explanation: text('explanation'),              // null = not shown after reveal
}, (t) => [
  unique().on(t.setId, t.number),
  index('idx_sprint_questions_set').on(t.setId),
]);

// One per (set, user) — enforces the single-attempt rule. totalTimeMs is the
// client-reported sum of per-question stopwatch time (this is an untimed
// practice tool, not a proctored exam — no server-side anti-cheat needed).
export const sprintAttempts = sqliteTable('sprint_attempts', {
  id:             integer('id').primaryKey({ autoIncrement: true }),
  setId:          integer('set_id').notNull().references(() => sprintSets.id, { onDelete: 'cascade' }),
  userId:         integer('user_id').notNull().references(() => users.id, { onDelete: 'cascade' }),
  totalCorrect:   integer('total_correct').notNull(),
  totalQuestions: integer('total_questions').notNull(),
  totalTimeMs:    integer('total_time_ms').notNull(),
  submittedAt:    integer('submitted_at', { mode: 'timestamp' }).notNull().default(sql`(unixepoch())`),
}, (t) => [
  unique().on(t.setId, t.userId),
  index('idx_sprint_attempts_set').on(t.setId),
]);

export const sprintAnswers = sqliteTable('sprint_answers', {
  id:          integer('id').primaryKey({ autoIncrement: true }),
  attemptId:   integer('attempt_id').notNull().references(() => sprintAttempts.id, { onDelete: 'cascade' }),
  questionId:  integer('question_id').notNull().references(() => sprintQuestions.id, { onDelete: 'cascade' }),
  selectedKey: text('selected_key'),             // null = skipped
  isCorrect:   integer('is_correct', { mode: 'boolean' }).notNull(),
  timeSpentMs: integer('time_spent_ms').notNull().default(0),
}, (t) => [
  unique().on(t.attemptId, t.questionId),
  index('idx_sprint_answers_question').on(t.questionId),
]);

// In-progress (paused) typed-answer attempt: one row per (user, set), JSON body.
// Deleted when the attempt is submitted. DDL: scripts/sprint-drafts-schema.sql.
export const sprintDrafts = sqliteTable('sprint_drafts', {
  id:        integer('id').primaryKey({ autoIncrement: true }),
  userId:    integer('user_id').notNull().references(() => users.id, { onDelete: 'cascade' }),
  setId:     integer('set_id').notNull().references(() => sprintSets.id, { onDelete: 'cascade' }),
  data:      text('data').notNull(),
  updatedAt: integer('updated_at', { mode: 'timestamp' }).notNull().default(sql`(unixepoch())`),
}, (t) => [
  unique().on(t.userId, t.setId),
]);

export type SprintSet       = typeof sprintSets.$inferSelect;
export type SprintQuestion  = typeof sprintQuestions.$inferSelect;
export type SprintAttempt   = typeof sprintAttempts.$inferSelect;
export type SprintAnswer    = typeof sprintAnswers.$inferSelect;

// Sprint → Accounting by topic. Questions are static (src/data/accounting-topics.json);
// every attempt is kept (unlimited retakes) so best / first / count are derived.
export const sprintTopicAttempts = sqliteTable('sprint_topic_attempts', {
  id:             integer('id').primaryKey({ autoIncrement: true }),
  userId:         integer('user_id').notNull().references(() => users.id, { onDelete: 'cascade' }),
  topic:          integer('topic').notNull(),    // 1..29, index into accounting-topics.json topics
  mode:           text('mode').notNull(),        // 'du' | 'all'
  totalCorrect:   integer('total_correct').notNull(),
  totalQuestions: integer('total_questions').notNull(),
  totalTimeMs:    integer('total_time_ms').notNull(),
  answers:        text('answers').notNull(),     // JSON [{questionId, selectedKey, timeSpentMs}]
  submittedAt:    integer('submitted_at', { mode: 'timestamp' }).notNull().default(sql`(unixepoch())`),
}, (t) => [
  index('idx_sprint_topic_attempts_mode_topic').on(t.mode, t.topic),
  index('idx_sprint_topic_attempts_user').on(t.userId),
]);

// ─── IBA "Exorcise the Past" ─────────────────────────────────────────────────
// One curated 60-minute set per student, built from the questions they missed in
// the last mocks (see lib/journey). questionIds point at test_questions — nothing
// is copied. elapsedMs is client-reported active time, so closing the tab is a pause.
export const ibaJourneys = sqliteTable('iba_journeys', {
  id:          integer('id').primaryKey({ autoIncrement: true }),
  userId:      integer('user_id').notNull().unique().references(() => users.id, { onDelete: 'cascade' }),
  questionIds: text('question_ids').notNull(),            // JSON number[] in display order
  answers:     text('answers').notNull().default('{}'),   // JSON {questionId: key}
  // 'ready' | 'running' | 'paused' | 'done'
  status:      text('status').notNull().default('ready'),
  elapsedMs:   integer('elapsed_ms').notNull().default(0),
  result:      text('result'),                            // JSON, set when done
  createdAt:   integer('created_at', { mode: 'timestamp' }).notNull().default(sql`(unixepoch())`),
  startedAt:   integer('started_at', { mode: 'timestamp' }),
  updatedAt:   integer('updated_at', { mode: 'timestamp' }).notNull().default(sql`(unixepoch())`),
  finishedAt:  integer('finished_at', { mode: 'timestamp' }),
});
export type IbaJourney = typeof ibaJourneys.$inferSelect;

// ══════════════════════════════════════════════════════════════════════════════
// REDLINE — Sentence Correction Mastery. 850-question bank served as 20-question
// levels (finish one → next unlocks). Every response is stored with its full
// interaction signals (confidence, hints, answer changes, timing, transfer
// result) so the dashboard can map topic-wise weaknesses. Content is imported by
// scripts/import-redline.mjs; only the first attempt at a level feeds analysis.
// ══════════════════════════════════════════════════════════════════════════════

// Single row (id=1): the module's on/off switch. Staff can always preview.
export const redlineConfig = sqliteTable('redline_config', {
  id:        integer('id').primaryKey(),
  active:    integer('active', { mode: 'boolean' }).notNull().default(false),
  updatedAt: integer('updated_at', { mode: 'timestamp' }).notNull().default(sql`(unixepoch())`),
});

export const redlineQuestions = sqliteTable('redline_questions', {
  id:              integer('id').primaryKey({ autoIncrement: true }),
  number:          integer('number').notNull().unique(),   // source worksheet question number (1-850)
  sourceId:        text('source_id').notNull(),            // 'sc-0001'
  level:           integer('level'),                       // null while held out of the levels
  position:        integer('position'),                    // 1..N within the level
  status:          text('status').notNull().default('live'), // 'live' | 'held'
  holdReason:      text('hold_reason'),
  skillId:         text('skill_id').notNull(),             // canonical skill (src/lib/redline/taxonomy.json)
  secondarySkills: text('secondary_skills').notNull().default('[]'), // JSON canonical skill ids
  difficultyLabel: text('difficulty_label').notNull(),
  difficultyScore: real('difficulty_score').notNull(),
  correctKey:      text('correct_key').notNull(),
  content:         text('content').notNull(),              // JSON RedlineContent (sentence, options, teaching, distractor autopsy, transfer…)
  staff:           text('staff').notNull(),                // JSON RedlineStaffNotes (QA + author notes — never sent to students)
}, (t) => [
  index('idx_redline_questions_level').on(t.level, t.position),
  index('idx_redline_questions_skill').on(t.skillId),
]);

export const redlineAttempts = sqliteTable('redline_attempts', {
  id:             integer('id').primaryKey({ autoIncrement: true }),
  userId:         integer('user_id').notNull().references(() => users.id, { onDelete: 'cascade' }),
  level:          integer('level').notNull(),
  attemptNo:      integer('attempt_no').notNull(),         // 1 = first attempt (the one that feeds analysis)
  isFirst:        integer('is_first', { mode: 'boolean' }).notNull(),
  startedAt:      integer('started_at', { mode: 'timestamp' }).notNull().default(sql`(unixepoch())`),
  finishedAt:     integer('finished_at', { mode: 'timestamp' }), // null = in progress; finishing unlocks the next level
  totalCorrect:   integer('total_correct').notNull().default(0),
  totalQuestions: integer('total_questions').notNull(),
  totalTimeMs:    integer('total_time_ms').notNull().default(0),
}, (t) => [
  unique().on(t.userId, t.level, t.attemptNo),
  index('idx_redline_attempts_user').on(t.userId),
  index('idx_redline_attempts_level').on(t.level),
]);

export const redlineResponses = sqliteTable('redline_responses', {
  id:              integer('id').primaryKey({ autoIncrement: true }),
  attemptId:       integer('attempt_id').notNull().references(() => redlineAttempts.id, { onDelete: 'cascade' }),
  userId:          integer('user_id').notNull().references(() => users.id, { onDelete: 'cascade' }),
  questionId:      integer('question_id').notNull().references(() => redlineQuestions.id, { onDelete: 'cascade' }),
  position:        integer('position').notNull(),
  isFirst:         integer('is_first', { mode: 'boolean' }).notNull(), // denormalised from the attempt
  selectedKey:     text('selected_key'),                   // null = skipped ("I don't know")
  isCorrect:       integer('is_correct', { mode: 'boolean' }).notNull(),
  confidence:      text('confidence'),                     // 'sure' | 'unsure' | 'guess' | null
  firstClickMs:    integer('first_click_ms').notNull().default(0),
  totalTimeMs:     integer('total_time_ms').notNull().default(0),
  changes:         text('changes').notNull().default('[]'), // JSON [{key, t}] every option pick before locking
  hint1Ms:         integer('hint1_ms'),                    // ms into the question when hint 1 was opened
  hint2Ms:         integer('hint2_ms'),
  dwellMs:         integer('dwell_ms').notNull().default(0), // time spent on the explanation
  transferKey:     text('transfer_key'),
  transferCorrect: integer('transfer_correct', { mode: 'boolean' }),
  transferMs:      integer('transfer_ms'),
  klass:           text('klass').notNull(),                // mastered | fragile | lucky | slip | gap | misconception
  skillId:         text('skill_id').notNull(),
  errorFamily:     text('error_family'),                   // set when a wrong option was picked
  trapType:        text('trap_type'),
  createdAt:       integer('created_at', { mode: 'timestamp' }).notNull().default(sql`(unixepoch())`),
}, (t) => [
  unique().on(t.attemptId, t.questionId),
  index('idx_redline_responses_user').on(t.userId, t.isFirst),
  index('idx_redline_responses_question').on(t.questionId),
]);

export type RedlineQuestion = typeof redlineQuestions.$inferSelect;
export type RedlineAttempt  = typeof redlineAttempts.$inferSelect;
export type RedlineResponse = typeof redlineResponses.$inferSelect;

// ══════════════════════════════════════════════════════════════════════════════
// READING SPEED TEST — hidden, link-only WPM + comprehension check-in. Access is
// any logged-in user; no navbar entry. Passage/question content is static
// (src/data/reading-speed-passages.ts), not DB-backed — only attempts are stored.
// ══════════════════════════════════════════════════════════════════════════════

export const readingSpeedAttempts = sqliteTable('reading_speed_attempts', {
  id:                      integer('id').primaryKey({ autoIncrement: true }),
  userId:                  integer('user_id').notNull().references(() => users.id, { onDelete: 'cascade' }),
  passageId:               text('passage_id').notNull(),
  wordCount:               integer('word_count').notNull(),
  readingMs:               integer('reading_ms').notNull(),
  rawWpm:                  integer('raw_wpm').notNull(),
  correctCount:            integer('correct_count').notNull(),
  totalQuestions:          integer('total_questions').notNull(),
  // verified = correctCount >= 4/5 — the WPM is only leaderboard-eligible when true.
  verified:                integer('verified', { mode: 'boolean' }).notNull(),
  visibilityInterruptions: integer('visibility_interruptions').notNull().default(0),
  createdAt:               integer('created_at', { mode: 'timestamp' }).notNull().default(sql`(unixepoch())`),
}, (t) => [
  index('idx_reading_speed_attempts_user').on(t.userId),
]);

export type ReadingSpeedAttempt = typeof readingSpeedAttempts.$inferSelect;

// Operational Admin — private financial and extra-class records.
export const operationalEntries = sqliteTable('operational_entries', {
  id:          integer('id').primaryKey({ autoIncrement: true }),
  kind:        text('kind', { enum: ['expense', 'income'] }).notNull(),
  date:        text('date').notNull(), // Bangladesh calendar date (YYYY-MM-DD)
  amountMinor: integer('amount_minor').notNull(), // BDT in paisa
  category:    text('category').notNull(), // expense category or income source
  // Expenses only. paidBy null = paid by the organization; otherwise the admin who fronted it.
  paidBy:      integer('paid_by').references(() => users.id),
  // Treasury settlement date (YYYY-MM-DD) for expenses a person fronted; null = not yet reimbursed.
  reimbursedAt: text('reimbursed_at'),
  description: text('description').notNull().default(''),
  // Expense tracker detail. All nullable; income rows leave them null.
  payee:          text('payee'),
  paymentMethod:  text('payment_method'),
  referenceNo:    text('reference_no'),
  receiptKey:     text('receipt_key'), // R2 key (expense-receipts/...) or an https link
  product:        text('product'),     // 'IBA' | 'FBS' | 'All'
  batch:          text('batch'),
  classSessionId: integer('class_session_id'),
  location:       text('location'),
  tags:           text('tags'),        // comma-separated
  updatedBy:      integer('updated_by'),
  createdBy:   integer('created_by').notNull().references(() => users.id),
  createdAt:   integer('created_at', { mode: 'timestamp' }).notNull().default(sql`(unixepoch())`),
  updatedAt:   integer('updated_at', { mode: 'timestamp' }).notNull().default(sql`(unixepoch())`),
}, (t) => [index('idx_operational_entries_kind_date').on(t.kind, t.date)]);

export const operationalExtraClasses = sqliteTable('operational_extra_classes', {
  id:           integer('id').primaryKey({ autoIncrement: true }),
  instructorId: integer('instructor_id').notNull().references(() => users.id),
  subject:      text('subject').notNull(),
  startsAt:     integer('starts_at', { mode: 'timestamp' }).notNull(),
  endsAt:       integer('ends_at', { mode: 'timestamp' }).notNull(),
  roomNumber:   text('room_number').notNull(),
  status:       text('status', { enum: ['scheduled', 'completed', 'cancelled'] }).notNull().default('scheduled'),
  notes:        text('notes').notNull().default(''),
  createdBy:    integer('created_by').notNull().references(() => users.id),
  createdAt:    integer('created_at', { mode: 'timestamp' }).notNull().default(sql`(unixepoch())`),
  updatedAt:    integer('updated_at', { mode: 'timestamp' }).notNull().default(sql`(unixepoch())`),
}, (t) => [index('idx_operational_extra_classes_starts_at').on(t.startsAt)]);

// ══════════════════════════════════════════════════════════════════════════════
// ESSAYS — handwritten essay series. Students photograph their F4 scripts and
// submit them per essay; staff mark them page by page (pen/stamps/comments
// stored as vector annotations per page, never burned into the image) and
// enter marks per section. A series auto-publishes once its deadline has
// passed and every submission is graded or rejected (src/lib/essays/service.ts).
// ══════════════════════════════════════════════════════════════════════════════

export const essaySeries = sqliteTable('essay_series', {
  id:          integer('id').primaryKey({ autoIncrement: true }),
  title:       text('title').notNull(),                    // e.g. 'Essay Series 3'
  prompt:      text('prompt').notNull().default(''),
  essayDate:   text('essay_date'),                         // Bangladesh calendar date (YYYY-MM-DD)
  essayCount:  integer('essay_count').notNull().default(1), // essays per student in this series
  // LEGACY (pre-2026-10-12): per-section marking. New series write '[]'; read via parseEssays().
  sections:    text('sections').notNull(),
  // JSON: { prompt: string; max: number }[] — one entry per essay, each with its own prompt and maximum.
  // essayCount = essays.length. '[]' on legacy rows → derive from essayCount/prompt/totalMarks (parseEssays).
  essays:      text('essays').notNull().default('[]'),
  totalMarks:  real('total_marks').notNull(),               // whole-series maximum = sum of essays[].max
  product:     text('product').notNull(),                   // 'iba' | 'fbs' | 'fbs_detailed'
  batch:       text('batch'),                               // null = every batch of the product
  deadline:    integer('deadline', { mode: 'timestamp' }).notNull(),
  // 'active' | 'archived' — archived series are hidden from students
  status:      text('status').notNull().default('active'),
  publishedAt: integer('published_at', { mode: 'timestamp' }),
  reminderSentAt: integer('reminder_sent_at', { mode: 'timestamp' }),
  // Practice workbook: students pick any ONE essay to submit; results show as soon as graded,
  // and the series is left out of class stats/progress (seeded published, far-future deadline).
  isWorkbook:  integer('is_workbook', { mode: 'boolean' }).notNull().default(false),
  createdBy:   integer('created_by').references(() => users.id, { onDelete: 'set null' }),
  createdAt:   integer('created_at', { mode: 'timestamp' }).notNull().default(sql`(unixepoch())`),
  updatedAt:   integer('updated_at', { mode: 'timestamp' }).notNull().default(sql`(unixepoch())`),
}, (t) => [
  index('idx_essay_series_product_batch').on(t.product, t.batch),
]);

// One row per (series, student, essay number). A rejected script is resubmitted
// in place: its pages are replaced and the status goes back to 'submitted'.
export const essaySubmissions = sqliteTable('essay_submissions', {
  id:              integer('id').primaryKey({ autoIncrement: true }),
  seriesId:        integer('series_id').notNull().references(() => essaySeries.id, { onDelete: 'cascade' }),
  userId:          integer('user_id').notNull().references(() => users.id, { onDelete: 'cascade' }),
  essayIndex:      integer('essay_index').notNull().default(1),   // 1-based
  // 'submitted' | 'graded' | 'rejected'
  status:          text('status').notNull().default('submitted'),
  attempt:         integer('attempt').notNull().default(1),
  submittedAt:     integer('submitted_at', { mode: 'timestamp' }).notNull(),
  rejectReason:    text('reject_reason'),
  rejectedBy:      integer('rejected_by').references(() => users.id, { onDelete: 'set null' }),
  rejectedAt:      integer('rejected_at', { mode: 'timestamp' }),
  // LEGACY per-section marks/comments (pre-2026-10-12); new grading writes '{}'.
  marks:           text('marks').notNull().default('{}'),
  sectionComments: text('section_comments').notNull().default('{}'),
  total:           real('total'),                              // THE mark for this essay (0..essays[essayIndex-1].max)
  overallFeedback: text('overall_feedback').notNull().default(''),
  privateNote:     text('private_note').notNull().default(''),  // staff only — never sent to the student
  gradedBy:        integer('graded_by').references(() => users.id, { onDelete: 'set null' }),
  gradedAt:        integer('graded_at', { mode: 'timestamp' }),
  assignedTo:      integer('assigned_to').references(() => users.id, { onDelete: 'set null' }),
  lockedBy:        integer('locked_by').references(() => users.id, { onDelete: 'set null' }),
  lockExpiresAt:   integer('lock_expires_at', { mode: 'timestamp' }),
  isReference:     integer('is_reference', { mode: 'boolean' }).notNull().default(false),
  referenceLabel:  text('reference_label'),
  updatedAt:       integer('updated_at', { mode: 'timestamp' }).notNull().default(sql`(unixepoch())`),
}, (t) => [
  unique('uq_essay_sub_series_user_essay').on(t.seriesId, t.userId, t.essayIndex),
  index('idx_essay_sub_series_status').on(t.seriesId, t.status),
  index('idx_essay_sub_user').on(t.userId),
]);

// One row per photographed page. `annotations` is the grader's vector markup for
// the page — JSON EssayAnnotation[] with coordinates normalized 0–1 to the page
// (see src/lib/essays/annotations.ts).
export const essayPages = sqliteTable('essay_pages', {
  id:           integer('id').primaryKey({ autoIncrement: true }),
  submissionId: integer('submission_id').notNull().references(() => essaySubmissions.id, { onDelete: 'cascade' }),
  pageIndex:    integer('page_index').notNull(),               // 0-based order
  r2Key:        text('r2_key').notNull(),
  width:        integer('width').notNull(),
  height:       integer('height').notNull(),
  rotation:     integer('rotation').notNull().default(0),      // 0 | 90 | 180 | 270, display only
  annotations:  text('annotations').notNull().default('[]'),
  updatedAt:    integer('updated_at', { mode: 'timestamp' }).notNull().default(sql`(unixepoch())`),
}, (t) => [
  index('idx_essay_pages_submission').on(t.submissionId, t.pageIndex),
]);

// Saved comments graders drop onto pages. userId null = shared bank (admins manage).
export const essayCommentBank = sqliteTable('essay_comment_bank', {
  id:        integer('id').primaryKey({ autoIncrement: true }),
  userId:    integer('user_id').references(() => users.id, { onDelete: 'cascade' }),
  text:      text('text').notNull(),
  createdAt: integer('created_at', { mode: 'timestamp' }).notNull().default(sql`(unixepoch())`),
}, (t) => [
  index('idx_essay_comment_bank_user').on(t.userId),
]);

export type EssaySeries      = typeof essaySeries.$inferSelect;
export type EssaySubmission  = typeof essaySubmissions.$inferSelect;
export type EssayPage        = typeof essayPages.$inferSelect;
export type EssayCommentBankEntry = typeof essayCommentBank.$inferSelect;

// ══════════════════════════════════════════════════════════════════════════════
// PRINTDESK — students (with a batch) request printed copies of the PDF
// materials they can access (never solutions, never links). One copy of each
// material per request; a material can't sit on two live requests of the same
// student. Staff move a request requested → printed → collected, or reject it
// with a reason. Students can edit or cancel only while it is 'requested'.
// ══════════════════════════════════════════════════════════════════════════════

export const printRequests = sqliteTable('print_requests', {
  id:           integer('id').primaryKey({ autoIncrement: true }),
  userId:       integer('user_id').notNull().references(() => users.id, { onDelete: 'cascade' }),
  // 'requested' | 'printed' | 'collected' | 'rejected' | 'cancelled'
  status:       text('status').notNull().default('requested'),
  rejectReason: text('reject_reason'),
  printedAt:    integer('printed_at', { mode: 'timestamp' }),
  printedBy:    integer('printed_by').references(() => users.id, { onDelete: 'set null' }),
  collectedAt:  integer('collected_at', { mode: 'timestamp' }),
  collectedBy:  integer('collected_by').references(() => users.id, { onDelete: 'set null' }),
  rejectedAt:   integer('rejected_at', { mode: 'timestamp' }),
  rejectedBy:   integer('rejected_by').references(() => users.id, { onDelete: 'set null' }),
  cancelledAt:  integer('cancelled_at', { mode: 'timestamp' }),
  createdAt:    integer('created_at', { mode: 'timestamp' }).notNull().default(sql`(unixepoch())`),
  updatedAt:    integer('updated_at', { mode: 'timestamp' }).notNull().default(sql`(unixepoch())`),
}, (t) => [
  index('idx_print_requests_status').on(t.status, t.createdAt),
  index('idx_print_requests_user').on(t.userId),
]);

export const printRequestItems = sqliteTable('print_request_items', {
  id:         integer('id').primaryKey({ autoIncrement: true }),
  requestId:  integer('request_id').notNull().references(() => printRequests.id, { onDelete: 'cascade' }),
  materialId: integer('material_id').notNull().references(() => materials.id, { onDelete: 'cascade' }),
}, (t) => [
  unique('uq_print_item_request_material').on(t.requestId, t.materialId),
  index('idx_print_items_material').on(t.materialId),
]);

export type PrintRequest     = typeof printRequests.$inferSelect;
export type PrintRequestItem = typeof printRequestItems.$inferSelect;
export type PrintRequestStatus = 'requested' | 'printed' | 'collected' | 'rejected' | 'cancelled';

// ══════════════════════════════════════════════════════════════════════════════
// SUPER ADMIN — tables backing /admin/super. Applied by scripts/apply-super-admin-schema.mjs
// (idempotent SQL, not drizzle-kit push — see db-schema-change skill, journal desync).
// ══════════════════════════════════════════════════════════════════════════════

// Two-step destructive actions: proposed now, executed after executeAfter unless cancelled.
export const superPendingActions = sqliteTable('super_pending_actions', {
  id:           integer('id').primaryKey({ autoIncrement: true }),
  action:       text('action').notNull(),          // e.g. 'user.delete' | 'table.wipe'
  payload:      text('payload').notNull(),         // JSON
  summary:      text('summary').notNull(),         // human-readable, shown in the queue
  status:       text('status').notNull().default('pending'), // pending|executed|cancelled|failed
  requestedBy:  integer('requested_by').references(() => users.id, { onDelete: 'set null' }),
  executeAfter: integer('execute_after', { mode: 'timestamp' }).notNull(),
  resolvedAt:   integer('resolved_at', { mode: 'timestamp' }),
  result:       text('result'),
  createdAt:    integer('created_at', { mode: 'timestamp' }).notNull().default(sql`(unixepoch())`),
}, (t) => [index('idx_super_pending_status').on(t.status, t.executeAfter)]);

// Sign-in / sign-out / forced-sign-out / impersonation events.
export const authEvents = sqliteTable('auth_events', {
  id:        integer('id').primaryKey({ autoIncrement: true }),
  userId:    integer('user_id').references(() => users.id, { onDelete: 'set null' }),
  email:     text('email'),
  type:      text('type').notNull(),               // signin|signin_denied|signout|force_signout|impersonate_start|impersonate_end
  ip:        text('ip'),
  userAgent: text('user_agent'),
  createdAt: integer('created_at', { mode: 'timestamp' }).notNull().default(sql`(unixepoch())`),
}, (t) => [index('idx_auth_events_user').on(t.userId, t.createdAt), index('idx_auth_events_created').on(t.createdAt)]);

// Scheduled / sent broadcasts (push + email + in-app banner) to a segment.
export const broadcasts = sqliteTable('broadcasts', {
  id:          integer('id').primaryKey({ autoIncrement: true }),
  title:       text('title').notNull(),
  body:        text('body').notNull(),
  channels:    text('channels').notNull(),         // JSON array: ['push','email','banner']
  segment:     text('segment').notNull(),          // JSON audience filter for resolveAudience
  scheduledAt: integer('scheduled_at', { mode: 'timestamp' }),
  status:      text('status').notNull().default('draft'), // draft|scheduled|sending|sent|cancelled|failed
  sentCount:   integer('sent_count').notNull().default(0),
  createdBy:   integer('created_by').references(() => users.id, { onDelete: 'set null' }),
  createdAt:   integer('created_at', { mode: 'timestamp' }).notNull().default(sql`(unixepoch())`),
  sentAt:      integer('sent_at', { mode: 'timestamp' }),
}, (t) => [index('idx_broadcasts_status').on(t.status, t.scheduledAt)]);

// Snapshot of a test (sections/questions/key) taken before an import or key change, for rollback.
export const testVersions = sqliteTable('test_versions', {
  id:        integer('id').primaryKey({ autoIncrement: true }),
  testId:    integer('test_id').notNull().references(() => tests.id, { onDelete: 'cascade' }),
  snapshot:  text('snapshot').notNull(),           // JSON
  reason:    text('reason').notNull(),
  createdBy: integer('created_by').references(() => users.id, { onDelete: 'set null' }),
  createdAt: integer('created_at', { mode: 'timestamp' }).notNull().default(sql`(unixepoch())`),
}, (t) => [index('idx_test_versions_test').on(t.testId, t.createdAt)]);

// Fee ledger rows for registrations (paid / pending / refunded). Offline + bKash, recorded by hand.
export const registrationPayments = sqliteTable('registration_payments', {
  id:             integer('id').primaryKey({ autoIncrement: true }),
  registrationId: integer('registration_id').notNull().references(() => registrations.id, { onDelete: 'cascade' }),
  amount:         integer('amount').notNull(),     // whole BDT; negative = refund
  method:         text('method').notNull(),        // cash|bkash|bank|other
  status:         text('status').notNull().default('paid'), // paid|pending|refunded
  note:           text('note'),
  followUpAt:     integer('follow_up_at', { mode: 'timestamp' }),
  recordedBy:     integer('recorded_by').references(() => users.id, { onDelete: 'set null' }),
  createdAt:      integer('created_at', { mode: 'timestamp' }).notNull().default(sql`(unixepoch())`),
}, (t) => [index('idx_reg_payments_reg').on(t.registrationId)]);

// ─── Mock registrations ───────────────────────────────────────────────────────
// Public mock sign-up (link shared on announcements, never linked from the site): Google sign-in →
// phone → bKash payment proof → staff approval. One row per user. Approval opens LexiCore full access
// for 30 days (vocab phase 1) + Zap; `vocabGranted` marks rows whose phase we flipped so the daily
// sweep only ever downgrades users we upgraded.
export const mockRegistrations = sqliteTable('mock_registrations', {
  id:            integer('id').primaryKey({ autoIncrement: true }),
  userId:        integer('user_id').notNull().unique().references(() => users.id, { onDelete: 'cascade' }),
  phone:         text('phone').notNull(),
  trxId:         text('trx_id'),
  screenshotKey: text('screenshot_key'),   // R2 key; deleted on approval
  // 'registered' (phone only) | 'submitted' (awaiting verification) | 'approved' | 'rejected'
  status:        text('status').notNull().default('registered'),
  note:          text('note'),             // staff note shown to the student on rejection
  vocabGranted:  integer('vocab_granted', { mode: 'boolean' }).notNull().default(false),
  accessUntil:   integer('access_until', { mode: 'timestamp' }),
  submittedAt:   integer('submitted_at', { mode: 'timestamp' }),
  decidedAt:     integer('decided_at', { mode: 'timestamp' }),
  decidedBy:     integer('decided_by').references(() => users.id, { onDelete: 'set null' }),
  createdAt:     integer('created_at', { mode: 'timestamp' }).notNull().default(sql`(unixepoch())`),
  updatedAt:     integer('updated_at', { mode: 'timestamp' }).notNull().default(sql`(unixepoch())`),
}, (t) => [index('idx_mock_reg_status').on(t.status)]);

// ─── Mock solutions ───────────────────────────────────────────────────────────
// Student-facing solution sheet content, keyed by tests.slug so it can be loaded before the mock's test row
// exists. JSON {mock, sections, stimuli, library, questions}. Lives in the DB only: the repo is public.
export const mockSolutions = sqliteTable('mock_solutions', {
  testSlug:  text('test_slug').primaryKey(),
  data:      text('data').notNull(),
  updatedAt: integer('updated_at', { mode: 'timestamp' }).notNull().default(sql`(unixepoch())`),
});

// ─── LexiCore paid plan ───────────────────────────────────────────────────────
// bKash claims for LexiCore unlimited. 'active' = auto-granted, awaiting owner check; 'held' = submitted
// after an earlier rejection, so no access until approved. Access lasts while status is active/approved
// and accessUntil is in the future. Logic: src/lib/vocab/plan.ts.
export const lexicoreClaims = sqliteTable('lexicore_claims', {
  id:            integer('id').primaryKey({ autoIncrement: true }),
  userId:        integer('user_id').notNull().references(() => users.id, { onDelete: 'cascade' }),
  trxId:         text('trx_id').notNull().unique(),
  senderNumber:  text('sender_number'),
  screenshotKey: text('screenshot_key'),
  amount:        integer('amount').notNull(),
  promoCode:     text('promo_code'),
  // 'active' | 'held' | 'approved' | 'rejected'
  status:        text('status').notNull(),
  accessUntil:   integer('access_until', { mode: 'timestamp' }).notNull(),
  note:          text('note'),
  decidedAt:     integer('decided_at', { mode: 'timestamp' }),
  decidedBy:     integer('decided_by').references(() => users.id, { onDelete: 'set null' }),
  createdAt:     integer('created_at', { mode: 'timestamp' }).notNull().default(sql`(unixepoch())`),
}, (t) => [index('idx_lexicore_claims_user').on(t.userId), index('idx_lexicore_claims_status').on(t.status)]);

// Free-tier daily counters (day = Dhaka calendar date, 'YYYY-MM-DD').
export const lexicoreDailyUsage = sqliteTable('lexicore_daily_usage', {
  userId:  integer('user_id').notNull().references(() => users.id, { onDelete: 'cascade' }),
  day:     text('day').notNull(),
  cards:   integer('cards').notNull().default(0),
  quizzes: integer('quizzes').notNull().default(0),
}, (t) => [uniqueIndex('uq_lexicore_daily_usage').on(t.userId, t.day)]);

// ─── BTH Wrap ────────────────────────────────────────────────────────────────
// One generated closing letter per student per wrap edition (e.g. 'iba-2026'),
// so a student sees the same letter on every visit and DeepSeek is called once.
// Built to outlive one season: a new edition string starts fresh letters.
export const wrapLetters = sqliteTable('wrap_letters', {
  id:        integer('id').primaryKey({ autoIncrement: true }),
  userId:    integer('user_id').notNull().references(() => users.id, { onDelete: 'cascade' }),
  edition:   text('edition').notNull(),
  letter:    text('letter').notNull(),
  // 'deepseek' | 'template'
  source:    text('source').notNull(),
  createdAt: integer('created_at', { mode: 'timestamp' }).notNull().default(sql`(unixepoch())`),
}, (t) => [uniqueIndex('uq_wrap_letters_user_edition').on(t.userId, t.edition)]);


// ═══════════════════════════════════════════════════════════════════════════════
// LexiCore multi-exam platform (engineering spec §3.1–§6.3, 2026-12-09)
// Design notes and every decision: docs/lexicore/ENGINEERING-DECISIONS.md
// Integer ids + JSON-in-text to match the rest of this SQLite/Turso schema.
// ═══════════════════════════════════════════════════════════════════════════════

// ─── Exams and per-exam course trees (§3.1) ───────────────────────────────────

export const vocabExams = sqliteTable('vocab_exams', {
  id:              integer('id').primaryKey({ autoIncrement: true }),
  // 'bd-admissions' | 'ielts-academic' | 'gre' | 'sat' | 'toefl' | ...
  slug:            text('slug').notNull().unique(),
  displayName:     text('display_name').notNull(),
  // Short context line injected into AI prompts instead of hard-coded copy.
  promptContext:   text('prompt_context').notNull(),
  // 'band_9' | 'gre_170' | 'sat_800' | 'toefl_120' | 'pct_100'
  scoreScale:      text('score_scale').notNull(),
  defaultPassMark: integer('default_pass_mark').notNull().default(70),
  // Optional link to the legacy syllabus that seeded this exam's word set.
  syllabusId:      integer('syllabus_id').references(() => vocabSyllabuses.id, { onDelete: 'set null' }),
  isActive:        integer('is_active', { mode: 'boolean' }).notNull().default(true),
  order:           integer('order').notNull().default(0),
  createdAt:       integer('created_at', { mode: 'timestamp' }).notNull().default(sql`(unixepoch())`),
});

export const vocabExamUnits = sqliteTable('vocab_exam_units', {
  id:        integer('id').primaryKey({ autoIncrement: true }),
  examId:    integer('exam_id').notNull().references(() => vocabExams.id, { onDelete: 'cascade' }),
  sortOrder: integer('sort_order').notNull(),
  title:     text('title').notNull(),
  // 'core' | 'advanced'
  tier:      text('tier').notNull().default('core'),
  // Optional pointer back to the WordSmart unit this was mirrored from.
  legacyUnitId: integer('legacy_unit_id'),
  createdAt: integer('created_at', { mode: 'timestamp' }).notNull().default(sql`(unixepoch())`),
}, (t) => [index('idx_vocab_exam_units_exam').on(t.examId, t.sortOrder)]);

export const vocabExamThemes = sqliteTable('vocab_exam_themes', {
  id:        integer('id').primaryKey({ autoIncrement: true }),
  unitId:    integer('unit_id').notNull().references(() => vocabExamUnits.id, { onDelete: 'cascade' }),
  sortOrder: integer('sort_order').notNull(),
  title:     text('title').notNull(),
  legacyThemeId: integer('legacy_theme_id'),
  createdAt: integer('created_at', { mode: 'timestamp' }).notNull().default(sql`(unixepoch())`),
}, (t) => [index('idx_vocab_exam_themes_unit').on(t.unitId, t.sortOrder)]);

export const vocabExamThemeWords = sqliteTable('vocab_exam_theme_words', {
  id:                integer('id').primaryKey({ autoIncrement: true }),
  themeId:           integer('theme_id').notNull().references(() => vocabExamThemes.id, { onDelete: 'cascade' }),
  wordId:            integer('word_id').notNull().references(() => vocabWords.id, { onDelete: 'cascade' }),
  // 1 = most frequent in this exam. NULL = unranked.
  examFrequencyRank: integer('exam_frequency_rank'),
  sortOrder:         integer('sort_order').notNull().default(0),
}, (t) => [
  unique('uq_exam_theme_word').on(t.themeId, t.wordId),
  index('idx_exam_theme_words_word').on(t.wordId),
]);

export const vocabUserExams = sqliteTable('vocab_user_exams', {
  id:               integer('id').primaryKey({ autoIncrement: true }),
  userId:           integer('user_id').notNull().references(() => users.id, { onDelete: 'cascade' }),
  examId:           integer('exam_id').notNull().references(() => vocabExams.id, { onDelete: 'cascade' }),
  targetScore:      text('target_score'),            // '7.5' (IELTS), '162' (GRE)
  examDate:         integer('exam_date', { mode: 'timestamp' }), // feeds deadline-cap per exam
  wordsPerDay:      integer('words_per_day').notNull().default(15),
  // Exactly one active exam drives Home/Study/Practice when several are followed.
  isPrimary:        integer('is_primary', { mode: 'boolean' }).notNull().default(false),
  isLockedByCohort: integer('is_locked_by_cohort', { mode: 'boolean' }).notNull().default(false),
  createdAt:        integer('created_at', { mode: 'timestamp' }).notNull().default(sql`(unixepoch())`),
  updatedAt:        integer('updated_at', { mode: 'timestamp' }).notNull().default(sql`(unixepoch())`),
}, (t) => [unique('uq_user_exam').on(t.userId, t.examId)]);

// ─── Word senses and L1 translations (§3.2) ───────────────────────────────────

export const vocabWordSenses = sqliteTable('vocab_word_senses', {
  id:              integer('id').primaryKey({ autoIncrement: true }),
  wordId:          integer('word_id').notNull().references(() => vocabWords.id, { onDelete: 'cascade' }),
  senseOrder:      integer('sense_order').notNull(),   // 1 = primary, 2+ = secondary (GRE)
  partOfSpeech:    text('part_of_speech').notNull(),
  definition:      text('definition').notNull(),
  shortDefinition: text('short_definition'),
  exampleSentence: text('example_sentence').notNull(),
  reviewStatus:    text('review_status').notNull().default('draft'),
  createdAt:       integer('created_at', { mode: 'timestamp' }).notNull().default(sql`(unixepoch())`),
}, (t) => [unique('uq_word_sense_order').on(t.wordId, t.senseOrder)]);

export const vocabWordTranslations = sqliteTable('vocab_word_translations', {
  id:           integer('id').primaryKey({ autoIncrement: true }),
  wordId:       integer('word_id').notNull().references(() => vocabWords.id, { onDelete: 'cascade' }),
  langCode:     text('lang_code').notNull(),          // 'bn' | 'hi' | 'ne' | 'ur' | 'vi' | ...
  shortGloss:   text('short_gloss').notNull(),
  usageNote:    text('usage_note'),
  reviewStatus: text('review_status').notNull().default('draft'),
  createdAt:    integer('created_at', { mode: 'timestamp' }).notNull().default(sql`(unixepoch())`),
}, (t) => [unique('uq_word_translation').on(t.wordId, t.langCode)]);

// ─── Pre-generated question bank (§4.1) ───────────────────────────────────────

export const vocabQuestionBank = sqliteTable('vocab_question_bank', {
  id:             integer('id').primaryKey({ autoIncrement: true }),
  wordId:         integer('word_id').notNull().references(() => vocabWords.id, { onDelete: 'cascade' }),
  // NULL = exam-agnostic item usable by every exam.
  examId:         integer('exam_id').references(() => vocabExams.id, { onDelete: 'cascade' }),
  questionType:   text('question_type').notNull(),
  // 'easy' | 'medium' | 'hard'
  difficultyTier: text('difficulty_tier').notNull().default('medium'),
  // JSON: type-specific stem (sentence, passage, blanks, options...). Never
  // contains the user-specific distractors; those are injected at runtime.
  stem:           text('stem').notNull(),
  // JSON: the correct payload (see spec §3.3 table).
  correctPayload: text('correct_payload').notNull(),
  explanation:    text('explanation').notNull(),
  // JSON string[]: static fallback distractors when personalised ones are thin.
  fallbackDistractors: text('fallback_distractors').notNull().default('[]'),
  // 'draft' | 'approved' | 'published' | 'rejected'
  status:         text('status').notNull().default('draft'),
  // Writer/critic provenance: model ids + critic score 0–1.
  generatorModel: text('generator_model'),
  criticModel:    text('critic_model'),
  criticScore:    real('critic_score'),
  criticNotes:    text('critic_notes'),
  timesServed:    integer('times_served').notNull().default(0),
  timesCorrect:   integer('times_correct').notNull().default(0),
  reviewedBy:     integer('reviewed_by').references(() => users.id, { onDelete: 'set null' }),
  reviewedAt:     integer('reviewed_at', { mode: 'timestamp' }),
  createdAt:      integer('created_at', { mode: 'timestamp' }).notNull().default(sql`(unixepoch())`),
}, (t) => [
  index('idx_qbank_lookup').on(t.wordId, t.status, t.questionType),
  index('idx_qbank_exam_status').on(t.examId, t.status),
]);

// ─── Distributed rate limits (§4.2) ───────────────────────────────────────────
// Fixed-window counters shared by every serverless instance.

export const rateLimitBuckets = sqliteTable('rate_limit_buckets', {
  key:         text('key').primaryKey(),          // '<scope>:<id>:<windowStartSec>'
  count:       integer('count').notNull().default(0),
  expiresAt:   integer('expires_at').notNull(),   // unix seconds; pruned by cron
}, (t) => [index('idx_rate_limit_expires').on(t.expiresAt)]);

// Monthly roll-up of vocab_srs_events so the raw log can be pruned (§4.2).
export const vocabSrsEventRollups = sqliteTable('vocab_srs_event_rollups', {
  id:          integer('id').primaryKey({ autoIncrement: true }),
  userId:      integer('user_id').notNull().references(() => users.id, { onDelete: 'cascade' }),
  month:       text('month').notNull(),           // 'YYYY-MM'
  eventType:   text('event_type').notNull(),
  rating:      text('rating').notNull(),
  events:      integer('events').notNull(),
}, (t) => [unique('uq_srs_rollup').on(t.userId, t.month, t.eventType, t.rating)]);

// ─── Offline sync outbox receipts (§5.1) ──────────────────────────────────────
// Every client event carries a UUID; the unique key makes replays no-ops.

export const vocabSyncEvents = sqliteTable('vocab_sync_events', {
  id:              integer('id').primaryKey({ autoIncrement: true }),
  eventId:         text('event_id').notNull().unique(),
  userId:          integer('user_id').notNull().references(() => users.id, { onDelete: 'cascade' }),
  // 'flashcard_rating' | 'review_rating' | 'quiz_answer' | 'last_word_chain'
  kind:            text('kind').notNull(),
  payload:         text('payload').notNull(),
  clientTimestamp: integer('client_timestamp', { mode: 'timestamp' }).notNull(),
  // 'applied' | 'rejected' | 'duplicate'
  result:          text('result').notNull(),
  resultDetail:    text('result_detail'),
  receivedAt:      integer('received_at', { mode: 'timestamp' }).notNull().default(sql`(unixepoch())`),
}, (t) => [index('idx_sync_events_user').on(t.userId, t.receivedAt)]);

// ─── Entitlements and payments (§6.2) ─────────────────────────────────────────

export const entitlements = sqliteTable('entitlements', {
  id:        integer('id').primaryKey({ autoIncrement: true }),
  userId:    integer('user_id').notNull().references(() => users.id, { onDelete: 'cascade' }),
  // 'stripe' | 'razorpay' | 'paystack' | 'sslcommerz' | 'bkash' | 'play' | 'appstore' | 'cohort' | 'manual' | 'legacy_claim'
  source:    text('source').notNull(),
  sku:       text('sku').notNull(),               // 'exam_pass_90d_bd' | 'exam_pass_90d_global' | 'annual' | 'cohort_seat'
  examId:    integer('exam_id').references(() => vocabExams.id, { onDelete: 'set null' }),
  cohortId:  integer('cohort_id'),
  startsAt:  integer('starts_at', { mode: 'timestamp' }).notNull(),
  expiresAt: integer('expires_at', { mode: 'timestamp' }),   // NULL = no expiry
  // Provider reference (order/payment id) — unique per source for idempotency.
  externalRef: text('external_ref'),
  revokedAt: integer('revoked_at', { mode: 'timestamp' }),
  createdAt: integer('created_at', { mode: 'timestamp' }).notNull().default(sql`(unixepoch())`),
}, (t) => [
  index('idx_entitlements_user').on(t.userId, t.expiresAt),
  uniqueIndex('uq_entitlements_source_ref').on(t.source, t.externalRef),
]);

export const paymentEvents = sqliteTable('payment_events', {
  id:          integer('id').primaryKey({ autoIncrement: true }),
  provider:    text('provider').notNull(),
  // Provider's own event/payment id — makes webhook retries no-ops.
  providerEventId: text('provider_event_id').notNull(),
  eventType:   text('event_type').notNull(),
  userId:      integer('user_id').references(() => users.id, { onDelete: 'set null' }),
  sku:         text('sku'),
  amountMinor: integer('amount_minor'),
  currency:    text('currency'),
  // 'received' | 'granted' | 'ignored' | 'failed'
  status:      text('status').notNull(),
  detail:      text('detail'),
  createdAt:   integer('created_at', { mode: 'timestamp' }).notNull().default(sql`(unixepoch())`),
}, (t) => [uniqueIndex('uq_payment_events_provider_event').on(t.provider, t.providerEventId)]);

// Pending checkouts: our own order id handed to the provider, mapped back on webhook.
export const checkoutOrders = sqliteTable('checkout_orders', {
  id:          text('id').primaryKey(),             // our order id (random, url-safe)
  userId:      integer('user_id').notNull().references(() => users.id, { onDelete: 'cascade' }),
  provider:    text('provider').notNull(),
  sku:         text('sku').notNull(),
  amountMinor: integer('amount_minor').notNull(),
  currency:    text('currency').notNull(),
  // 'created' | 'paid' | 'failed' | 'expired'
  status:      text('status').notNull().default('created'),
  providerRef: text('provider_ref'),
  createdAt:   integer('created_at', { mode: 'timestamp' }).notNull().default(sql`(unixepoch())`),
  paidAt:      integer('paid_at', { mode: 'timestamp' }),
}, (t) => [index('idx_checkout_orders_user').on(t.userId)]);

// ─── B2B cohorts (§6.3) ───────────────────────────────────────────────────────

export const cohorts = sqliteTable('cohorts', {
  id:         integer('id').primaryKey({ autoIncrement: true }),
  orgName:    text('org_name').notNull(),
  name:       text('name').notNull(),
  examId:     integer('exam_id').references(() => vocabExams.id, { onDelete: 'set null' }),
  seatLimit:  integer('seat_limit').notNull(),
  expiresAt:  integer('expires_at', { mode: 'timestamp' }),
  // Stored as a SHA-256 hash; the plain code is shown once at creation.
  inviteCodeHash: text('invite_code_hash').notNull().unique(),
  inviteCodeHint: text('invite_code_hint'),        // last 4 chars, for staff UI
  createdBy:  integer('created_by').references(() => users.id, { onDelete: 'set null' }),
  createdAt:  integer('created_at', { mode: 'timestamp' }).notNull().default(sql`(unixepoch())`),
});

export const cohortMemberships = sqliteTable('cohort_memberships', {
  id:        integer('id').primaryKey({ autoIncrement: true }),
  cohortId:  integer('cohort_id').notNull().references(() => cohorts.id, { onDelete: 'cascade' }),
  userId:    integer('user_id').notNull().references(() => users.id, { onDelete: 'cascade' }),
  // 'student' | 'teacher'
  role:      text('role').notNull().default('student'),
  joinedAt:  integer('joined_at', { mode: 'timestamp' }).notNull().default(sql`(unixepoch())`),
}, (t) => [
  unique('uq_cohort_member').on(t.cohortId, t.userId),
  index('idx_cohort_members_user').on(t.userId),
]);

// ─── Email one-time sign-in codes (§6.1) ──────────────────────────────────────

export const authEmailCodes = sqliteTable('auth_email_codes', {
  id:        integer('id').primaryKey({ autoIncrement: true }),
  email:     text('email').notNull(),
  codeHash:  text('code_hash').notNull(),           // SHA-256(code + NEXTAUTH_SECRET)
  attempts:  integer('attempts').notNull().default(0),
  expiresAt: integer('expires_at', { mode: 'timestamp' }).notNull(),
  usedAt:    integer('used_at', { mode: 'timestamp' }),
  createdAt: integer('created_at', { mode: 'timestamp' }).notNull().default(sql`(unixepoch())`),
}, (t) => [index('idx_auth_email_codes_email').on(t.email, t.createdAt)]);
