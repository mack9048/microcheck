import { NextResponse } from 'next/server';
import { adminClient } from '@/lib/supabase/admin';
import { verifyWebhookSignature } from '@/lib/razorpay';
import { env } from '@/lib/env';

// POST /api/payments/razorpay/webhook — configure in Razorpay for payment.captured and order.paid.
export async function POST(req: Request) {
  const raw = await req.text();
  const sig = req.headers.get('x-razorpay-signature') ?? '';
  if (!verifyWebhookSignature(raw, sig, env.razorpayWebhookSecret())) return NextResponse.json({ error: 'bad signature' }, { status: 401 });
  const evt = JSON.parse(raw);
  const payment = evt?.payload?.payment?.entity;
  if (!payment || !['payment.captured', 'order.paid'].includes(evt.event)) return NextResponse.json({ ignored: true });
  const orderId = payment.notes?.order_id;
  if (!orderId) return NextResponse.json({ ignored: 'no order_id note' });
  const { error } = await adminClient().rpc('mark_paid', { p_order: orderId, p_provider_order: payment.order_id,
    p_provider_payment: payment.id, p_amount: payment.amount, p_raw: evt });
  if (error) { console.error('webhook mark_paid', error.message); return NextResponse.json({ error: error.message }, { status: 400 }); }
  return NextResponse.json({ ok: true });
}
