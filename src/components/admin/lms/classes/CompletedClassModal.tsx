'use client';

import React, { useState, useRef } from 'react';

import { CheckCircle, FileText, Upload, X as XIcon, BookMarked } from 'lucide-react';
import { ConfirmDialog, Modal, FieldLabel, FieldInput, FieldTextarea, PrimaryBtn, GhostBtn, FormActions, fmtDhaka, dhakaLocalToISO, RED, SLATE, BORDER, MUTED, BG, SURFACE, OK, OK_BG, R_SM, R_MD, R_LG, INK_SOFT, T_XS, T_SM, T_BASE, titleCase, extractPdfHeading, CourseSelect, BatchSelect, getLastUsedBatch, setLastUsedBatch } from '../lms-shared';
import { uploadToR2 } from '@/lib/lms/upload-client';

import { formatMaterialName } from '@/lib/naming/format-name';
import { suggestMaterialFields, type MaterialSuggestion } from '@/lib/naming/suggest';
import { SUBJECTS as SUBJECT_TAXONOMY, COURSES, DOC_TYPES, BATCHES, CourseKey, BatchKey } from '@/lib/naming/taxonomy';

import type { ClassSession } from './types';

import { SubjectField } from './SessionModal';

// ─── Completed class form ─────────────────────────────────────────────────────

interface PendingFile {
  file: File;
  title: string;
  // Derived once per file via suggestMaterialFields (same engine as
  // MaterialsClient's UploadPdfTab / TodayClient's UploadSheet); sent
  // alongside the title in the material POST below.
  suggestion: MaterialSuggestion | null;
  progress: number; // 0–100, -1 = error
  done: boolean;
}

interface CompletedClassForm {
  title: string;
  description: string;
  subject: string;
  product: CourseKey;
  batch: string | null;
  scheduledAt: string; // Dhaka datetime-local
  durationMinutes: string;
}

function makeDefaultCompletedForm(): CompletedClassForm {
  return {
    title: '',
    description: '',
    subject: 'english',
    product: 'iba',
    batch: getLastUsedBatch() ?? BATCHES[0].key,
    scheduledAt: '',
    durationMinutes: '90',
  };
}

export function CompletedClassModal({
  open, onClose, onSaved,
}: {
  open: boolean;
  onClose: () => void;
  onSaved: (s: ClassSession) => void;
}) {
  const [step, setStep]       = useState<'details' | 'upload'>('details');
  const [form, setForm]       = useState<CompletedClassForm>(makeDefaultCompletedForm);
  const [saving, setSaving]   = useState(false);
  const [error, setError]     = useState('');
  const [createdSession, setCreatedSession] = useState<ClassSession | null>(null);

  // Upload state
  const [files, setFiles]     = useState<PendingFile[]>([]);
  const [uploading, setUploading] = useState(false);
  const [uploadDone, setUploadDone] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  // Close guard: once step 1 succeeds the class is already saved on the
  // server as 'completed' — closing the sheet before finishing step 2 (or
  // before typed step-1 details are saved) would leave that either
  // unreferenced in the local list or lose typed effort silently.
  const [closeConfirmOpen, setCloseConfirmOpen] = useState(false);
  const closeResolverRef = useRef<((ok: boolean) => void) | null>(null);
  const hasUnsavedWork = step === 'upload'
    ? true
    : Boolean(form.title.trim() || form.description.trim() || form.scheduledAt);

  const confirmClose = (): Promise<boolean> => {
    if (!hasUnsavedWork) return Promise.resolve(true);
    return new Promise<boolean>(resolve => {
      closeResolverRef.current = resolve;
      setCloseConfirmOpen(true);
    });
  };

  const guardedClose = async () => {
    if (await confirmClose()) onClose();
  };

  const f = (k: keyof CompletedClassForm, v: string | null) =>
    setForm(p => ({ ...p, [k]: v }));

  // Reset when modal opens/closes
  React.useEffect(() => {
    if (!open) {
      setTimeout(() => {
        setStep('details');
        setForm(makeDefaultCompletedForm());
        setSaving(false);
        setError('');
        setCreatedSession(null);
        setFiles([]);
        setUploading(false);
        setUploadDone(false);
      }, 200);
    }
  }, [open]);

  // Step 1: create the session
  const handleCreateSession = async () => {
    if (!form.title.trim() || !form.scheduledAt || !form.durationMinutes) {
      setError('Title, date/time and duration are required'); return;
    }
    // Validate that the date is in the past (Dhaka local → check against now)
    const scheduledMs = new Date(dhakaLocalToISO(form.scheduledAt)).getTime();
    if (scheduledMs >= Date.now()) {
      setError('For a completed class the date must be in the past'); return;
    }
    setSaving(true); setError('');
    try {
      const payload = {
        title:           form.title.trim(),
        description:     form.description.trim() || null,
        subject:         form.subject,
        product:         form.product,
        batch:           form.batch,
        scheduledAt:     dhakaLocalToISO(form.scheduledAt),
        durationMinutes: Number(form.durationMinutes),
        meetLink:        null,
        status:          'completed',
      };
      const res = await fetch('/api/lms/admin/classes', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });
      if (!res.ok) {
        const e = await res.json() as { error?: string };
        throw new Error(e.error ?? 'Failed to create session');
      }
      const created = await res.json() as ClassSession;
      if (form.batch) setLastUsedBatch(form.batch as BatchKey);
      setCreatedSession(created);
      setStep('upload');
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Failed');
    } finally {
      setSaving(false);
    }
  };

  // File picker — title derived per file via the same naming engine as
  // MaterialsClient's UploadPdfTab / TodayClient's UploadSheet, inheriting
  // course/subject from the just-created session the same way those
  // references inherit from a linked class. Only fills the title at
  // creation time (it starts blank for every file), so a file's own title
  // is never auto-overwritten once the admin edits it — same effect as the
  // references' !touched guard.
  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const picked = Array.from(e.target.files ?? []).filter(f => f.type === 'application/pdf');
    if (picked.length === 0) return;
    const inheritedCourse  = createdSession ? COURSES.find(c => c.key === createdSession.product)?.key : undefined;
    const inheritedSubject = createdSession ? SUBJECT_TAXONOMY.find(s => s.key === createdSession.subject)?.key : undefined;
    setFiles(prev => [
      ...prev,
      ...picked.map(file => {
        const suggestion = suggestMaterialFields(file.name);
        const subjectForTitle = inheritedSubject ?? suggestion.subject;
        const title = subjectForTitle
          ? formatMaterialName({
              course: inheritedCourse ?? suggestion.course ?? COURSES[0].key,
              subject: subjectForTitle,
              docType: suggestion.docType ?? DOC_TYPES[0].key,
              number: suggestion.number,
              topic: suggestion.topic,
            })
          : file.name.replace(/\.pdf$/i, '').replace(/[_-]/g, ' ');
        return { file, title, suggestion, progress: 0, done: false };
      }),
    ]);
    // Reset input so the same file can be added again if needed
    e.target.value = '';
  };

  const removeFile = (idx: number) =>
    setFiles(prev => prev.filter((_, i) => i !== idx));

  const setFileTitle = (idx: number, title: string) =>
    setFiles(prev => prev.map((f, i) => i === idx ? { ...f, title } : f));

  // Step 2: upload all PDFs and create material rows
  const handleUpload = async () => {
    if (!createdSession) return;
    if (files.length === 0) {
      // No PDFs — just finish
      onSaved(createdSession);
      onClose();
      return;
    }
    setUploading(true); setError('');
    try {
      for (let i = 0; i < files.length; i++) {
        const pf = files[i];
        if (pf.done) continue;

        // Presign + upload
        const { key } = await uploadToR2({
          file: pf.file,
          endpoint: '/api/lms/admin/materials/upload',
          onProgress: (pct) => {
            setFiles(prev => prev.map((f, idx) =>
              idx === i ? { ...f, progress: pct } : f,
            ));
          },
        });

        // Create material metadata row
        const matRes = await fetch('/api/lms/admin/materials', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            title:          pf.title.trim() || pf.file.name,
            type:           'pdf',
            blobUrl:        key,
            fileName:       pf.file.name,
            fileSize:       pf.file.size,
            subject:        createdSession.subject,
            product:        createdSession.product,
            batch:          createdSession.batch ?? null,
            classSessionId: createdSession.id,
            docType:        pf.suggestion?.docType ?? DOC_TYPES[0].key,
            number:         pf.suggestion?.number ?? null,
            topic:          pf.suggestion?.topic ?? null,
          }),
        });
        if (!matRes.ok) {
          const e = await matRes.json() as { error?: string };
          throw new Error(`Material save failed: ${e.error ?? 'unknown'}`);
        }

        setFiles(prev => prev.map((f, idx) =>
          idx === i ? { ...f, progress: 100, done: true } : f,
        ));
      }

      // Auto-append the PDF cover heading to the class title (e.g.
      // "English Class 1" → "English Class 1 – Foundation Grammar Skills")
      try {
        const heading = await extractPdfHeading(files[0].file);
        if (heading) {
          const titled = titleCase(heading);
          if (!createdSession.title.toLowerCase().includes(titled.toLowerCase())) {
            const newTitle = `${createdSession.title} – ${titled}`;
            const patchRes = await fetch(`/api/lms/admin/classes/${createdSession.id}`, {
              method: 'PATCH',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify({ title: newTitle }),
            });
            if (patchRes.ok) {
              const updated = await patchRes.json() as ClassSession;
              setCreatedSession(updated);
            }
          }
        }
      } catch {
        // Non-fatal — heading extraction/title update is a nice-to-have
      }

      setUploadDone(true);
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Upload failed');
      // Mark failed files
      setFiles(prev => prev.map(f => f.done ? f : { ...f, progress: -1 }));
    } finally {
      setUploading(false);
    }
  };

  const handleFinish = () => {
    if (createdSession) onSaved(createdSession);
    onClose();
  };

  // Max date for the datetime-local input (now in Dhaka time)
  const dhakaMaxNow = (() => {
    const DHAKA_OFFSET_MS = 6 * 60 * 60 * 1000;
    const dhakaMs = Date.now() + DHAKA_OFFSET_MS;
    const d = new Date(dhakaMs);
    const pad = (n: number) => String(n).padStart(2, '0');
    return `${d.getUTCFullYear()}-${pad(d.getUTCMonth() + 1)}-${pad(d.getUTCDate())}T${pad(d.getUTCHours())}:${pad(d.getUTCMinutes())}`;
  })();

  return (
    <>
    <Modal
      open={open}
      onClose={onClose}
      confirmClose={confirmClose}
      title={step === 'details' ? 'Log Completed Class' : 'Attach Lecture Sheets'}
      width={560}
    >
      {step === 'details' ? (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
          {/* Step indicator */}
          <div style={{
            display: 'flex', alignItems: 'center', gap: 8,
            padding: '8px 12px', borderRadius: R_MD,
            background: OK_BG, border: `1px solid ${OK}33`,
          }}>
            <CheckCircle size={14} style={{ color: OK, flexShrink: 0 }} aria-hidden />
            <span style={{ fontSize: T_SM, color: OK, fontWeight: 500 }}>
              Step 1 of 2 — Class details. You can attach PDFs in the next step.
            </span>
          </div>

          <div>
            <FieldLabel>Title *</FieldLabel>
            <FieldInput
              value={form.title}
              onChange={e => f('title', e.target.value)}
              placeholder="e.g. English Class – Week 4"
            />
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
            <CourseSelect value={form.product} onChange={v => f('product', v)} />
            <SubjectField value={form.subject} onChange={v => f('subject', v)} />
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: '2fr 1fr', gap: 12 }}>
            <div>
              <FieldLabel>Date & Time (Dhaka) — must be past *</FieldLabel>
              <FieldInput
                type="datetime-local"
                value={form.scheduledAt}
                onChange={e => f('scheduledAt', e.target.value)}
                max={dhakaMaxNow}
              />
            </div>
            <div>
              <FieldLabel>Duration (min) *</FieldLabel>
              <FieldInput
                type="number"
                min="15"
                value={form.durationMinutes}
                onChange={e => f('durationMinutes', e.target.value)}
              />
            </div>
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
            <BatchSelect value={form.batch as BatchKey | null} onChange={v => f('batch', v)} />
          </div>

          <div>
            <FieldLabel>Description (optional)</FieldLabel>
            <FieldTextarea
              value={form.description}
              onChange={e => f('description', e.target.value)}
              placeholder="Topics covered, notes…"
              rows={3}
            />
          </div>

          {error && <p style={{ fontSize: T_SM, color: RED, margin: 0 }}>{error}</p>}

          <FormActions>
            <GhostBtn onClick={() => void guardedClose()} small>Cancel</GhostBtn>
            <PrimaryBtn onClick={handleCreateSession} loading={saving} small>
              Next: Attach PDFs
            </PrimaryBtn>
          </FormActions>
        </div>
      ) : (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
          {/* Step indicator */}
          <div style={{
            display: 'flex', alignItems: 'center', gap: 8,
            padding: '8px 12px', borderRadius: R_MD,
            background: OK_BG, border: `1px solid ${OK}33`,
          }}>
            <CheckCircle size={14} style={{ color: OK, flexShrink: 0 }} aria-hidden />
            <span style={{ fontSize: T_SM, color: OK, fontWeight: 500 }}>
              Step 2 of 2 — Class saved. Attach lecture-sheet PDFs (optional).
            </span>
          </div>

          {/* Session summary */}
          {createdSession && (
            <div style={{
              padding: '12px 16px', borderRadius: R_MD,
              background: BG, border: `1px solid ${BORDER}`,
              display: 'flex', alignItems: 'center', gap: 8,
            }}>
              <BookMarked size={14} style={{ color: MUTED, flexShrink: 0 }} aria-hidden />
              <div style={{ minWidth: 0 }}>
                <p style={{ margin: 0, fontSize: T_BASE, fontWeight: 600, color: SLATE, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                  {createdSession.title}
                </p>
                <p style={{ margin: '2px 0 0', fontSize: T_XS, color: MUTED }}>
                  {fmtDhaka(createdSession.scheduledAt)} · {createdSession.durationMinutes} min · completed
                </p>
              </div>
            </div>
          )}

          {/* File drop zone */}
          {!uploadDone && (
            <>
              <div>
                <button
                  type="button"
                  className="lms-cc-bordered lms-cc-focus"
                  onClick={() => fileInputRef.current?.click()}
                  disabled={uploading}
                  style={{
                    width: '100%', padding: '20px', borderRadius: R_LG,
                    border: `2px dashed ${BORDER}`, background: BG,
                    cursor: uploading ? 'not-allowed' : 'pointer',
                    display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 8,
                    opacity: uploading ? 0.6 : 1,
                  }}
                >
                  <Upload size={22} style={{ color: MUTED }} aria-hidden />
                  <span style={{ fontSize: T_BASE, color: INK_SOFT, fontWeight: 500 }}>
                    Click to select PDF files
                  </span>
                  <span style={{ fontSize: T_XS, color: MUTED }}>
                    PDF only · multiple files allowed
                  </span>
                </button>
                <input
                  ref={fileInputRef}
                  type="file"
                  accept="application/pdf"
                  multiple
                  style={{ display: 'none' }}
                  onChange={handleFileChange}
                />
              </div>

              {/* File list */}
              {files.length > 0 && (
                <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                  {files.map((pf, idx) => (
                    <div
                      key={idx}
                      style={{
                        padding: '12px 12px', borderRadius: R_MD,
                        border: `1px solid ${pf.progress === -1 ? `${RED}4D` : BORDER}`,
                        background: pf.progress === -1 ? `${RED}0A` : SURFACE,
                        display: 'flex', flexDirection: 'column', gap: 8,
                      }}
                    >
                      <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                        <FileText size={13} style={{ color: MUTED, flexShrink: 0 }} aria-hidden />
                        <input
                          value={pf.title}
                          onChange={e => setFileTitle(idx, e.target.value)}
                          disabled={uploading || pf.done}
                          placeholder="Material title"
                          className="lms-cc-focus"
                          style={{
                            flex: 1, border: 'none', outline: 'none',
                            fontSize: T_SM, fontWeight: 500, color: SLATE,
                            background: 'transparent',
                          }}
                        />
                        {!uploading && !pf.done && (
                          <button
                            type="button"
                            className="lms-cc-icon lms-cc-focus"
                            onClick={() => removeFile(idx)}
                            style={{
                              background: 'none', border: 'none', cursor: 'pointer',
                              borderRadius: R_SM,
                              color: MUTED, padding: 2, display: 'flex', alignItems: 'center',
                            }}
                            aria-label="Remove file"
                          >
                            <XIcon size={13} aria-hidden />
                          </button>
                        )}
                        {pf.done && (
                          <CheckCircle size={13} style={{ color: OK, flexShrink: 0 }} aria-hidden />
                        )}
                      </div>
                      <p style={{ margin: 0, fontSize: T_XS, color: MUTED }}>
                        {pf.file.name} · {(pf.file.size / 1024).toFixed(0)} KB
                      </p>
                      {pf.progress > 0 && !pf.done && pf.progress !== -1 && (
                        <div style={{ height: 3, background: BORDER, borderRadius: 2 }}>
                          <div style={{
                            height: '100%', borderRadius: 2,
                            background: RED,
                            width: '100%',
                            transform: `scaleX(${pf.progress / 100})`,
                            transformOrigin: 'left',
                            transition: 'transform 0.1s',
                          }} />
                        </div>
                      )}
                      {pf.progress === -1 && (
                        <p style={{ margin: 0, fontSize: T_XS, color: RED }}>Upload failed</p>
                      )}
                    </div>
                  ))}
                </div>
              )}
            </>
          )}

          {uploadDone && (
            <div style={{
              display: 'flex', alignItems: 'center', gap: 10,
              padding: '16px 16px', borderRadius: R_MD,
              background: OK_BG, border: `1px solid ${OK}33`,
            }}>
              <CheckCircle size={18} style={{ color: OK, flexShrink: 0 }} aria-hidden />
              <div>
                <p style={{ margin: 0, fontSize: T_BASE, fontWeight: 600, color: OK }}>
                  {files.length} PDF{files.length !== 1 ? 's' : ''} uploaded successfully
                </p>
                <p style={{ margin: '2px 0 0', fontSize: T_XS, color: OK }}>
                  Lecture sheets are now attached to this class.
                </p>
              </div>
            </div>
          )}

          {error && <p style={{ fontSize: T_SM, color: RED, margin: 0 }}>{error}</p>}

          <FormActions>
            {!uploadDone ? (
              <>
                <GhostBtn onClick={handleFinish} small disabled={uploading}>
                  Skip — finish without PDFs
                </GhostBtn>
                {files.length > 0 && (
                  <PrimaryBtn onClick={handleUpload} loading={uploading} small>
                    <Upload size={12} aria-hidden />
                    Upload {files.length} PDF{files.length !== 1 ? 's' : ''}
                  </PrimaryBtn>
                )}
              </>
            ) : (
              <PrimaryBtn onClick={handleFinish} small>
                Done
              </PrimaryBtn>
            )}
          </FormActions>
        </div>
      )}
    </Modal>
    <ConfirmDialog
      open={closeConfirmOpen}
      title={step === 'upload' ? 'Close without finishing?' : 'Discard this class log?'}
      message={step === 'upload'
        ? 'The class was already logged. Closing now may leave lecture sheets unattached — you can attach them later from Materials.'
        : 'The title, date, and other details you entered will be lost.'}
      confirmLabel="Close anyway"
      destructive
      loading={false}
      onConfirm={() => { closeResolverRef.current?.(true); closeResolverRef.current = null; setCloseConfirmOpen(false); }}
      onCancel={() => { closeResolverRef.current?.(false); closeResolverRef.current = null; setCloseConfirmOpen(false); }}
    />
    </>
  );
}

