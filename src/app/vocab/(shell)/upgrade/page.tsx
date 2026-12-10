import { headers } from 'next/headers';
import { getServerSession } from 'next-auth';
import { notFound, redirect } from 'next/navigation';
import { eq } from 'drizzle-orm';
import { authOptions } from '@/lib/auth';
import { db, users } from '@/lib/db';
import { multiExamEnabled } from '@/lib/vocab/exams/flag';
import { isUnlimited } from '@/lib/vocab/plan';
import { SKUS, currencyForProvider, providerEnabled, providerForCountry, type Provider } from '@/lib/payments/config';
import UpgradeScreen, { type PlanView, type ProviderView } from './UpgradeScreen';

export const dynamic = 'force-dynamic';

const PROVIDER_LABEL: Record<Provider, string> = {
  stripe: 'Card (international)', razorpay: 'UPI and cards (India)', paystack: 'Card and bank (Africa)', sslcommerz: 'Mobile wallets and cards (Bangladesh)',
};

/** Learner upgrade page (flag LEXICORE_MULTI_EXAM). Prices and providers come only from payments/config.ts. */
export default async function UpgradePage({ searchParams }: { searchParams: Promise<{ status?: string }> }) {
  if (!multiExamEnabled()) notFound();
  const session = await getServerSession(authOptions);
  if (!session?.user?.email) redirect('/auth/signin?callbackUrl=/vocab/upgrade');
  const [u] = await db.select({ id: users.id }).from(users).where(eq(users.email, session.user.email)).limit(1);
  if (!u) redirect('/auth/signin?callbackUrl=/vocab/upgrade');

  const { status } = await searchParams;
  const returnStatus = status === 'success' || status === 'failed' || status === 'cancelled' ? status : null;
  const unlimited = await isUnlimited(u.id);

  const regional = providerForCountry((await headers()).get('x-vercel-ip-country'));
  const order: Provider[] = regional === 'stripe' ? ['stripe'] : [regional, 'stripe'];
  const providers: ProviderView[] = order.filter((p) => providerEnabled(p)).map((p) => {
    const currency = currencyForProvider(p);
    const plans: PlanView[] = Object.values(SKUS)
      .filter((s) => s.prices[currency] != null)
      .map((s) => ({ sku: s.id, label: s.label, days: s.days, currency, amountMinor: s.prices[currency] }));
    return { id: p, label: PROVIDER_LABEL[p], plans };
  }).filter((p) => p.plans.length > 0);

  return <UpgradeScreen providers={providers} unlimited={unlimited} returnStatus={returnStatus} />;
}
