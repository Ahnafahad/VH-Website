/** Accessibility regressions for the admin LMS shared primitives (A6). Static render only. */
import { describe, it, expect } from 'vitest';
import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { Toast, TabBar, BatchSelect, CourseSelect, PrimaryBtn } from './lms-shared';
import { MonthGroup } from './kit';
import { AccordionRow } from './today/cockpit-ui';

const html = (el: React.ReactElement) => renderToStaticMarkup(el);
const noop = () => {};
// Loosely typed createElement so children can be passed positionally (react/no-children-prop).
const h = React.createElement as unknown as (type: unknown, props: object, ...children: unknown[]) => React.ReactElement;

describe('form labels', () => {
  it.each([
    ['BatchSelect', () => React.createElement(BatchSelect, { value: null, onChange: noop })],
    ['CourseSelect', () => React.createElement(CourseSelect, { value: 'iba' as never, onChange: noop })],
  ])('%s binds its label to the select', (_n, make) => {
    const m = html(make());
    const forId = /<label[^>]*for="([^"]+)"/.exec(m)?.[1];
    expect(forId).toBeTruthy();
    expect(m).toContain(`id="${forId}"`);
  });
});

describe('Toast', () => {
  it('keeps a polite live region mounted even with no message', () => {
    const m = html(React.createElement(Toast, { message: null }));
    expect(m).toContain('role="status"');
    expect(m).toContain('aria-live="polite"');
  });
  it('names its dismiss button', () => {
    const m = html(React.createElement(Toast, { message: 'Saved', onDismiss: noop }));
    expect(m).toContain('aria-label="Dismiss"');
  });
});

describe('TabBar', () => {
  it('exposes which tab is current', () => {
    const m = html(React.createElement(TabBar, { tabs: [{ id: 'a', label: 'A' }, { id: 'b', label: 'B' }], active: 'a', onChange: noop }));
    expect(m).toMatch(/aria-pressed="true"[^>]*>A</);
    expect(m).toMatch(/aria-pressed="false"[^>]*>B</);
  });
});

describe('disclosures never point at a missing panel', () => {
  it('AccordionRow closed has no aria-controls, open does', () => {
    const closed = html(h(AccordionRow, { id: 'x', label: 'X', summary: '', open: false, onToggle: noop }, 'body'));
    const open = html(h(AccordionRow, { id: 'x', label: 'X', summary: '', open: true, onToggle: noop }, 'body'));
    expect(closed).not.toContain('aria-controls');
    expect(open).toContain('aria-controls="tdy-p-x"');
    expect(open).toContain('id="tdy-p-x"');
  });
  it('MonthGroup closed has no aria-controls', () => {
    const closed = html(h(MonthGroup, { label: 'Dec', open: false, onToggle: noop }, 'body'));
    expect(closed).not.toContain('aria-controls');
  });
});

describe('PrimaryBtn', () => {
  it('can carry a row-specific accessible name that starts with the visible text', () => {
    const m = html(h(PrimaryBtn, { ariaLabel: 'Review 3 submissions for RC 6' }, 'Review 3'));
    expect(m).toContain('aria-label="Review 3 submissions for RC 6"');
  });
});
