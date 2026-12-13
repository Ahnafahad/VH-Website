'use client';

import React, { useState } from 'react';
import Link from 'next/link';

import { Plus, Edit2, Trash2, Calendar, ChevronRight, CheckCircle } from 'lucide-react';
import { SubjectBadge, StatusBadge, Toast, ConfirmDialog, PrimaryBtn, GhostBtn, IconBtn, EmptyState, fmtDhaka, SPIN_CSS, SLATE, BORDER, MUTED, SURFACE, SURFACE_ALT, R_SM, R_LG, R_PILL, INK_SOFT, T_XS, T_SM, T_BASE, titleCase } from '../lms-shared';

import { formatInstructorNames } from '@/lib/lms/instructor-name';

import { useAdminProduct } from '@/components/admin/AdminProductContext';
import { MonthGroup, StatusMarks, MarksLegend, Toolbar, ToolbarSpacer, SearchBox, SortMenu, FilterChip, KIT_CSS, groupByMonth, initialOpenMonths, currentMonthKey, classMarks } from '../kit';
import type { ClassSession, TeachingUser } from './types';
import { STATUSES, INTERACTIVE_CSS } from './types';
import { SessionModal } from './SessionModal';
import { CompletedClassModal } from './CompletedClassModal';

function InstructorBadge({ name }: { name: string }) {
  return (
    <span style={{
      display: 'inline-flex', alignItems: 'center', padding: '2px 8px', borderRadius: R_PILL,
      fontSize: T_XS, fontWeight: 600, letterSpacing: '0.01em', lineHeight: 1.6,
      background: SURFACE_ALT, color: INK_SOFT, border: `1px solid ${BORDER}`,
    }}>
      {name}
    </span>
  );
}
// ─── Sessions tab (ledger: months fold, this month open, four margin marks) ───

export function SessionsTab({ sessions, teachingUsers }: { sessions: ClassSession[]; teachingUsers: TeachingUser[] }) {
  const { product }     = useAdminProduct();
  const instructorNames = formatInstructorNames(teachingUsers);
  const [modalOpen,         setModalOpen]         = useState(false);
  const [completedOpen,     setCompletedOpen]     = useState(false);
  const [editing,           setEditing]           = useState<ClassSession | null>(null);
  const [deleteId,          setDeleteId]          = useState<number | null>(null);
  const [deleting,          setDeleting]          = useState(false);
  const [toast,             setToast]             = useState<string | null>(null);
  const [statusFilter,      setStatusFilter]      = useState('all');
  const [subjectFilter,     setSubjectFilter]     = useState('all');
  const [query,             setQuery]             = useState('');
  const [openOverride,      setOpenOverride]      = useState<Record<string, boolean>>({});
  const [localSessions,     setLocalSessions]     = useState(sessions);

  const showToast = (m: string) => { setToast(m); setTimeout(() => setToast(null), 3000); };

  const inProduct = localSessions.filter(s => s.product === product);
  const subjectsPresent = Array.from(new Set(inProduct.map(s => s.subject))).sort();
  const q = query.trim().toLowerCase();

  const filtered = inProduct.filter(s => {
    if (statusFilter  !== 'all' && s.status  !== statusFilter)  return false;
    if (subjectFilter !== 'all' && s.subject !== subjectFilter) return false;
    if (q && !`${s.title} ${s.topic ?? ''}`.toLowerCase().includes(q)) return false;
    return true;
  });

  const months = groupByMonth(filtered, s => s.scheduledAt);
  const defaultOpen = initialOpenMonths(months.map(m => m.key));
  const isOpen = (key: string) => openOverride[key] ?? (q ? true : defaultOpen.has(key));
  const thisMonth = currentMonthKey();

  const handleSaved = (saved: ClassSession) => {
    setLocalSessions(prev => {
      const idx = prev.findIndex(s => s.id === saved.id);
      // A saved row from POST/PATCH carries no counts: keep the ones we have.
      return idx >= 0 ? prev.map(s => s.id === saved.id ? { ...s, ...saved } : s) : [saved, ...prev];
    });
    showToast(editing ? 'Session updated' : 'Session created');
    setEditing(null);
  };

  const handleDelete = async () => {
    if (!deleteId) return;
    setDeleting(true);
    try {
      const res = await fetch(`/api/lms/admin/classes/${deleteId}`, { method: 'DELETE' });
      if (!res.ok) throw new Error('Failed');
      const data = await res.json() as { deleted: boolean; cancelled: boolean };
      if (data.cancelled) {
        setLocalSessions(prev => prev.map(s => s.id === deleteId ? { ...s, status: 'cancelled' } : s));
        showToast('Session cancelled (has records)');
      } else {
        setLocalSessions(prev => prev.filter(s => s.id !== deleteId));
        showToast('Session deleted');
      }
    } catch {
      showToast('Delete failed');
    } finally {
      setDeleting(false);
      setDeleteId(null);
    }
  };

  return (
    <>
      <style>{SPIN_CSS + INTERACTIVE_CSS + KIT_CSS}</style>
      <div style={{ background: SURFACE, border: `1px solid ${BORDER}`, borderRadius: R_LG, overflow: 'hidden' }}>
        <Toolbar>
          <div role="group" aria-label="Subject" style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
            <FilterChip pressed={subjectFilter === 'all'} onClick={() => setSubjectFilter('all')}>All</FilterChip>
            {subjectsPresent.map(s => (
              <FilterChip key={s} pressed={subjectFilter === s} onClick={() => setSubjectFilter(s)}>
                {s === 'tbd' ? 'Not set' : titleCase(s.replace(/_/g, ' '))}
              </FilterChip>
            ))}
          </div>
          <SortMenu
            label="Status"
            value={statusFilter}
            onChange={setStatusFilter}
            options={[{ value: 'all', label: 'All' }, ...STATUSES.map(s => ({ value: s, label: s.charAt(0).toUpperCase() + s.slice(1) }))]}
          />
          <ToolbarSpacer />
          <SearchBox value={query} onChange={setQuery} placeholder="Search classes" label="Search classes" />
          <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', marginInlineStart: 'auto' }}>
            <GhostBtn onClick={() => setCompletedOpen(true)} small>
              <CheckCircle size={13} aria-hidden />
              Log completed class
            </GhostBtn>
            <PrimaryBtn onClick={() => { setEditing(null); setModalOpen(true); }} small>
              <Plus size={13} aria-hidden />
              Schedule class
            </PrimaryBtn>
          </div>
        </Toolbar>
        <MarksLegend />

        {months.length === 0 ? (
          <div style={{ padding: 16 }}>
            <EmptyState icon={Calendar} message="No sessions match the selected filters." />
          </div>
        ) : months.map(m => {
          const marked = m.items.map(s => classMarks(s));
          const complete = marked.filter(k => k.complete).length;
          return (
            <MonthGroup
              key={m.key}
              label={m.label}
              open={isOpen(m.key)}
              onToggle={() => setOpenOverride(o => ({ ...o, [m.key]: !isOpen(m.key) }))}
              thisMonth={m.key === thisMonth}
              strip={marked.map(k => (k.complete ? 'done' : 'todo'))}
              summary={`${m.items.length} ${m.items.length === 1 ? 'class' : 'classes'} · ${complete} complete`}
            >
              {m.items.map((s, i) => (
                <div
                  key={s.id}
                  className="kit-row"
                  style={{
                    display: 'flex', alignItems: 'center', gap: 12, padding: '8px 14px', minHeight: 52,
                    borderTop: i === 0 ? 0 : `1px solid ${BORDER}`,
                    opacity: s.status === 'cancelled' ? 0.55 : 1,
                  }}
                >
                  <span style={{ width: 54, flexShrink: 0, fontSize: T_SM, color: MUTED, fontFamily: 'var(--font-mono), ui-monospace, monospace' }}>
                    {fmtDhaka(s.scheduledAt, { day: '2-digit', month: 'short' })}
                  </span>
                  <div style={{ flex: 1, minWidth: 0 }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
                      <Link
                        href={`/admin/classes/${s.id}`}
                        className="lms-cc-text lms-cc-focus"
                        style={{ fontSize: T_BASE, fontWeight: 600, color: SLATE, textDecoration: 'none' }}
                      >
                        {s.title}
                      </Link>
                      <SubjectBadge subject={s.subject} />
                      {(s.status === 'live' || s.status === 'cancelled' || s.status === 'draft') && <StatusBadge status={s.status} />}
                      {s.instructorId != null && <InstructorBadge name={instructorNames.get(s.instructorId) ?? 'Unknown'} />}
                    </div>
                    <div style={{ fontSize: T_XS, color: MUTED, marginTop: 2 }}>
                      {fmtDhaka(s.scheduledAt, { hour: 'numeric', minute: '2-digit' })} · {s.durationMinutes} min
                      {s.displayClassNumber != null ? ` · Class ${s.displayClassNumber}` : ''}
                      {s.batch ? ` · Batch ${s.batch}` : ''}
                      {` · ${s.attendanceCount ?? 0} attended`}
                    </div>
                  </div>
                  <StatusMarks marks={classMarks(s)} />
                  <div style={{ display: 'flex', gap: 6, flexShrink: 0, alignItems: 'center' }}>
                    <Link
                      href={`/admin/classes/${s.id}`}
                      title="View detail"
                      className="lms-cc-icon lms-cc-focus"
                      style={{
                        display: 'inline-flex', alignItems: 'center', justifyContent: 'center',
                        width: 40, height: 40, borderRadius: R_SM, border: `1px solid ${BORDER}`,
                        background: SURFACE, color: MUTED, flexShrink: 0, textDecoration: 'none',
                      }}
                      aria-label={`View detail for ${s.title}`}
                      tabIndex={-1}
                    >
                      <ChevronRight size={14} aria-hidden />
                    </Link>
                    <IconBtn icon={Edit2} label={`Edit ${s.title}`} onClick={() => { setEditing(s); setModalOpen(true); }} />
                    <IconBtn icon={Trash2} label={`Delete ${s.title}`} danger onClick={() => setDeleteId(s.id)} />
                  </div>
                </div>
              ))}
            </MonthGroup>
          );
        })}
      </div>

      <SessionModal
        open={modalOpen}
        editing={editing}
        onClose={() => { setModalOpen(false); setEditing(null); }}
        onSaved={handleSaved}
        teachingUsers={teachingUsers}
      />
      <CompletedClassModal
        open={completedOpen}
        onClose={() => setCompletedOpen(false)}
        onSaved={(saved) => {
          setLocalSessions(prev => [saved, ...prev]);
          showToast('Completed class logged');
        }}
      />
      <ConfirmDialog
        open={!!deleteId} title="Delete this session?"
        message="If the session has attendance or recording records it will be cancelled instead."
        confirmLabel="Delete / Cancel" destructive
        loading={deleting}
        onConfirm={handleDelete}
        onCancel={() => setDeleteId(null)}
      />
      <Toast message={toast} />
    </>
  );
}

