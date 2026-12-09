'use client';

import { useCallback, useEffect, useState } from 'react';
import { ClipboardCheck } from 'lucide-react';
import {
  PrimaryBtn, GhostBtn, DangerBtn, PageHeader, EmptyState, SPIN_CSS,
  BORDER, SLATE, MUTED, SURFACE, R_XL, SHADOW_SM,
} from './lms-shared';
import type { QueueItem, ReviewKind, ReviewStatus } from '@/lib/content-review/core';

const KINDS: { id: ReviewKind | 'all'; label: string }[] = [
  { id: 'all', label: 'All' }, { id: 'word', label: 'Words' }, { id: 'sense', label: 'Senses' },
  { id: 'translation', label: 'Translations' }, { id: 'contrast', label: 'Contrasts' }, { id: 'question', label: 'Questions' },
];

export default function ContentReviewClient({ canPublish = false }: { canPublish?: boolean }) {
  const [kind, setKind] = useState<ReviewKind | 'all'>('all');
  const [items, setItems] = useState<QueueItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    setLoading(true); setError(null);
    try {
      const res = await fetch(`/api/admin/content-review${kind === 'all' ? '' : `?kind=${kind}`}`);
      if (!res.ok) throw new Error('Failed to load queue');
      const j = await res.json();
      setItems((j.data ?? j).items ?? []);
    } catch (e) { setError(e instanceof Error ? e.message : 'Failed to load'); }
    finally { setLoading(false); }
  }, [kind]);

  useEffect(() => { void load(); }, [load]);

  async function move(it: QueueItem, to: ReviewStatus) {
    const key = `${it.kind}:${it.id}`;
    setBusy(key); setError(null);
    try {
      const res = await fetch('/api/admin/content-review', {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ kind: it.kind, id: it.id, to }),
      });
      if (!res.ok) throw new Error((await res.json().catch(() => null))?.error ?? 'Update failed');
      await load();
    } catch (e) { setError(e instanceof Error ? e.message : 'Update failed'); }
    finally { setBusy(null); }
  }

  return (
    <div>
      <style>{SPIN_CSS}</style>
      <PageHeader title="Content review" subtitle="Draft, approved, then published. Only published content reaches learners." />
      <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', margin: '16px 0' }}>
        {KINDS.map((k) => (
          k.id === kind
            ? <PrimaryBtn key={k.id} small onClick={() => setKind(k.id)}>{k.label}</PrimaryBtn>
            : <GhostBtn key={k.id} small onClick={() => setKind(k.id)}>{k.label}</GhostBtn>
        ))}
      </div>
      {error && <p role="alert" style={{ color: '#760F13', fontSize: 13 }}>{error}</p>}
      {loading ? <p style={{ color: MUTED, fontSize: 13 }}>Loading...</p> : items.length === 0 ? (
        <EmptyState icon={ClipboardCheck} message="Nothing waiting for review." />
      ) : (
        <div style={{ display: 'grid', gap: 10 }}>
          {items.map((it) => {
            const key = `${it.kind}:${it.id}`;
            const disabled = busy === key;
            return (
              <div key={key} style={{ background: SURFACE, border: `1px solid ${BORDER}`, borderRadius: R_XL, boxShadow: SHADOW_SM, padding: 14, display: 'flex', gap: 12, justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap' }}>
                <div style={{ minWidth: 0, flex: '1 1 260px' }}>
                  <div style={{ fontSize: 14, fontWeight: 600, color: SLATE }}>{it.title}</div>
                  <div style={{ fontSize: 13, color: MUTED }}>{it.kind} · {it.status}</div>
                  <div style={{ fontSize: 13, color: SLATE, marginTop: 4, overflowWrap: 'anywhere' }}>{it.detail}</div>
                </div>
                <div style={{ display: 'flex', gap: 8 }}>
                  {it.status === 'draft' && <PrimaryBtn small disabled={disabled} onClick={() => move(it, 'approved')}>Approve</PrimaryBtn>}
                  {it.status === 'approved' && canPublish && <PrimaryBtn small disabled={disabled} onClick={() => move(it, 'published')}>Publish</PrimaryBtn>}
                  <DangerBtn small disabled={disabled} onClick={() => move(it, 'rejected')}>Reject</DangerBtn>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
