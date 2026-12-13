/**
 * Failure and retry states for the three daily staff tasks (A5).
 * Static-render and fetch-stub tests only: no DOM environment is installed, so
 * click-through of the retry buttons is not covered here (see design-lab/lms/review/A5.md).
 */
import { describe, it, expect, afterEach, vi } from 'vitest';
import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { apiJson, ApiError, OFFLINE_MESSAGE } from './cockpit-ui';
import AttendanceSection from './AttendanceSection';

afterEach(() => { vi.unstubAllGlobals(); });

describe('apiJson failures', () => {
  it('turns a rejected fetch into a readable offline error that keeps the input', async () => {
    vi.stubGlobal('fetch', vi.fn().mockRejectedValue(new TypeError('Failed to fetch')));
    const err = (await apiJson('/api/x', { method: 'POST', json: { a: 1 } }).catch((e: unknown) => e)) as ApiError;
    expect(err).toBeInstanceOf(ApiError);
    expect(err.code).toBe('NETWORK');
    expect(err.message).toBe(OFFLINE_MESSAGE);
    expect(err.message).not.toMatch(/failed to fetch/i);
  });

  it('keeps the server message and code on a 4xx', async () => {
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue({ ok: false, status: 409, json: async () => ({ error: 'Already marked', code: 'DUP' }) }));
    const err = (await apiJson('/api/x').catch((e: unknown) => e)) as ApiError;
    expect(err.message).toBe('Already marked');
    expect(err.status).toBe(409);
  });

  it('falls back to a status message when the error body is not JSON', async () => {
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue({ ok: false, status: 502, json: async () => { throw new Error('html'); } }));
    const err = (await apiJson('/api/x').catch((e: unknown) => e)) as ApiError;
    expect(err.message).toBe('Request failed (502)');
  });
});

describe('attendance save failure is visible', () => {
  const base = {
    students: [{ userId: 1, name: 'Student 1', email: 'a@b.c', state: 'unmarked', present: false, mode: 'offline', source: null, totalAbsences: 0, absencesLast7Days: 0, onlineCount: 0, onlineCapped: false }],
    marks: { 1: 'present' }, loadError: '', loading: false,
    counts: { present: 1, online: 0, absent: 0, none: 0, here: 1, total: 1 },
    absentees: [], tap: () => {}, markAllPresent: async () => {}, retry: () => {}, retryAll: () => {}, reload: () => {},
  };
  const render = (r: object) => renderToStaticMarkup(React.createElement(AttendanceSection, {
    session: { id: 1, title: 'RC', subject: 'english', product: 'iba', batch: null },
    roster: { ...base, ...r } as unknown as Parameters<typeof AttendanceSection>[0]['roster'],
    notify: () => {},
  }));

  it('a failed row never reads as "saved automatically" or "saving"', () => {
    const m = render({ rowSave: { 1: 'error' }, unsaved: 1, failed: 1 });
    expect(m).not.toContain('saved automatically');
    expect(m).not.toContain('saving 1');
    expect(m).toContain('role="alert"');
    expect(m).toContain('1 student was not saved');
    expect(m).toContain('Retry all');
    expect(m).toContain('Retry saving Student 1');
  });

  it('shows "saving" only for rows still in flight', () => {
    const m = render({ rowSave: { 1: 'saving' }, unsaved: 1, failed: 0 });
    expect(m).toContain('saving 1');
    expect(m).not.toContain('Retry all');
  });

  it('says "saved automatically" when nothing is pending or failed', () => {
    const m = render({ rowSave: {}, unsaved: 0, failed: 0 });
    expect(m).toContain('saved automatically');
    expect(m).not.toContain('Retry all');
  });

  it('the roster load failure has a Retry', () => {
    const m = render({ students: null, loadError: 'Failed to load roster', loading: false });
    expect(m).toContain('Failed to load roster');
    expect(m).toContain('Retry');
  });
});
