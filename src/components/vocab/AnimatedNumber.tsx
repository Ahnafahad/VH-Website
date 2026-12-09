'use client';

import RollingNumber from './motion/RollingNumber';

/**
 * Kept for its 20 call sites. Was a spring count-up from 0 (read "0" in frozen frames and ignored
 * Reduce Motion). Now: final value first, changed digits roll (C4b). See motion/RollingNumber.
 */
export default function AnimatedNumber({ value }: { value: number }) {
  return <RollingNumber value={value} />;
}
