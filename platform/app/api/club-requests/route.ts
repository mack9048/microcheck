import { clubRequestSchema, fieldErrors } from '@/lib/validate';
import { adminClient } from '@/lib/supabase/admin';
import { json, preflight, rateLimited, dbError } from '@/lib/http';

export const OPTIONS = preflight;

// POST /api/club-requests — join a club plan (team calls back to activate) or join a waitlist for a club that is not open yet.
export async function POST(req: Request) {
  if (rateLimited(req, 'club', 5)) return json(req, { error: 'Too many attempts. Please wait a minute.' }, 429);
  const p = clubRequestSchema.safeParse(await req.json().catch(() => null));
  if (!p.success) return json(req, { error: 'Please check the highlighted fields.', fields: fieldErrors(p.error) }, 400);
  const d = p.data, db = adminClient();
  if (d.kind === 'waitlist') {
    const { error } = await db.from('club_waitlist').upsert({ club_id: d.club_id, phone: d.phone }, { onConflict: 'club_id,phone', ignoreDuplicates: true });
    return error ? dbError(req, error) : json(req, { ok: true }, 201);
  }
  if (!d.plan_id || !d.name) return json(req, { error: 'Choose a plan and enter your name.' }, 400);
  const { error } = await db.from('club_memberships').insert({ plan_id: d.plan_id, name: d.name, phone: d.phone });
  return error ? dbError(req, error) : json(req, { ok: true }, 201);
}
