'use client';

/**
 * LockedUnitOverlay — T35 Edge Case 3
 *
 * Renders in place of a locked unit's accordion (the whole unit is gated —
 * there's nothing inside to open). Previously this was absolutely positioned
 * on top of the accordion's collapsed header, but the header is far shorter
 * than the gate's content, so it got clipped by the card's `overflow:hidden`.
 * Rendering it as a normal-flow card sidesteps that entirely.
 *
 * Tapping goes to /lexicore/upgrade.
 */

import { useRouter } from 'next/navigation';
import { motion } from 'framer-motion';
import { ChevronRight } from 'lucide-react';
import { LexiArtwork } from '@/components/vocab/LexiAsset';
import { lxFs } from '@/lib/vocab/ui';
import { riseIn, useLxReducedMotion } from '@/lib/vocab/motion';

interface Props {
  /** Unit name to display in the card and the bottom sheet header */
  unitName?: string;
}

export default function LockedUnitOverlay({ unitName = 'this unit' }: Props) {
  const router = useRouter();
  const shouldReduceMotion = useLxReducedMotion();
  const openSheet = () => router.push('/lexicore/upgrade');

  return (
    <>
      <motion.div
        {...riseIn(shouldReduceMotion)}
        className="overflow-hidden rounded-2xl"
        style={{
          position:   'relative',
          background: 'linear-gradient(135deg, var(--color-lx-surface) 0%, rgba(20,20,20,0.9) 100%)',
          border:     '1px solid rgba(201,168,76,0.18)',
        }}
      >
        <div
          onClick={openSheet}
          role="button"
          aria-label={`Request access to unlock ${unitName}`}
          tabIndex={0}
          onKeyDown={e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); openSheet(); } }}
          className="lx-press lx-press-lg"
          style={{
            display:        'flex',
            flexDirection:  'column',
            alignItems:     'center',
            gap:            '12px',
            padding:        '22px 20px',
            cursor:         'pointer',
            textAlign:      'center',
          }}
        >
          <div style={{ position: 'relative', width: 56, height: 56 }}>
            <div
              style={{
                position:   'absolute',
                inset:      -5,
                borderRadius: '50%',
                opacity:    0.5,
                background: 'radial-gradient(circle, rgba(201,168,76,0.35) 0%, transparent 70%)',
              }}
            />
            <div
              style={{
                position:       'relative',
                width:          56,
                height:         56,
                borderRadius:   '50%',
                background:     'rgba(201,168,76,0.12)',
                border:         '1px solid rgba(201,168,76,0.35)',
                display:        'flex',
                alignItems:     'center',
                justifyContent: 'center',
              }}
            >
              <LexiArtwork path="states/content-locked.webp" width={50} height={50} />
            </div>
          </div>

          <div>
            <p
              style={{
                fontFamily:  "var(--font-lexi-word), Georgia, serif",
                fontSize:    lxFs('1.1rem'),
                fontWeight:  700,
                fontStyle:   'italic',
                color:       'var(--color-lx-text-primary)',
                margin:      '0 0 4px',
                lineHeight:  1.25,
              }}
            >
              {unitName}
            </p>
            <p
              style={{
                fontFamily:  "var(--font-lexi-ui), system-ui, sans-serif",
                fontSize:    lxFs('11.5px'),
                fontWeight:  400,
                color:       'var(--color-lx-text-muted)',
                margin:      0,
                lineHeight:  1.5,
                maxWidth:    240,
              }}
            >
              Requires full LexiCore access to unlock.
            </p>
          </div>

          <div
            style={{
              display:       'flex',
              alignItems:    'center',
              gap:           '5px',
              fontFamily:    "var(--font-lexi-ui), system-ui, sans-serif",
              fontSize:      lxFs('11px'),
              fontWeight:    600,
              letterSpacing: '0.08em',
              color:         '#C9A84C',
              background:    'rgba(201,168,76,0.12)',
              border:        '1px solid rgba(201,168,76,0.32)',
              borderRadius:  '8px',
              padding:       '7px 14px',
            }}
          >
            Upgrade
            <ChevronRight size={12} strokeWidth={2.2} />
          </div>
        </div>
      </motion.div>

    </>
  );
}
