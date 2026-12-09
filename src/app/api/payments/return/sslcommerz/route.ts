/**
 * SSLCommerz posts the browser back here after payment. It grants nothing (only the signed IPN does);
 * it just bounces the user to the upgrade page.
 */
import { NextRequest, NextResponse } from 'next/server';

function bounce(req: NextRequest) {
  const to = req.nextUrl.searchParams.get('to');
  const status = to === 'success' || to === 'failed' || to === 'cancelled' ? to : 'cancelled';
  const order = (req.nextUrl.searchParams.get('order') ?? '').replace(/[^A-Za-z0-9_-]/g, '').slice(0, 40);
  const url = new URL('/vocab/upgrade', req.nextUrl.origin);
  url.searchParams.set('order', order);
  url.searchParams.set('status', status);
  return NextResponse.redirect(url, 303);
}

export const GET = bounce;
export const POST = bounce;
