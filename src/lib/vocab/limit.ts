// Client helper for the free-plan 402 (code LEXICORE_LIMIT) the gated vocab routes return.

export type LimitKind = 'cards' | 'quizzes';

/** Thrown by fetch wrappers (e.g. quiz prefetch) so callers can tell "limit hit" from a real failure. */
export class LimitError extends Error {
  constructor(public kind: LimitKind) { super('LEXICORE_LIMIT'); }
}

/** The limit kind if `res` is a LexiCore daily-limit 402, else null. Safe to call before reading the body. */
export async function limitKindOf(res: Response, fallback: LimitKind = 'cards'): Promise<LimitKind | null> {
  if (res.status !== 402) return null;
  const body = await res.clone().json().catch(() => null) as { code?: string; kind?: string } | null;
  if (body?.code !== 'LEXICORE_LIMIT') return null;
  return body.kind === 'quizzes' || body.kind === 'cards' ? body.kind : fallback;
}

/** A quiz-generation failure whose message is safe to show the student. */
export class QuizGenError extends Error {}

/** Error for a failed generate response. 500s can carry raw DB text, so only 4xx messages and the 503 are shown. */
export async function quizGenError(res: Response): Promise<Error> {
  const body = await res.json().catch(() => null) as { error?: unknown } | null;
  const shown = (res.status >= 400 && res.status < 500) || res.status === 503;
  return shown && typeof body?.error === 'string' && body.error
    ? new QuizGenError(body.error)
    : new Error('generation failed: ' + res.status);
}

/** What the quiz error screen says for a thrown generation error. */
export function quizErrorReason(err: unknown): string {
  if (err instanceof QuizGenError) return err.message;
  const name = (err as { name?: string } | null)?.name;
  if (name === 'TimeoutError' || name === 'AbortError') return 'The quiz took too long to generate. Please try again.';
  if (err instanceof TypeError) return "Couldn't reach the server. Check your connection and try again.";
  return 'Something went wrong generating the quiz.';
}
