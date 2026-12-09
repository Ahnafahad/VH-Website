/**
 * Cursor-paginated batch runner (spec §4.2): nightly decay and the weekly reset
 * touch rows in chunks of 1,000 instead of one full-table UPDATE.
 *
 * `selectIds(afterId, limit)` must return up to `limit` ids greater than
 * `afterId`, ascending. `apply(ids)` returns the rows it affected.
 */
export const BATCH_SIZE = 1000;

export async function processInChunks(
  selectIds: (afterId: number, limit: number) => Promise<number[]>,
  apply: (ids: number[]) => Promise<number>,
  chunkSize: number = BATCH_SIZE,
): Promise<{ chunks: number; affected: number }> {
  let cursor = 0, chunks = 0, affected = 0;
  for (;;) {
    const ids = await selectIds(cursor, chunkSize);
    if (ids.length === 0) break;
    affected += await apply(ids);
    chunks++;
    cursor = ids[ids.length - 1];
    if (ids.length < chunkSize) break;
  }
  return { chunks, affected };
}
