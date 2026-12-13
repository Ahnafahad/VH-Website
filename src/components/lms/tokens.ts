/**
 * Semantic colour tokens for the student LMS (src/components/lms/** and
 * src/app/dashboard/**). Pure values: no 'use client' directive and no React
 * import, so this file is safe to import from both Server and Client
 * Components. Same reason as src/components/admin/lms/tokens.ts: Next.js
 * proxies every export of a 'use client' module as a client reference, and a
 * Server Component that gets such a proxy where a plain string was expected
 * fails at runtime instead of receiving the value. Keep this file directive-free.
 *
 * Every value below equals a colour that already shipped; these are names, not
 * a redesign. Only exact duplicates and case variants (#c9a07e / #C9A07E,
 * 0.5 / 0.50) were collapsed.
 *
 * Tailwind arbitrary classes (text-[#A86E58], bg-[#FAF5EF] ...) cannot read TS
 * constants (Tailwind scans source text statically), so they keep their hex
 * literal. Each such hex matches a token here; use this file as the lookup.
 */

// ─── Solid colours ────────────────────────────────────────────────────────────
export const PAGE_BG = '#1A0507'; // Dark page background of every student LMS screen; also the dark ink on light surfaces (alias INK_ON_LIGHT)
export const INK = '#FAF5EF'; // Primary text on the dark page; also the cream paper / input fill on light surfaces (alias PAPER)
export const ACCENT = '#D4B094'; // Beige accent: emphasis text, primary button fill, active borders (on dark)
export const ACCENT_HOVER = '#C9A07E'; // Hover fill of the beige primary button
export const ACCENT_DIM = '#C4A08A'; // Small helper text on light cards (near-duplicate of ACCENT)
export const MUTED = '#A86E58'; // Secondary / label text on light surfaces
export const MUTED_DEEP = '#6F4A43'; // Body-ish message text on light surfaces
export const MUTED_SOFT = '#8B655D'; // Helper text on light surfaces
export const INK_SOFT = '#3D1A0E'; // Body text on light cards (booking)
export const INK_SOFT_ALT = '#3D1517'; // Body text on light cards (assignment); near-duplicate of INK_SOFT
export const BRAND_RED = '#760F13'; // Brand red: links, buttons, focus on light surfaces
export const BRAND_RED_DARK = '#5A0B0F'; // Hover state of brand red
export const RECORD_RED = '#D62B38'; // Recording-player icon
export const RULE = '#E8DDD5'; // Hairline / border on light surfaces
export const RULE_SOFT = '#F0E8E0'; // Faint divider on light surfaces
export const BORDER_FIELD = '#E1D4CB'; // Form field / ghost button border on light surfaces
export const BORDER_STRONG = '#D8C7BA'; // Outlined button border on light surfaces
export const SURFACE_PAPER = '#F7F4F0'; // Light page background (recording player)
export const SURFACE_TINT = '#F5EDE3'; // Light chip / hover fill
export const SURFACE_HOVER = '#F4ECE5'; // Light hover fill (outlined button)
export const SURFACE_VIEWER = '#F2EBE3'; // Material viewer page background
export const OK = '#7DDFA3'; // Success / reviewed / live (on dark)
export const DANGER = '#FF8A8F'; // Error / overdue / urgent (on dark)
export const SUBJECT_ENGLISH = '#8FAED1'; // Subject accent: English
export const SUBJECT_MATH = '#8FCBB0'; // Subject accent: Math
export const SUBJECT_ANALYTICAL = '#D4956E'; // Subject accent: Analytical
export const SUBJECT_ACCOUNTING = '#D1B98F'; // Subject accent: Accounting
export const SUBJECT_ECONOMICS = '#B18FD1'; // Subject accent: Economics
export const SUBJECT_BUSINESS = '#D18FA8'; // Subject accent: Business Studies
export const PEN_YELLOW = '#FFD500'; // Material viewer pen colour
export const PEN_GREEN = '#22C55E'; // Material viewer pen colour
export const PEN_BLUE = '#3B82F6'; // Material viewer pen colour
export const PEN_PINK = '#EC4899'; // Material viewer pen colour
export const PEN_BLUE_DEEP = '#1D4ED8'; // Material viewer pen swatch (blue)
export const PEN_GREEN_DEEP = '#15803D'; // Material viewer pen swatch (green)
export const SLATE_INK = '#0F172A'; // Attendance panel text (generic slate, light-theme leftover)
export const SLATE_MUTED = '#6B7280'; // Attendance panel label (generic slate)
export const SLATE_FAINT = '#9CA3AF'; // Attendance panel empty text (generic slate)
export const SLATE_RULE = '#E5E7EB'; // Attendance panel card border (generic slate)

// ─── Alpha variants ───────────────────────────────────────────────────────────
export const RULE_16 = 'rgba(212,176,148,0.16)'; // Hairline rule on the dark page
export const ACCENT_08 = 'rgba(212,176,148,0.08)'; // Active chip fill
export const ACCENT_10 = 'rgba(212,176,148,0.10)'; // Selected row fill
export const ACCENT_24 = 'rgba(212,176,148,0.24)'; // Dashed / idle chip border
export const ACCENT_30 = 'rgba(212,176,148,0.30)'; // Locked banner border
export const ACCENT_32 = 'rgba(212,176,148,0.32)'; // Banner / highlighted row border
export const ACCENT_40 = 'rgba(212,176,148,0.40)'; // Accent at 40%
export const ACCENT_50 = 'rgba(212,176,148,0.50)'; // Calendar dot / focus border
export const INK_64 = 'rgba(250,245,239,0.64)'; // Secondary text on the dark page
export const INK_60 = 'rgba(250,245,239,0.60)'; // Secondary text variant (near-duplicate of INK_64)
export const INK_50 = 'rgba(250,245,239,0.50)'; // Tertiary text on the dark page
export const INK_40 = 'rgba(250,245,239,0.40)'; // Tertiary / disabled text on the dark page
export const INK_28 = 'rgba(250,245,239,0.28)'; // Separator dot between text
export const INK_24 = 'rgba(250,245,239,0.24)'; // Calendar faint text
export const SURFACE = 'rgba(250,245,239,0.04)'; // Card / tile fill on the dark page
export const SURFACE_03 = 'rgba(250,245,239,0.03)'; // Input / segmented control fill on the dark page
export const PAGE_BG_92 = 'rgba(26,5,7,0.92)'; // Sticky header scrim
export const PAGE_BG_05 = 'rgba(26,5,7,0.05)'; // Header shadow on light surfaces
export const BRAND_RED_DARK_06 = 'rgba(90,11,15,0.06)'; // Card shadow on light surfaces
export const HIGHLIGHT_YELLOW = 'rgba(255,213,0,0.35)'; // Highlighter fill
export const HIGHLIGHT_GREEN = 'rgba(34,197,94,0.30)'; // Highlighter fill
export const HIGHLIGHT_BLUE = 'rgba(59,130,246,0.30)'; // Highlighter fill
export const HIGHLIGHT_PINK = 'rgba(236,72,153,0.30)'; // Highlighter fill

// ─── Role aliases (same value, different role) ────────────────────────────────
export const INK_ON_LIGHT = PAGE_BG; // dark text on light surfaces
export const PAPER = INK; // cream surface / input fill on light pages

// ─── Near-duplicates to review (kept separate on purpose) ─────────────────────
// Use counts are total literal occurrences in src/components/lms + src/app/dashboard before the refactor.
//   ACCENT_DIM (3x) ~ ACCENT (61x)
//   INK_SOFT_ALT (1x) ~ INK_SOFT (4x)
//   INK_60 (1x) ~ INK_64 (44x)
//   INK_50 (1x) ~ INK_40 (38x)
//   ACCENT_30 (1x) ~ ACCENT_32 (2x)
//   ACCENT_24 (2x) ~ RULE_16 (46x)
//   RULE_SOFT (8x) ~ RULE (37x)
//   BORDER_FIELD (2x) ~ BORDER_STRONG (2x)
//   SURFACE_HOVER (2x) ~ SURFACE_TINT (2x)
//   SURFACE_PAPER (2x) ~ SURFACE_VIEWER (2x)
//   MUTED_SOFT (1x) ~ MUTED (62x)
//   PEN_BLUE_DEEP (1x) ~ PEN_BLUE (1x)
//   PEN_GREEN_DEEP (1x) ~ PEN_GREEN (1x)
//   SLATE_INK / SLATE_MUTED / SLATE_FAINT / SLATE_RULE: generic Tailwind slate used only by StudentAttendancePanel (1-2x each); not in the brand palette.
