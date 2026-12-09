/**
 * The closing letter of the central (IBA) wrap. It opens with a data-pinned
 * "we know you…" line (letterOpener in build.ts), then a short informal body
 * written by DeepSeek from the student's strongest cards. It must fit on one
 * phone screen, so the body is capped hard. Saved per
 * student + edition in wrap_letters so it's generated once and stays the same.
 *
 * Guardrails: every number in the letter must appear in the facts, length and
 * banned-phrase checks, else retry; after 3 misses (or no key / API down) a
 * template letter is used instead. The LexiCore wrap does NOT use this — it has
 * its own templated letter (src/lib/vocab/wrap.ts).
 */

import { primaryModel } from '@/lib/ai/model-registry';
import { and, eq } from 'drizzle-orm';
import { db, wrapLetters } from '@/lib/db';
import type { WrapCard } from './types';

export const WRAP_EDITION = 'iba-2026-v2';
const SIGN_OFF = 'With love,\nTeam BTH';

const BANNED = [/\bwe know\b/i, /believe in yourself/i, /you('ve| have) got this/i, /sky'?s the limit/i, /make us proud/i, /\brank(ed|ing)? (first|1st)\b.*tomorrow/i, /#\w+/, /[\u{1F300}-\u{1FAFF}]/u];

export function factLines(cards: WrapCard[]): string[] {
  return [...cards].sort((a, b) => b.score - a.score).slice(0, 5)
    .map(c => `${c.eyebrow.replace(/\s+·.*$/, '')}: ${sentence(c)}.${c.detail ? ` ${c.detail}` : ''}`);
}

/** Every number written in the letter must be one we gave it. */
export function validLetter(text: string, facts: string[]): boolean {
  const words = text.trim().split(/\s+/).length;
  if (words < 20 || words > 55) return false;
  if (BANNED.some(re => re.test(text))) return false;
  const allowed = new Set((facts.join(' ').match(/\d+(?:[.,]\d+)?/g) ?? []).map(n => n.replace(/,/g, '')));
  const used = (text.match(/\d+(?:[.,]\d+)?/g) ?? []).map(n => n.replace(/,/g, ''));
  return used.every(n => allowed.has(n));
}

/** A card as one sentence, without its final full stop. */
export function sentence(c: WrapCard): string {
  return (c.say ?? `${c.value} ${c.headline}`).replace(/\.$/, '');
}

/** "Ahnaf, we know you…" — the opener's first word lowercased after the name. */
export function openerLine(firstName: string, opener: string): string {
  return `${firstName}, ${opener.charAt(0).toLowerCase()}${opener.slice(1)}`;
}

export function templateBody(cards: WrapCard[], opener = ''): string {
  // Strongest card whose numbers the opener hasn't already used.
  const nums = (t: string) => t.match(/\d+(?:[.,]\d+)?/g) ?? [];
  const taken = new Set(nums(opener));
  const top = [...cards].sort((a, b) => b.score - a.score).find(c => !nums(sentence(c)).some(n => taken.has(n)));
  const proof = top ? `${sentence(top)}. ` : '';
  return `${proof}All of that is already in you. Tomorrow you don't have to be perfect. Just walk in, breathe, and do your best. That's enough.`;
}

export function assembleLetter(firstName: string, opener: string, body: string): string {
  return `${openerLine(firstName, opener)}\n\n${body}\n\n${SIGN_OFF}`;
}

function prompt(firstName: string, archetype: string, opener: string, facts: string[]): string {
  return `You are writing for Team BTH (VH Beyond the Horizons), a small coaching team in Bangladesh, to one of our IBA students on the night before their admission exam.

The note already opens with this line, which you must NOT repeat or paraphrase:
"${openerLine(firstName, opener)}"
Write ONLY what comes right after it: ONE short paragraph of 30–45 words. It has to fit on a phone screen.
Tone: informal, warm, a little emotional — like a teacher who watched them work all year and is quietly proud. Talk to them, not about them. Short sentences. Plain words.

Use ONLY these facts. Pick the 1 or 2 that tell the best story (not the one already in the opening line). Never invent numbers, dates or events, and write numbers exactly as given:
${facts.map(f => `- ${f}`).join('\n')}
Their archetype: ${archetype}

Rules:
- Only strengths. Never mention anything they did little of, missed or got wrong.
- No exam pressure: no "must", no "make us proud", no predictions, no ranks or cut-offs for tomorrow.
- The heart of it: you've already done the work; tomorrow, just do your best — that's enough.
- No clichés ("believe in yourself", "you've got this", "sky's the limit"). No emojis, no hashtags, no quotes around the note.
- Don't say "we know" again — the opening line owns that phrase.
- Do not sign it. No greeting, and don't use their name again — the opening line already did.`;
}

async function callDeepSeek(text: string): Promise<string> {
  const apiKey = process.env.DEEPSEEK_API_KEY;
  if (!apiKey) throw new Error('DEEPSEEK_API_KEY not set');
  const res = await fetch('https://api.deepseek.com/v1/chat/completions', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${apiKey}` },
    body: JSON.stringify({
      model: primaryModel(),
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

export async function generateLetter(firstName: string, archetype: string, opener: string, cards: WrapCard[]): Promise<{ letter: string; source: 'deepseek' | 'template' }> {
  const facts = factLines(cards);
  for (let i = 0; i < 3; i++) {
    try {
      const body = (await callDeepSeek(prompt(firstName, archetype, opener, facts))).replace(/\s*\n+\s*/g, ' ');
      if (validLetter(body, facts)) return { letter: assembleLetter(firstName, opener, body), source: 'deepseek' };
    } catch (err) {
      console.error('[wrap] letter generation failed:', err instanceof Error ? err.message : err);
      break;
    }
  }
  return { letter: assembleLetter(firstName, opener, templateBody(cards, opener)), source: 'template' };
}

/**
 * Cached letter for this student, generating (and saving) it on first view.
 * If the wrap_letters table hasn't been pushed yet, still returns a letter.
 */
export async function getOrCreateLetter(userId: number, firstName: string, archetype: string, opener: string, cards: WrapCard[]): Promise<string> {
  try {
    const row = await db.select({ letter: wrapLetters.letter }).from(wrapLetters)
      .where(and(eq(wrapLetters.userId, userId), eq(wrapLetters.edition, WRAP_EDITION))).get();
    if (row) return row.letter;
  } catch (err) {
    console.error('[wrap] letter cache read failed (is wrap_letters pushed?):', err instanceof Error ? err.message : err);
  }
  const made = await generateLetter(firstName, archetype, opener, cards);
  try {
    await db.insert(wrapLetters).values({ userId, edition: WRAP_EDITION, letter: made.letter, source: made.source })
      .onConflictDoNothing();
  } catch { /* table missing — serve uncached */ }
  return made.letter;
}
