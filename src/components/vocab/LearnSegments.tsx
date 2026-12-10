'use client';

/**
 * Learn tab chrome shared by Path (/vocab/study), Review (/vocab/review) and
 * Practice (/vocab/practice): header, the three-way segmented control, a
 * bottom sheet, and a plain list row. Each segment is a real link, so URLs
 * and back-button behaviour stay exactly as before.
 */

import { useState, type ReactNode } from 'react';
import Link from 'next/link';
import { AnimatePresence, motion } from 'framer-motion';
import { ChevronRight, SlidersHorizontal, X } from 'lucide-react';
import { lxFs, LX_Z } from '@/lib/vocab/ui';
import { useLxDialog } from '@/hooks/useLxDialog';
import { useSafeNavigate } from '@/hooks/useSafeNavigate';
import { useVocabFeedback } from '@/lib/vocab/use-vocab-feedback';
import { sheetMotion, scrimMotion, useLxReducedMotion } from '@/lib/vocab/motion';
import type { LetterSummary } from '@/lib/vocab/letter-data';
import SyllabusFilterRow from '@/components/vocab/SyllabusFilterRow';

const SANS  = "var(--font-lexi-ui), system-ui, sans-serif";
const SERIF = "var(--font-lexi-word), Georgia, serif";

export type LearnSegment = 'path' | 'review' | 'practice';

const SEGMENTS: { id: LearnSegment; href: string; label: string }[] = [
  { id: 'path',     href: '/vocab/study',    label: 'Path' },
  { id: 'review',   href: '/vocab/review',   label: 'Review' },
  { id: 'practice', href: '/vocab/practice', label: 'Practice' },
];

// ─── Header ───────────────────────────────────────────────────────────────────

export function LearnHeader({ right }: { right?: ReactNode }) {
  return (
    <div
      style={{
        display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 12,
        minHeight: 44,
      }}
    >
      <h1
        style={{
          fontFamily: SERIF, fontSize: lxFs('var(--lx-fs-display)'), fontWeight: 700,
          fontStyle: 'italic', lineHeight: 1.05, margin: 0,
          color: 'var(--color-lx-text-primary)',
        }}
      >
        Learn
      </h1>
      {right}
    </div>
  );
}

// ─── Segmented control ────────────────────────────────────────────────────────

export function LearnSegments({ active, dueCount = 0 }: { active: LearnSegment; dueCount?: number }) {
  const fb = useVocabFeedback();
  return (
    <nav
      aria-label="Learn sections"
      style={{
        display: 'flex', gap: 2, padding: 3,
        background: 'var(--color-lx-elevated)',
        border: '1px solid var(--color-lx-border)',
        borderRadius: 14,
      }}
    >
      {SEGMENTS.map(s => {
        const on = s.id === active;
        return (
          <Link
            key={s.id}
            href={s.href}
            aria-current={on ? 'page' : undefined}
            onClick={() => { if (!on) fb.play('select'); }}
            className="lx-press"
            style={{
              flex: 1, minHeight: 44,
              display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 6,
              borderRadius: 11,
              background: on ? 'var(--color-lx-surface)' : 'transparent',
              border: `1px solid ${on ? 'var(--color-lx-border)' : 'transparent'}`,
              color: on ? 'var(--color-lx-text-primary)' : 'var(--color-lx-text-secondary)',
              fontFamily: SANS, fontSize: lxFs('var(--lx-fs-small)'), fontWeight: 600,
              textDecoration: 'none',
            }}
          >
            {s.label}
            {s.id === 'review' && active !== 'review' && dueCount > 0 && (
              <span
                aria-label={`${dueCount} due`}
                style={{
                  minWidth: 20, padding: '1px 6px', borderRadius: 99, textAlign: 'center',
                  fontSize: lxFs('var(--lx-fs-micro)'), fontWeight: 700, lineHeight: 1.5,
                  fontVariantNumeric: 'tabular-nums',
                  background: on ? 'var(--color-lx-elevated)' : 'var(--color-lx-surface)',
                  color: 'var(--color-lx-text-primary)',
                  border: '1px solid var(--color-lx-border)',
                }}
              >
                {dueCount}
              </span>
            )}
          </Link>
        );
      })}
    </nav>
  );
}

// ─── Bottom sheet ─────────────────────────────────────────────────────────────

export function LearnSheet({
  open, title, onClose, children,
}: { open: boolean; title: string; onClose: () => void; children: ReactNode }) {
  return (
    <AnimatePresence initial={false}>
      {open && <SheetBody title={title} onClose={onClose}>{children}</SheetBody>}
    </AnimatePresence>
  );
}

function SheetBody({
  title, onClose, children,
}: { title: string; onClose: () => void; children: ReactNode }) {
  const reduced = useLxReducedMotion();
  const ref = useLxDialog<HTMLDivElement>(true, onClose);
  return (
    <motion.div
      {...scrimMotion}
      onClick={e => { if (e.target === e.currentTarget) onClose(); }}
      style={{
        position: 'fixed', inset: 0, zIndex: LX_Z.sheet,
        background: 'rgb(8 8 7 / 0.6)',
        display: 'flex', alignItems: 'flex-end',
      }}
    >
      <motion.div
        {...sheetMotion(reduced)}
        ref={ref}
        role="dialog"
        aria-modal="true"
        aria-label={title}
        tabIndex={-1}
        style={{
          outline: 'none', width: '100%', maxWidth: 560, margin: '0 auto',
          maxHeight: '88dvh', overflowY: 'auto', overscrollBehavior: 'contain',
          background: 'var(--color-lx-surface)',
          border: '1px solid var(--color-lx-border)', borderBottom: 'none',
          borderTopLeftRadius: 24, borderTopRightRadius: 24,
          padding: '0.75rem 1.25rem calc(5rem + env(safe-area-inset-bottom, 0px))',
        }}
      >
        <div
          aria-hidden
          style={{ width: 36, height: 4, borderRadius: 2, background: 'var(--color-lx-border)', margin: '0 auto 1rem' }}
        />
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '1.25rem' }}>
          <h2
            style={{
              fontFamily: SERIF, fontSize: lxFs('var(--lx-fs-heading)'), fontWeight: 700,
              fontStyle: 'italic', lineHeight: 1.1, margin: 0, color: 'var(--color-lx-text-primary)',
            }}
          >
            {title}
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close"
            className="lx-press"
            style={{
              width: 44, height: 44, display: 'flex', alignItems: 'center', justifyContent: 'center',
              background: 'transparent', border: 'none', cursor: 'pointer',
              color: 'var(--color-lx-text-secondary)', marginRight: -10,
            }}
          >
            <X size={18} />
          </button>
        </div>
        {children}
      </motion.div>
    </motion.div>
  );
}

// ─── List row ─────────────────────────────────────────────────────────────────

export function LearnRow({
  title, meta, onClick, icon, trailing,
}: {
  title: string;
  meta?: string;
  onClick: () => void;
  icon?: ReactNode;
  trailing?: ReactNode;
}) {
  const fb = useVocabFeedback();
  return (
    <button
      type="button"
      onClick={() => { fb.play('tap'); onClick(); }}
      className="lx-press lx-press-lg"
      style={{
        width: '100%', minHeight: 64, display: 'flex', alignItems: 'center', gap: 14,
        padding: '0.75rem 1rem', textAlign: 'left', cursor: 'pointer',
        background: 'var(--color-lx-surface)',
        border: '1px solid var(--color-lx-border)', borderRadius: 16,
        color: 'var(--color-lx-text-primary)',
      }}
    >
      {icon && (
        <span
          aria-hidden
          style={{
            width: 40, height: 40, flexShrink: 0, borderRadius: 12,
            display: 'flex', alignItems: 'center', justifyContent: 'center',
            background: 'var(--color-lx-elevated)', color: 'var(--color-lx-text-secondary)',
          }}
        >
          {icon}
        </span>
      )}
      <span style={{ flex: 1, minWidth: 0, display: 'flex', flexDirection: 'column', gap: 2 }}>
        <span style={{ fontFamily: SANS, fontSize: lxFs('var(--lx-fs-body)'), fontWeight: 600, lineHeight: 1.25 }}>
          {title}
        </span>
        {meta && (
          <span style={{ fontFamily: SANS, fontSize: lxFs('var(--lx-fs-caption)'), color: 'var(--color-lx-text-secondary)', lineHeight: 1.35 }}>
            {meta}
          </span>
        )}
      </span>
      {trailing ?? <ChevronRight size={18} aria-hidden style={{ color: 'var(--color-lx-text-muted)', flexShrink: 0 }} />}
    </button>
  );
}

// ─── Filter button + sheet (syllabus filter and A to Z) ───────────────────────

export function LearnFilterButton({
  syllabuses, selectedIds, syllabusLocked, letters,
}: {
  syllabuses: { id: number; name: string }[];
  selectedIds: number[];
  syllabusLocked: boolean;
  letters?: LetterSummary[];
}) {
  const [open, setOpen] = useState(false);
  const { navigate } = useSafeNavigate();
  const fb = useVocabFeedback();

  const showSyllabus = !syllabusLocked && syllabuses.length > 1;
  const showLetters  = !!letters && letters.length > 0;
  if (!showSyllabus && !showLetters) return null;

  const narrowed = showSyllabus && selectedIds.length > 0 && selectedIds.length < syllabuses.length;

  return (
    <>
      <button
        type="button"
        onClick={() => { fb.play('tap'); setOpen(true); }}
        aria-label={showLetters ? 'Filter and browse by letter' : 'Filter by syllabus'}
        aria-haspopup="dialog"
        className="lx-press"
        style={{
          position: 'relative', width: 44, height: 44, flexShrink: 0,
          display: 'flex', alignItems: 'center', justifyContent: 'center',
          background: 'var(--color-lx-surface)', border: '1px solid var(--color-lx-border)',
          borderRadius: 14, cursor: 'pointer', color: 'var(--color-lx-text-primary)',
        }}
      >
        <SlidersHorizontal size={18} aria-hidden />
        {narrowed && (
          <span
            aria-hidden
            style={{
              position: 'absolute', top: 8, right: 8, width: 8, height: 8, borderRadius: '50%',
              background: 'var(--color-lx-indicator)', border: '2px solid var(--color-lx-surface)',
              boxSizing: 'content-box',
            }}
          />
        )}
      </button>

      <LearnSheet open={open} title={showLetters ? 'Filter and browse' : 'Filter'} onClose={() => setOpen(false)}>
        <div style={{ display: 'flex', flexDirection: 'column', gap: '1.5rem' }}>
          {showSyllabus && (
            <section>
              <SheetLabel>Syllabus</SheetLabel>
              <SyllabusFilterRow syllabuses={syllabuses} selectedIds={selectedIds} />
            </section>
          )}
          {showLetters && (
            <section>
              <SheetLabel>Browse by letter</SheetLabel>
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(48px, 1fr))', gap: 8 }}>
                {letters.map(l => {
                  const empty = l.wordCount === 0;
                  return (
                    <button
                      key={l.letter}
                      type="button"
                      disabled={empty}
                      aria-label={`${l.letter}, ${l.familiarPlusCount} of ${l.wordCount} learned`}
                      onClick={() => { fb.play('tap'); setOpen(false); navigate(`/vocab/study/letter/${l.letter}`); }}
                      className="lx-press"
                      style={{
                        minHeight: 48, borderRadius: 12, cursor: empty ? 'default' : 'pointer',
                        background: 'var(--color-lx-elevated)', border: '1px solid var(--color-lx-border)',
                        color: 'var(--color-lx-text-primary)', opacity: empty ? 0.4 : 1,
                        fontFamily: SERIF, fontSize: lxFs('var(--lx-fs-heading)'), fontWeight: 700,
                        display: 'flex', alignItems: 'center', justifyContent: 'center',
                      }}
                    >
                      {l.letter}
                    </button>
                  );
                })}
              </div>
            </section>
          )}
        </div>
      </LearnSheet>
    </>
  );
}

function SheetLabel({ children }: { children: ReactNode }) {
  return (
    <p
      style={{
        margin: '0 0 0.625rem', fontFamily: SANS, fontSize: lxFs('var(--lx-fs-caption)'), fontWeight: 600,
        letterSpacing: '0.08em', textTransform: 'uppercase', color: 'var(--color-lx-text-secondary)',
      }}
    >
      {children}
    </p>
  );
}
