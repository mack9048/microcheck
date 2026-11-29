import { z } from 'zod';
import { adminClient } from '@/lib/supabase/admin';
import { json, preflight, dbError } from '@/lib/http';
import { verifyPaymentSignature } from '@/lib/razorpay';
import { env } from '@/lib/env';

export const OPTIONS = preflight;
const body = z.object({ razorpay_order_id: z.string().max(60), razorpay_payment_id: z.string().max(60), razorpay_signature: z.string().max(200) });

// POST /api/payments/razorpay/verify — called by the checkout success handler. The webhook does the same job server-to-server.
export async function POST(req: Request) {
  const p = body.safeParse(await req.json().catch(() => null));
  if (!p.success) return json(req, { error: 'Bad request' }, 400);
  const { razorpay_order_id: oid, razorpay_payment_id: pid, razorpay_signature: sig } = p.data;
  if (!verifyPaymentSignature(oid, pid, sig, env.razorpayKeySecret())) return json(req, { error: 'Payment could not be verified.' }, 400);
  const db = adminClient();
  const { data: pay } = await db.from('payments').select('order_id, amount').eq('provider_order_id', oid).single();
  if (!pay) return json(req, { error: 'Payment not found.' }, 404);
  const { error } = await db.rpc('mark_paid', { p_order: pay.order_id, p_provider_order: oid, p_provider_payment: pid, p_amount: pay.amount, p_raw: { via: 'checkout' } });
  if (error) return dbError(req, error);
  return json(req, { ok: true });
}
