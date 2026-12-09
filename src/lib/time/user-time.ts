/**
 * Per-user time zone helpers (spec §6.1).
 *
 * `users.timezone` holds an IANA zone captured from the browser. NULL (every
 * existing user) means Asia/Dhaka, so current behaviour is unchanged until a
 * user's zone is captured. All helpers take and return ordinary UTC instants and
 * handle DST via Intl.
 */

export const DEFAULT_TIME_ZONE = 'Asia/Dhaka';

/** Valid IANA zone or the Dhaka default (never throws). */
export function normalizeTimeZone(tz: string | null | undefined): string {
  if (!tz) return DEFAULT_TIME_ZONE;
  try {
    new Intl.DateTimeFormat('en-US', { timeZone: tz });
    return tz;
  } catch {
    return DEFAULT_TIME_ZONE;
  }
}

/** True when `tz` is a zone Intl accepts (for validating client input). */
export function isValidTimeZone(tz: unknown): tz is string {
  if (typeof tz !== 'string' || tz.length === 0 || tz.length > 64) return false;
  try { new Intl.DateTimeFormat('en-US', { timeZone: tz }); return true; } catch { return false; }
}

interface Parts { y: number; m: number; d: number; h: number; mi: number; s: number }

function partsIn(date: Date, tz: string): Parts {
  const f = new Intl.DateTimeFormat('en-US', {
    timeZone: tz, hourCycle: 'h23',
    year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', second: '2-digit',
  });
  const o: Record<string, number> = {};
  for (const p of f.formatToParts(date)) if (p.type !== 'literal') o[p.type] = Number(p.value);
  return { y: o.year, m: o.month, d: o.day, h: o.hour, mi: o.minute, s: o.second };
}

/** Offset (ms) of `tz` from UTC at the instant `date`. */
function offsetMs(date: Date, tz: string): number {
  const p = partsIn(date, tz);
  return Date.UTC(p.y, p.m - 1, p.d, p.h, p.mi, p.s) - Math.floor(date.getTime() / 1000) * 1000;
}

/** Offset of `tz` from UTC in whole seconds at the instant `date` (Dhaka = 21600). */
export function userOffsetSeconds(date: Date = new Date(), tz?: string | null): number {
  return Math.round(offsetMs(date, normalizeTimeZone(tz)) / 1000);
}

/** Calendar day in `tz` as "YYYY-MM-DD". */
export function userDayString(date: Date, tz?: string | null): string {
  const z = normalizeTimeZone(tz);
  const p = partsIn(date, z);
  return `${p.y}-${String(p.m).padStart(2, '0')}-${String(p.d).padStart(2, '0')}`;
}

/** Hour of day (0-23) in `tz`. */
export function userHour(date: Date = new Date(), tz?: string | null): number {
  return partsIn(date, normalizeTimeZone(tz)).h;
}

/** The UTC instant at which the current day in `tz` started (local 00:00). */
export function userDayStart(now: Date = new Date(), tz?: string | null): Date {
  const z = normalizeTimeZone(tz);
  const p = partsIn(now, z);
  const localMidnightAsUtc = Date.UTC(p.y, p.m - 1, p.d);
  // Resolve DST: the offset at (approximately) that midnight, re-checked once.
  let guess = localMidnightAsUtc - offsetMs(new Date(localMidnightAsUtc), z);
  guess = localMidnightAsUtc - offsetMs(new Date(guess), z);
  return new Date(guess);
}

/** Start of the previous day in `tz`. */
export function userYesterdayStart(now: Date = new Date(), tz?: string | null): Date {
  return userDayStart(new Date(userDayStart(now, tz).getTime() - 3_600_000), tz);
}

/** Monday 00:00 (local) of the week containing `now`, as a UTC instant. */
export function userWeekStart(now: Date = new Date(), tz?: string | null): Date {
  const start = userDayStart(now, tz);
  const p = partsIn(start, normalizeTimeZone(tz));
  const dow = new Date(Date.UTC(p.y, p.m - 1, p.d)).getUTCDay(); // 0=Sun
  const back = (dow + 6) % 7;
  return userDayStart(new Date(start.getTime() - back * 86_400_000 + 3_600_000), tz);
}
