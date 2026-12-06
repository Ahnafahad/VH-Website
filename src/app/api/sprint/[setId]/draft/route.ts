/**
 * PUT /api/sprint/[setId]/draft
 * Saves a paused typed-answer attempt so the student can resume on any device.
 * The body is shape-checked and clamped; nothing in it is trusted for grading.
 */

import { safeApiHandler, ApiException } from '@/lib/api-utils';
import { requireSprintAccess } from '@/lib/sprint/route-helpers';
import { getActiveSet, saveDraft, MAX_TYPED_LENGTH } from '@/lib/sprint/service';
import type { SprintDraft } from '@/lib/sprint/types';

export async function PUT(
  req: Request,
  { params }: { params: Promise<{ setId: string }> },
) {
  return safeApiHandler(async () => {
    const user = await requireSprintAccess();
    const setId = Number((await params).setId);
    if (!Number.isInteger(setId)) throw new ApiException('Invalid set', 400);
    if (!(await getActiveSet(setId))) throw new ApiException('Set not found', 404, 'SET_NOT_FOUND');

    const body = await req.json();
    if (!body || typeof body.answers !== 'object' || body.answers === null) throw new ApiException('Invalid draft', 400);

    const answers: SprintDraft['answers'] = {};
    for (const [qid, a] of Object.entries(body.answers as Record<string, Record<string, unknown>>)) {
      if (!Number.isInteger(Number(qid)) || !a) continue;
      answers[qid] = {
        text: String(a.text ?? '').slice(0, MAX_TYPED_LENGTH),
        checked: a.checked === true,
        correct: typeof a.correct === 'boolean' ? a.correct : null,
        ms: Math.max(0, Number(a.ms) || 0),
      };
    }
    await saveDraft(setId, user.id, {
      index: Math.max(0, Math.floor(Number(body.index) || 0)),
      elapsedMs: Math.max(0, Number(body.elapsedMs) || 0),
      answers,
    });
    return { ok: true };
  });
}
