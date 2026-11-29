import { phleboSchema, fieldErrors } from '@/lib/validate';
import { adminClient } from '@/lib/supabase/admin';
import { json, preflight, rateLimited, dbError } from '@/lib/http';

export const OPTIONS = preflight;

export async function POST(req: Request) {
  if (rateLimited(req, 'phlebo-applications', 5)) return json(req, { error: 'Too many attempts. Please wait a minute.' }, 429);
  const p = phleboSchema.safeParse(await req.json().catch(() => null));
  if (!p.success) return json(req, { error: 'Please check the highlighted fields.', fields: fieldErrors(p.error) }, 400);
  const d = p.data;
  const { error } = await adminClient().from('phlebo_applications').insert({ name: d.name, phone: d.phone, district: d.district, qualification: d.qualification, experience: d.experience, two_wheeler: d.two_wheeler ? d.two_wheeler === 'Yes' : null, areas: d.areas });
  if (error) return dbError(req, error);
  return json(req, { ok: true }, 201);
}
