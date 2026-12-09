/**
 * GET /api/vocab/exams/:examId/bundle[?version=X]
 * Gzipped JSON snapshot of an exam's published words for offline study (spec §5.1), flag LEXICORE_OFFLINE.
 * Offline is a paid-plan feature (isUnlimited). With a current `version` the server answers {upToDate:true}
 * instead of re-sending the bundle.
 */
import { NextRequest, NextResponse } from 'next/server';
import { gzipSync } from 'node:zlib';
import { ApiException, createErrorResponse } from '@/lib/api-utils';
import { requireExamUser } from '@/lib/vocab/exams/auth';
import { getExamById } from '@/lib/vocab/exams/service';
import { isUnlimited } from '@/lib/vocab/plan';
import { rateLimit } from '@/lib/rate-limit';
import { offlineEnabled } from '@/lib/vocab/offline/core';
import { buildBundle } from '@/lib/vocab/offline/service';

export async function GET(req: NextRequest, ctx: { params: Promise<{ examId: string }> }) {
  try {
    if (!offlineEnabled()) throw new ApiException('Offline mode is not enabled', 404, 'FEATURE_OFF');
    const { userId } = await requireExamUser();
    const examId = Number((await ctx.params).examId);
    if (!Number.isInteger(examId) || examId <= 0) throw new ApiException('Bad exam id', 400);
    if (!(await getExamById(examId))) throw new ApiException('Exam not found', 404);
    if (!(await isUnlimited(userId, examId))) throw new ApiException('Offline study needs the paid plan', 402, 'UPGRADE_REQUIRED');

    // Building + gzipping a full exam bundle is expensive: cap per user.
    if (!(await rateLimit(`${userId}:vocab_bundle`, 6, 60_000))) throw new ApiException('Too many downloads. Try again shortly.', 429);
    const bundle = await buildBundle(examId);
    if (req.nextUrl.searchParams.get('version') === bundle.version) {
      return NextResponse.json({ upToDate: true, version: bundle.version });
    }
    return new NextResponse(new Uint8Array(gzipSync(JSON.stringify(bundle))), {
      headers: {
        'Content-Type': 'application/json', 'Content-Encoding': 'gzip',
        'Cache-Control': 'private, no-store', ETag: `"${bundle.version}"`,
      },
    });
  } catch (e) {
    return createErrorResponse(e);
  }
}
