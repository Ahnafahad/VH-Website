'use client';

/**
 * Weekly leaderboard segment switcher + public nickname (spec 6.1).
 * "Everyone" renders the existing board (children); "My exam" / "My country" fetch
 * GET /api/vocab/leaderboard/segment. Rendered only when the page passes a segment context
 * (multi-exam flag on), so the default screen is unchanged. Opacity-only motion, tokens only, 44px targets.
 */
import { useEffect, useState } from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion';
import type { SegmentContext } from '@/lib/vocab/leaderboard-segments';
import { lxFs } from '@/lib/vocab/ui';

type Seg = 'all' | 'exam' | 'country';
interface Entry { rank: number; displayName: string; weeklyPoints: number; isMe: boolean }

const UI_FONT = { fontFamily: 'var(--font-lexi-ui), system-ui, sans-serif' } as const;

export default function LeaderboardSegments({ context, children }: { context: SegmentContext; children: React.ReactNode }) {
  const reduce = useReducedMotion() ?? false;
  const [seg, setSeg] = useState<Seg>('all');
  const [entries, setEntries] = useState<Entry[] | null>(null);
  const [failed, setFailed] = useState(false);
  const [nickname, setNickname] = useState(context.nickname ?? '');
  const [saved, setSaved] = useState(context.nickname ?? '');
  const [nickMsg, setNickMsg] = useState<{ ok: boolean; text: string } | null>(null);
  const [saving, setSaving] = useState(false);

  const segs: { id: Seg; label: string; enabled: boolean }[] = [
    { id: 'all', label: 'Everyone', enabled: true },
    { id: 'exam', label: context.examName ?? 'My exam', enabled: context.examId !== null },
    { id: 'country', label: context.country ? `Country: ${context.country}` : 'My country', enabled: context.country !== null },
  ];

  useEffect(() => {
    if (seg === 'all') return;
    const ctl = new AbortController();
    const qs = seg === 'exam' ? `examId=${context.examId}` : `country=${context.country}`;
    fetch(`/api/vocab/leaderboard/segment?${qs}`, { signal: ctl.signal })
      .then(async (r) => { if (!r.ok) throw new Error('failed'); return (await r.json()) as { entries: Entry[] }; })
      .then((d) => { setEntries(d.entries); setFailed(false); })
      .catch((e) => { if ((e as Error).name !== 'AbortError') setFailed(true); });
    return () => ctl.abort();
  }, [seg, context.examId, context.country]);

  function choose(next: Seg) {
    if (next === seg) return;
    setEntries(null); setFailed(false);
    setSeg(next);
  }

  async function saveNickname(e: React.FormEvent) {
    e.preventDefault();
    if (saving || nickname.trim() === saved) return;
    setSaving(true); setNickMsg(null);
    try {
      const res = await fetch('/api/vocab/profile/prefs', {
        method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ nickname: nickname.trim() }),
      });
      if (res.ok) { setSaved(nickname.trim()); setNickMsg({ ok: true, text: nickname.trim() ? 'Saved. This is the name others see.' : 'Removed. Others see a shortened real name.' }); return; }
      const j = (await res.json().catch(() => null)) as { error?: string } | null;
      setNickMsg({ ok: false, text: j?.error ?? 'Could not save. Try again.' });
    } catch {
      setNickMsg({ ok: false, text: 'No connection. Try again.' });
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="flex flex-col gap-4" style={UI_FONT}>
      <div role="group" aria-label="Leaderboard segment" className="flex flex-wrap gap-2">
        {segs.map((s) => (
          <button
            key={s.id}
            type="button"
            disabled={!s.enabled}
            aria-pressed={seg === s.id}
            onClick={() => choose(s.id)}
            className={`min-h-11 rounded-full border px-4 text-sm disabled:opacity-40 ${
              seg === s.id ? 'border-lx-text-primary bg-lx-elevated text-lx-text-primary' : 'border-lx-border text-lx-text-secondary'
            }`}
          >
            {s.label}
          </button>
        ))}
      </div>

      <AnimatePresence mode="wait" initial={false}>
        <motion.div
          key={seg}
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: reduce ? 0.1 : 0.18 }}
        >
          {seg === 'all' ? children : failed ? (
            <p role="alert" className="m-0 text-sm text-lx-text-secondary">Could not load this board. Switch segments to retry.</p>
          ) : entries === null ? (
            <p role="status" className="m-0 text-sm text-lx-text-muted">Loading…</p>
          ) : entries.length === 0 ? (
            <p className="m-0 text-sm text-lx-text-secondary">Nobody here has points this week yet. Be the first.</p>
          ) : (
            <ol className="m-0 flex list-none flex-col gap-2 p-0">
              {entries.map((e) => (
                <li
                  key={e.rank}
                  className={`flex min-h-11 items-center gap-3 rounded-xl border px-3 py-2 ${e.isMe ? 'border-lx-text-primary bg-lx-elevated' : 'border-lx-border bg-lx-surface'}`}
                >
                  <span className="w-6 text-center text-lx-text-muted" style={{ fontSize: lxFs('0.875rem') }}>{e.rank}</span>
                  <span className="min-w-0 flex-1 truncate text-lx-text-primary" style={{ fontSize: lxFs('0.9375rem') }}>
                    {e.displayName}{e.isMe && <span className="ml-2 text-lx-text-muted" style={{ fontSize: lxFs('0.75rem') }}>you</span>}
                  </span>
                  <span className="text-lx-accent-gold" style={{ fontSize: lxFs('0.9375rem') }}>{e.weeklyPoints.toLocaleString()}</span>
                </li>
              ))}
            </ol>
          )}
        </motion.div>
      </AnimatePresence>

      <form onSubmit={saveNickname} className="flex flex-col gap-2 rounded-xl border border-lx-border bg-lx-surface p-3">
        <label htmlFor="lx-nickname" className="text-sm text-lx-text-secondary">Your public name</label>
        <div className="flex gap-2">
          <input
            id="lx-nickname" type="text" value={nickname} maxLength={20} autoComplete="nickname"
            onChange={(e) => { setNickname(e.target.value); setNickMsg(null); }}
            placeholder="Nickname (3 to 20 characters)"
            className="h-11 min-w-0 flex-1 rounded-lg border border-lx-border bg-lx-base px-3 text-base text-lx-text-primary placeholder:text-lx-text-placeholder"
          />
          <button type="submit" disabled={saving || nickname.trim() === saved} className="min-h-11 rounded-lg bg-lx-text-primary px-4 text-sm font-semibold text-lx-base disabled:opacity-40">
            {saving ? 'Saving…' : 'Save'}
          </button>
        </div>
        <p role="status" aria-live="polite" className={`m-0 min-h-5 text-sm ${nickMsg ? (nickMsg.ok ? 'text-lx-success' : 'text-lx-danger') : 'sr-only'}`}>{nickMsg?.text ?? ''}</p>
      </form>
    </div>
  );
}
