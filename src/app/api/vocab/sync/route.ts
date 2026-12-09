/**
 * POST /api/vocab/sync  { events: [{eventId(uuid), kind, wordId, rating, clientTimestamp(ms)}] }  (<= 200)
 * Idempotent replay of the offline outbox (spec §5.1), flag LEXICORE_OFFLINE. Each event id is claimed in
 * vocab_sync_events first, so re-sending a batch is a no-op. Returns a per-event result.
 * Only flashcard/review ratings replay; quiz answers and Last Word chains must be played online (points).
 */
import { NextRequest } from 'next/server';
import { safeApiHandler, ApiException } from '@/lib/api-utils';
import { requireExamUser } from '@/lib/vocab/exams/auth';
import { rateLimit } from '@/lib/rate-limit';
import { trackServerEvent } from '@/lib/telemetry';
import { offlineEnabled, syncBatchSchema } from '@/lib/vocab/offline/core';
import { applySyncBatch } from '@/lib/vocab/offline/service';

export async function POST(req: NextRequest) {
  return safeApiHandler(async () => {
    if (!offlineEnabled()) throw new ApiException('Offline mode is not enabled', 404, 'FEATURE_OFF');
    const { userId } = await requireExamUser();
    if (!(await rateLimit(`vocab_sync:${userId}`, 30, 60_000))) throw new ApiException('Too many sync requests', 429);
    const parsed = syncBatchSchema.safeParse(await req.json().catch(() => null));
    if (!parsed.success) throw new ApiException('Invalid sync batch', 400);
    const started = Date.now();
    const results = await applySyncBatch(userId, parsed.data.events);
    // Server-side processing time plus the oldest event's queue age (how long the client sat offline).
    const oldest = Math.min(...parsed.data.events.map((e) => e.clientTimestamp));
    void trackServerEvent('offline_sync_latency_ms', {
      processingMs: Date.now() - started, queueAgeMs: Date.now() - oldest, events: results.length,
      applied: results.filter((r) => r.result === 'applied').length,
    }, userId);
    return { results };
  });
}
