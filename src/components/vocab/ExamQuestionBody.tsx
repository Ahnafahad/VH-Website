'use client';

/**
 * Renderer for the exam-specific question types (spec §3.3):
 * collocation_cloze, word_form, gre_text_completion, gre_sentence_equiv,
 * sat_words_in_context. Owns its own draft state and calls `onSubmit` with the
 * `answerPayload`; the server grades it and reveals the answer.
 */

import { useState } from 'react';
import { lxFs } from '@/lib/vocab/ui';
import type { ExamView, ExamAnswer } from '@/lib/vocab/exam-questions';

const SERIF = 'var(--font-lexi-word), Georgia, serif';
const SANS  = 'var(--font-lexi-ui), system-ui, sans-serif';

interface Props {
  view: ExamView;
  disabled: boolean;
  /** After reveal: which blanks were right (gre_text_completion). */
  blankResults?: boolean[];
  onSubmit: (answer: ExamAnswer) => void;
}

const chip = (selected: boolean, disabled: boolean): React.CSSProperties => ({
  width: '100%', textAlign: 'left', padding: '0.85rem 1rem', minHeight: 44,
  background: selected ? 'var(--color-lx-elevated)' : 'var(--color-lx-surface)',
  border: `1.5px solid ${selected ? 'var(--color-lx-accent-gold)' : 'var(--color-lx-border)'}`,
  borderRadius: 14, color: 'var(--color-lx-text-primary)',
  fontFamily: SERIF, fontSize: lxFs('1rem'), cursor: disabled ? 'default' : 'pointer',
});

const submitBtn = (enabled: boolean): React.CSSProperties => ({
  marginTop: '0.75rem', width: '100%', padding: '1rem', minHeight: 44,
  background: 'var(--color-lx-accent-red)', color: '#fff', border: 'none', borderRadius: 16,
  fontFamily: SANS, fontSize: lxFs('0.9375rem'), fontWeight: 600,
  opacity: enabled ? 1 : 0.45, cursor: enabled ? 'pointer' : 'not-allowed',
});

export default function ExamQuestionBody({ view, disabled, blankResults, onSubmit }: Props) {
  const [text, setText] = useState('');
  const [picked, setPicked] = useState<string | null>(null);
  const [blankPicks, setBlankPicks] = useState<string[]>([]);
  const [multi, setMulti] = useState<string[]>([]);

  const passage = (
    <div style={{ fontFamily: SERIF, fontSize: lxFs('1.05rem'), lineHeight: 1.7, color: 'var(--color-lx-text-primary)',
      background: 'var(--color-lx-surface)', border: '1px solid var(--color-lx-border)', borderRadius: 14, padding: '1rem 1.125rem' }}>
      {view.text}
      {view.root && (
        <p style={{ marginTop: 8, fontFamily: SANS, fontSize: lxFs('0.8rem'), color: 'var(--color-lx-text-muted)' }}>
          Root word: <strong style={{ color: 'var(--color-lx-accent-gold)' }}>{view.root}</strong>
        </p>
      )}
    </div>
  );

  if (view.kind === 'typed') {
    const ok = text.trim().length > 0 && !disabled;
    return (
      <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
        {passage}
        <input
          type="text" value={text} disabled={disabled} aria-label="Your answer"
          onChange={(e) => setText(e.target.value)}
          onKeyDown={(e) => { if (e.key === 'Enter' && ok) onSubmit({ answer: text }); }}
          autoCapitalize="none" autoCorrect="off" spellCheck={false} placeholder="Type your answer…"
          style={{ width: '100%', padding: '1rem 1.125rem', background: 'var(--color-lx-surface)',
            border: '1.5px solid var(--color-lx-border)', borderRadius: 14, fontFamily: SERIF,
            fontSize: lxFs('1.15rem'), fontWeight: 600, color: 'var(--color-lx-text-primary)' }}
        />
        <button type="button" disabled={!ok} onClick={() => onSubmit({ answer: text })} style={submitBtn(ok)}>Submit answer</button>
      </div>
    );
  }

  if (view.kind === 'choice') {
    const ok = picked !== null && !disabled;
    return (
      <div style={{ display: 'flex', flexDirection: 'column', gap: '0.55rem' }}>
        {passage}
        <div role="radiogroup" aria-label="Answer choices" style={{ display: 'flex', flexDirection: 'column', gap: '0.55rem' }}>
          {(view.choices ?? []).map((c) => (
            <button key={c} type="button" role="radio" aria-checked={picked === c} disabled={disabled}
              onClick={() => setPicked(c)} style={chip(picked === c, disabled)}>{c}</button>
          ))}
        </div>
        <button type="button" disabled={!ok} onClick={() => onSubmit({ answer: picked! })} style={submitBtn(ok)}>Submit answer</button>
      </div>
    );
  }

  if (view.kind === 'multi_blank') {
    const blanks = view.blanks ?? [];
    const ok = blanks.every((_, i) => blankPicks[i]) && !disabled;
    return (
      <div style={{ display: 'flex', flexDirection: 'column', gap: '0.9rem' }}>
        {passage}
        {blanks.map((b, i) => (
          <fieldset key={i} style={{ border: 'none', padding: 0, margin: 0 }}>
            <legend style={{ fontFamily: SANS, fontSize: lxFs('0.75rem'), color: 'var(--color-lx-text-muted)', marginBottom: 6 }}>
              Blank {i + 1}{blankResults ? (blankResults[i] ? ' (correct)' : ' (incorrect)') : ''}
            </legend>
            <div role="radiogroup" aria-label={`Blank ${i + 1}`} style={{ display: 'flex', flexDirection: 'column', gap: '0.45rem' }}>
              {b.choices.map((c) => (
                <button key={c} type="button" role="radio" aria-checked={blankPicks[i] === c} disabled={disabled}
                  onClick={() => setBlankPicks((p) => { const n = [...p]; n[i] = c; return n; })}
                  style={chip(blankPicks[i] === c, disabled)}>{c}</button>
              ))}
            </div>
          </fieldset>
        ))}
        <button type="button" disabled={!ok} onClick={() => onSubmit({ blanks: blankPicks })} style={submitBtn(ok)}>Submit answer</button>
      </div>
    );
  }

  // pick_n (gre_sentence_equiv): choose exactly pickCount of the choices
  const n = view.pickCount ?? 2;
  const ok = multi.length === n && !disabled;
  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '0.55rem' }}>
      {passage}
      <p style={{ fontFamily: SANS, fontSize: lxFs('0.75rem'), color: 'var(--color-lx-text-muted)' }}>Select exactly {n} ({multi.length}/{n})</p>
      <div role="group" aria-label="Answer choices" style={{ display: 'flex', flexDirection: 'column', gap: '0.45rem' }}>
        {(view.choices ?? []).map((c) => {
          const on = multi.includes(c);
          return (
            <button key={c} type="button" aria-pressed={on} disabled={disabled}
              onClick={() => setMulti((m) => on ? m.filter((x) => x !== c) : m.length < n ? [...m, c] : m)}
              style={chip(on, disabled)}>{c}</button>
          );
        })}
      </div>
      <button type="button" disabled={!ok} onClick={() => onSubmit({ answers: multi })} style={submitBtn(ok)}>Submit answer</button>
    </div>
  );
}
