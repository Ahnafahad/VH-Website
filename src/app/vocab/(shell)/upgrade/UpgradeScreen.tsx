'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { lxFs } from '@/lib/vocab/ui';

export interface PlanView { sku: string; label: string; days: number | null; currency: string; amountMinor: number }
export interface ProviderView { id: string; label: string; plans: PlanView[] }

const UI_FONT = { fontFamily: 'var(--font-lexi-ui), system-ui, sans-serif' } as const;
const CARD = 'rounded-2xl border border-lx-border bg-lx-surface p-4';

function money(p: PlanView) {
  try { return new Intl.NumberFormat(undefined, { style: 'currency', currency: p.currency }).format(p.amountMinor / 100); }
  catch { return `${(p.amountMinor / 100).toFixed(2)} ${p.currency}`; }
}

export default function UpgradeScreen({ providers, unlimited, returnStatus }: { providers: ProviderView[]; unlimited: boolean; returnStatus: 'success' | 'failed' | 'cancelled' | null }) {
  const router = useRouter();
  const [providerId, setProviderId] = useState(providers[0]?.id ?? '');
  const provider = providers.find((p) => p.id === providerId) ?? providers[0];
  const [sku, setSku] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const chosen = provider?.plans.find((p) => p.sku === sku) ?? provider?.plans[0];

  // After a successful payment the signed webhook may land a moment after the browser; re-check a few times.
  useEffect(() => {
    if (returnStatus !== 'success' || unlimited) return;
    let n = 0;
    const t = setInterval(() => { if (++n > 6) clearInterval(t); else router.refresh(); }, 3000);
    return () => clearInterval(t);
  }, [returnStatus, unlimited, router]);

  async function pay() {
    if (!provider || !chosen) return;
    setBusy(true); setError(null);
    try {
      const res = await fetch('/api/payments/checkout', {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ sku: chosen.sku, provider: provider.id }),
      });
      const j = (await res.json().catch(() => null)) as { url?: string; error?: string } | null;
      if (!res.ok || !j?.url) {
        setError(res.status === 429 ? 'Too many attempts. Try again in a while.' : res.status === 400 ? (j?.error ?? 'That plan is not available for you.') : 'We could not start checkout. Nothing was charged. Try again.');
        setBusy(false);
        return;
      }
      window.location.assign(j.url);
    } catch {
      setError('You seem to be offline. Nothing was charged.');
      setBusy(false);
    }
  }

  let body;
  if (unlimited) {
    body = (
      <div className={CARD} role="status">
        <p className="m-0 text-lx-text-primary" style={{ fontSize: lxFs('1rem'), fontWeight: 600 }}>
          {returnStatus === 'success' ? 'Payment received. Your access is active.' : 'You already have full access.'}
        </p>
        <p className="mb-3 mt-1 text-lx-text-secondary" style={{ fontSize: lxFs('0.875rem') }}>No daily limits. Nothing more to buy.</p>
        <Link href="/vocab/home" className="inline-flex min-h-11 items-center rounded-xl bg-lx-text-primary px-4 text-sm font-semibold text-lx-base">Back to home</Link>
      </div>
    );
  } else if (!provider || !chosen) {
    body = <p className="m-0 text-lx-text-secondary" role="status" style={{ fontSize: lxFs('0.9375rem') }}>Online payment is not available in your region yet.</p>;
  } else {
    body = (
      <>
        {returnStatus === 'success' && (
          <p className={`${CARD} m-0 text-lx-text-secondary`} role="status" style={{ fontSize: lxFs('0.875rem') }}>Payment received. We are confirming it; this usually takes a few seconds.</p>
        )}
        {(returnStatus === 'failed' || returnStatus === 'cancelled') && (
          <p className={`${CARD} m-0 text-lx-text-secondary`} role="status" style={{ fontSize: lxFs('0.875rem') }}>
            {returnStatus === 'failed' ? 'The payment did not go through. You were not charged.' : 'Checkout was cancelled. You were not charged.'}
          </p>
        )}
        {providers.length > 1 && (
          <div role="radiogroup" aria-label="Payment method" className="flex flex-col gap-2">
            {providers.map((p) => (
              <button key={p.id} type="button" role="radio" aria-checked={p.id === provider.id} onClick={() => { setProviderId(p.id); setSku(''); }}
                className={`min-h-11 rounded-xl border px-4 text-left text-sm ${p.id === provider.id ? 'border-lx-text-primary text-lx-text-primary' : 'border-lx-border text-lx-text-secondary'}`}>
                {p.label}
              </button>
            ))}
          </div>
        )}
        <div role="radiogroup" aria-label="Plan" className="flex flex-col gap-2">
          {provider.plans.map((p) => (
            <button key={p.sku} type="button" role="radio" aria-checked={p.sku === chosen.sku} onClick={() => setSku(p.sku)}
              className={`flex min-h-11 items-center justify-between gap-3 rounded-xl border bg-lx-surface px-4 py-2 text-left ${p.sku === chosen.sku ? 'border-lx-text-primary' : 'border-lx-border'}`}>
              <span className="text-lx-text-primary" style={{ fontSize: lxFs('0.9375rem') }}>
                {p.label}
                <span className="block text-lx-text-muted" style={{ fontSize: lxFs('0.8125rem') }}>{p.days ? `${p.days} days of full access` : 'Full access, no expiry'}</span>
              </span>
              <span className="font-semibold text-lx-text-primary" style={{ fontSize: lxFs('1rem') }}>{money(p)}</span>
            </button>
          ))}
        </div>
        {error && <p className="m-0 text-lx-danger" role="alert" style={{ fontSize: lxFs('0.875rem') }}>{error}</p>}
        <button type="button" onClick={() => void pay()} disabled={busy}
          className="min-h-11 rounded-xl bg-lx-accent-red px-4 text-sm font-semibold text-lx-text-primary disabled:opacity-50">
          {busy ? 'Opening checkout…' : `Upgrade for ${money(chosen)}`}
        </button>
        <p className="m-0 text-lx-text-muted" style={{ fontSize: lxFs('0.8125rem') }}>You pay on the provider’s secure page. Access starts once the payment is confirmed.</p>
      </>
    );
  }

  return (
    <div className="flex flex-col gap-4 px-5 pb-8 pt-10 md:mx-auto md:w-full md:max-w-2xl md:px-8 md:pt-12" style={UI_FONT}>
      <h1 className="m-0 text-lx-text-primary" style={{ fontFamily: 'var(--font-lexi-word), Georgia, serif', fontSize: lxFs('2rem'), fontWeight: 700, fontStyle: 'italic' }}>Upgrade</h1>
      {body}
    </div>
  );
}
