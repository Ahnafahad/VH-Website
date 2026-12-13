'use client';

import React, { useState, useRef, useEffect } from 'react';

import { ChevronDown } from 'lucide-react';
import { ConfirmDialog, Modal, FieldLabel, FieldInput, FieldTextarea, FieldSelect, PrimaryBtn, GhostBtn, FormActions, dhakaLocalToISO, epochToDhakaLocal, RED, BORDER, MUTED, BG, SURFACE, R_MD, INK_SOFT, T_SM, T_BASE, extractPdfHeading, CourseSelect, SubjectSelect, BatchSelect, getLastUsedBatch, setLastUsedBatch } from '../lms-shared';

import { trackFeature } from '@/lib/analytics/tracker';
import { formatInstructorNames } from '@/lib/lms/instructor-name';
import { formatClassName } from '@/lib/naming/format-name';

import { SUBJECTS as SUBJECT_TAXONOMY, BATCHES, CourseKey, SubjectKey, BatchKey } from '@/lib/naming/taxonomy';

import type { ClassSession, TeachingUser } from './types';
import { STATUSES } from './types';

function isTaxonomySubject(s: string): s is SubjectKey {
  return SUBJECT_TAXONOMY.some(o => o.key === s);
}

// Subject select that renders an explicit "Not set" state for values outside
// the taxonomy (e.g. auto-generated recurring classes carrying subject='tbd')
// instead of crashing or silently coercing to a real subject.
export function SubjectField({ value, onChange }: { value: string; onChange: (v: SubjectKey) => void }) {
  if (!isTaxonomySubject(value)) {
    return (
      <div>
        <FieldLabel>Subject *</FieldLabel>
        <div style={{
          display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 8,
          padding: '8px 12px', borderRadius: R_MD,
          border: `1.5px dashed ${MUTED}`, background: BG,
        }}>
          <span style={{ fontSize: T_BASE, color: MUTED }}>
            Not set{value ? ` (raw value: "${value}")` : ''}
          </span>
          <button
            type="button"
            className="lms-cc-text lms-cc-focus"
            onClick={() => onChange(SUBJECT_TAXONOMY[0].key)}
            style={{
              fontSize: T_SM, fontWeight: 600, color: RED,
              background: 'none', border: 'none', cursor: 'pointer', padding: 0,
            }}
          >
            Set subject
          </button>
        </div>
      </div>
    );
  }
  return <SubjectSelect value={value} onChange={onChange} />;
}

// ─── Session Form ─────────────────────────────────────────────────────────────

interface SessionForm {
  title: string; description: string; subject: string; product: CourseKey;
  batch: string | null; scheduledAt: string; durationMinutes: string;
  meetLink: string; status: string;
  instructorId: string; topic: string; classNumber: string;
}

function makeDefaultSessionForm(): SessionForm {
  return {
    title: '', description: '', subject: 'english', product: 'iba',
    batch: getLastUsedBatch() ?? BATCHES[0].key,
    scheduledAt: '', durationMinutes: '90', meetLink: '', status: 'scheduled',
    instructorId: '', topic: '', classNumber: '',
  };
}

function sessionFormFromEditing(editing: ClassSession): SessionForm {
  return {
    title: editing.title,
    description: editing.description ?? '',
    subject: editing.subject,
    product: editing.product as CourseKey,
    batch: editing.batch,   // preserve null ("all batches") — never coerce on edit
    scheduledAt: epochToDhakaLocal(editing.scheduledAt),
    durationMinutes: String(editing.durationMinutes),
    meetLink: editing.meetLink ?? '',
    status: editing.status,
    instructorId: editing.instructorId != null ? String(editing.instructorId) : '',
    topic: editing.topic ?? '',
    classNumber: editing.classNumber != null ? String(editing.classNumber) : '',
  };
}

export function SessionModal({
  open, editing, onClose, onSaved, teachingUsers,
}: {
  open: boolean; editing: ClassSession | null;
  onClose: () => void; onSaved: (s: ClassSession) => void;
  teachingUsers: TeachingUser[];
}) {
  const [form, setForm] = useState<SessionForm>(() => editing ? sessionFormFromEditing(editing) : makeDefaultSessionForm());
  const instructorNames = formatInstructorNames(teachingUsers);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [showMore, setShowMore] = useState(Boolean(editing));
  const [extracting, setExtracting] = useState(false);
  const [titleManuallyEdited, setTitleManuallyEdited] = useState(Boolean(editing));
  const pdfInputRef = useRef<HTMLInputElement>(null);

  // Close guard: Escape and a backdrop click both discard the whole form. Track
  // dirtiness through `f` (the only user-edit path) rather than diffing against
  // a snapshot — the auto-title effect below rewrites `title` on its own, so a
  // snapshot diff would report a brand-new modal as dirty before anything is typed.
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

  // Resync form state whenever the modal opens — it's mounted once and
  // reused for every session, so `editing` can change without a remount.
  useEffect(() => {
    if (!open) return;
    setForm(editing ? sessionFormFromEditing(editing) : makeDefaultSessionForm());
    setShowMore(Boolean(editing));
    setTitleManuallyEdited(Boolean(editing));
    setError('');
    setDirty(false);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, editing]);

  // Live auto-generated title from course/subject/class#/topic, until the
  // admin edits the title by hand (see "Reset to auto" affordance below).
  useEffect(() => {
    if (titleManuallyEdited) return;
    if (!isTaxonomySubject(form.subject)) return;
    const auto = formatClassName({
      course: form.product,
      subject: form.subject,
      classNumber: form.classNumber.trim() ? Number(form.classNumber) : null,
      topic: form.topic.trim() || null,
    });
    setForm(p => (p.title === auto ? p : { ...p, title: auto }));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [form.product, form.subject, form.classNumber, form.topic, titleManuallyEdited]);

  const f = (k: keyof SessionForm, v: string | null) => { setDirty(true); setForm(p => ({ ...p, [k]: v })); };

  const handlePdfUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setExtracting(true);
    setError('');
    try {
      const heading = await extractPdfHeading(file);
      if (heading) {
        f('title', heading);
        setTitleManuallyEdited(true);
      } else {
        setError('Could not read a title from this PDF. Type one in.');
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not read this PDF. Try another file.');
    } finally {
      setExtracting(false);
      if (pdfInputRef.current) pdfInputRef.current.value = '';
    }
  };

  const handleSave = async () => {
    if (!form.scheduledAt || !form.durationMinutes) {
      setError('Choose the class time and duration'); return;
    }
    setSaving(true); setError('');
    try {
      const payload = {
        title: form.title.trim() || `${form.subject.charAt(0).toUpperCase() + form.subject.slice(1)} Class`,
        description: form.description.trim() || null,
        subject: form.subject,
        product: form.product,
        batch: form.batch,
        scheduledAt: dhakaLocalToISO(form.scheduledAt),
        durationMinutes: Number(form.durationMinutes),
        meetLink: form.meetLink.trim() || null,
        status: form.status,
        instructorId: form.instructorId ? Number(form.instructorId) : null,
        topic: form.topic.trim() || null,
        classNumber: form.classNumber.trim() ? Number(form.classNumber) : null,
      };
      const url    = editing ? `/api/lms/admin/classes/${editing.id}` : '/api/lms/admin/classes';
      const method = editing ? 'PATCH' : 'POST';
      const res = await fetch(url, {
        method, headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(payload),
      });
      if (!res.ok) { const e = await res.json() as { error?: string }; throw new Error(e.error ?? 'Failed'); }
      const saved = await res.json() as ClassSession;
      if (form.batch) setLastUsedBatch(form.batch as BatchKey);
      trackFeature(editing ? 'class_updated' : 'class_created', 'lms', {
        classSessionId: saved.id,
        subject: saved.subject,
        product: saved.product,
      });
      onSaved(saved); onClose();
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Failed');
    } finally {
      setSaving(false);
    }
  };

  return (
    <>
    <Modal open={open} onClose={onClose} confirmClose={confirmClose} title={editing ? 'Edit Session' : 'New Session'} width={560}>
      <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))', gap: 12 }}>
          <CourseSelect value={form.product} onChange={v => f('product', v)} />
          <SubjectField value={form.subject} onChange={v => f('subject', v)} />
        </div>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))', gap: 12 }}>
          <div>
            <FieldLabel>Topic (optional)</FieldLabel>
            <FieldInput value={form.topic} onChange={e => f('topic', e.target.value)} placeholder="e.g. Advanced Sentence Structures" />
          </div>
          <div>
            <FieldLabel>Class Number (optional)</FieldLabel>
            <FieldInput type="number" min="0" step="1" value={form.classNumber} onChange={e => f('classNumber', e.target.value)} placeholder="e.g. 3" />
          </div>
        </div>
        <div>
          <FieldLabel>Class title</FieldLabel>
          <FieldInput
            value={form.title}
            onChange={e => { f('title', e.target.value); setTitleManuallyEdited(true); }}
            placeholder="Auto-generated from course, subject, class #, topic"
          />
          <div style={{ display: 'flex', gap: 8, marginTop: 8, flexWrap: 'wrap' }}>
            {titleManuallyEdited && isTaxonomySubject(form.subject) && (
              <button
                type="button"
                className="lms-cc-bordered lms-cc-focus"
                onClick={() => setTitleManuallyEdited(false)}
                style={{
                  padding: '8px 12px', borderRadius: R_MD, fontSize: T_SM, cursor: 'pointer',
                  border: `1px solid ${BORDER}`, background: SURFACE, color: INK_SOFT,
                  fontWeight: 500,
                }}
              >
                ↺ Reset to auto
              </button>
            )}
            {!editing && (
              <button
                type="button"
                className="lms-cc-bordered lms-cc-focus"
                onClick={() => pdfInputRef.current?.click()}
                disabled={extracting}
                style={{
                  padding: '8px 12px', borderRadius: R_MD, fontSize: T_SM, cursor: extracting ? 'not-allowed' : 'pointer',
                  border: `1px solid ${BORDER}`, background: SURFACE, color: INK_SOFT,
                  fontWeight: 500, opacity: extracting ? 0.6 : 1,
                }}
              >
                {extracting ? '⟳ Reading PDF…' : '📄 From PDF'}
              </button>
            )}
            <input
              ref={pdfInputRef}
              type="file"
              accept="application/pdf"
              style={{ display: 'none' }}
              onChange={handlePdfUpload}
            />
          </div>
        </div>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))', gap: 12 }}>
          <BatchSelect value={form.batch as BatchKey | null} onChange={v => f('batch', v)} />
          <div>
            <FieldLabel>Instructor</FieldLabel>
            <FieldSelect value={form.instructorId} onChange={e => f('instructorId', e.target.value)}>
              <option value="">Not set</option>
              {teachingUsers.map(u => <option key={u.id} value={String(u.id)}>{instructorNames.get(u.id) ?? u.name}</option>)}
            </FieldSelect>
          </div>
        </div>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))', gap: 12 }}>
          <div>
            <FieldLabel>Date & Time (Dhaka) *</FieldLabel>
            <FieldInput type="datetime-local" value={form.scheduledAt} onChange={e => f('scheduledAt', e.target.value)} />
          </div>
          <div>
            <FieldLabel>Duration (min) *</FieldLabel>
            <FieldInput type="number" min="15" value={form.durationMinutes} onChange={e => f('durationMinutes', e.target.value)} />
          </div>
        </div>
        {showMore && <div>
          <FieldLabel>Status</FieldLabel>
          <FieldSelect value={form.status} onChange={e => f('status', e.target.value)}>
            {STATUSES.map(s => <option key={s} value={s}>{s.charAt(0).toUpperCase() + s.slice(1)}</option>)}
          </FieldSelect>
        </div>}
        {showMore && <div>
          <FieldLabel>Description</FieldLabel>
          <FieldTextarea value={form.description} onChange={e => f('description', e.target.value)} placeholder="Optional description" rows={3} />
        </div>}
        {showMore && <div>
          <FieldLabel>Meet Link (optional)</FieldLabel>
          <FieldInput value={form.meetLink} onChange={e => f('meetLink', e.target.value)} placeholder="https://meet.google.com/..." />
        </div>}
        {!editing && (
          <button
            type="button"
            onClick={() => setShowMore((value) => !value)}
            aria-expanded={showMore}
            className="lms-cc-text lms-cc-focus"
            style={{ minHeight: 44, alignSelf: 'flex-start', display: 'inline-flex', alignItems: 'center', gap: 6, padding: '8px 0', border: 0, background: 'transparent', color: RED, fontSize: T_BASE, fontWeight: 600, cursor: 'pointer' }}
          >
            <ChevronDown size={16} aria-hidden style={{ transform: showMore ? 'rotate(180deg)' : 'none', transition: 'transform 160ms ease' }} />
            {showMore ? 'Hide optional details' : 'Add status, description, or Meet link'}
          </button>
        )}
        {error && <p style={{ fontSize: T_SM, color: RED, margin: 0 }}>{error}</p>}
        <FormActions>
          <GhostBtn onClick={() => void guardedClose()} small>Cancel</GhostBtn>
          <PrimaryBtn onClick={handleSave} loading={saving} small>{editing ? 'Save Changes' : 'Create Session'}</PrimaryBtn>
        </FormActions>
      </div>
    </Modal>
    <ConfirmDialog
      open={closeConfirmOpen}
      title={editing ? 'Discard your changes?' : 'Discard this session?'}
      message={editing
        ? 'The edits you made to this session will be lost.'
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

