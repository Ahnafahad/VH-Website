'use client';

import { useMemo, useState } from 'react';
import { motion } from 'framer-motion';
import { ChevronDown } from 'lucide-react';
import { useSafeNavigate } from '@/hooks/useSafeNavigate';
import type { UnitWithThemes, ThemeWithStatus, StudyBriefingCard } from '@/lib/vocab/study-data';
import type { LetterSummary } from '@/lib/vocab/letter-data';
import AllWordsReviewedScreen from '@/components/vocab/AllWordsReviewedScreen';
import { useVocabFeedback } from '@/lib/vocab/use-vocab-feedback';
import { LexiIcon } from '@/components/vocab/LexiAsset';
import { LearnHeader, LearnSegments, LearnFilterButton } from '@/components/vocab/LearnSegments';
import { lxFs } from '@/lib/vocab/ui';
import { T, riseIn, useLxReducedMotion } from '@/lib/vocab/motion';

interface Props {
  data: {
    units:         UnitWithThemes[];
    phase:         number;
    resumeThemeId: number | null;
    totalPoints:   number;
    masteredWords: number;
    totalWords:    number;
    briefingCards: StudyBriefingCard[];
    syllabuses:         { id: number; name: string }[];
    selectedSyllabusIds: number[];
    syllabusLocked:      boolean;
  };
  letterIndex: LetterSummary[];
  dueCount?:   number;
}

const SANS  = "var(--font-lexi-ui), system-ui, sans-serif";

const NODE = 28;      // done / next node diameter
const NODE_CUR = 36;  // current node diameter
const RAIL = 48;      // rail column width

const STATUS_NOTE: Partial<Record<ThemeWithStatus['status'], string>> = {
  flashcards_done: 'Cards done',
  quiz_pending:    'Quiz pending',
};

// ─── Screen ───────────────────────────────────────────────────────────────────

export default function StudyScreen({ data, letterIndex, dueCount = 0 }: Props) {
  // The section the learner is "in": the one holding the resume theme, else the
  // first with unfinished unlocked themes, else the first.
  const currentUnitId = useMemo(() => {
    const withResume = data.units.find(u => u.themes.some(t => t.id === data.resumeThemeId));
    if (withResume) return withResume.id;
    const unfinished = data.units.find(u => u.themes.some(t => !t.locked && t.status !== 'complete'));
    return (unfinished ?? data.units[0])?.id ?? null;
  }, [data.units, data.resumeThemeId]);

  const [openUnitId, setOpenUnitId] = useState<number | null>(currentUnitId);
  const [browseDecks, setBrowseDecks] = useState(false);

  // Check if all unlocked themes across all units are complete. A syllabus
  // filter (e.g. WordSmart only) can narrow "unlocked" to a subset of the
  // bank — finishing just that subset isn't "complete", it's a cue to widen
  // the filter, so only take over the screen once every syllabus is in view
  // (or the filter is locked and the user has no other option anyway).
  const allUnlockedThemes = data.units.flatMap(u => u.themes).filter(t => !t.locked);
  const filterNarrowed = !data.syllabusLocked &&
    data.selectedSyllabusIds.length > 0 &&
    data.selectedSyllabusIds.length < data.syllabuses.length;
  const allComplete = !filterNarrowed && allUnlockedThemes.length > 0 &&
    allUnlockedThemes.every(t => t.status === 'complete');

  if (allComplete && !browseDecks) {
    return (
      <AllWordsReviewedScreen
        totalWords={data.totalWords}
        masteredWords={data.masteredWords}
        totalPoints={data.totalPoints}
        onReviewDecks={() => setBrowseDecks(true)}
      />
    );
  }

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
            letters={letterIndex}
          />
        }
      />
      <LearnSegments active="path" dueCount={dueCount} />

      {data.units.length === 0 ? (
        <p style={{ fontFamily: SANS, fontSize: lxFs('var(--lx-fs-small)'), color: 'var(--color-lx-text-secondary)' }}>
          No units available yet. Check back soon.
        </p>
      ) : (
        <div className="flex flex-col gap-3">
          {data.units.map(unit => (
            <UnitSection
              key={unit.id}
              unit={unit}
              isOpen={openUnitId === unit.id}
              onToggle={() => setOpenUnitId(openUnitId === unit.id ? null : unit.id)}
              resumeThemeId={data.resumeThemeId}
            />
          ))}
        </div>
      )}
    </div>
  );
}

// ─── Unit section: collapsed row, or header + path ────────────────────────────

function UnitSection({
  unit, isOpen, onToggle, resumeThemeId,
}: {
  unit:          UnitWithThemes;
  isOpen:        boolean;
  onToggle:      () => void;
  resumeThemeId: number | null;
}) {
  const { navigate } = useSafeNavigate();
  const fb = useVocabFeedback();
  const reduced = useLxReducedMotion();

  const total = unit.themes.length;
  const done  = unit.themes.filter(t => t.status === 'complete').length;
  const fullyLocked = total > 0 && unit.themes.every(t => t.locked);

  // Current node: the resume theme if it lives here, else the first unfinished unlocked theme.
  const currentThemeId = useMemo(() => {
    const resume = unit.themes.find(t => t.id === resumeThemeId && !t.locked);
    if (resume) return resume.id;
    return unit.themes.find(t => !t.locked && t.status !== 'complete')?.id ?? null;
  }, [unit.themes, resumeThemeId]);

  const panelId = `unit-path-${unit.id}`;

  return (
    <section
      style={{
        background: 'var(--color-lx-surface)',
        border: '1px solid var(--color-lx-border)',
        borderRadius: 18,
        overflow: 'hidden',
      }}
    >
      <button
        type="button"
        onClick={() => {
          if (fullyLocked) { fb.play('tap'); navigate('/lexicore/upgrade'); return; }
          fb.play('select');
          onToggle();
        }}
        aria-expanded={fullyLocked ? undefined : isOpen}
        aria-controls={fullyLocked ? undefined : panelId}
        className="lx-press lx-press-lg"
        style={{
          width: '100%', minHeight: 64, display: 'flex', flexDirection: 'column', gap: 10,
          padding: '1rem 1rem 0.875rem', textAlign: 'left', cursor: 'pointer',
          color: 'var(--color-lx-text-primary)',
          opacity: fullyLocked ? 0.6 : 1,
        }}
      >
        <span style={{ display: 'flex', alignItems: 'center', gap: 12, width: '100%' }}>
          <span style={{ flex: 1, minWidth: 0, display: 'flex', flexDirection: 'column', gap: 2 }}>
            <span style={{ fontFamily: SANS, fontSize: lxFs('var(--lx-fs-body)'), fontWeight: 600, lineHeight: 1.25 }}>
              {unit.name}
            </span>
            <span style={{ fontFamily: SANS, fontSize: lxFs('var(--lx-fs-caption)'), color: 'var(--color-lx-text-secondary)', fontVariantNumeric: 'tabular-nums' }}>
              {fullyLocked ? 'Locked' : `${done}/${total} themes`}
            </span>
          </span>
          {fullyLocked ? (
            <LexiIcon path="study/theme-locked.svg" size={16} color="var(--color-lx-text-muted)" label="Locked" />
          ) : (
            <motion.span
              aria-hidden
              animate={{ rotate: isOpen ? 180 : 0 }}
              transition={T.quick}
              style={{ display: 'flex', color: 'var(--color-lx-text-muted)' }}
            >
              <ChevronDown size={18} />
            </motion.span>
          )}
        </span>
        <span
          aria-hidden
          style={{ display: 'block', height: 3, width: '100%', borderRadius: 2, overflow: 'hidden', background: 'var(--color-lx-border)' }}
        >
          <motion.span
            style={{ display: 'block', height: '100%', borderRadius: 2, originX: 0, background: 'var(--color-lx-indicator)' }}
            initial={false}
            animate={{ scaleX: unit.completePct / 100 }}
            transition={T.base}
          />
        </span>
      </button>

      {isOpen && !fullyLocked && (
        <motion.div id={panelId} {...riseIn(reduced)} style={{ padding: '0.25rem 0.75rem 1rem 0.625rem' }}>
          <ol style={{ listStyle: 'none', margin: 0, padding: 0 }}>
            {unit.themes.map((theme, i) => (
              <PathNode
                key={theme.id}
                theme={theme}
                isCurrent={theme.id === currentThemeId}
                hasPrev={i > 0}
                hasNext={i < unit.themes.length - 1}
                prevDone={i > 0 && unit.themes[i - 1].status === 'complete'}
                onOpen={() => navigate(`/vocab/study/${theme.id}`)}
              />
            ))}
          </ol>
        </motion.div>
      )}
    </section>
  );
}

// ─── One node on the path ─────────────────────────────────────────────────────

function PathNode({
  theme, isCurrent, hasPrev, hasNext, prevDone, onOpen,
}: {
  theme:     ThemeWithStatus;
  isCurrent: boolean;
  hasPrev:   boolean;
  hasNext:   boolean;
  prevDone:  boolean;
  onOpen:    () => void;
}) {
  const fb = useVocabFeedback();
  const done = theme.status === 'complete';
  const size = isCurrent ? NODE_CUR : NODE;
  const lineDone = 'color-mix(in srgb, var(--color-lx-success) 55%, var(--color-lx-border))';

  const note = STATUS_NOTE[theme.status];
  const meta = [`${theme.wordCount} words`, note].filter(Boolean).join(' · ');
  const cta = theme.status === 'not_started' ? 'Start' : done ? 'Review' : 'Continue';

  return (
    <li style={{ display: 'grid', gridTemplateColumns: `${RAIL}px minmax(0, 1fr)`, alignItems: 'stretch' }}>
      {/* Rail: connector above, node, connector below */}
      <div aria-hidden style={{ position: 'relative', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
        {hasPrev && (
          <span style={{ position: 'absolute', left: '50%', marginLeft: -1, top: 0, height: `calc(50% - ${size / 2}px)`, width: 2, background: prevDone ? lineDone : 'var(--color-lx-border)' }} />
        )}
        {hasNext && (
          <span style={{ position: 'absolute', left: '50%', marginLeft: -1, bottom: 0, height: `calc(50% - ${size / 2}px)`, width: 2, background: done ? lineDone : 'var(--color-lx-border)' }} />
        )}
        <span
          style={{
            width: size, height: size, borderRadius: '50%', display: 'flex', alignItems: 'center', justifyContent: 'center',
            ...(isCurrent
              ? {
                  background: 'var(--color-lx-action)',
                  boxShadow: '0 0 0 6px color-mix(in srgb, var(--color-lx-action) 16%, transparent)',
                }
              : done
                ? {
                    background: 'color-mix(in srgb, var(--color-lx-success) 16%, var(--color-lx-surface))',
                    border: '1.5px solid var(--color-lx-success)',
                  }
                : {
                    background: 'var(--color-lx-surface)',
                    border: '1.5px solid var(--color-lx-border)',
                  }),
          }}
        >
          {isCurrent && (
            <svg width="14" height="14" viewBox="0 0 14 14" fill="none">
              <path d="M4.5 2.5v9l7-4.5z" fill="var(--color-lx-on-action)" />
            </svg>
          )}
          {!isCurrent && done && <LexiIcon path="study/theme-completed.svg" size={14} color="var(--color-lx-success)" />}
          {!isCurrent && !done && theme.locked && <LexiIcon path="study/theme-locked.svg" size={12} color="var(--color-lx-text-muted)" />}
        </span>
      </div>

      {/* Content */}
      <div style={{ padding: isCurrent ? '0.5rem 0' : 0 }}>
        <button
          type="button"
          aria-disabled={theme.locked || undefined}
          onClick={() => { if (!theme.locked) { fb.play('tap'); onOpen(); } }}
          className="lx-press lx-press-lg"
          style={{
            width: '100%', minHeight: isCurrent ? 64 : 60, display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: 12,
            padding: isCurrent ? '0.75rem 0.75rem 0.75rem 1rem' : '0.5rem 0.5rem 0.5rem 1rem',
            textAlign: 'left', cursor: theme.locked ? 'default' : 'pointer',
            borderRadius: 14,
            background: isCurrent ? 'var(--color-lx-elevated)' : 'transparent',
            border: isCurrent ? '1px solid var(--color-lx-border)' : '1px solid transparent',
            color: 'var(--color-lx-text-primary)',
            opacity: theme.locked ? 0.45 : 1,
          }}
        >
          <span style={{ flex: '1 1 8rem', minWidth: 0, display: 'flex', flexDirection: 'column', gap: 2 }}>
            <span
              style={{
                fontFamily: SANS, fontSize: lxFs('var(--lx-fs-body)'), lineHeight: 1.3, overflowWrap: 'break-word', overflow: 'hidden', display: '-webkit-box', WebkitLineClamp: 3, WebkitBoxOrient: 'vertical',
                fontWeight: isCurrent ? 700 : 600,
                color: done || isCurrent ? 'var(--color-lx-text-primary)' : 'var(--color-lx-text-secondary)',
              }}
            >
              {theme.name}
            </span>
            <span style={{ fontFamily: SANS, fontSize: lxFs('var(--lx-fs-caption)'), color: 'var(--color-lx-text-secondary)' }}>
              {meta}
            </span>
          </span>
          {isCurrent && (
            <span
              className="lx-action-primary"
              style={{
                flexShrink: 0, minHeight: 44, minWidth: 44, padding: '0 1.1rem', borderRadius: 12,
                display: 'inline-flex', alignItems: 'center', justifyContent: 'center',
                fontFamily: SANS, fontSize: lxFs('var(--lx-fs-small)'), fontWeight: 650,
              }}
            >
              {cta}
            </span>
          )}
        </button>
      </div>
    </li>
  );
}
