import { bookingSchema, fieldErrors } from '@/lib/validate';
import { adminClient } from '@/lib/supabase/admin';
import { userClient } from '@/lib/supabase/server';
import { json, preflight, rateLimited, dbError } from '@/lib/http';
import { createRazorpayOrder } from '@/lib/razorpay';
import { env } from '@/lib/env';

export const OPTIONS = preflight;

// POST /api/bookings — create a home-collection order. Prices are always computed in the database.
export async function POST(req: Request) {
  if (rateLimited(req, 'booking', 6)) return json(req, { error: 'Too many attempts. Please wait a minute.' }, 429);
  const parsed = bookingSchema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return json(req, { error: 'Please check the highlighted fields.', fields: fieldErrors(parsed.error) }, 400);

  const { data: { user } } = await userClient().auth.getUser().catch(() => ({ data: { user: null } }));
  const db = adminClient();
  const { data: order, error } = await db.rpc('create_order', { p: { ...parsed.data, customer_id: user?.id ?? '' } });
  if (error) return dbError(req, error);

  if (order.payment_mode === 'cash') {
    return json(req, { code: order.code, status: order.status, total: order.total, payment: 'cash' }, 201);
  }
  // Online: open a Razorpay order; the webhook (or /verify) marks it paid and routes it to a lab.
  try {
    const rp = await createRazorpayOrder({
      amountPaise: order.total * 100, receipt: order.code, notes: { order_id: order.id, code: order.code },
      keyId: env.razorpayKeyId(), keySecret: env.razorpayKeySecret(),
    });
    await db.from('payments').insert({ order_id: order.id, provider_order_id: rp.id, amount: rp.amount, status: 'pending' });
    return json(req, { code: order.code, status: order.status, total: order.total, payment: 'online',
      razorpay: { key: env.razorpayKeyId(), order_id: rp.id, amount: rp.amount, currency: rp.currency, name: 'MicroCheck', description: order.code } }, 201);
  } catch (e) {
    console.error(e);
    return json(req, { code: order.code, status: order.status, total: order.total, payment: 'online',
      error: 'Online payment is unavailable right now. Our team will call you to confirm, or you can pay at collection.' }, 202);
  }
}
