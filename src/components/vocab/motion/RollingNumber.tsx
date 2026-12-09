'use client';

import { useState } from 'react';
import { useLxReducedMotion } from '@/lib/vocab/motion';

type Props = { value: number; format?: (n: number) => string; className?: string };

const defaultFormat = (n: number) => n.toLocaleString();

/**
 * C4b points/number change: the final value is in the DOM from the first frame (screen readers and frozen
 * WebView frames read it correctly); only the digits that changed roll up into place (200ms, CSS, compositor).
 * First mount never animates. Reduced motion: plain swap.
 */
export default function RollingNumber({ value, format = defaultFormat, className }: Props) {
  const text = format(value);
  const reduced = useLxReducedMotion();
  const [state, setState] = useState({ shown: text, from: text, id: 0 });
  const [doneId, setDoneId] = useState(0);

  // Derive the previous value during render (no extra frame showing the new digit first).
  if (state.shown !== text) setState({ shown: text, from: state.shown, id: state.id + 1 });

  const from = state.shown !== text ? state.shown : state.from;
  const id = state.shown !== text ? state.id + 1 : state.id;
  const rolling = !reduced && id !== doneId && from.length === text.length && from !== text;
  if (!rolling) return <span className={className}>{text}</span>;

  const chars = [...text];
  let last = -1;
  chars.forEach((ch, i) => { if (ch !== from[i]) last = i; });

  return (
    <span className={className}>
      <span className="sr-only">{text}</span>
      <span aria-hidden="true">
        {chars.map((ch, i) =>
          ch === from[i] ? (
            <span key={`${id}-${i}`}>{ch}</span>
          ) : (
            <span key={`${id}-${i}`} className="lx-roll-cell">
              <span className="lx-roll-col" onAnimationEnd={i === last ? () => setDoneId(id) : undefined}>
                <span>{from[i]}</span>
                <span>{ch}</span>
              </span>
            </span>
          ),
        )}
      </span>
    </span>
  );
}
