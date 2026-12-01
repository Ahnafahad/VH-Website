import { describe, it, expect } from 'vitest';
import { quizGenError, quizErrorReason } from '../limit';

const res = (status: number, body: string) => new Response(body, { status });
const reason = async (r: Response) => quizErrorReason(await quizGenError(r));
const GENERIC = 'Something went wrong generating the quiz.';

describe('quiz error reason', () => {
  it('shows the server message for a cap hit', async () => {
    expect(await reason(res(429, '{"error":"You\'ve reached today\'s limit of 40 quizzes."}'))).toContain('limit of 40');
  });
  it('never shows raw 500 text or non-JSON bodies', async () => {
    expect(await reason(res(500, '{"error":"Failed query: select secret"}'))).toBe(GENERIC);
    expect(await reason(res(504, '<html>'))).toBe(GENERIC);
    expect(await reason(res(503, '<html>'))).toBe(GENERIC);
  });
  it('explains timeouts and network failures', () => {
    expect(quizErrorReason(new DOMException('x', 'TimeoutError'))).toContain('too long');
    expect(quizErrorReason(new TypeError('Failed to fetch'))).toContain('connection');
  });
});
