/**
 * Time-of-day palette for the masthead wire-hills horizon. Pure data and
 * maths (no three, no React) so MomentumMasthead can paint the CSS poster
 * before the three.js chunk has loaded. Channels are linear 0..1 and are
 * written straight to the canvas, exactly like design-lab/lms/D/hills-time.html,
 * so the poster and the first canvas frame match.
 */

export type Rgb = [number, number, number];

const lin = (c: number) => (c <= 0.04045 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4));
const C = (hex: string): Rgb => {
  const n = parseInt(hex.slice(1), 16);
  return [lin(((n >> 16) & 255) / 255), lin(((n >> 8) & 255) / 255), lin((n & 255) / 255)];
};

interface Key { h: number; top: Rgb; hor: Rgb; line: Rgb; glow: Rgb; stars: number; haze: number }

const KEYS: Key[] = [
  { h: 0, top: C('#060206'), hor: C('#22080e'), line: C('#cdb29b'), glow: C('#7d6a7a'), stars: 1, haze: 0.35 },
  { h: 4.5, top: C('#08030a'), hor: C('#2a0b12'), line: C('#cdb29b'), glow: C('#7d6a7a'), stars: 0.9, haze: 0.35 },
  { h: 6, top: C('#1a0710'), hor: C('#8a3a2c'), line: C('#e9c9ac'), glow: C('#f0a46a'), stars: 0.25, haze: 0.55 },
  { h: 8, top: C('#2a0c12'), hor: C('#9a5340'), line: C('#f1dcc6'), glow: C('#f6d2a8'), stars: 0, haze: 0.6 },
  { h: 13, top: C('#33111a'), hor: C('#a5614a'), line: C('#f5e4d2'), glow: C('#fbe6c8'), stars: 0, haze: 0.65 },
  { h: 16.5, top: C('#2a0c12'), hor: C('#a24a2e'), line: C('#f0d2b4'), glow: C('#f7b072'), stars: 0, haze: 0.6 },
  { h: 18.3, top: C('#16060c'), hor: C('#6e2626'), line: C('#e2bea2'), glow: C('#e47f55'), stars: 0.3, haze: 0.5 },
  { h: 20, top: C('#09030a'), hor: C('#2a0b12'), line: C('#cdb29b'), glow: C('#7d6a7a'), stars: 0.85, haze: 0.38 },
  { h: 24, top: C('#060206'), hor: C('#22080e'), line: C('#cdb29b'), glow: C('#7d6a7a'), stars: 1, haze: 0.35 },
];

export interface Phase {
  top: Rgb; hor: Rgb; line: Rgb; glow: Rgb;
  stars: number; haze: number;
  body: 'sun' | 'moon'; bx: number; by: number;
}

const mix = (a: Rgb, b: Rgb, t: number): Rgb => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];

export function phaseAt(hourIn: number): Phase {
  const h = ((hourIn % 24) + 24) % 24;
  let i = 0;
  while (KEYS[i + 1].h < h) i++;
  const a = KEYS[i], b = KEYS[i + 1], t = (h - a.h) / (b.h - a.h);
  const day = h >= 5.5 && h <= 18.5;
  const s = day ? (h - 5.5) / 13 : ((h < 5.5 ? h + 24 : h) - 18.5) / 11;
  return {
    top: mix(a.top, b.top, t), hor: mix(a.hor, b.hor, t), line: mix(a.line, b.line, t), glow: mix(a.glow, b.glow, t),
    stars: a.stars + (b.stars - a.stars) * t, haze: a.haze + (b.haze - a.haze) * t,
    body: day ? 'sun' : 'moon', bx: -0.85 + s * 1.7, by: Math.sin(s * Math.PI),
  };
}

/** Current hour (0..24, fractional) in Asia/Dhaka (fixed UTC+6). */
export function dhakaHour(now: number = Date.now()): number {
  const d = new Date(now + 6 * 3600_000);
  return d.getUTCHours() + d.getUTCMinutes() / 60;
}

/** Monday = 0 .. Sunday = 6, Dhaka calendar. */
export function dhakaWeekdayIndex(now: number = Date.now()): number {
  return (new Date(now + 6 * 3600_000).getUTCDay() + 6) % 7;
}

const css = (c: Rgb) => `rgb(${Math.round(c[0] * 255)} ${Math.round(c[1] * 255)} ${Math.round(c[2] * 255)})`;

/** CSS poster: sky gradient down to the horizon, then dark ground. */
export function posterGradient(hour: number): string {
  const p = phaseAt(hour);
  return `linear-gradient(to bottom, ${css(p.top)} 0%, ${css(p.hor)} 50%, ${css(mix(p.hor, [0, 0, 0], 0.78))} 100%)`;
}
