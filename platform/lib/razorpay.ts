import { createHmac, timingSafeEqual } from 'node:crypto';

function safeEqual(a: string, b: string) {
  const x = Buffer.from(a), y = Buffer.from(b);
  return x.length === y.length && timingSafeEqual(x, y);
}

// Checkout callback: HMAC_SHA256(order_id + "|" + payment_id, key_secret)
export function verifyPaymentSignature(orderId: string, paymentId: string, signature: string, keySecret: string) {
  const expected = createHmac('sha256', keySecret).update(`${orderId}|${paymentId}`).digest('hex');
  return safeEqual(expected, signature);
}

// Webhook: HMAC_SHA256(raw body, webhook secret), header X-Razorpay-Signature
export function verifyWebhookSignature(rawBody: string, signature: string, webhookSecret: string) {
  const expected = createHmac('sha256', webhookSecret).update(rawBody).digest('hex');
  return safeEqual(expected, signature);
}

export async function createRazorpayOrder(opts: { amountPaise: number; receipt: string; notes: Record<string, string>; keyId: string; keySecret: string }) {
  const res = await fetch('https://api.razorpay.com/v1/orders', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Authorization: 'Basic ' + Buffer.from(`${opts.keyId}:${opts.keySecret}`).toString('base64') },
    body: JSON.stringify({ amount: opts.amountPaise, currency: 'INR', receipt: opts.receipt, notes: opts.notes }),
  });
  if (!res.ok) throw new Error(`Razorpay order failed: ${res.status} ${await res.text()}`);
  return (await res.json()) as { id: string; amount: number; currency: string };
}
