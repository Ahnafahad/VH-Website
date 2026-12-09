/**
 * Master switch for the multi-exam engine (spec §3.1).
 *
 * The live DB does not have the multi-exam tables/columns until
 * `drizzle-kit push` is run, so every new read path checks this flag and
 * also degrades safely (empty result) if a table is missing.
 */
export function multiExamEnabled(): boolean {
  const v = process.env.LEXICORE_MULTI_EXAM;
  return v === '1' || v === 'true';
}

/** True for "no such table/column" style errors from a not-yet-pushed schema. */
export function isMissingSchemaError(err: unknown): boolean {
  const msg = err instanceof Error ? err.message : String(err);
  return /no such (table|column)|has no column named/i.test(msg);
}
