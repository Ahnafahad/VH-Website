/**
 * POST /api/auth/email-otp/request  { email }
 * Sends a one-time sign-in code. Always answers { ok: true } (no account enumeration);
 * 429 only when the caller is rate limited. 404 unless LEXICORE_EMAIL_OTP is on.
 * Sign-in itself goes through NextAuth: signIn('email-otp', { email, code }).
 */
import { NextRequest, NextResponse } from 'next/server';
import { emailOtpEnabled, looksLikeEmail } from '@/lib/auth/email-otp-core';
import { requestEmailCode } from '@/lib/auth/email-otp';

export async function POST(req: NextRequest) {
  if (!emailOtpEnabled()) return NextResponse.json({ error: 'Not found' }, { status: 404 });
  const body = (await req.json().catch(() => null)) as { email?: unknown } | null;
  if (!looksLikeEmail(body?.email)) return NextResponse.json({ error: 'Enter a valid email' }, { status: 400 });
  const ip = req.headers.get('x-forwarded-for')?.split(',')[0]?.trim() ?? null;
  try {
    const ok = await requestEmailCode(body!.email as string, ip);
    if (!ok) return NextResponse.json({ error: 'Too many requests. Try again later.' }, { status: 429 });
  } catch (e) {
    console.error('[email-otp] request failed', e);
    return NextResponse.json({ error: 'Could not send a code right now' }, { status: 500 });
  }
  return NextResponse.json({ ok: true });
}
