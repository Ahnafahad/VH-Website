/**
 * Class statistics for the instructor view of a mock solution sheet. Pure, no DB.
 * Question ids are the sheet's (L1, GE3, WBS4 ...). Carries student names: staff responses only.
 */

export type Sitter = {
  name: string;
  /** Section letters this attempt sat; null = the whole paper. */
  taken: Set<string> | null;
  /** qid → picked option. Skipped questions are absent. */
  answers: Map<string, string>;
};

export function mcqStats(questions: { id: string; key: string; section: string }[], sitters: Sitter[]) {
  return Object.fromEntries(questions.map(q => {
    const picked: Record<string, number> = {};
    const names = { wrong: [] as { name: string; picked: string }[], skipped: [] as string[] };
    let right = 0, n = 0;
    for (const s of sitters) {
      const a = s.answers.get(q.id);
      // An answer counts as sat even if the recorded section choice leaves it out.
      if (!a && s.taken && !s.taken.has(q.section)) continue;
      n++;
      if (!a) { names.skipped.push(s.name); continue; }
      picked[a] = (picked[a] ?? 0) + 1;
      if (a === q.key) right++;
      else names.wrong.push({ name: s.name, picked: a });
    }
    names.wrong.sort((x, y) => x.picked.localeCompare(y.picked) || x.name.localeCompare(y.name));
    names.skipped.sort((x, y) => x.localeCompare(y));
    const topWrong = Object.entries(picked).filter(([k]) => k !== q.key).sort((a, b) => b[1] - a[1])[0]?.[0] ?? null;
    return [q.id, { right, wrong: names.wrong.length, skipped: names.skipped.length, n, picked, topWrong, names }];
  }));
}

export type Script = {
  essayIndex: number;
  status: string;
  total: number | null;
  /** Per-question marks (0 | 0.5 | 1) of a short-answer part. */
  items: number[] | null;
  name: string;
};

/**
 * @param parts  the essay series' entries, in essayIndex order
 * @param sheet  the sheet's written questions, in sheet order
 * Part k's item j is the j-th question of the k-th short-answer section; if the counts differ, that
 * mapping cannot be trusted and no per-question statistics are produced.
 */
/**
 * Which sheet question ids each short-answer part's items are (essayIndex → ids, item order), using the
 * mapping described on writtenStats. A part whose counts don't match is left out.
 */
export function writtenItemIds(
  parts: { items?: string[] }[],
  sheet: { id: string; section: string; kind: string }[],
): Map<number, string[]> {
  const sections = new Map<string, string[]>();
  for (const q of sheet) {
    if (q.kind === 'essay') continue;
    sections.set(q.section, [...(sections.get(q.section) ?? []), q.id]);
  }
  const shortSections = [...sections.values()];
  const itemParts = parts.map((p, i) => ({ p, essayIndex: i + 1 })).filter(x => x.p.items);
  const out = new Map<number, string[]>();
  if (itemParts.length !== shortSections.length) return out;
  itemParts.forEach(({ p, essayIndex }, k) => {
    if (shortSections[k].length === p.items!.length) out.set(essayIndex, shortSections[k]);
  });
  return out;
}

export function writtenStats(
  parts: { max: number; prompt: string; items?: string[]; title?: string }[],
  sheet: { id: string; section: string; kind: string }[],
  scripts: Script[],
) {
  const essayParts = parts.map((p, i) => ({ p, essayIndex: i + 1 })).filter(x => !x.p.items);
  const essayIds = sheet.filter(q => q.kind === 'essay').map(q => q.id);

  const written: Record<string, { full: number; half: number; zero: number; n: number; names: { half: string[]; zero: string[] } }> = {};
  for (const [essayIndex, ids] of writtenItemIds(parts, sheet)) {
    const graded = scripts.filter(s => s.essayIndex === essayIndex && s.status === 'graded' && s.items?.length === ids.length);
    ids.forEach((id, j) => {
      const names = { half: [] as string[], zero: [] as string[] };
      let full = 0;
      for (const s of graded) {
        const m = s.items![j];
        if (m >= 1) full++;
        else (m > 0 ? names.half : names.zero).push(s.name);
      }
      names.half.sort((a, b) => a.localeCompare(b));
      names.zero.sort((a, b) => a.localeCompare(b));
      written[id] = { full, half: names.half.length, zero: names.zero.length, n: graded.length, names };
    });
  }

  const essays = essayParts.map(({ p, essayIndex }) => {
    const mine = scripts.filter(s => s.essayIndex === essayIndex && s.status !== 'rejected');
    const marks = mine.filter(s => s.status === 'graded' && s.total !== null).map(s => s.total!).sort((a, b) => a - b);
    return {
      part: essayIndex,
      title: p.title ?? `Essay ${essayIndex}`,
      prompt: p.prompt,
      max: p.max,
      // Only unambiguous when the series has a single essay part (FBS: WES1/WES2 are its two topics).
      ids: essayParts.length === 1 ? essayIds : [],
      submitted: mine.length,
      marked: marks.length,
      avg: marks.length ? Math.round((marks.reduce((a, b) => a + b, 0) / marks.length) * 10) / 10 : null,
      high: marks.at(-1) ?? null,
      low: marks[0] ?? null,
      marks,
    };
  });

  return { written, essays };
}
