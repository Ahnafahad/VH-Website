/**
 * Server-side product telemetry (spec §7) into the existing analytics_events table.
 * Fire-and-forget: never throws, never blocks the request path on failure.
 *
 * Events: quiz_source, ai_tokens_used, offline_sync_latency_ms, exam_pass_checkout_started, exam_pass_converted.
 */
import { db, analyticsEvents } from '@/lib/db';

export type TelemetryEvent =
  | 'quiz_source' | 'ai_tokens_used' | 'offline_sync_latency_ms'
  | 'exam_pass_checkout_started' | 'exam_pass_converted';

export function buildEventRow(name: TelemetryEvent, props: Record<string, unknown>, userId: number | null) {
  return {
    sessionId: 'server', anonId: userId ? `u:${userId}` : 'server', userId,
    type: 'custom' as const, module: 'vocab' as const, name, props: JSON.stringify(props),
  };
}

export async function trackServerEvent(name: TelemetryEvent, props: Record<string, unknown>, userId: number | null = null): Promise<void> {
  try {
    await db.insert(analyticsEvents).values(buildEventRow(name, props, userId));
  } catch (e) {
    console.warn('[telemetry] dropped', name, e instanceof Error ? e.message : e);
  }
}
