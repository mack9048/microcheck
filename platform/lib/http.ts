import { NextResponse } from 'next/server';
import { env } from '@/lib/env';

// CORS for the public website, which lives on a different origin from the API.
export function corsHeaders(origin: string | null): Record<string, string> {
  const allowed = env.siteOrigins();
  if (!origin || !allowed.includes(origin)) return {};
  return { 'Access-Control-Allow-Origin': origin, 'Access-Control-Allow-Methods': 'POST, OPTIONS', 'Access-Control-Allow-Headers': 'Content-Type', Vary: 'Origin' };
}
export function preflight(req: Request) {
  return new NextResponse(null, { status: 204, headers: corsHeaders(req.headers.get('origin')) });
}
export function json(req: Request, body: unknown, status = 200) {
  return NextResponse.json(body, { status, headers: corsHeaders(req.headers.get('origin')) });
}

// Simple per-instance limiter for public forms. Put a shared limiter (e.g. Upstash) in front before launch.
const hits = new Map<string, number[]>();
export function rateLimited(req: Request, key: string, max = 8, windowMs = 60_000) {
  const ip = req.headers.get('x-forwarded-for')?.split(',')[0]?.trim() || 'unknown';
  const id = key + ':' + ip, now = Date.now();
  const list = (hits.get(id) ?? []).filter((t) => now - t < windowMs);
  list.push(now); hits.set(id, list);
  return list.length > max;
}

// Maps database error codes raised by the workflow functions to user-facing messages.
const MESSAGES: Record<string, [number, string]> = {
  UNKNOWN_PACKAGE: [400, 'One of the selected tests is no longer available. Please refresh and try again.'],
  NO_ITEMS: [400, 'Add at least one test to book.'],
  SLOT_IN_PAST: [400, 'Pick a collection date from today onwards.'],
  AMOUNT_MISMATCH: [400, 'The payment amount does not match the order.'],
};
export function dbError(req: Request, error: { message: string }) {
  const code = Object.keys(MESSAGES).find((k) => error.message.includes(k));
  if (code) return json(req, { error: MESSAGES[code][1], code }, MESSAGES[code][0]);
  console.error('Database error', error.message);
  return json(req, { error: 'Something went wrong on our side. Please try again or call +91 91431 40300.' }, 500);
}
