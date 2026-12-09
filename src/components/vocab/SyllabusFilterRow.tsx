'use client';

/**
 * Small syllabus checkbox filter — shown at the top of Study and Practice.
 * Unchecked syllabuses drop out of the unlocked word set everywhere
 * (access-check.ts), for both trial and full-access users. An empty
 * selection means "no filter set" so every checkbox starts checked.
 */

import { useEffect, useState, useTransition } from 'react';
import { useRouter } from 'next/navigation';
import { Check } from 'lucide-react';
import { lxFs } from '@/lib/vocab/ui';

interface Syllabus { id: number; name: string }

export default function SyllabusFilterRow({ syllabuses, selectedIds }: {
  syllabuses: Syllabus[];
  selectedIds: number[];
}) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();
  const [selected, setSelected] = useState<Set<number>>(
    () => new Set(selectedIds.length > 0 ? selectedIds : syllabuses.map(s => s.id)),
  );
  const [failed, setFailed] = useState(false);

  // Re-sync when the server sends a fresh selection (e.g. after router.refresh()
  // or a change made elsewhere, like the reduced-onboarding flow) — the useState
  // initializer above only runs once on mount and would otherwise go stale.
  useEffect(() => {
    setSelected(new Set(selectedIds.length > 0 ? selectedIds : syllabuses.map(s => s.id)));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [selectedIds.join(',')]);

  if (syllabuses.length < 2) return null;

  const toggle = (id: number) => {
    const previous = selected;
    const next = new Set(selected);
    if (next.has(id)) {
      if (next.size === 1) return; // at least one syllabus must stay selected
      next.delete(id);
    } else {
      next.add(id);
    }
    setSelected(next);
    setFailed(false);
    startTransition(async () => {
      const res = await fetch('/api/vocab/syllabuses', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: 'set', syllabusIds: [...next] }),
      });
      if (!res.ok) {
        setSelected(previous);
        setFailed(true);
        return;
      }
      router.refresh();
    });
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
      <div
        role="group"
        aria-label="Filter by syllabus"
        style={{ display: 'flex', flexDirection: 'column', gap: 8, opacity: isPending ? 0.6 : 1 }}
      >
        {syllabuses.map(s => {
          const on = selected.has(s.id);
          return (
            <button
              key={s.id}
              type="button"
              onClick={() => toggle(s.id)}
              aria-pressed={on}
              disabled={isPending}
              className="lx-press"
              style={{
                display: 'flex', alignItems: 'center', gap: 12,
                minHeight: 48, padding: '0.5rem 1rem', width: '100%', textAlign: 'left',
                borderRadius: 14,
                fontFamily: "var(--font-lexi-ui), system-ui, sans-serif",
                fontSize: lxFs('var(--lx-fs-body)'),
                fontWeight: 600,
                background: 'var(--color-lx-elevated)',
                border: `1px solid ${on ? 'var(--color-lx-text-primary)' : 'var(--color-lx-border)'}`,
                color: on ? 'var(--color-lx-text-primary)' : 'var(--color-lx-text-secondary)',
                cursor: isPending ? 'default' : 'pointer',
              }}
            >
              <span
                aria-hidden
                style={{
                  display: 'flex', alignItems: 'center', justifyContent: 'center',
                  width: 22, height: 22, borderRadius: 7,
                  background: on ? 'var(--color-lx-action)' : 'transparent',
                  border: `1.5px solid ${on ? 'var(--color-lx-action)' : 'var(--color-lx-text-muted)'}`,
                  flexShrink: 0,
                }}
              >
                {on && <Check size={14} strokeWidth={3} color="var(--color-lx-on-action)" />}
              </span>
              {s.name}
            </button>
          );
        })}
      </div>
      {failed && (
        <p
          role="alert"
          style={{
            fontFamily: "var(--font-lexi-ui), system-ui, sans-serif",
            fontSize: lxFs('0.7rem'),
            color: 'var(--color-lx-danger)',
            margin: 0,
          }}
        >
          Couldn’t save that — check your connection and try again.
        </p>
      )}
    </div>
  );
}
