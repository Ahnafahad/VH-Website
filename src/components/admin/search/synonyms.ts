// Search keywords per nav href (English + common Bangla-English romanizations), plus quick actions.
// Pure data: keyed by href without query string.

import type { NavGroup } from '../admin-nav';
import type { Candidate } from './fuzzy';

export const SYNONYMS: Record<string, readonly string[]> = {
  '/admin':                    ['overview', 'home', 'dashboard', 'summary'],
  '/admin/super':              ['command center', 'super', 'dashboard', 'home', 'control'],
  '/admin/super/staff':        ['staff', 'teachers', 'instructor', 'admin', 'team', 'shikkhok', 'roles'],
  '/admin/super/students':     ['student', 'learner', 'suspend', 'reset', 'control', 'chhatro'],
  '/admin/super/tests':        ['grading', 'regrade', 'tests', 'exam', 'marks', 'override'],
  '/admin/super/switches':     ['feature', 'flag', 'toggle', 'switch', 'maintenance', 'kill'],
  '/admin/super/broadcast':    ['comms', 'broadcast', 'email', 'blast', 'message', 'notice', 'push', 'sms'],
  '/admin/super/finance':      ['finance', 'money', 'payment', 'fees', 'revenue', 'taka', 'tk', 'bkash', 'income'],
  '/admin/super/lexicore':     ['lexicore', 'vocab', 'words', 'analytics', 'usage'],
  '/admin/super/ops':          ['operations', 'ops', 'jobs', 'cron', 'health'],
  '/admin/super/integrity':    ['integrity', 'data', 'check', 'orphans', 'consistency', 'repair'],
  '/admin/super/sql':          ['sql', 'query', 'database', 'db', 'console'],
  '/admin/super/audit':        ['audit', 'log', 'history', 'who did', 'changes'],
  '/admin/super/security':     ['security', 'sessions', 'login', 'password', 'sign out', 'lock'],
  '/admin/super/permissions':  ['permissions', 'access', 'hide', 'instructor', 'visibility', 'roles'],
  '/admin/super/approvals':    ['approvals', 'danger', 'delete', 'approve', 'pending', 'risky'],

  '/admin/today':              ['attendance', 'roll call', 'register', 'present', 'absent', 'live', 'hajira', 'hazira', 'aj', 'class today', 'now'],
  '/admin/classes':            ['class', 'session', 'lecture', 'schedule', 'timetable', 'routine', 'create class', 'calendar'],
  '/admin/bookings':           ['booking', '1-on-1', 'one on one', 'session', 'appointment', 'slot', 'request', 'meeting'],
  '/admin/materials':          ['pdf', 'notes', 'sheet', 'lecture sheet', 'upload', 'file', 'slides', 'handout', 'document', 'study'],
  '/admin/homework':           ['hw', 'assignment', 'task', 'submission', 'submit', 'due', 'bari er kaj', 'barir kaj', 'homework check'],
  '/admin/tests':              ['marks', 'grades', 'results', 'scores', 'exam', 'quiz', 'number', 'result', 'paper'],
  '/admin/mocks':              ['mock', 'full test', 'omr', 'mock exam', 'model test', 'leaderboard'],
  '/admin/essays':             ['essay', 'writing', 'marking', 'review', 'feedback', 'grade essay', 'rochona'],
  '/admin/printdesk':          ['print', 'printing', 'printer', 'copies', 'batch print', 'papers'],
  '/admin/announcements-feed': ['feed', 'notice', 'message', 'broadcast', 'post', 'news', 'timeline', 'updates'],
  '/admin/words':              ['word bank', 'vocab', 'vocabulary', 'dictionary', 'words', 'shobdo'],

  '/admin/students':           ['student', 'learner', 'profile', 'progress', 'chhatro', 'chatro', 'performance', 'report'],
  '/admin/users':              ['users', 'accounts', 'email', 'roles', 'people', 'members'],
  '/admin/registrations':      ['enroll', 'enrol', 'enrolment', 'admission', 'batch', 'register', 'signup', 'new student', 'bhorti', 'application'],
  '/admin/lexicore-claims':    ['lexicore', 'claims', 'claim', 'access request', 'vocab access'],
  '/admin/leaderboard':        ['leaderboard', 'rank', 'ranking', 'top', 'points', 'winners'],
  '/admin/avatars':            ['avatar', 'character', 'picture', 'profile pic', 'icon'],

  '/admin/analytics':          ['statistics', 'stats', 'analytics', 'charts', 'numbers', 'report', 'games', 'insights'],
  '/admin/practice':           ['practice', 'diagnosis', 'diagnostic', 'marathon', 'sprint', 'redline', 'drill', 'weak'],

  '/admin/operational':        ['operational', 'ops', 'daily', 'checklist', 'tasks', 'overview'],
  '/admin/announcements':      ['announcement', 'notice', 'message', 'broadcast', 'notify', 'alert', 'ghoshona'],
  '/admin/errors':             ['bug', 'crash', 'log', 'error', 'problem', 'failed', 'exception', 'issue'],
  '/admin/settings/google':    ['config', 'preferences', 'settings', 'google', 'calendar sync', 'meet', 'integration', 'setup'],
};

export interface ActionDef { label: string; href: string; keywords: readonly string[] }

export const ACTIONS: readonly ActionDef[] = [
  { label: 'Take attendance',  href: '/admin/today',         keywords: ['attendance', 'hajira', 'roll call', 'mark present', 'absent'] },
  { label: 'Post homework',    href: '/admin/homework',      keywords: ['homework', 'hw', 'assign', 'assignment', 'new task', 'create homework'] },
  { label: 'Upload material',  href: '/admin/materials',     keywords: ['upload', 'pdf', 'add material', 'sheet', 'notes', 'file', 'slides'] },
  { label: 'Create class',     href: '/admin/classes',       keywords: ['new class', 'schedule', 'add class', 'session', 'lecture'] },
  { label: 'New announcement', href: '/admin/announcements', keywords: ['announce', 'notice', 'broadcast', 'message', 'post', 'notify'] },
];

export type EntryKind = 'page' | 'action';

export interface PageEntry extends Candidate {
  kind: EntryKind;
  href: string;
  label: string;
  keywords: readonly string[];
}

const hrefKey = (h: string) => h.split('?')[0];

/** Page + action entries for the nav the role can see (actions only if their target page is visible). */
export function buildPageEntries(groups: readonly NavGroup[]): PageEntry[] {
  const items = groups.flatMap(g => g.items);
  const visible = new Set(items.map(i => hrefKey(i.href)));
  const pages: PageEntry[] = items.map(i => ({
    kind: 'page', href: i.href, label: i.label,
    keywords: [...(SYNONYMS[hrefKey(i.href)] ?? []), ...(i.also ?? []).map(a => a.replace('/admin/', ''))],
  }));
  const actions: PageEntry[] = ACTIONS.filter(a => visible.has(a.href)).map(a => ({ kind: 'action', ...a }));
  return [...pages, ...actions];
}
