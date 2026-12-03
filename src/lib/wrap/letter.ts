/**
 * The closing letter of the central (IBA) wrap: short, informal, a little
 * emotional, written by DeepSeek from the student's strongest cards. Saved per
 * student + edition in wrap_letters so it's generated once and stays the same.
 *
 * Guardrails: every number in the letter must appear in the facts, length and
 * banned-phrase checks, else retry; after 3 misses (or no key / API down) a
 * template letter is used instead. The LexiCore wrap does NOT use this — it has
 * its own templated letter (src/lib/vocab/wrap.ts).
 */

import { and, eq } from 'drizzle-orm';
import { db, wrapLetters } from '@/lib/db';
import type { WrapCard } from './types';

export const WRAP_EDITION = 'iba-2026';
const SIGN_OFF = 'With love,\nTeam BTH';

const BANNED = [/believe in yourself/i, /you('ve| have) got this/i, /sky'?s the limit/i, /make us proud/i, /\brank(ed|ing)? (first|1st)\b.*tomorrow/i, /#\w+/, /[\u{1F300}-\u{1FAFF}]/u];

export function factLines(cards: WrapCard[]): string[] {
  return [...cards].sort((a, b) => b.score - a.score).slice(0, 5)
    .map(c => `${c.eyebrow.replace(/\s+·.*$/, '')}: ${sentence(c)}.${c.detail ? ` ${c.detail}` : ''}`);
}

/** Every number written in the letter must be one we gave it. */
export function validLetter(text: string, facts: string[], firstName: string): boolean {
  const words = text.trim().split(/\s+/).length;
  if (words < 35 || words > 130) return false;
  if (!text.includes(firstName)) return false;
  if (BANNED.some(re => re.test(text))) return false;
  const allowed = new Set((facts.join(' ').match(/\d+(?:[.,]\d+)?/g) ?? []).map(n => n.replace(/,/g, '')));
  const used = (text.match(/\d+(?:[.,]\d+)?/g) ?? []).map(n => n.replace(/,/g, ''));
  return used.every(n => allowed.has(n));
}

/** A card as one sentence, without its final full stop. */
export function sentence(c: WrapCard): string {
  return (c.say ?? `${c.value} ${c.headline}`).replace(/\.$/, '');
}

export function templateLetter(firstName: string, cards: WrapCard[]): string {
  const top = [...cards].sort((a, b) => b.score - a.score).slice(0, 2).map(sentence);
  const proof = top.length ? `${top.join('. ')}.` : 'You kept showing up, again and again.';
  return `${firstName}, look at what you did this year. ${proof}\n\nThat doesn't disappear overnight. It's already in you, every bit of it.\n\nTomorrow you don't have to be perfect. Just walk in, breathe, and do your best. That's enough. It really is.\n\n${SIGN_OFF}`;
}

function prompt(firstName: string, archetype: string, facts: string[]): string {
  return `You are writing for Team BTH (VH Beyond the Horizons), a small coaching team in Bangladesh, to one of our IBA students on the night before their admission exam.

Write a SHORT personal note (55–90 words) to ${firstName}.
Tone: informal, warm, a little emotional — like a teacher who watched them work all year and is quietly proud. Talk to them, not about them. Short sentences. Plain words.

Use ONLY these facts. Pick the 2 that tell the best story. Never invent numbers, dates or events, and write numbers exactly as given:
${facts.map(f => `- ${f}`).join('\n')}
Their archetype: ${archetype}

Rules:
- Only strengths. Never mention anything they did little of, missed or got wrong.
- No exam pressure: no "must", no "make us proud", no predictions, no ranks or cut-offs for tomorrow.
- The heart of it: you've already done the work; tomorrow, just do your best — that's enough.
- No clichés ("believe in yourself", "you've got this", "sky's the limit"). No emojis, no hashtags, no quotes around the note.
- Do not sign it. Do not add a greeting line like "Dear". Start with their name.`;
}

async function callDeepSeek(text: string): Promise<string> {
  const apiKey = process.env.DEEPSEEK_API_KEY;
  if (!apiKey) throw new Error('DEEPSEEK_API_KEY not set');
  const res = await fetch('https://api.deepseek.com/v1/chat/completions', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${apiKey}` },
    body: JSON.stringify({
      model: 'deepseek-v4-flash',
      messages: [{ role: 'user', content: text }],
      temperature: 0.9,
      max_tokens: 260,
      thinking: { type: 'disabled' },
    }),
    signal: AbortSignal.timeout(20_000),
  });
  if (!res.ok) throw new Error(`DeepSeek ${res.status}`);
  const data = await res.json() as { choices?: { message?: { content?: string } }[] };
  const out = data?.choices?.[0]?.message?.content?.trim();
  if (!out) throw new Error('Empty response');
  return out.replace(/^["']|["']$/g, '').replace(/\n*(with love|love|warmly|best)[^\n]*\n*team bth\.?\s*$/i, '').trim();
}

export async function generateLetter(firstName: string, archetype: string, cards: WrapCard[]): Promise<{ letter: string; source: 'deepseek' | 'template' }> {
  const facts = factLines(cards);
  for (let i = 0; i < 3; i++) {
    try {
      const body = await callDeepSeek(prompt(firstName, archetype, facts));
      if (validLetter(body, facts, firstName)) return { letter: `${body}\n\n${SIGN_OFF}`, source: 'deepseek' };
    } catch (err) {
      console.error('[wrap] letter generation failed:', err instanceof Error ? err.message : err);
      break;
    }
  }
  return { letter: templateLetter(firstName, cards), source: 'template' };
}

/**
 * Cached letter for this student, generating (and saving) it on first view.
 * If the wrap_letters table hasn't been pushed yet, still returns a letter.
 */
export async function getOrCreateLetter(userId: number, firstName: string, archetype: string, cards: WrapCard[]): Promise<string> {
  try {
    const row = await db.select({ letter: wrapLetters.letter }).from(wrapLetters)
      .where(and(eq(wrapLetters.userId, userId), eq(wrapLetters.edition, WRAP_EDITION))).get();
    if (row) return row.letter;
  } catch (err) {
    console.error('[wrap] letter cache read failed (is wrap_letters pushed?):', err instanceof Error ? err.message : err);
  }
  const made = await generateLetter(firstName, archetype, cards);
  try {
    await db.insert(wrapLetters).values({ userId, edition: WRAP_EDITION, letter: made.letter, source: made.source })
      .onConflictDoNothing();
  } catch { /* table missing — serve uncached */ }
  return made.letter;
}
