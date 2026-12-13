'use client';

import React, { useState } from 'react';

import { motion } from 'framer-motion';
import { Plus, Edit2, Trash2, Calendar, Zap, RefreshCw } from 'lucide-react';
import { SubjectBadge, Toast, ConfirmDialog, Toggle, PrimaryBtn, GhostBtn, IconBtn, EmptyState, SPIN_CSS, SLATE, BORDER, MUTED, rowV, SURFACE, SURFACE_ALT, R_LG, R_PILL, T_XS, T_SM, T_BASE } from '../lms-shared';

import { useAdminProduct } from '@/components/admin/AdminProductContext';

import type { ClassSchedule } from './types';
import { DAYS, INTERACTIVE_CSS } from './types';
import { ScheduleModal } from './ScheduleModal';

// ─── Schedules tab ────────────────────────────────────────────────────────────

export function SchedulesTab({ schedules }: { schedules: ClassSchedule[] }) {
  const { product }   = useAdminProduct();
  const [modalOpen,   setModalOpen]   = useState(false);
  const [editing,     setEditing]     = useState<ClassSchedule | null>(null);
  const [deleteId,    setDeleteId]    = useState<number | null>(null);
  const [deleting,    setDeleting]    = useState(false);
  const [generating,  setGenerating]  = useState(false);
  const [toast,       setToast]       = useState<string | null>(null);
  const [localList,   setLocalList]   = useState(schedules);

  const showToast = (m: string) => { setToast(m); setTimeout(() => setToast(null), 3500); };

  const filteredList = localList.filter(sc => sc.product === product);

  const handleSaved = (saved: ClassSchedule) => {
    setLocalList(prev => {
      const idx = prev.findIndex(s => s.id === saved.id);
      return idx >= 0 ? prev.map(s => s.id === saved.id ? saved : s) : [saved, ...prev];
    });
    showToast(editing ? 'Schedule updated' : 'Schedule created');
    setEditing(null);
  };

  const handleToggleActive = async (sc: ClassSchedule) => {
    try {
      const res = await fetch(`/api/lms/admin/schedules/${sc.id}`, {
        method: 'PATCH', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ active: !sc.active }),
      });
      if (!res.ok) throw new Error('Failed');
      const updated = await res.json() as ClassSchedule;
      setLocalList(prev => prev.map(s => s.id === updated.id ? updated : s));
    } catch {
      showToast('Update failed');
    }
  };

  const handleDelete = async () => {
    if (!deleteId) return;
    setDeleting(true);
    try {
      const res = await fetch(`/api/lms/admin/schedules/${deleteId}`, { method: 'DELETE' });
      if (!res.ok) throw new Error('Failed');
      setLocalList(prev => prev.filter(s => s.id !== deleteId));
      showToast('Schedule deleted');
    } catch {
      showToast('Delete failed');
    } finally {
      setDeleting(false); setDeleteId(null);
    }
  };

  const handleGenerate = async () => {
    setGenerating(true);
    try {
      const res = await fetch('/api/lms/admin/classes/generate', { method: 'POST' });
      if (!res.ok) throw new Error('Failed');
      const data = await res.json() as { created: number };
      showToast(`Generated ${data.created} session${data.created !== 1 ? 's' : ''}`);
    } catch {
      showToast('Generate failed');
    } finally {
      setGenerating(false);
    }
  };

  return (
    <>
      <style>{SPIN_CSS + INTERACTIVE_CSS}</style>
      <div style={{ display: 'flex', justifyContent: 'space-between', gap: 8, marginBottom: 16, flexWrap: 'wrap' }}>
        <GhostBtn onClick={handleGenerate} disabled={generating} small>
          {generating
            ? <><RefreshCw size={12} style={{ animation: 'spin 1s linear infinite' }} aria-hidden /> Generating…</>
            : <><Zap size={12} aria-hidden /> Generate Sessions (14 days)</>}
        </GhostBtn>
        <PrimaryBtn onClick={() => { setEditing(null); setModalOpen(true); }} small>
          <Plus size={13} aria-hidden />
          New Rule
        </PrimaryBtn>
      </div>

      {filteredList.length === 0 ? (
        <EmptyState icon={Calendar} message="No recurring schedules. Create a rule to auto-generate sessions." />
      ) : (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
          {filteredList.map((sc, i) => (
            <motion.div
              key={sc.id}
              custom={i} variants={rowV} initial="hidden" animate="visible"
              className="lms-cc-row"
              style={{
                background: SURFACE, border: `1px solid ${BORDER}`,
                borderRadius: R_LG, padding: '12px 16px',
                display: 'flex', alignItems: 'center', gap: 16,
                opacity: sc.active ? 1 : 0.55,
                transition: 'box-shadow 120ms ease, border-color 120ms ease',
              }}
            >
              <div style={{ flex: 1, minWidth: 0 }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 4, flexWrap: 'wrap' }}>
                  <p style={{ margin: 0, fontSize: T_BASE, fontWeight: 600, color: SLATE }}>{sc.titleTemplate}</p>
                  <SubjectBadge subject={sc.subject} />
                  {!sc.active && (
                    <span style={{ fontSize: T_XS, color: MUTED, background: SURFACE_ALT, padding: '2px 7px', borderRadius: R_PILL }}>Paused</span>
                  )}
                </div>
                <p style={{ margin: 0, fontSize: T_SM, color: MUTED }}>
                  {DAYS[sc.dayOfWeek]} at {sc.timeOfDay} Dhaka · {sc.durationMinutes} min
                  {sc.batch ? ` · Batch ${sc.batch}` : ' · All batches'}
                </p>
              </div>
              <div style={{ display: 'flex', gap: 8, flexShrink: 0, alignItems: 'center' }}>
                {/* No visible label — the row is already titled — so name it for
                    screen readers, which would otherwise announce a bare "switch". */}
                <Toggle
                  checked={sc.active}
                  onChange={() => void handleToggleActive(sc)}
                  label=""
                  ariaLabel={`Active — ${sc.titleTemplate}`}
                />
                <IconBtn icon={Edit2} label={`Edit ${sc.titleTemplate}`} onClick={() => { setEditing(sc); setModalOpen(true); }} />
                <IconBtn icon={Trash2} label={`Delete ${sc.titleTemplate}`} danger onClick={() => setDeleteId(sc.id)} />
              </div>
            </motion.div>
          ))}
        </div>
      )}

      <ScheduleModal
        open={modalOpen}
        editing={editing}
        onClose={() => { setModalOpen(false); setEditing(null); }}
        onSaved={handleSaved}
      />
      <ConfirmDialog
        open={!!deleteId} title="Delete this schedule rule?"
        message="Future generated sessions will not be affected."
        confirmLabel="Delete" destructive
        loading={deleting}
        onConfirm={handleDelete}
        onCancel={() => setDeleteId(null)}
      />
      <Toast message={toast} />
    </>
  );
}

