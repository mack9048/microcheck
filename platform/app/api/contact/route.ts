import { contactSchema, fieldErrors } from '@/lib/validate';
import { adminClient } from '@/lib/supabase/admin';
import { json, preflight, rateLimited, dbError } from '@/lib/http';

export const OPTIONS = preflight;

export async function POST(req: Request) {
  if (rateLimited(req, 'contact', 5)) return json(req, { error: 'Too many attempts. Please wait a minute.' }, 429);
  const p = contactSchema.safeParse(await req.json().catch(() => null));
  if (!p.success) return json(req, { error: 'Please check the highlighted fields.', fields: fieldErrors(p.error) }, 400);
  const d = p.data;
  const { error } = await adminClient().from('contact_messages').insert({ name: d.name, phone: d.phone, topic: d.topic, message: d.message });
  if (error) return dbError(req, error);
  return json(req, { ok: true }, 201);
}
