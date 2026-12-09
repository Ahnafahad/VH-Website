'use client';

/**
 * Email one-time-code sign-in (spec 6.1). Two steps: ask for the address, then the 6-digit code.
 * Shown only when NEXT_PUBLIC_LEXICORE_EMAIL_OTP=1 (set it together with the server flag LEXICORE_EMAIL_OTP).
 * The request route never says whether an address has an account, so the copy does not either.
 */
import { useEffect, useRef, useState } from 'react';
import { signIn } from 'next-auth/react';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';

export const emailOtpUiEnabled = (): boolean => process.env.NEXT_PUBLIC_LEXICORE_EMAIL_OTP === '1';

const RESEND_SECONDS = 30;
const INPUT = 'h-12 w-full rounded-xl border border-lx-border bg-lx-base px-4 text-base text-lx-text-primary placeholder:text-lx-text-placeholder';
const PRIMARY = 'h-12 w-full rounded-xl bg-lx-text-primary px-4 text-sm font-semibold text-lx-base disabled:opacity-50';
const LINK = 'min-h-11 px-2 text-sm text-lx-text-secondary underline-offset-4 hover:underline disabled:opacity-50';

export default function EmailOtpForm({ callbackUrl, onSignedIn }: { callbackUrl: string; onSignedIn: () => void }) {
  const reduce = useReducedMotion() ?? false;
  const [step, setStep] = useState<'email' | 'code'>('email');
  const [email, setEmail] = useState('');
  const [code, setCode] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [cooldown, setCooldown] = useState(0);
  const codeRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (cooldown <= 0) return;
    const t = setTimeout(() => setCooldown((c) => c - 1), 1000);
    return () => clearTimeout(t);
  }, [cooldown]);

  useEffect(() => { if (step === 'code') codeRef.current?.focus(); }, [step]);

  async function requestCode(e?: React.FormEvent) {
    e?.preventDefault();
    if (busy) return;
    setBusy(true); setError(null);
    try {
      const res = await fetch('/api/auth/email-otp/request', {
        method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ email: email.trim() }),
      });
      if (res.status === 429) { setError('Too many requests. Try again in a little while.'); return; }
      if (!res.ok) { setError(res.status === 400 ? 'Enter a valid email address.' : 'Could not send a code right now. Try again.'); return; }
      setStep('code'); setCode(''); setCooldown(RESEND_SECONDS);
    } catch {
      setError('No connection. Check your network and try again.');
    } finally {
      setBusy(false);
    }
  }

  async function verify(e: React.FormEvent) {
    e.preventDefault();
    if (busy || code.length !== 6) return;
    setBusy(true); setError(null);
    try {
      const res = await signIn('email-otp', { email: email.trim(), code, redirect: false, callbackUrl });
      if (res?.ok && !res.error) { onSignedIn(); return; }
      setError('That code did not work. Check it, or ask for a new one.');
    } catch {
      setError('No connection. Check your network and try again.');
    } finally {
      setBusy(false);
    }
  }

  const fade = { initial: { opacity: 0 }, animate: { opacity: 1 }, exit: { opacity: 0 }, transition: { duration: reduce ? 0.1 : 0.18 } };

  return (
    <div className="rounded-2xl border border-lx-border bg-lx-surface p-5 text-lx-text-primary">
      <AnimatePresence mode="wait" initial={false}>
        {step === 'email' ? (
          <motion.form key="email" {...fade} onSubmit={requestCode} className="flex flex-col gap-3" noValidate>
            <label htmlFor="otp-email" className="text-sm text-lx-text-secondary">Or get a sign-in code by email</label>
            <input
              id="otp-email" type="email" inputMode="email" autoComplete="email" required
              value={email} onChange={(e) => setEmail(e.target.value)} placeholder="you@example.com" className={INPUT}
            />
            <button type="submit" disabled={busy || email.trim().length < 5} className={PRIMARY}>
              {busy ? 'Sending…' : 'Email me a code'}
            </button>
          </motion.form>
        ) : (
          <motion.form key="code" {...fade} onSubmit={verify} className="flex flex-col gap-3" noValidate>
            <label htmlFor="otp-code" className="text-sm text-lx-text-secondary">
              If {email.trim()} can sign in, a 6-digit code is on its way. It lasts 10 minutes.
            </label>
            <input
              id="otp-code" ref={codeRef} type="text" inputMode="numeric" autoComplete="one-time-code" pattern="[0-9]*" maxLength={6}
              value={code} onChange={(e) => setCode(e.target.value.replace(/\D/g, '').slice(0, 6))}
              placeholder="123456" className={`${INPUT} text-center tracking-[0.4em]`} aria-describedby="otp-error"
            />
            <button type="submit" disabled={busy || code.length !== 6} className={PRIMARY}>
              {busy ? 'Checking…' : 'Sign in'}
            </button>
            <div className="flex flex-wrap items-center justify-between">
              <button type="button" className={LINK} disabled={busy || cooldown > 0} onClick={() => void requestCode()}>
                {cooldown > 0 ? `Send again in ${cooldown}s` : 'Send a new code'}
              </button>
              <button type="button" className={LINK} onClick={() => { setStep('email'); setError(null); }}>Use a different email</button>
            </div>
          </motion.form>
        )}
      </AnimatePresence>
      <p id="otp-error" role="alert" aria-live="polite" className={`mt-3 min-h-5 text-sm text-lx-danger ${error ? '' : 'sr-only'}`}>{error ?? ''}</p>
    </div>
  );
}
