'use client';

/**
 * Me tab. One question: "how am I doing, and where do I go from here?"
 *
 *   1. Header   — avatar, name (inline edit), the two numbers that matter
 *   2. Badges   — one horizontal shelf, earned first, "See all"
 *   3. Rows     — Leaderboard, Progress, Settings, Help
 *   4. Sign out — its own quiet row, confirmed in a sheet
 *
 * Everything that used to be inline (theme, sound, reminders, card style,
 * deadline) lives on /vocab/profile/settings.
 */

import { useEffect, useMemo, useRef, useState } from 'react';
import { motion } from 'framer-motion';
import { signOut } from 'next-auth/react';
import { Pencil, Check, X as XIcon, Trophy, TrendingUp, Settings as SettingsIcon, HelpCircle } from 'lucide-react';
import { useSafeNavigate } from '@/hooks/useSafeNavigate';
import { useVocabFeedback } from '@/lib/vocab/use-vocab-feedback';
import AnimatedNumber from '@/components/vocab/AnimatedNumber';
import { LexiBadge, LexiRender } from '@/components/vocab/LexiAsset';
import { lxFs } from '@/lib/vocab/ui';
import { riseIn, useLxReducedMotion } from '@/lib/vocab/motion';
import type { ProfileData, BadgeRow } from './profile-data';
import {
  SANS, SERIF, pageFrame, initials, fmtMonthYear,
  RowGroup, NavRow, BottomSheet, BadgeSheet, sheetButton,
} from './me-ui';

const SHELF_LOCKED = 4;

export default function ProfileScreen({ data }: { data: ProfileData }) {
  const { navigate } = useSafeNavigate();
  const reduced = useLxReducedMotion();
  const fb = useVocabFeedback();
  const go = (href: string) => () => { fb.play('tap'); navigate(href); };

  // ── Name edit ───────────────────────────────────────────────────────────────
  const [name, setName]             = useState(data.name);
  const [editMode, setEditMode]     = useState(false);
  const [editVal, setEditVal]       = useState(data.name);
  const [editSaving, setEditSaving] = useState(false);
  const nameInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => { if (editMode) nameInputRef.current?.focus(); }, [editMode]);

  const startEdit  = () => { setEditVal(name); setEditMode(true); };
  const cancelEdit = () => setEditMode(false);
  const saveEdit = async () => {
    const trimmed = editVal.trim();
    if (!trimmed || trimmed === name) { cancelEdit(); return; }
    setEditSaving(true);
    try {
      const res = await fetch('/api/vocab/profile', {
        method: 'PATCH', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name: trimmed }),
      });
      if (res.ok) { setName(trimmed); setEditMode(false); }
    } finally {
      setEditSaving(false);
    }
  };

  // ── Badge shelf: earned first, then the closest locked ones ─────────────────
  const [selectedBadge, setSelectedBadge] = useState<BadgeRow | null>(null);
  const shelf = useMemo(() => {
    const earned = data.badges.filter(b => b.earned);
    const next = data.badges.filter(b => !b.earned).sort((a, b) => b.progress - a.progress).slice(0, SHELF_LOCKED);
    return [...earned, ...next];
  }, [data.badges]);
  const earnedCount = data.badges.filter(b => b.earned).length;

  const [signOutConfirm, setSignOutConfirm] = useState(false);

  const { mastered, total } = data.levelStats;
  const streakMilestone = [100, 30, 7, 3].find(m => data.streakDays >= m);

  return (
    <div className={pageFrame}>
      <motion.div {...riseIn(reduced)}>

        {/* ══ 1. HEADER ═══════════════════════════════════════════════════ */}
        <header style={{ display: 'flex', alignItems: 'center', gap: 16, marginBottom: 24 }}>
          <div aria-hidden style={{
            width: 64, height: 64, flexShrink: 0, borderRadius: '50%', background: 'var(--color-lx-elevated)',
            border: '1px solid var(--color-lx-border)', display: 'flex', alignItems: 'center', justifyContent: 'center',
            fontFamily: SERIF, fontStyle: 'italic', fontWeight: 600, fontSize: lxFs('var(--lx-fs-heading)'),
            color: 'var(--color-lx-text-primary)',
          }}>
            {initials(name)}
          </div>

          <div style={{ flex: 1, minWidth: 0 }}>
            {editMode ? (
              <div style={{ display: 'flex', alignItems: 'center', gap: 2 }}>
                <input
                  ref={nameInputRef}
                  value={editVal}
                  maxLength={60}
                  aria-label="Your name"
                  onChange={e => setEditVal(e.target.value)}
                  onKeyDown={e => { if (e.key === 'Enter') saveEdit(); if (e.key === 'Escape') cancelEdit(); }}
                  style={{
                    flex: 1, minWidth: 0, minHeight: 44, fontFamily: SERIF, fontSize: lxFs('var(--lx-fs-heading)'),
                    fontStyle: 'italic', fontWeight: 600, color: 'var(--color-lx-text-primary)', background: 'transparent',
                    border: 'none', borderBottom: '1.5px solid var(--color-lx-indicator)', outline: 'none', padding: 0,
                  }}
                />
                <button type="button" className="lx-press" onClick={saveEdit} disabled={editSaving} aria-label="Save name" style={iconButton}>
                  <Check size={18} color="var(--color-lx-success)" />
                </button>
                <button type="button" className="lx-press" onClick={cancelEdit} aria-label="Cancel" style={iconButton}>
                  <XIcon size={18} color="var(--color-lx-text-muted)" />
                </button>
              </div>
            ) : (
              <div style={{ display: 'flex', alignItems: 'center', gap: 2 }}>
                <h1 style={{
                  margin: 0, minWidth: 0, fontFamily: SERIF, fontStyle: 'italic', fontWeight: 600, lineHeight: 1.15,
                  fontSize: lxFs('var(--lx-fs-heading)'), color: 'var(--color-lx-text-primary)', overflowWrap: 'anywhere',
                }}>
                  {name}
                </h1>
                <button type="button" className="lx-press" onClick={startEdit} aria-label="Edit name" style={iconButton}>
                  <Pencil size={15} color="var(--color-lx-text-muted)" />
                </button>
              </div>
            )}
            <p style={{ margin: '2px 0 0', fontFamily: SANS, fontSize: lxFs('var(--lx-fs-micro)'), color: 'var(--color-lx-text-muted)' }}>
              Member since {fmtMonthYear(data.memberSince)}
            </p>
          </div>
        </header>

        {/* The numbers live here: streak and points, nothing else. */}
        <section aria-label="Your numbers" style={{
          display: 'grid', gridTemplateColumns: '1fr 1fr', marginBottom: 32,
          borderTop: '1px solid var(--color-lx-border)', borderBottom: '1px solid var(--color-lx-border)',
        }}>
          <div style={{ padding: '16px 4px', borderRight: '1px solid var(--color-lx-border)' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 8, minHeight: 36 }}>
              {streakMilestone && (
                <LexiRender name={`ember/streak-${streakMilestone}`} size={112} width={32} height={32} alt="" />
              )}
              <span style={{ display: 'flex', alignItems: 'baseline', gap: 6 }}>
                <span style={{ fontFamily: SERIF, fontWeight: 600, lineHeight: 1, fontSize: lxFs('var(--lx-fs-display)'), color: 'var(--color-lx-text-primary)' }}>
                  <AnimatedNumber value={data.streakDays} />
                </span>
                <span style={{ fontFamily: SANS, fontSize: lxFs('var(--lx-fs-caption)'), color: 'var(--color-lx-text-muted)' }}>days</span>
              </span>
            </div>
            <p style={statLabel}>Day streak · best {data.longestStreak}</p>
          </div>
          <div style={{ padding: '16px 4px 16px 20px' }}>
            <div style={{ display: 'flex', alignItems: 'baseline', minHeight: 36 }}>
              <span style={{ fontFamily: SERIF, fontWeight: 600, lineHeight: 1, fontSize: lxFs('var(--lx-fs-display)'), color: 'var(--color-lx-text-primary)' }}>
                <AnimatedNumber value={data.totalPoints} />
              </span>
            </div>
            <p style={statLabel}>Points</p>
          </div>
        </section>

        {/* ══ 2. BADGE SHELF ══════════════════════════════════════════════ */}
        <section aria-label="Badges" style={{ marginBottom: 32 }}>
          <div style={{ display: 'flex', alignItems: 'baseline', justifyContent: 'space-between', marginBottom: 4 }}>
            <h2 style={{ margin: 0, fontFamily: SERIF, fontStyle: 'italic', fontWeight: 600, fontSize: lxFs('var(--lx-fs-title)'), color: 'var(--color-lx-text-primary)' }}>
              Badges
              <span style={{ marginLeft: 8, fontFamily: SANS, fontStyle: 'normal', fontWeight: 400, fontSize: lxFs('var(--lx-fs-micro)'), color: 'var(--color-lx-text-muted)' }}>
                {earnedCount} of {data.badges.length}
              </span>
            </h2>
            <button
              type="button" className="lx-press" onClick={go('/vocab/profile/badges')}
              style={{
                minHeight: 44, padding: '0 4px', background: 'transparent', border: 'none', cursor: 'pointer',
                fontFamily: SANS, fontSize: lxFs('var(--lx-fs-small)'), fontWeight: 600, color: 'var(--color-lx-text-secondary)',
              }}
            >
              See all
            </button>
          </div>

          {data.badges.length === 0 ? (
            <p style={{ margin: 0, fontFamily: SANS, fontSize: lxFs('var(--lx-fs-small)'), color: 'var(--color-lx-text-muted)', lineHeight: 1.5 }}>
              Finish a study session or a quiz to earn your first badge.
            </p>
          ) : (
            <ul style={{
              display: 'flex', gap: 4, margin: '0 -20px', padding: '0 20px 4px', listStyle: 'none',
              overflowX: 'auto', scrollSnapType: 'x proximity', scrollbarWidth: 'none',
            }}>
              {shelf.map(b => (
                <li key={b.id} style={{ flex: '0 0 auto', scrollSnapAlign: 'start' }}>
                  <button
                    type="button" className="lx-press lx-press-lg"
                    onClick={() => { fb.play('tap'); setSelectedBadge(b); }}
                    aria-label={`${b.name}${b.earned ? '' : ', not earned yet'}`}
                    style={{
                      width: 84, padding: '6px 0 8px', background: 'transparent', border: 'none', cursor: 'pointer',
                      display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 6,
                    }}
                  >
                    <LexiBadge badgeId={b.id} locked={!b.earned} size={64} alt="" />
                    <span style={{
                      fontFamily: SANS, fontSize: lxFs('var(--lx-fs-micro)'), lineHeight: 1.3, textAlign: 'center',
                      color: b.earned ? 'var(--color-lx-text-secondary)' : 'var(--color-lx-text-muted)',
                      display: '-webkit-box', WebkitLineClamp: 2, WebkitBoxOrient: 'vertical', overflow: 'hidden', maxWidth: '100%',
                    }}>
                      {b.name}
                    </span>
                  </button>
                </li>
              ))}
            </ul>
          )}
        </section>

        {/* ══ 3. ROWS ═════════════════════════════════════════════════════ */}
        <RowGroup>
          <NavRow first icon={Trophy} label="Leaderboard" onClick={go('/vocab/leaderboard')} />
          <NavRow
            icon={TrendingUp} label="Progress"
            sub={total > 0 ? `${mastered.toLocaleString()} of ${total.toLocaleString()} words mastered` : undefined}
            onClick={go('/vocab/profile/progress')}
          />
          <NavRow icon={SettingsIcon} label="Settings" onClick={go('/vocab/profile/settings')} />
          <NavRow icon={HelpCircle} label="Help" onClick={go('/vocab/help')} />
        </RowGroup>

        {/* ══ 4. SIGN OUT ═════════════════════════════════════════════════ */}
        <button
          type="button"
          className="lx-press"
          onClick={() => setSignOutConfirm(true)}
          style={{
            display: 'block', width: '100%', minHeight: 48, background: 'transparent', border: 'none', cursor: 'pointer',
            fontFamily: SANS, fontSize: lxFs('var(--lx-fs-small)'), fontWeight: 500, color: 'var(--color-lx-text-secondary)',
          }}
        >
          Sign out
        </button>
      </motion.div>

      <BadgeSheet badge={selectedBadge} onClose={() => setSelectedBadge(null)} />

      <BottomSheet open={signOutConfirm} onClose={() => setSignOutConfirm(false)} label="Sign out">
        <h2 style={{ margin: '0 0 6px', textAlign: 'center', fontFamily: SERIF, fontStyle: 'italic', fontWeight: 600, fontSize: lxFs('var(--lx-fs-heading)'), color: 'var(--color-lx-text-primary)' }}>
          Sign out?
        </h2>
        <p style={{ margin: '0 0 24px', textAlign: 'center', fontFamily: SANS, fontSize: lxFs('var(--lx-fs-small)'), color: 'var(--color-lx-text-muted)', lineHeight: 1.5 }}>
          Your progress is saved. You can sign back in any time.
        </p>
        <div style={{ display: 'flex', gap: 10 }}>
          <button type="button" className="lx-press" onClick={() => setSignOutConfirm(false)}
            style={{ ...sheetButton, background: 'var(--color-lx-elevated)', color: 'var(--color-lx-text-primary)', border: '1px solid var(--color-lx-border)' }}>
            Stay
          </button>
          <button type="button" className="lx-press" onClick={() => signOut({ callbackUrl: '/auth/signin' })}
            style={{ ...sheetButton, background: 'transparent', color: 'var(--color-lx-danger)', border: '1px solid var(--color-lx-danger)' }}>
            Sign out
          </button>
        </div>
      </BottomSheet>
    </div>
  );
}

const iconButton: React.CSSProperties = {
  width: 44, height: 44, flexShrink: 0, display: 'flex', alignItems: 'center', justifyContent: 'center',
  background: 'transparent', border: 'none', cursor: 'pointer',
};

const statLabel: React.CSSProperties = {
  margin: '6px 0 0', fontFamily: SANS, fontSize: lxFs('var(--lx-fs-micro)'), color: 'var(--color-lx-text-muted)',
};
