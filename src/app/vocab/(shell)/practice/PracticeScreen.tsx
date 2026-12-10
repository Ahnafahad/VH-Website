'use client';

import { useState, useMemo } from 'react';
import { tablistKeyDown } from '@/hooks/useTablistKeys';
import { motion } from 'framer-motion';
import { useSafeNavigate } from '@/hooks/useSafeNavigate';
import type { PracticePageData, PracticeUnitItem } from '@/lib/vocab/practice-data';
import { useVocabFeedback } from '@/lib/vocab/use-vocab-feedback';
import { trackFeature } from '@/lib/analytics/tracker';
import { LexiArtwork, LexiIcon } from '@/components/vocab/LexiAsset';
import { MasteryBar } from '@/components/vocab/MasteryBar';
import { LearnHeader, LearnSegments, LearnSheet, LearnRow, LearnFilterButton } from '@/components/vocab/LearnSegments';
import { BriefingSection } from '@/components/vocab/BriefingCards';
import { lxFs } from '@/lib/vocab/ui';
import { SPRING, T, riseIn, useLxReducedMotion } from '@/lib/vocab/motion';

type PracticeTab = 'unit' | 'letter';

// ─── Tab switcher ─────────────────────────────────────────────────────────────

function TabSwitcher({ active, onChange }: { active: PracticeTab; onChange: (t: PracticeTab) => void }) {
  const fb = useVocabFeedback();
  return (
    <div
      role="tablist"
      aria-label="Practice by"
      onKeyDown={tablistKeyDown}
      style={{
        display: 'flex', gap: 0,
        borderBottom: '1px solid var(--color-lx-border)',
        marginBottom: '1rem', position: 'relative',
      }}
    >
      {(['unit', 'letter'] as PracticeTab[]).map(tab => (
        <button
          key={tab}
          role="tab"
          aria-selected={active === tab}
          tabIndex={active === tab ? 0 : -1}
          onClick={() => { fb.play('select'); onChange(tab); }}
          className="lx-press"
          style={{
            padding: '0.5rem 1.25rem',
            minHeight: 44,
            background: 'none', border: 'none', cursor: 'pointer',
            fontFamily: "var(--font-lexi-ui), system-ui, sans-serif",
            fontSize: lxFs('var(--lx-fs-small)'), fontWeight: 600,
            color: active === tab ? 'var(--color-lx-text-primary)' : 'var(--color-lx-text-muted)',
            position: 'relative',
          }}
        >
          {tab === 'unit' ? 'By Unit' : 'By Letter'}
          {active === tab && (
            <motion.div
              layoutId="practice-tab-indicator"
              transition={SPRING.press}
              style={{
                position: 'absolute', bottom: -1, left: 0, right: 0,
                height: 2, background: 'var(--color-lx-indicator)', borderRadius: 1,
              }}
            />
          )}
        </button>
      ))}
    </div>
  );
}

// ─── Letter grid card ─────────────────────────────────────────────────────────

interface LetterCardProps {
  summary:  import('@/lib/vocab/letter-data').LetterSummary;
  selected: boolean;
  onToggle: () => void;
}

function LetterCard({ summary, selected, onToggle }: LetterCardProps) {
  const fb         = useVocabFeedback();
  const masteryPct = summary.wordCount > 0
    ? summary.familiarPlusCount / summary.wordCount
    : 0;

  const masteryColor =
    masteryPct >= 0.8
      ? 'var(--color-lx-accent-gold)'
      : masteryPct >= 0.4
        ? 'var(--color-lx-warning)'
        : 'var(--color-lx-text-muted)';

  const Chip = ({
    n, label, color,
  }: { n: number; label: string; color: string }) => (
    <div style={{
      display: 'flex', alignItems: 'baseline', gap: 5,
      fontFamily: "var(--font-lexi-ui), system-ui, sans-serif", lineHeight: 1,
    }}>
      <span style={{
        minWidth: '1.6ch', textAlign: 'right',
        fontSize: lxFs('var(--lx-fs-caption)'), fontWeight: 700, color,
        fontVariantNumeric: 'tabular-nums',
      }}>
        {n}
      </span>
      <span style={{
        fontSize: lxFs('var(--lx-fs-micro)'), fontWeight: 600,
        color: 'var(--color-lx-text-secondary)',
        textTransform: 'uppercase', letterSpacing: '0.12em',
      }}>
        {label}
      </span>
    </div>
  );

  return (
    <button
      className="lx-press"
      onClick={() => { fb.play('select'); onToggle(); }}
      style={{
        background: selected ? 'var(--color-lx-elevated)' : 'var(--color-lx-surface)',
        border: selected ? '1.5px solid var(--color-lx-text-primary)' : '1px solid var(--color-lx-border)',
        borderRadius: 16,
        padding: '0.625rem 0.5rem',
        cursor: 'pointer',
        display: 'flex', flexDirection: 'column', alignItems: 'center',
        gap: '0.4rem',
        boxShadow: 'none',
        position: 'relative',
        width: '100%',
      }}
    >
      {selected && (
          <>
            {/* letter-selected.svg: edge highlight for selected letter tiles */}
            <motion.span
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              transition={T.quick}
              aria-hidden
              style={{ position: 'absolute', inset: 0, pointerEvents: 'none', zIndex: 0 }}
            >
              <LexiIcon
                path="practice/letter-selected.svg"
                size="100%"
                color="var(--color-lx-text-primary)"
                style={{ width: '100%', height: '100%', opacity: 0.18, borderRadius: 16 }}
              />
            </motion.span>
            {/* Check badge */}
            <div
              className="lx-anim-pop-in"
              style={{
                position: 'absolute', top: 5, right: 5,
                width: 14, height: 14,
                borderRadius: '50%',
                background: 'var(--color-lx-indicator)',
                display: 'flex', alignItems: 'center', justifyContent: 'center',
                zIndex: 2,
              }}
            >
              <svg width="8" height="8" viewBox="0 0 8 8" fill="none">
                <path d="M1.5 4l2 2 3-3" stroke="var(--color-lx-base)" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
              </svg>
            </div>
          </>
      )}

      <span style={{
        fontFamily: "var(--font-lexi-word), Georgia, serif",
        fontSize: lxFs('var(--lx-fs-heading)'), fontWeight: 700,
        color: 'var(--color-lx-text-primary)',
        lineHeight: 1, transition: 'color var(--lx-dur-quick) var(--lx-ease-out)',
      }}>
        {summary.letter}
      </span>

      <div style={{
        display: 'flex', flexDirection: 'column',
        alignItems: 'flex-start', gap: 3,
      }}>
        <Chip
          n={summary.studiedCount}
          label="STD"
          color={summary.studiedCount > 0
            ? 'var(--color-lx-text-primary)'
            : 'var(--color-lx-text-disabled)'}
        />
        <Chip
          n={summary.familiarPlusCount}
          label="MSTR"
          color={summary.familiarPlusCount > 0
            ? masteryColor
            : 'var(--color-lx-text-disabled)'}
        />
        <Chip
          n={summary.wordCount}
          label="TOT"
          color="var(--color-lx-text-secondary)"
        />
      </div>

      {summary.wordCount > 0 && (
        <div style={{ width: '100%', marginTop: 2 }}>
          <MasteryBar pct={masteryPct * 100} />
        </div>
      )}
    </button>
  );
}

// ─── Animated checkbox ────────────────────────────────────────────────────────

function AnimatedCheck({ checked }: { checked: boolean }) {
  return (
    <svg width="22" height="22" viewBox="0 0 22 22" fill="none" aria-hidden="true">
      <motion.rect
        x="1" y="1" width="20" height="20" rx="5"
        stroke="var(--color-lx-text-primary)"
        strokeWidth="1.5"
        animate={{
          strokeOpacity: checked ? 1 : 0.35,
          fill: checked ? 'var(--color-lx-elevated)' : 'transparent',
        }}
        transition={T.quick}
      />
      <motion.path
        d="M6 11.5l3.5 3.5 6.5-7"
        stroke="var(--color-lx-text-primary)"
        strokeWidth="1.75"
        strokeLinecap="round"
        strokeLinejoin="round"
        fill="none"
        initial={false}
        animate={{ opacity: checked ? 1 : 0 }}
        transition={T.quick}
      />
    </svg>
  );
}

// ─── Tri-state unit checkbox (none / partial / all) ───────────────────────────

function UnitCheckbox({ state }: { state: 'none' | 'partial' | 'all' }) {
  const icon = state === 'all' ? 'practice/selection-all.svg'
    : state === 'partial' ? 'practice/selection-partial.svg'
    : 'practice/selection-none.svg';
  const label = state === 'all' ? 'All themes selected' : state === 'partial' ? 'Some themes selected' : 'No themes selected';
  const opacity = state === 'none' ? 0.35 : 1;
  return (
    <motion.span
      animate={{ opacity }}
      transition={T.quick}
      style={{ display: 'inline-flex' }}
    >
      <LexiArtwork path={icon} width={22} height={22} alt={label} />
    </motion.span>
  );
}

// ─── Theme row (inside accordion) ────────────────────────────────────────────

interface ThemeRowProps {
  name:              string;
  wordCount:         number;
  familiarPlusCount: number;
  selected:          boolean;
  onToggle:          () => void;
}

function ThemeRow({ name, wordCount, familiarPlusCount, selected, onToggle }: ThemeRowProps) {
  const masteryPct = wordCount > 0 ? (familiarPlusCount / wordCount) * 100 : 0;
  const fb         = useVocabFeedback();

  return (
    <button
      onClick={() => { fb.play('select'); onToggle(); }}
      className="lx-press lx-press-lg w-full text-left"
      style={{ cursor: 'pointer' }}
    >
      <motion.div
        animate={{
          borderColor: selected ? 'var(--color-lx-text-primary)' : 'var(--color-lx-border)',
          background:  selected ? 'var(--color-lx-elevated)' : 'transparent',
        }}
        transition={T.quick}
        style={{
          display: 'flex', alignItems: 'center', gap: 12,
          border: '1px solid var(--color-lx-border)',
          borderRadius: 14, padding: '0.75rem 1rem',
          marginLeft: 4,
          position: 'relative', overflow: 'hidden',
        }}
      >
        {/* theme-selected-edge: decorative right-edge flourish when selected */}
        {selected && (
          <span aria-hidden style={{ position: 'absolute', right: 0, top: 0, bottom: 0, width: 28, pointerEvents: 'none', zIndex: 0 }}>
            <LexiIcon
              path="practice/theme-selected-edge.svg"
              size={28}
              color="var(--color-lx-text-primary)"
              style={{ width: 28, height: '100%', opacity: 0.18 }}
            />
          </span>
        )}
        {/* Left bar accent when selected */}
        <motion.div
          animate={{ opacity: selected ? 1 : 0, scaleY: selected ? 1 : 0.4 }}
          transition={T.quick}
          style={{
            width: 2, height: 28, borderRadius: 1, flexShrink: 0,
            background: 'var(--color-lx-indicator)',
            transformOrigin: 'center',
          }}
        />

        <div style={{ flex: 1, minWidth: 0, display: 'flex', flexDirection: 'column', gap: 4 }}>
          <span style={{
            fontFamily: "var(--font-lexi-ui), system-ui, sans-serif",
            fontSize: lxFs('var(--lx-fs-body)'), fontWeight: 600,
            color: 'var(--color-lx-text-primary)',
            display: 'block', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap',
          }}>
            {name}
          </span>
          <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
            <span style={{
              fontFamily: "var(--font-lexi-ui), system-ui, sans-serif",
              fontSize: lxFs('var(--lx-fs-micro)'), color: 'var(--color-lx-text-muted)',
            }}>
              {wordCount} words
            </span>
          </div>
          {wordCount > 0 && <MasteryBar pct={masteryPct} />}
        </div>

        <div style={{ flexShrink: 0 }}>
          <AnimatedCheck checked={selected} />
        </div>
      </motion.div>
    </button>
  );
}

// ─── Unit accordion card ──────────────────────────────────────────────────────

interface UnitAccordionCardProps {
  unit:           PracticeUnitItem;
  expanded:       boolean;
  onToggleExpand: () => void;
  selected:       Set<number>;
  onToggleTheme:  (id: number) => void;
  onSelectAll:    () => void;
}

function UnitAccordionCard({ unit, expanded, onToggleExpand, selected, onToggleTheme, onSelectAll }: UnitAccordionCardProps) {
  const fb            = useVocabFeedback();
  const reduced       = useLxReducedMotion();
  const selectedCount = unit.themes.filter(t => selected.has(t.id)).length;
  const selectionState: 'none' | 'partial' | 'all' =
    selectedCount === 0 ? 'none' :
    selectedCount === unit.themes.length ? 'all' : 'partial';

  const masteredPct = unit.totalWords > 0 ? Math.round((unit.totalMastered / unit.totalWords) * 100) : 0;

  return (
    <div
      style={{
        border: selectionState !== 'none'
          ? '1px solid rgba(212,175,55,0.35)'
          : '1px solid var(--color-lx-border)',
        borderRadius: 18,
        overflow: 'hidden',
        background: selectionState !== 'none'
          ? 'rgba(212,175,55,0.03)'
          : 'var(--color-lx-surface)',
        transition: 'border-color var(--lx-dur-quick) var(--lx-ease-out), background var(--lx-dur-quick) var(--lx-ease-out)',
      }}
    >
      {/* ── Unit header ── */}
      <div style={{ display: 'flex', alignItems: 'stretch' }}>
        {/* Expand toggle — takes up most of the row */}
        <button
          onClick={onToggleExpand}
          className="lx-press lx-press-lg"
          style={{
            flex: 1, display: 'flex', alignItems: 'center', gap: 12,
            padding: '1rem 0.75rem 1rem 1rem',
            background: 'none', border: 'none', cursor: 'pointer', textAlign: 'left',
          }}
        >
          {/* Chevron */}
          <motion.svg
            width="16" height="16" viewBox="0 0 16 16" fill="none"
            animate={{ rotate: expanded ? 90 : 0 }}
            transition={T.quick}
            style={{ flexShrink: 0, color: 'var(--color-lx-text-muted)' }}
          >
            <path d="M6 4l4 4-4 4" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round" />
          </motion.svg>

          {/* Name + stats */}
          <div style={{ flex: 1, minWidth: 0 }}>
            <div style={{ display: 'flex', alignItems: 'baseline', gap: 8, flexWrap: 'wrap' }}>
              <span style={{
                fontFamily: "var(--font-lexi-word), Georgia, serif",
                fontSize: lxFs('var(--lx-fs-title)'), fontWeight: 700, fontStyle: 'italic',
                color: 'var(--color-lx-text-primary)', lineHeight: 1.2,
              }}>
                {unit.name}
              </span>
              {selectedCount > 0 && (
                <span
                  className="lx-anim-pop-in"
                  style={{
                    fontFamily: "var(--font-lexi-ui), system-ui, sans-serif",
                    fontSize: lxFs('var(--lx-fs-micro)'), fontWeight: 700,
                    color: 'var(--color-lx-accent-gold)',
                    background: 'rgba(212,175,55,0.15)',
                    border: '1px solid rgba(212,175,55,0.3)',
                    borderRadius: 6, padding: '1px 6px',
                    letterSpacing: '0.02em',
                  }}
                >
                  {selectedCount}/{unit.themes.length}
                </span>
              )}
            </div>
            <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginTop: 3 }}>
              <span style={{
                fontFamily: "var(--font-lexi-ui), system-ui, sans-serif",
                fontSize: lxFs('var(--lx-fs-micro)'), color: 'var(--color-lx-text-muted)',
              }}>
                {unit.totalWords} words
              </span>
              {unit.totalMastered > 0 && (
                <span style={{
                  fontFamily: "var(--font-lexi-ui), system-ui, sans-serif",
                  fontSize: lxFs('var(--lx-fs-micro)'), color: 'var(--color-lx-success)',
                }}>
                  {masteredPct}% mastered
                </span>
              )}
              <span style={{
                fontFamily: "var(--font-lexi-ui), system-ui, sans-serif",
                fontSize: lxFs('var(--lx-fs-micro)'), color: 'var(--color-lx-text-muted)',
              }}>
                · {unit.themes.length} {unit.themes.length === 1 ? 'theme' : 'themes'}
              </span>
            </div>
          </div>
        </button>

        {/* Tri-state unit select-all button */}
        <button
          onClick={(e) => { e.stopPropagation(); fb.play('select'); onSelectAll(); }}
          className="lx-press"
          style={{
            display: 'flex', alignItems: 'center', justifyContent: 'center',
            minWidth: 56, minHeight: 56, padding: '0 0.5rem',
            background: 'none', border: 'none', cursor: 'pointer',
          }}
          aria-label={selectionState === 'all' ? `Deselect all themes in ${unit.name}` : `Select all themes in ${unit.name}`}
          title={selectionState === 'all' ? 'Deselect all themes in this unit' : 'Select all themes in this unit'}
        >
          <UnitCheckbox state={selectionState} />
        </button>
      </div>

      {/* ── Progress micro-bar ── */}
      {unit.totalWords > 0 && (
        <div style={{ height: 2, background: 'var(--color-lx-elevated)', margin: '0 1rem' }}>
          <motion.div
            style={{ height: '100%', background: 'var(--color-lx-success)', originX: 0 }}
            animate={{ scaleX: masteredPct / 100 }}
            transition={T.base}
          />
        </div>
      )}

      {/* ── Accordion body: themes ── */}
      {/* Instant height; the content fades in */}
      {expanded && (
          <motion.div
            key="body"
            {...riseIn(reduced)}
            style={{ overflow: 'hidden' }}
          >
            <div style={{ display: 'flex', flexDirection: 'column', gap: 6, padding: '0.75rem 0.75rem 0.875rem' }}>
              {unit.themes.map(theme => (
                <ThemeRow
                  key={theme.id}
                  name={theme.name}
                  wordCount={theme.wordCount}
                  familiarPlusCount={theme.familiarPlusCount}
                  selected={selected.has(theme.id)}
                  onToggle={() => onToggleTheme(theme.id)}
                />
              ))}
            </div>
          </motion.div>
      )}
    </div>
  );
}

// ─── Quick practice target ────────────────────────────────────────────────────

/** The curated top pick if there is one, else a few studied-but-unfinished themes. */
function quickPracticeTarget(data: PracticePageData): { href: string; note: string } | null {
  const top = data.briefingCards[0];
  if (top) {
    return {
      href: top.href,
      note: `${top.title} · ${top.wordCount} words · about ${top.durationMinutes} min`,
    };
  }
  const themes = data.units.flatMap(u => u.themes).filter(t => t.wordCount > 0);
  const inProgress = themes
    .filter(t => t.familiarPlusCount > 0 && t.familiarPlusCount < t.wordCount)
    .sort((a, b) => a.familiarPlusCount / a.wordCount - b.familiarPlusCount / b.wordCount)
    .slice(0, 3);
  const pick = inProgress.length > 0 ? inProgress : themes.slice(0, 2);
  if (pick.length === 0) return null;
  return {
    href: `/vocab/practice/quiz?themes=${pick.map(t => t.id).join(',')}`,
    note: 'A mix of words you are still learning',
  };
}

// ─── Main component ───────────────────────────────────────────────────────────

type OpenSheet = null | 'build' | 'picks' | 'exam';

export default function PracticeScreen({ data, dueCount = 0 }: { data: PracticePageData; dueCount?: number }) {
  const { navigate } = useSafeNavigate();
  const fb = useVocabFeedback();
  const reduced = useLxReducedMotion();
  const [sheet, setSheet]                 = useState<OpenSheet>(null);
  const [activeTab, setActiveTab]         = useState<PracticeTab>('unit');
  const [selected, setSelected]           = useState<Set<number>>(new Set());
  const [selectedLetters, setSelectedLetters] = useState<Set<string>>(new Set());
  const [expandedUnits, setExpandedUnits] = useState<Set<number>>(new Set());

  // Flat list of all themes across all units
  const allThemes = useMemo(
    () => data.units.flatMap(u => u.themes),
    [data.units],
  );
  const allThemeIds = useMemo(
    () => allThemes.map(t => t.id),
    [allThemes],
  );
  const quick = useMemo(() => quickPracticeTarget(data), [data]);

  const toggleTheme = (id: number) => {
    setSelected(prev => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };

  const toggleUnitExpand = (unitId: number) => {
    setExpandedUnits(prev => {
      const next = new Set(prev);
      if (next.has(unitId)) next.delete(unitId);
      else next.add(unitId);
      return next;
    });
  };

  const selectAllInUnit = (unit: PracticeUnitItem) => {
    const unitThemeIds = unit.themes.map(t => t.id);
    const allSelected  = unitThemeIds.every(id => selected.has(id));
    setSelected(prev => {
      const next = new Set(prev);
      if (allSelected) {
        unitThemeIds.forEach(id => next.delete(id));
      } else {
        unitThemeIds.forEach(id => next.add(id));
      }
      return next;
    });
  };

  const toggleLetter = (letter: string) => {
    setSelectedLetters(prev => {
      const next = new Set(prev);
      if (next.has(letter)) next.delete(letter);
      else next.add(letter);
      return next;
    });
  };

  const totalSelectedWords = useMemo(
    () => allThemes.filter(t => selected.has(t.id)).reduce((s, t) => s + t.wordCount, 0),
    [allThemes, selected],
  );

  const totalLetterWords = useMemo(
    () => data.letters.filter(l => selectedLetters.has(l.letter)).reduce((s, l) => s + l.wordCount, 0),
    [data.letters, selectedLetters],
  );

  const handleStart = () => {
    if (activeTab === 'unit') {
      if (selected.size === 0) return;
      trackFeature('practice_start', 'vocab');
      navigate(`/vocab/practice/quiz?themes=${Array.from(selected).join(',')}`);
    } else {
      if (selectedLetters.size === 0) return;
      const wordIds = data.letters.filter(l => selectedLetters.has(l.letter)).flatMap(l => l.wordIds);
      if (wordIds.length === 0) return;
      trackFeature('practice_start', 'vocab');
      navigate(`/vocab/practice/quiz?wordIds=${wordIds.join(',')}`);
    }
  };

  const startQuick = () => {
    if (!quick) return;
    fb.play('tap');
    trackFeature('practice_start', 'vocab');
    navigate(quick.href);
  };

  /* ── Empty state ── */
  if (data.units.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center gap-5 px-6 pt-24 text-center">
        <LexiArtwork path="practice/no-selection.webp" width={144} height={144} />
        <motion.div {...riseIn(reduced)}>
          <p style={{
            fontFamily: "var(--font-lexi-word), Georgia, serif",
            fontSize: lxFs('var(--lx-fs-heading)'), fontWeight: 700, fontStyle: 'italic',
            color: 'var(--color-lx-text-primary)',
          }}>
            No units yet
          </p>
          <p className="mt-2 text-sm" style={{ color: 'var(--color-lx-text-muted)', fontFamily: "var(--font-lexi-ui), system-ui, sans-serif" }}>
            Units will appear here once the word bank is loaded.
          </p>
        </motion.div>
      </div>
    );
  }

  const showCta = (activeTab === 'unit' && selected.size > 0) || (activeTab === 'letter' && selectedLetters.size > 0);
  const examUnlocked = data.studentLevel === 'advanced';
  const closeSheet = () => setSheet(null);

  return (
    <div
      className="flex flex-col gap-5 px-5 pb-8 md:px-8 md:pt-14 md:max-w-2xl md:w-full md:mx-auto"
      style={{ paddingTop: 'max(2.5rem, env(safe-area-inset-top))' }}
    >
      <LearnHeader
        right={
          <LearnFilterButton
            syllabuses={data.syllabuses}
            selectedIds={data.selectedSyllabusIds}
            syllabusLocked={data.syllabusLocked}
          />
        }
      />
      <LearnSegments active="practice" dueCount={dueCount} />

      {/* ── The one main action ── */}
      <motion.section
        {...riseIn(reduced)}
        style={{
          display: 'flex', flexDirection: 'column', gap: '0.5rem',
          padding: '1.5rem 1.25rem 1.25rem',
          background: 'var(--color-lx-surface)', border: '1px solid var(--color-lx-border)', borderRadius: 24,
        }}
      >
        <p style={{
          margin: 0, fontFamily: "var(--font-lexi-word), Georgia, serif",
          fontSize: lxFs('var(--lx-fs-heading)'), fontWeight: 700, fontStyle: 'italic', lineHeight: 1.15,
          color: 'var(--color-lx-text-primary)',
        }}>
          A quick round
        </p>
        <p style={{
          margin: 0, fontFamily: "var(--font-lexi-ui), system-ui, sans-serif",
          fontSize: lxFs('var(--lx-fs-small)'), lineHeight: 1.5, color: 'var(--color-lx-text-secondary)',
        }}>
          {quick ? quick.note : 'Unlock a theme in Path to start practising.'}
        </p>
        <button
          type="button"
          onClick={startQuick}
          disabled={!quick}
          className="lx-action lx-action-primary"
          style={{ width: '100%', minHeight: 52, marginTop: '0.75rem', fontWeight: 650, fontSize: lxFs('var(--lx-fs-body)'), opacity: quick ? 1 : 0.5 }}
        >
          Quick practice
        </button>
      </motion.section>

      {/* ── Everything else is one tap away ── */}
      <div className="flex flex-col gap-2.5">
        {data.briefingCards.length > 1 && (
          <LearnRow
            title="Today's picks"
            meta={`${data.briefingCards.length} curated sessions`}
            onClick={() => setSheet('picks')}
          />
        )}
        <LearnRow
          title="Build your own"
          meta="Choose units or letters"
          onClick={() => setSheet('build')}
        />
        <LearnRow
          title="Exam Mode"
          meta={examUnlocked ? 'IBA style, real test format' : 'Unlocks at Advanced'}
          icon={
            examUnlocked
              ? <LexiIcon path="practice/exam-mode-unlocked.svg" size={20} color="var(--color-lx-accent-gold)" />
              : <LexiArtwork path="practice/exam-mode-locked.svg" width={20} height={20} style={{ filter: 'grayscale(1)', opacity: 0.6 }} />
          }
          onClick={() => setSheet('exam')}
        />
      </div>

      {/* ── Sheets ── */}
      <LearnSheet open={sheet === 'picks'} title="Today's picks" onClose={closeSheet}>
        <BriefingSection label="" cards={data.briefingCards} />
      </LearnSheet>

      <LearnSheet open={sheet === 'exam'} title="Exam Mode" onClose={closeSheet}>
        <div className="flex flex-col gap-4">
          <p style={{
            margin: 0, fontFamily: "var(--font-lexi-ui), system-ui, sans-serif",
            fontSize: lxFs('var(--lx-fs-body)'), lineHeight: 1.55, color: 'var(--color-lx-text-secondary)',
          }}>
            {examUnlocked
              ? 'Synonyms, antonyms, analogies and sentence completion, in the real IBA test format.'
              : 'Exam Mode unlocks at Advanced level. Complete 70% of all themes to qualify.'}
          </p>
          {examUnlocked ? (
            <button
              type="button"
              onClick={() => { closeSheet(); navigate('/vocab/practice/quiz?mode=exam'); }}
              className="lx-action lx-action-primary"
              style={{ width: '100%', minHeight: 52, fontWeight: 650, fontSize: lxFs('var(--lx-fs-body)') }}
            >
              Start Exam Mode
            </button>
          ) : (
            <button
              type="button"
              onClick={() => { closeSheet(); navigate('/vocab/study'); }}
              className="lx-action lx-action-secondary"
              style={{ width: '100%', minHeight: 52, fontWeight: 650, fontSize: lxFs('var(--lx-fs-body)') }}
            >
              Back to the path
            </button>
          )}
        </div>
      </LearnSheet>

      <LearnSheet open={sheet === 'build'} title="Build your own" onClose={closeSheet}>
        <TabSwitcher
          active={activeTab}
          onChange={(t) => { setActiveTab(t); setSelected(new Set()); setSelectedLetters(new Set()); }}
        />

        {activeTab === 'unit' ? (
          <div>
            <div className="mb-3 flex items-center justify-between">
              <span
                className="text-xs uppercase tracking-widest font-medium"
                style={{ color: 'var(--color-lx-text-muted)', fontFamily: "var(--font-lexi-ui), system-ui, sans-serif" }}
              >
                {data.units.length} units · {allThemes.length} themes
              </span>
              <button
                type="button"
                onClick={() => {
                  if (selected.size === allThemeIds.length) setSelected(new Set());
                  else setSelected(new Set(allThemeIds));
                }}
                className="lx-press text-xs font-semibold"
                style={{ minHeight: 44, padding: '0 0.25rem', color: 'var(--color-lx-text-primary)', fontFamily: "var(--font-lexi-ui), system-ui, sans-serif" }}
              >
                {selected.size === allThemeIds.length ? 'Deselect all' : 'Select all'}
              </button>
            </div>
            <div className="flex flex-col gap-2.5">
              {data.units.map(unit => (
                <UnitAccordionCard
                  key={unit.id}
                  unit={unit}
                  expanded={expandedUnits.has(unit.id)}
                  onToggleExpand={() => toggleUnitExpand(unit.id)}
                  selected={selected}
                  onToggleTheme={toggleTheme}
                  onSelectAll={() => selectAllInUnit(unit)}
                />
              ))}
            </div>
          </div>
        ) : data.letters.length === 0 ? (
          <p className="text-sm" style={{ color: 'var(--color-lx-text-muted)', fontFamily: "var(--font-lexi-ui), system-ui, sans-serif" }}>
            No words in the library yet.
          </p>
        ) : (
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(80px, 1fr))', gap: 10 }}>
            {data.letters.map(summary => (
              <div key={summary.letter}>
                <LetterCard
                  summary={summary}
                  selected={selectedLetters.has(summary.letter)}
                  onToggle={() => toggleLetter(summary.letter)}
                />
              </div>
            ))}
          </div>
        )}

        {/* Start sits at the foot of the sheet, always in reach */}
        <div
          style={{
            position: 'sticky', bottom: 'calc(4.25rem + env(safe-area-inset-bottom, 0px))', marginTop: '1rem', paddingTop: '0.75rem',
            background: 'var(--color-lx-surface)',
          }}
        >
          <button
            type="button"
            onClick={handleStart}
            disabled={!showCta}
            className="lx-action lx-action-primary"
            style={{
              width: '100%', minHeight: 56, flexDirection: 'column', gap: 2, opacity: showCta ? 1 : 0.4,
              fontFamily: "var(--font-lexi-ui), system-ui, sans-serif",
            }}
          >
            <span style={{ fontSize: lxFs('var(--lx-fs-body)'), fontWeight: 700 }}>Start practice</span>
            {showCta && (
              <span style={{ fontSize: lxFs('var(--lx-fs-caption)'), fontWeight: 500, opacity: 0.75 }}>
                {activeTab === 'unit'
                  ? `${selected.size} theme${selected.size !== 1 ? 's' : ''} · up to ${Math.min(totalSelectedWords, 20)} questions`
                  : `${selectedLetters.size} letter${selectedLetters.size !== 1 ? 's' : ''} · up to ${Math.min(totalLetterWords, 20)} questions`}
              </span>
            )}
          </button>
        </div>
      </LearnSheet>
    </div>
  );
}
