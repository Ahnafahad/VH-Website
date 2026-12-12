/**
 * "Related" strip for the exam pages (Tests, Mocks, mock results, Essays, essay
 * marking, analytics). Each page names the few pages a person most often goes to
 * next, so nobody has to go back to the sidebar to get from one to another.
 * One link can be marked primary (the next step); a count shows how much is
 * waiting there. Plain links, no client state: safe in Server and Client components.
 */

import Link from 'next/link';
import { ArrowUpRight } from 'lucide-react';
import { BORDER, MUTED, R_PILL, RED, SLATE, SURFACE, T_SM, T_XS } from './tokens';

export interface RelatedLink {
  href: string;
  label: string;
  /** e.g. "12 to mark": shown after the label. */
  hint?: string;
  /** The next step: filled red. Use at most one per strip. */
  primary?: boolean;
}

export default function RelatedLinks({ links, label = 'Go to' }: { links: (RelatedLink | false | null | undefined)[]; label?: string }) {
  const shown = links.filter((l): l is RelatedLink => !!l);
  if (shown.length === 0) return null;
  return (
    <nav aria-label="Related pages" style={{ display: 'flex', alignItems: 'center', gap: 6, flexWrap: 'wrap', margin: '0 0 16px' }}>
      <span style={{ fontSize: T_XS, fontWeight: 700, color: MUTED, letterSpacing: '0.07em', textTransform: 'uppercase', marginRight: 2 }}>
        {label}
      </span>
      {shown.map(l => (
        <Link
          key={l.href + l.label}
          href={l.href}
          className="lms-btn"
          style={{
            display: 'inline-flex', alignItems: 'center', gap: 5, minHeight: 32, padding: '5px 12px',
            borderRadius: R_PILL, fontSize: T_SM, fontWeight: 600, textDecoration: 'none', whiteSpace: 'nowrap',
            border: `1px solid ${l.primary ? RED : BORDER}`,
            background: l.primary ? RED : SURFACE,
            color: l.primary ? SURFACE : SLATE,
          }}
        >
          {l.label}
          {l.hint && <span style={{ fontWeight: 500, opacity: 0.8 }}>· {l.hint}</span>}
          <ArrowUpRight size={13} aria-hidden style={{ opacity: 0.7 }} />
        </Link>
      ))}
    </nav>
  );
}
