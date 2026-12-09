'use client';

/**
 * Shared pieces for the Me tab and its sub-pages (Settings, Progress, Badges,
 * Leaderboard, Help): the back-arrow header, the grouped row list, the bottom
 * sheet shell and a few formatters. Calm by construction: tokens only, one
 * accent, 44px+ targets.
 */

import { useRef, type CSSProperties, type ReactNode } from 'react';
import { createPortal } from 'react-dom';
import { motion, AnimatePresence } from 'framer-motion';
import { ChevronLeft, ChevronRight, type LucideIcon } from 'lucide-react';
import { LexiBadge } from '@/components/vocab/LexiAsset';
import { useSafeNavigate } from '@/hooks/useSafeNavigate';
import { useLxDialog } from '@/hooks/useLxDialog';
import { lxFs, LX_Z } from '@/lib/vocab/ui';
import { riseIn, scrimMotion, sheetMotion, useLxReducedMotion } from '@/lib/vocab/motion';
import type { BadgeRow } from './profile-data';

export const SANS  = "var(--font-lexi-ui), system-ui, sans-serif";
export const SERIF = "var(--font-lexi-word), Georgia, serif";

export const ME_HOME = '/vocab/profile';

// ─── Formatters ───────────────────────────────────────────────────────────────

export function initials(name: string): string {
  return name.split(' ').filter(Boolean).slice(0, 2).map(w => w[0]?.toUpperCase() ?? '').join('');
}

export function fmtMonthYear(iso: string): string {
  return new Date(iso).toLocaleDateString('en-US', { month: 'short', year: 'numeric' });
}

export function fmtEarned(iso: string): string {
  return new Date(iso).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
}

export function fmtDeadline(iso: string): string {
  return new Date(iso).toLocaleDateString('en-US', { month: 'long', day: 'numeric', year: 'numeric' });
}

export function daysUntil(iso: string): number {
  const ms = new Date(iso).getTime() - Date.now();
  return Math.ceil(ms / 86_400_000);
}

/** Mastery level → token colour (new is the quiet grey, mastered the success green). */
export const LEVEL_COLORS: Record<string, string> = {
  new:      'var(--color-lx-text-muted)',
  learning: 'var(--color-lx-mastery-learning)',
  familiar: 'var(--color-lx-mastery-familiar)',
  strong:   'var(--color-lx-mastery-strong)',
  mastered: 'var(--color-lx-success)',
};

// ─── Page frame + header ──────────────────────────────────────────────────────

export const pageFrame = 'px-5 pt-6 pb-16 md:px-8 md:pt-10 md:max-w-2xl md:mx-auto md:w-full';

/** Back arrow + title. One arrow, one title, nothing else competing. */
export function SubHeader({
  title, backHref = ME_HOME, backLabel = 'Back to Me', right,
}: { title: string; backHref?: string; backLabel?: string; right?: ReactNode }) {
  const { navigate } = useSafeNavigate();
  const reduced = useLxReducedMotion();
  return (
    <motion.header {...riseIn(reduced)} style={{ display: 'flex', alignItems: 'center', gap: 4, marginBottom: 20, marginLeft: -10 }}>
      <button
        type="button"
        className="lx-press"
        onClick={() => navigate(backHref)}
        aria-label={backLabel}
        style={{
          width: 44, height: 44, flexShrink: 0, display: 'flex', alignItems: 'center', justifyContent: 'center',
          background: 'transparent', border: 'none', cursor: 'pointer', color: 'var(--color-lx-text-secondary)',
        }}
      >
        <ChevronLeft size={22} strokeWidth={1.75} />
      </button>
      <h1 style={{
        flex: 1, minWidth: 0, margin: 0, fontFamily: SERIF, fontStyle: 'italic', fontWeight: 700,
        fontSize: lxFs('var(--lx-fs-heading)'), lineHeight: 1.1, color: 'var(--color-lx-text-primary)',
      }}>
        {title}
      </h1>
      {right}
    </motion.header>
  );
}

// ─── Grouped rows ─────────────────────────────────────────────────────────────

/** A rounded group of hairline-separated rows. */
export function RowGroup({ children, label }: { children: ReactNode; label?: string }) {
  return (
    <section style={{ marginBottom: 28 }}>
      {label && (
        <h2 style={{
          margin: '0 0 8px 4px', fontFamily: SANS, fontSize: lxFs('var(--lx-fs-micro)'), fontWeight: 600,
          letterSpacing: '0.14em', textTransform: 'uppercase', color: 'var(--color-lx-text-muted)',
        }}>
          {label}
        </h2>
      )}
      <div style={{
        background: 'var(--color-lx-surface)', border: '1px solid var(--color-lx-border)',
        borderRadius: 16, overflow: 'hidden',
      }}>
        {children}
      </div>
    </section>
  );
}

const rowBase: CSSProperties = {
  display: 'flex', alignItems: 'center', gap: 14, width: '100%', minHeight: 56,
  padding: '10px 16px', background: 'transparent', border: 'none', textAlign: 'left',
  borderTop: '1px solid var(--color-lx-border)',
};

export function IconTile({ icon: Icon }: { icon: LucideIcon }) {
  return (
    <span aria-hidden style={{
      width: 36, height: 36, flexShrink: 0, borderRadius: 10, background: 'var(--color-lx-elevated)',
      display: 'flex', alignItems: 'center', justifyContent: 'center', color: 'var(--color-lx-text-secondary)',
    }}>
      <Icon size={18} strokeWidth={1.6} />
    </span>
  );
}

export function RowText({ label, sub, tone }: { label: string; sub?: string; tone?: 'danger' }) {
  return (
    <span style={{ flex: 1, minWidth: 0, display: 'flex', flexDirection: 'column', gap: 2 }}>
      <span style={{
        fontFamily: SANS, fontSize: lxFs('var(--lx-fs-body)'), fontWeight: 500, lineHeight: 1.3,
        color: tone === 'danger' ? 'var(--color-lx-danger)' : 'var(--color-lx-text-primary)',
      }}>
        {label}
      </span>
      {sub && (
        <span style={{ fontFamily: SANS, fontSize: lxFs('var(--lx-fs-micro)'), lineHeight: 1.4, color: 'var(--color-lx-text-muted)' }}>
          {sub}
        </span>
      )}
    </span>
  );
}

/** Tappable row with a chevron (navigates or opens something). */
export function NavRow({
  icon, label, sub, onClick, first, tone, chevron = true,
}: { icon: LucideIcon; label: string; sub?: string; onClick: () => void; first?: boolean; tone?: 'danger'; chevron?: boolean }) {
  return (
    <button type="button" className="lx-press lx-press-lg" onClick={onClick}
      style={{ ...rowBase, cursor: 'pointer', ...(first ? { borderTop: 'none' } : null) }}>
      <IconTile icon={icon} />
      <RowText label={label} sub={sub} tone={tone} />
      {chevron && <ChevronRight size={18} strokeWidth={1.6} style={{ color: 'var(--color-lx-text-muted)', flexShrink: 0 }} />}
    </button>
  );
}

/** Static row with a control on the right (switch, value, button). */
export function ControlRow({
  icon, label, sub, children, first,
}: { icon: LucideIcon; label: string; sub?: string; children?: ReactNode; first?: boolean }) {
  return (
    <div style={{ ...rowBase, ...(first ? { borderTop: 'none' } : null) }}>
      <IconTile icon={icon} />
      <RowText label={label} sub={sub} />
      {children}
    </div>
  );
}

/** Switch. Neutral by design: on = filled indicator colour, off = quiet track. */
export function Switch({
  on, onChange, disabled, label,
}: { on: boolean; onChange: (next: boolean) => void; disabled?: boolean; label: string }) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={on}
      aria-label={label}
      disabled={disabled}
      onClick={() => !disabled && onChange(!on)}
      className="lx-press"
      style={{
        position: 'relative', flexShrink: 0, width: 48, height: 44, padding: 0, background: 'transparent',
        border: 'none', cursor: disabled ? 'not-allowed' : 'pointer', opacity: disabled ? 0.45 : 1,
      }}
    >
      <span aria-hidden style={{
        position: 'absolute', top: 9, left: 0, width: 48, height: 26, borderRadius: 13,
        background: on ? 'var(--color-lx-indicator)' : 'var(--color-lx-elevated)',
        border: `1.5px solid ${on ? 'var(--color-lx-indicator)' : 'var(--color-lx-border)'}`,
        transition: 'background-color var(--lx-dur-quick) var(--lx-ease-out)',
      }} />
      <span aria-hidden style={{
        position: 'absolute', top: 13, left: 4, width: 18, height: 18, borderRadius: '50%',
        background: on ? 'var(--color-lx-base)' : 'var(--color-lx-text-muted)',
        transform: on ? 'translateX(22px)' : 'translateX(0)',
        transition: 'transform var(--lx-dur-quick) var(--lx-ease-out)',
      }} />
    </button>
  );
}

// ─── Bottom sheet ─────────────────────────────────────────────────────────────

/** Portaled bottom sheet: scrim, drag-down to close, Esc, focus trap. */
export function BottomSheet({
  open, onClose, label, children,
}: { open: boolean; onClose: () => void; label: string; children: ReactNode }) {
  const reduced = useLxReducedMotion();
  const ref = useLxDialog<HTMLDivElement>(open, onClose);
  if (typeof document === 'undefined') return null;
  return createPortal(
    <AnimatePresence>
      {open && (
        <>
          <motion.div
            {...scrimMotion}
            onClick={onClose}
            style={{ position: 'fixed', inset: 0, background: 'rgba(7,7,9,0.7)', zIndex: LX_Z.modal }}
          />
          <motion.div
            ref={ref}
            role="dialog"
            aria-modal="true"
            aria-label={label}
            tabIndex={-1}
            {...sheetMotion(reduced)}
            drag={reduced ? false : 'y'}
            dragConstraints={{ top: 0 }}
            dragElastic={0.12}
            onDragEnd={(_, info) => { if (info.offset.y > 80 || info.velocity.y > 400) onClose(); }}
            style={{
              position: 'fixed', bottom: 0, left: 0, right: 0, margin: '0 auto', maxWidth: 560,
              zIndex: LX_Z.modal + 1, background: 'var(--color-lx-surface)',
              borderTop: '1px solid var(--color-lx-border)', borderRadius: '20px 20px 0 0',
              padding: '10px 24px calc(28px + env(safe-area-inset-bottom))', outline: 'none', touchAction: 'none',
            }}
          >
            <div aria-hidden style={{ display: 'flex', justifyContent: 'center', padding: '0 0 18px' }}>
              <div style={{ width: 40, height: 4, borderRadius: 2, background: 'var(--color-lx-border)' }} />
            </div>
            {children}
          </motion.div>
        </>
      )}
    </AnimatePresence>,
    document.body,
  );
}

export const sheetButton: CSSProperties = {
  flex: 1, minHeight: 48, borderRadius: 12, cursor: 'pointer', fontFamily: SANS,
  fontSize: 'calc(var(--lx-fs-small) * var(--lx-text-scale, 1))', fontWeight: 600,
};

// ─── Badge detail sheet (Me and Badges) ───────────────────────────────────────

export function BadgeSheet({ badge, onClose }: { badge: BadgeRow | null; onClose: () => void }) {
  // Keep the last badge mounted while the sheet slides out.
  const last = useRef<BadgeRow | null>(null);
  if (badge) last.current = badge;
  const b = badge ?? last.current;
  return (
    <BottomSheet open={!!badge} onClose={onClose} label={b?.name ?? 'Badge'}>
      {b && (
        <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', textAlign: 'center' }}>
          <LexiBadge badgeId={b.id} locked={!b.earned} size={112} alt="" loading="eager" />
          <h2 style={{
            fontFamily: SERIF, fontStyle: 'italic', fontWeight: 600, margin: '12px 0 8px',
            fontSize: lxFs('var(--lx-fs-heading)'), color: 'var(--color-lx-text-primary)',
          }}>
            {b.name}
          </h2>
          <p style={{
            fontFamily: SANS, fontSize: lxFs('var(--lx-fs-small)'), lineHeight: 1.6, margin: '0 0 14px',
            color: 'var(--color-lx-text-secondary)', maxWidth: 320,
          }}>
            {b.description}
          </p>
          {b.earned && b.earnedAt ? (
            <span style={{ fontFamily: SANS, fontSize: lxFs('var(--lx-fs-micro)'), color: 'var(--color-lx-text-muted)' }}>
              Earned {fmtEarned(b.earnedAt)}
            </span>
          ) : (
            <div style={{ width: '60%' }}>
              <p style={{ fontFamily: SANS, fontSize: lxFs('var(--lx-fs-micro)'), color: 'var(--color-lx-text-muted)', margin: '0 0 6px' }}>
                {Math.min(100, Math.round(b.progress))}% there
              </p>
              <div style={{ height: 3, borderRadius: 2, background: 'var(--color-lx-elevated)', overflow: 'hidden' }}>
                <div style={{
                  height: '100%', width: '100%', background: 'var(--color-lx-indicator)', transformOrigin: 'left',
                  transform: `scaleX(${Math.min(100, b.progress) / 100})`,
                }} />
              </div>
            </div>
          )}
        </div>
      )}
    </BottomSheet>
  );
}
