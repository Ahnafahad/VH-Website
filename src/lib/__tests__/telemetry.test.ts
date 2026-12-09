import { describe, it, expect, vi } from 'vitest';

vi.mock('@/lib/db', () => ({ db: {}, analyticsEvents: {} }));

import { buildEventRow, trackServerEvent } from '../telemetry';

describe('telemetry', () => {
  it('builds a custom vocab event row with JSON props', () => {
    const r = buildEventRow('quiz_source', { source: 'bank' }, 7);
    expect(r).toMatchObject({ type: 'custom', module: 'vocab', name: 'quiz_source', userId: 7, anonId: 'u:7' });
    expect(JSON.parse(r.props)).toEqual({ source: 'bank' });
  });
  it('never throws when the insert fails', async () => {
    await expect(trackServerEvent('ai_tokens_used', {}, null)).resolves.toBeUndefined();
  });
});
