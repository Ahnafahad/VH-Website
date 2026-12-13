// Pure matching engine for the admin jump palette (no React). Typo-tolerant, synonym-aware.

export interface Candidate {
  label:     string;
  keywords?: readonly string[];
  sub?:      string;
}

/** Lowercase, strip diacritics + punctuation, collapse spaces. */
export function normalize(s: string): string {
  return s
    .normalize('NFD').replace(/[̀-ͯ]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9\s]+/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

const tokens = (s: string): string[] => { const n = normalize(s); return n ? n.split(' ') : []; };

/** Optimal-string-alignment (Damerau-Levenshtein) distance, bailing out above `max`. */
export function editDistance(a: string, b: string, max: number): number {
  if (Math.abs(a.length - b.length) > max) return max + 1;
  const prev2: number[] = [];
  let prev: number[] = Array.from({ length: b.length + 1 }, (_, j) => j);
  for (let i = 1; i <= a.length; i++) {
    const cur: number[] = [i];
    let rowMin = i;
    for (let j = 1; j <= b.length; j++) {
      const cost = a[i - 1] === b[j - 1] ? 0 : 1;
      let v = Math.min(prev[j] + 1, cur[j - 1] + 1, prev[j - 1] + cost);
      if (i > 1 && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1]) v = Math.min(v, (prev2[j - 2] ?? 0) + 1);
      cur[j] = v;
      if (v < rowMin) rowMin = v;
    }
    if (rowMin > max) return max + 1;
    prev2.length = 0; prev2.push(...prev);
    prev = cur;
  }
  return prev[b.length];
}

function isSubsequence(q: string, s: string): boolean {
  let i = 0;
  for (let j = 0; j < s.length && i < q.length; j++) if (s[j] === q[i]) i++;
  return i === q.length;
}

/** Edits allowed for a token of this length (relaxed = "did you mean" mode). */
function maxEdits(len: number, relaxed: boolean): number {
  if (len < 4) return relaxed && len === 3 ? 1 : 0;
  const base = len >= 7 ? 2 : 1;
  return relaxed ? base + 1 : base;
}

/** Best score of one query token against a list of candidate tokens, or 0. */
function tokenScore(q: string, words: readonly string[], relaxed: boolean): number {
  let best = 0;
  const initials = words.map(w => w[0]).join('');
  for (const w of words) {
    if (w === q) return 100;
    if (w.startsWith(q)) best = Math.max(best, 80);
    else if (w.includes(q)) best = Math.max(best, 60);
  }
  if (best >= 60) return best;
  if (q.length >= 2 && words.length > 1 && isSubsequence(q, initials) && q[0] === initials[0]) best = Math.max(best, 45);
  if (q.length >= 3) for (const w of words) if (w[0] === q[0] && isSubsequence(q, w)) best = Math.max(best, 45);
  const allowed = maxEdits(q.length, relaxed);
  if (allowed > 0 && best < 35) {
    for (const w of words) {
      const d = editDistance(q, w.length > q.length + allowed ? w.slice(0, q.length + allowed) : w, allowed);
      // also compare against a same-length prefix so "atend" can still reach "attendance"
      if (d <= allowed) best = Math.max(best, 35 - 5 * d);
    }
  }
  return best;
}

const KEYWORD_WEIGHT = 0.85;
const SUB_WEIGHT     = 0.5;

/** Score a query against a candidate; null = no match. Higher is better. */
export function score(query: string, c: Candidate, opts: { relaxed?: boolean } = {}): number | null {
  const relaxed = !!opts.relaxed;
  const qs = tokens(query);
  if (qs.length === 0) return null;
  const label = tokens(c.label);
  const kw    = (c.keywords ?? []).flatMap(tokens);
  const sub   = c.sub ? tokens(c.sub) : [];
  let total = 0, hits = 0;
  for (const q of qs) {
    const s = Math.max(
      tokenScore(q, label, relaxed),
      tokenScore(q, kw, relaxed) * KEYWORD_WEIGHT,
      tokenScore(q, sub, relaxed) * SUB_WEIGHT,
    );
    if (s > 0) hits++;
    else if (!relaxed) return null;
    total += s;
  }
  if (hits === 0) return null;
  // shorter labels win ties
  return total / qs.length - Math.min(c.label.length, 60) * 0.05;
}

export interface Ranked<T> { item: T; score: number }

/** Rank items best-first; drops non-matches. */
export function rank<T>(query: string, items: readonly T[], get: (t: T) => Candidate, opts: { relaxed?: boolean } = {}): Ranked<T>[] {
  const out: Ranked<T>[] = [];
  for (const item of items) {
    const s = score(query, get(item), opts);
    if (s !== null) out.push({ item, score: s });
  }
  return out.sort((a, b) => b.score - a.score);
}

/** Character indices of `label` to highlight for `query` (best effort, case-insensitive). */
export function highlightIndices(query: string, label: string): Set<number> {
  const hit = new Set<number>();
  const low = label.toLowerCase();
  for (const q of tokens(query)) {
    const at = low.indexOf(q);
    if (at >= 0) { for (let i = 0; i < q.length; i++) hit.add(at + i); continue; }
    // initials: first letter of successive words
    const starts: number[] = [];
    for (let i = 0; i < low.length; i++) if (/[a-z0-9]/.test(low[i]) && (i === 0 || !/[a-z0-9]/.test(low[i - 1]))) starts.push(i);
    const picked: number[] = [];
    let si = 0;
    for (const ch of q) { while (si < starts.length && low[starts[si]] !== ch) si++; if (si < starts.length) picked.push(starts[si++]); }
    if (picked.length === q.length) { picked.forEach(i => hit.add(i)); continue; }
    // typo: highlight the word closest to the token
    const re = /[a-z0-9]+/g; let m: RegExpExecArray | null; let bestD = 99, bs = -1, bl = 0;
    while ((m = re.exec(low))) {
      const d = editDistance(q, m[0], 3);
      if (d < bestD) { bestD = d; bs = m.index; bl = m[0].length; }
    }
    if (bs >= 0 && bestD <= 3) for (let i = 0; i < Math.min(bl, q.length + 1); i++) hit.add(bs + i);
  }
  return hit;
}
