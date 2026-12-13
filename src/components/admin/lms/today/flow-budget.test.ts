/**
 * Flow tests with a click budget for the three daily staff tasks
 * (design-lab/lms/audit/happy-path.md A-a, A-b, A-c).
 *
 * Why component-level: a real browser flow needs a NextAuth login and a Turso
 * database, neither of which exists in CI or the cloud session (the dev-login
 * route is development-only and the DB is remote). So these tests render the real
 * Today-cockpit sections to static markup and COUNT the controls a user has to
 * activate to finish each task. They cannot simulate clicks (no DOM environment is
 * installed), so the click count is derived from what the markup requires:
 *   - the nav step comes from the real nav config,
 *   - the accordion step comes from the real `defaultOpenSection`,
 *   - the in-section steps come from the rendered controls.
 * If a PR adds a required button, a confirm step, a second field, or hides the
 * action, the count rises and the test fails with the budget message below.
 *
 * Budgets are <= the 0.2 baseline in happy-path.md. To raise one on purpose, edit
 * BUDGET in this file in the same PR and say why.
 */
import { describe, it, expect } from 'vitest';
import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { navForRole } from '../../admin-nav';
import { defaultOpenSection, type SectionId } from '@/lib/lms/today-cockpit';
import AttendanceSection from './AttendanceSection';
import HomeworkSection from './HomeworkSection';
import MaterialsSection from './MaterialsSection';

/** Baseline (0.2 audit) and budget, in clicks. `fields` = required typed fields. */
const BUDGET = {
  attendanceAllPresent: { baseline: 2, clicks: 2 },
  postHomework:         { baseline: 3, clicks: 3, requiredFields: 3 },
  uploadMaterialBefore: { baseline: 4, clicks: 4 },
  uploadMaterialDuring: { baseline: 5, clicks: 5 },
} as const;

const over = (name: string, actual: number, budget: number) =>
  `UX budget exceeded for ${name}: ${actual} > ${budget}. If the extra step is intentional, raise BUDGET in flow-budget.test.ts and justify it in the PR; otherwise remove the step.`;

// ─── Cost helpers ────────────────────────────────────────────────────────────

/** Clicks to reach Today from anywhere in /admin: 1, unless it is tucked behind "More". */
function navClicks(): number {
  for (const role of ['admin', 'instructor'] as const) {
    const item = navForRole(role).flatMap(g => g.items).find(i => i.href === '/admin/today');
    if (!item) throw new Error(`Today missing from ${role} nav`);
    if (item.tier === 'tucked') return 3; // group may be folded + "More" + link
  }
  return 1;
}

/** One extra click when the section is not the one the cockpit opens by itself. */
const accordionClicks = (section: SectionId, phase: 'before' | 'live' | 'after') =>
  defaultOpenSection(phase) === section ? 0 : 1;

const html = (el: React.ReactElement) => renderToStaticMarkup(el);
const count = (markup: string, re: RegExp) => (markup.match(re) ?? []).length;
/** Enabled `<button>` tags whose text contains `label`. */
function enabledButtons(markup: string, label: string) {
  return (markup.match(/<button\b[^>]*>[\s\S]*?<\/button>/g) ?? [])
    .filter(b => b.includes(label) && !/\bdisabled(=|\s|>)/.test(b.split('>')[0]));
}

// ─── Fixtures ────────────────────────────────────────────────────────────────

const students = [1, 2, 3].map(userId => ({
  userId, name: `Student ${userId}`, email: `s${userId}@example.com`, state: 'unmarked' as const,
  present: false, mode: 'offline' as const, source: null, totalAbsences: 0, absencesLast7Days: 0,
  onlineCount: 0, onlineCapped: false,
}));

const roster = {
  students, marks: {}, rowSave: {}, loadError: '', loading: false,
  counts: { present: 0, online: 0, absent: 0, none: 3, here: 0, total: 3 },
  absentees: [], unsaved: 0, failed: 0,
  tap: () => {}, markAllPresent: async () => {}, retry: () => {}, retryAll: () => {}, reload: () => {},
};

const session = { id: 7, title: 'RC 6', subject: 'english', product: 'iba', batch: 'B1' };
const noop = () => {};

// ─── A-a take attendance ─────────────────────────────────────────────────────

describe('flow budget: take attendance (everyone present)', () => {
  const markup = html(React.createElement(AttendanceSection, {
    session: { ...session, batch: 'B1' },
    roster: roster as unknown as Parameters<typeof AttendanceSection>[0]['roster'],
    notify: noop,
  }));

  it('is one click inside the section: a single enabled "Mark all present"', () => {
    expect(enabledButtons(markup, 'Mark all present')).toHaveLength(1);
  });

  it('has no Save button (rows autosave), so there is no extra save click', () => {
    expect(enabledButtons(markup, 'Save')).toHaveLength(0);
    expect(markup).toContain('saved automatically');
  });

  it('every student is one tap to cycle (exceptions cost 1 tap each, not 2 controls)', () => {
    expect(count(markup, /class="tdy-stu"/g)).toBe(students.length);
  });

  it(`stays within ${BUDGET.attendanceAllPresent.clicks} clicks (nav + Mark all present) while the class is live`, () => {
    const clicks = navClicks() + accordionClicks('attendance', 'live') + enabledButtons(markup, 'Mark all present').length;
    expect(clicks, over('attendance', clicks, BUDGET.attendanceAllPresent.clicks)).toBeLessThanOrEqual(BUDGET.attendanceAllPresent.clicks);
  });
});

// ─── A-b post homework ───────────────────────────────────────────────────────

describe('flow budget: post homework', () => {
  const markup = html(React.createElement(HomeworkSection, {
    session, homework: [], batches: [{ id: 1, name: 'B1', product: 'iba' }], onPosted: noop, notify: noop,
  }));

  it('needs exactly the 3 required fields (title, instructions, due) and one prefilled select', () => {
    expect(count(markup, /<input\b/g)).toBe(2);      // title, due
    expect(count(markup, /<textarea\b/g)).toBe(1);   // instructions
    expect(count(markup, /<select\b/g)).toBe(1);     // batch, prefilled from the class
    expect(count(markup, /<input\b|<textarea\b/g)).toBeLessThanOrEqual(BUDGET.postHomework.requiredFields);
  });

  it('has one submit button', () => {
    expect(enabledButtons(markup, 'Post homework')).toHaveLength(1);
  });

  it(`stays within ${BUDGET.postHomework.clicks} clicks (nav + open Homework + Post) after the class`, () => {
    const clicks = navClicks() + accordionClicks('homework', 'after') + enabledButtons(markup, 'Post homework').length;
    expect(clicks, over('post homework', clicks, BUDGET.postHomework.clicks)).toBeLessThanOrEqual(BUDGET.postHomework.clicks);
  });
});

// ─── A-c upload material ─────────────────────────────────────────────────────

describe('flow budget: upload a material', () => {
  const markup = html(React.createElement(MaterialsSection, {
    sessionId: 7, materials: [], adminName: 'Ahnaf', onAdded: noop, onRemoved: noop, notify: noop,
  }));

  it('needs only the file: title is optional and "Added by" is prefilled', () => {
    expect(count(markup, /type="file"/g)).toBe(1);
    expect(markup).toContain('value="Ahnaf"');
    expect(markup).toContain('Filled from the file name');
  });

  it('has one add button (disabled until a file or link exists)', () => {
    const buttons = (markup.match(/<button\b[^>]*>[\s\S]*?<\/button>/g) ?? []).filter(b => b.includes('Add to this class'));
    expect(buttons).toHaveLength(1);
  });

  it('stays within budget: nav + (open Materials) + OS file pick + Add', () => {
    const osPick = 1;
    const add = 1;
    const before = navClicks() + accordionClicks('materials', 'before') + osPick + add;
    const during = navClicks() + accordionClicks('materials', 'live') + osPick + add;
    expect(before, over('upload material (before class)', before, BUDGET.uploadMaterialBefore.clicks)).toBeLessThanOrEqual(BUDGET.uploadMaterialBefore.clicks);
    expect(during, over('upload material (during class)', during, BUDGET.uploadMaterialDuring.clicks)).toBeLessThanOrEqual(BUDGET.uploadMaterialDuring.clicks);
  });
});
