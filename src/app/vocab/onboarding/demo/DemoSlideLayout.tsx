'use client';

import { lxFs } from '@/lib/vocab/ui';

interface Props {
  icon: React.ReactNode;
  label: string;
  title: string;
  children: React.ReactNode;
  description: string;
  subtext?: string;
  ctaLabel: string;
  ctaDisabled: boolean;
  onCta: () => void;
  stepLabel: string;
}

const demoZoneBg =
  'linear-gradient(145deg, transparent 0%, rgba(26,26,26,0.95) 50%, rgba(244,168,40,0.04) 100%)';

export default function DemoSlideLayout({
  icon,
  label,
  title,
  children,
  description,
  subtext,
  ctaLabel,
  ctaDisabled,
  onCta,
  stepLabel,
}: Props) {
  return (
    <div className="flex flex-col items-center gap-5 text-center">
      {/* Icon in glow circle */}
      <div
        className="flex h-12 w-12 items-center justify-center rounded-full"
        style={{
          background: 'var(--color-lx-elevated)',
          color:      'var(--color-lx-text-secondary)',
        }}
      >
        {icon}
      </div>

      {/* Section label */}
      <p
        style={{
          fontFamily:    "var(--font-lexi-ui), system-ui, sans-serif",
          fontSize:      lxFs('0.65rem'),
          fontWeight:    600,
          textTransform: 'uppercase',
          letterSpacing: '0.1em',
          color:         'var(--color-lx-text-muted)',
          margin:        '-0.5rem 0 -0.25rem',
        }}
      >
        {label}
      </p>

      {/* Slide title */}
      <h2
        style={{
          fontFamily: "var(--font-lexi-word), Georgia, serif",
          fontSize:   lxFs('1.8rem'),
          fontWeight: 600,
          fontStyle:  'italic',
          color:      'var(--color-lx-text-primary)',
          lineHeight: 1.15,
          margin:     0,
        }}
      >
        {title}
      </h2>

      {/* Demo zone */}
      <div
        className="flex w-full flex-col items-center justify-center overflow-hidden rounded-2xl px-4 py-6"
        style={{
          background: demoZoneBg,
          border:     '1px solid var(--color-lx-border)',
          minHeight:  200,
        }}
      >
        {children}
      </div>

      {/* Description */}
      <p
        className="text-left"
        style={{
          fontFamily: "var(--font-lexi-ui), system-ui, sans-serif",
          fontSize:   lxFs('0.85rem'),
          fontWeight: 400,
          color:      'var(--color-lx-text-secondary)',
          lineHeight: 1.6,
          margin:     0,
        }}
      >
        {description}
      </p>

      {/* Subtext */}
      {subtext && (
        <p
          className="text-left"
          style={{
            fontFamily: "var(--font-lexi-ui), system-ui, sans-serif",
            fontSize:   lxFs('0.75rem'),
            fontWeight: 400,
            fontStyle:  'italic',
            color:      'var(--color-lx-text-muted)',
            lineHeight: 1.5,
            margin:     '-0.25rem 0 0',
          }}
        >
          {subtext}
        </p>
      )}

      {/* CTA */}
      <button
        onClick={onCta}
        disabled={ctaDisabled}
        className="lx-press w-full rounded-xl py-3.5 text-base font-semibold"
        style={{
          background: ctaDisabled
            ? 'var(--color-lx-elevated)'
            : 'var(--color-lx-text-primary)',
          color:      ctaDisabled ? 'var(--color-lx-text-secondary)' : 'var(--color-lx-base)',
          fontFamily: "var(--font-lexi-ui), system-ui, sans-serif",
          opacity:    ctaDisabled ? 0.5 : 1,
          cursor:     ctaDisabled ? 'not-allowed' : 'pointer',
          transition: 'opacity var(--lx-dur-base) var(--lx-ease-out), background var(--lx-dur-base) var(--lx-ease-out), transform 260ms var(--lx-ease-release), filter var(--lx-dur-press) var(--lx-ease-out)',
        }}
      >
        {ctaLabel}
      </button>

      {/* Step label */}
      <p
        style={{
          fontFamily: "var(--font-lexi-ui), system-ui, sans-serif",
          fontSize:   lxFs('0.65rem'),
          color:      'var(--color-lx-text-muted)',
          margin:     '-0.25rem 0 0',
        }}
      >
        {stepLabel}
      </p>
    </div>
  );
}
