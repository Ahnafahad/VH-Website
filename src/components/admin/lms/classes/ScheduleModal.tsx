'use client';

import React, { useState, useRef, useEffect } from 'react';

import { ConfirmDialog, Modal, Toggle, FieldLabel, FieldInput, FieldSelect, PrimaryBtn, GhostBtn, FormActions, RED, T_SM, CourseSelect, BatchSelect, getLastUsedBatch } from '../lms-shared';

import { BATCHES, CourseKey, BatchKey } from '@/lib/naming/taxonomy';

import type { ClassSchedule } from './types';
import { DAYS } from './types';
import { SubjectField } from './SessionModal';

// ─── Schedule Form ────────────────────────────────────────────────────────────

interface ScheduleForm {
  titleTemplate: string; subject: string; product: CourseKey;
  batch: string | null; dayOfWeek: string; timeOfDay: string;
  durationMinutes: string; active: boolean;
}

function defaultScheduleForm(): ScheduleForm {
  return {
    titleTemplate: '', subject: 'english', product: 'iba',
    batch: getLastUsedBatch() ?? BATCHES[0].key,
    dayOfWeek: '0', timeOfDay: '10:00',
    durationMinutes: '90', active: true,
  };
}

export function ScheduleModal({
  open, editing, onClose, onSaved,
}: {
  open: boolean; editing: ClassSchedule | null;
  onClose: () => void; onSaved: (s: ClassSchedule) => void;
}) {
  const [form, setForm] = useState<ScheduleForm>(() => editing ? {
    titleTemplate: editing.titleTemplate,
    subject: editing.subject,
    product: editing.product as CourseKey,
    batch: editing.batch,   // preserve null ("all batches") — never coerce on edit
    dayOfWeek: String(editing.dayOfWeek),
    timeOfDay: editing.timeOfDay,
    durationMinutes: String(editing.durationMinutes),
    active: editing.active,
  } : defaultScheduleForm());
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  // Close guard — see SessionModal for why dirtiness is tracked through `f`.
  const [dirty, setDirty] = useState(false);
  const [closeConfirmOpen, setCloseConfirmOpen] = useState(false);
  const closeResolverRef = useRef<((ok: boolean) => void) | null>(null);

  const confirmClose = (): Promise<boolean> => {
    if (!dirty) return Promise.resolve(true);
    return new Promise<boolean>(resolve => {
      closeResolverRef.current = resolve;
      setCloseConfirmOpen(true);
    });
  };

  const guardedClose = async () => {
    if (await confirmClose()) onClose();
  };

  // Resync form state whenever the modal opens — see SessionModal for why.
  useEffect(() => {
    if (!open) return;
    setForm(editing ? {
      titleTemplate: editing.titleTemplate,
      subject: editing.subject,
      product: editing.product as CourseKey,
      batch: editing.batch,   // preserve null ("all batches") — never coerce on edit
      dayOfWeek: String(editing.dayOfWeek),
      timeOfDay: editing.timeOfDay,
      durationMinutes: String(editing.durationMinutes),
      active: editing.active,
    } : defaultScheduleForm());
    setError('');
    setDirty(false);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, editing]);

  const f = (k: keyof ScheduleForm, v: string | boolean | null) => {
    setDirty(true);
    setForm(p => ({ ...p, [k]: v }));
  };

  const handleSave = async () => {
    if (!form.titleTemplate.trim()) { setError('Title template is required'); return; }
    setSaving(true); setError('');
    try {
      const payload = {
        titleTemplate: form.titleTemplate.trim(),
        subject: form.subject,
        product: form.product,
        batch: form.batch,
        dayOfWeek: Number(form.dayOfWeek),
        timeOfDay: form.timeOfDay,
        durationMinutes: Number(form.durationMinutes),
        active: form.active,
      };
      const url    = editing ? `/api/lms/admin/schedules/${editing.id}` : '/api/lms/admin/schedules';
      const method = editing ? 'PATCH' : 'POST';
      const res = await fetch(url, {
        method, headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(payload),
      });
      if (!res.ok) { const e = await res.json() as { error?: string }; throw new Error(e.error ?? 'Failed'); }
      const saved = await res.json() as ClassSchedule;
      onSaved(saved); onClose();
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Failed');
    } finally {
      setSaving(false);
    }
  };

  return (
    <>
    <Modal open={open} onClose={onClose} confirmClose={confirmClose} title={editing ? 'Edit Schedule Rule' : 'New Schedule Rule'} width={480}>
      <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
        <div>
          <FieldLabel>Title Template *</FieldLabel>
          <FieldInput value={form.titleTemplate} onChange={e => f('titleTemplate', e.target.value)} placeholder="e.g. English Class – Week {n}" />
        </div>
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
          <CourseSelect value={form.product} onChange={v => f('product', v)} />
          <SubjectField value={form.subject} onChange={v => f('subject', v)} />
        </div>
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
          <div>
            <FieldLabel>Day of Week</FieldLabel>
            <FieldSelect value={form.dayOfWeek} onChange={e => f('dayOfWeek', e.target.value)}>
              {DAYS.map((d, i) => <option key={i} value={i}>{d}</option>)}
            </FieldSelect>
          </div>
          <div>
            <FieldLabel>Time (Dhaka)</FieldLabel>
            <FieldInput type="time" value={form.timeOfDay} onChange={e => f('timeOfDay', e.target.value)} />
          </div>
        </div>
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
          <div>
            <FieldLabel>Duration (min)</FieldLabel>
            <FieldInput type="number" min="15" value={form.durationMinutes} onChange={e => f('durationMinutes', e.target.value)} />
          </div>
          <BatchSelect value={form.batch as BatchKey | null} onChange={v => f('batch', v)} />
        </div>
        <Toggle checked={form.active} onChange={v => f('active', v)} label="Active (generates sessions)" />
        {error && <p style={{ fontSize: T_SM, color: RED, margin: 0 }}>{error}</p>}
        <FormActions>
          <GhostBtn onClick={() => void guardedClose()} small>Cancel</GhostBtn>
          <PrimaryBtn onClick={handleSave} loading={saving} small>{editing ? 'Save Changes' : 'Create Rule'}</PrimaryBtn>
        </FormActions>
      </div>
    </Modal>
    <ConfirmDialog
      open={closeConfirmOpen}
      title={editing ? 'Discard your changes?' : 'Discard this schedule rule?'}
      message={editing
        ? 'The edits you made to this rule will be lost.'
        : 'The details you entered will be lost.'}
      confirmLabel="Discard"
      cancelLabel="Keep editing"
      destructive
      onConfirm={() => { closeResolverRef.current?.(true); closeResolverRef.current = null; setCloseConfirmOpen(false); }}
      onCancel={() => { closeResolverRef.current?.(false); closeResolverRef.current = null; setCloseConfirmOpen(false); }}
    />
    </>
  );
}

