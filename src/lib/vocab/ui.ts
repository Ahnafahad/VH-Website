/**
 * Inline font size that follows LexiCore's Larger Text setting.
 * Takes px as a number or any CSS length string ('1.2rem', 'clamp(...)').
 * `--lx-text-scale` is set on <html> (globals.css), so portalled overlays get it too;
 * the `, 1` fallback keeps the size unchanged anywhere it is unset.
 */
export const lxFs = (size: number | string) =>
  `calc(${typeof size === 'number' ? `${size}px` : size} * var(--lx-text-scale, 1))`;

export const SANS  = "var(--font-lexi-ui), system-ui, sans-serif";
export const SERIF = "var(--font-lexi-word), Georgia, serif";

/** One stacking scale for LexiCore overlays (nav sits at 40-50). */
export const LX_Z = { sheet: 60, modal: 70, celebration: 80, toast: 90 } as const;
