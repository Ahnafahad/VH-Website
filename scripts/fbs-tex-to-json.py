"""FBS Style-B booklet (.tex, fbsB.sty) -> import-test.mjs JSON + written-part essays JSON.

usage: python -I fbs_tex_to_json.py <Booklet.tex> <AnswerKey.json|letters> <slug> <title> <out_dir>
Writes <out_dir>/<slug>.json (MCQs) and <out_dir>/<slug>-written.json (essay-series entries).
"""
import json, re, sys


def group(s, i):
    """s[i] == '{' -> (content, index after closing brace)."""
    assert s[i] == '{', s[i:i + 30]
    depth, j = 0, i
    while True:
        ch = s[j]
        if ch == '\\':
            j += 2
            continue
        if ch == '{':
            depth += 1
        elif ch == '}':
            depth -= 1
            if depth == 0:
                return s[i + 1:j], j + 1
        j += 1


def args(s, i, n):
    out = []
    for _ in range(n):
        while s[i] in ' \t\r\n':
            i += 1
        a, i = group(s, i)
        out.append(a)
    return out, i


def sub_cmd(t, name, fn, n=1):
    """Replace \\name{a}..{n} using fn(*args), brace-aware."""
    pat = '\\' + name + '{'
    while True:
        k = t.find(pat)
        if k < 0:
            return t
        a, e = args(t, k + len(name) + 1, n)
        t = t[:k] + fn(*a) + t[e:]


def text(t):
    """LaTeX fragment -> website text (markdown bold, $..$ math kept)."""
    t = sub_cmd(t, 'jentry', lambda a, x, b, y: f'{a} Dr. {x}; {b} Cr. {y}', 4)
    for c in ('underline', 'target', 'textbf', 'und', 'uline'):
        t = sub_cmd(t, c, lambda x: f'**{x}**')
    for c in ('textit', 'emph', 'textsc', 'mbox'):
        t = sub_cmd(t, c, lambda x: x)
    t = t.replace('\\blank{}', '______').replace('\\blank', '______')
    # outside math only
    parts = re.split(r'(\$[^$]*\$)', t)
    for i in range(0, len(parts), 2):
        p = parts[i]
        p = p.replace("``", '\u201c').replace("''", '\u201d').replace('`', '\u2018').replace("'", '\u2019')
        p = p.replace('\\,', ' ').replace('\\ ', ' ').replace('~', ' ').replace('\\%', '%').replace('\\&', '&')
        p = p.replace('\\textminus', '\u2212').replace('---', '\u2014').replace('--', '\u2013')
        p = p.replace('\\enspace', ' ').replace('\\quad', ' ').replace('\\par', ' ').replace('\\_', '_')
        parts[i] = p
    t = ''.join(parts)
    return re.sub(r'\s+', ' ', t).strip()


def letters_from(key_arg):
    if key_arg.endswith('.json'):
        d = json.load(open(key_arg, encoding='utf8'))
        a = d['answers']
        return [a[str(i)] for i in range(1, len(a) + 1)]
    return list(key_arg.strip().upper())


def main():
    tex_path, key_arg, slug, title, out_dir = sys.argv[1:6]
    src = open(tex_path, encoding='utf8').read()
    src = re.sub(r'(?<!\\)%.*', '', src)
    body = src[src.index('\\begin{document}'):]
    mcq, written = body.split('\\writtenpart', 1)
    keys = letters_from(key_arg)

    sections, cur, n, gi, grp = [], None, 0, 0, None
    tok = re.compile(r'\\(fbssection|subhead|Qf)\{')
    i = 0
    while True:
        m = tok.search(mcq, i)
        if not m:
            break
        name = m.group(1)
        start = m.end() - 1
        if name == 'fbssection':
            (roman, subj, nq, marks, kind), i = args(mcq, start, 5)
            cur = {'order': len(sections) + 1, 'title': text(subj), 'marksPerCorrect': 1, 'penaltyPerWrong': 0.25,
                   'thresholdPercent': None, 'questions': [], 'groups': [], '_n': int(nq)}
            sections.append(cur)
            grp = None
        elif name == 'subhead':
            (h,), i = args(mcq, start, 1)
            gi += 1
            grp = f's{cur["order"]}-g{gi}'
            cur['groups'].append({'ref': grp, 'kind': 'instruction', 'title': text(h), 'content': text(h)})
            rng = re.findall(r'\d+', h)
            grp_end = int(rng[-1]) if rng else 10 ** 6  # "(Questions 8--9)" -> group stops after paper Q9
        else:
            (stem, a, b, c, d), i = args(mcq, start, 5)
            n += 1
            if grp and n > grp_end:
                grp = None
            cur['questions'].append({
                'number': len(cur['questions']) + 1, 'group': grp, 'stem': text(stem),
                'options': [{'key': k, 'text': text(v)} for k, v in zip('ABCD', (a, b, c, d))],
                'correctKey': keys[n - 1] if n <= len(keys) else None, 'imageUrl': None, 'explanation': None,
            })
    # website needs a stem: a bare question under a heading ("Choose the correct spelling (Questions 11 to 13):") takes the heading
    for s in sections:
        heads = {g['ref']: re.sub(r'\s*\(Questions?[^)]*\)\s*:?\s*$', '', g['title']).rstrip(':') + '.' for g in s['groups']}
        for q in s['questions']:
            if not q['stem'] and q['group']:
                q['stem'] = heads[q['group']]
    problems = []
    for s in sections:
        if len(s['questions']) != s.pop('_n'):
            problems.append(f'section {s["title"]}: {len(s["questions"])} questions parsed')
    if n != len(keys):
        problems.append(f'{n} questions but {len(keys)} keys')
    for s in sections:
        for q in s['questions']:
            for f in [q['stem']] + [o['text'] for o in q['options']]:
                if re.search(r'\\(?!frac|sqrt|left|right|tan|cos|sin|cot|operatorname|displaystyle|int|alpha|theta|pi|le|ge|circ|cdot|times|dfrac|tfrac|sec|log|ln|infty|pm|neq|in|sum|lim|to|ne|leq|geq)[A-Za-z]+', re.sub(r'\$[^$]*\$', '', f)):
                    problems.append(f'{s["title"]} Q{q["number"]}: leftover LaTeX: {f[:90]}')

    total_q = sum(len(s['questions']) for s in sections)
    comp = sum(len(s['questions']) for s in sections if 'English' in s['title'])
    elect = [len(s['questions']) for s in sections if 'English' not in s['title']]
    sat = comp + 2 * (elect[0] if elect else 0)
    test = {'slug': slug, 'title': title, 'bucket': 'du_fbs',
            'description': f'{title}. DU FBS (C Unit) mock. {total_q} MCQs: Sections on English compulsory, any two subjects; {sat} answered, {sat} marks, 45 minutes. Marking +1 / -0.25.',
            'sections': sections}
    json.dump(test, open(f'{out_dir}/{slug}.json', 'w', encoding='utf8'), ensure_ascii=False, indent=1)

    # Written part: one entry per answer-script page (essay k == MCQ section k).
    w = re.sub(r'(?<!\\)%.*', '', written)
    entries = []
    wq = re.compile(r'\\(wq|wsubj)\{')
    pos, blocks = 0, []
    while True:
        m = wq.search(w, pos)
        if not m:
            break
        if m.group(1) == 'wq':
            (num, head, mk), e = args(w, m.end() - 1, 3)
            blocks.append(('wq', num, head, mk, e))
        else:
            (lt, subj, mk), e = args(w, m.end() - 1, 3)
            blocks.append(('wsubj', lt, subj, mk, e))
        pos = e
    for idx, (kind, a1, head, mk, e) in enumerate(blocks):
        nxt = blocks[idx + 1][4] if idx + 1 < len(blocks) else len(w)
        seg = w[e:nxt]
        items = [text(x) for x in re.findall(r'\\item\s+(.*?)(?=\\item|\\end\{wsub\})', seg, re.S)]
        if kind == 'wq' and a1 == '3':
            continue  # the "answer any two subjects" header; its subjects follow as wsubj
        if kind == 'wq' and a1 == '1':
            prompt = 'Essay: ' + text(head) + '\n' + '\n'.join(f'({r}) {x}' for r, x in zip(['i', 'ii', 'iii', 'iv'], items))
            entries.append({'title': 'Essay', 'prompt': prompt, 'max': float(mk)})
        else:
            label = text(head) if kind == 'wq' else f'{text(head)} (answer only if you chose this subject)'
            short = text(head).split(':')[0].strip() if kind == 'wq' else text(head)
            entries.append({'title': short, 'prompt': label + '\n' + '\n'.join(f'{k + 1}. {x}' for k, x in enumerate(items)),
                            'max': float(mk), 'items': items})
    if len(entries) != len(sections):
        problems.append(f'{len(entries)} written parts vs {len(sections)} sections (essay k must equal section k)')
    for e in entries[1:]:
        if len(e.get('items', [])) != e['max']:
            problems.append(f'written part has {len(e.get("items", []))} items for {e["max"]} marks: {e["prompt"][:50]}')
    json.dump(entries, open(f'{out_dir}/{slug}-written.json', 'w', encoding='utf8'), ensure_ascii=False, indent=1)

    print(f'{slug}: {total_q} MCQs in {len(sections)} sections ' + ', '.join(f'{s["title"]}={len(s["questions"])}' for s in sections))
    print(f'written: ' + ', '.join(f'{e["prompt"].split(chr(10))[0][:30]}={e["max"]:g}' for e in entries))
    for p in problems:
        print('PROBLEM:', p)
    sys.exit(1 if problems else 0)


if __name__ == '__main__':
    main()
