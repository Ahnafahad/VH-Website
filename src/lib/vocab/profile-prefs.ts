/**
 * Public-profile preferences (spec §6.1): nickname, country, time zone.
 * Pure validators; the route does the DB work.
 */

export const NICKNAME_RE = /^[A-Za-z0-9][A-Za-z0-9 ._-]{1,18}[A-Za-z0-9]$/;

export type NicknameCheck = { ok: true; value: string } | { ok: false; reason: string };

export function validateNickname(raw: unknown): NicknameCheck {
  if (typeof raw !== 'string') return { ok: false, reason: 'Nickname must be text' };
  const v = raw.trim().replace(/\s+/g, ' ');
  if (v.length < 3 || v.length > 20) return { ok: false, reason: 'Use 3 to 20 characters' };
  if (!NICKNAME_RE.test(v)) return { ok: false, reason: 'Use letters, numbers, spaces, dots, dashes or underscores' };
  return { ok: true, value: v };
}

/** ISO 3166-1 alpha-2 (uppercase) or null. */
export function normalizeCountry(raw: unknown): string | null {
  if (typeof raw !== 'string') return null;
  const v = raw.trim().toUpperCase();
  return /^[A-Z]{2}$/.test(v) ? v : null;
}

/**
 * Name shown on public boards: the nickname when set, else a masked real name
 * ("Ahnaf K."), never the full name or email.
 */
export function publicName(name: string | null | undefined, nickname: string | null | undefined): string {
  if (nickname?.trim()) return nickname.trim();
  const parts = (name ?? '').trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return 'Anonymous';
  if (parts.length === 1) return parts[0];
  return `${parts[0]} ${parts[parts.length - 1].charAt(0).toUpperCase()}.`;
}
