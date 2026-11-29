import { labApplicationSchema, fieldErrors } from '@/lib/validate';
import { adminClient } from '@/lib/supabase/admin';
import { json, preflight, rateLimited, dbError } from '@/lib/http';

export const OPTIONS = preflight;
const MAX_BYTES = 5 * 1024 * 1024;
const TYPES = ['application/pdf', 'image/jpeg', 'image/png', 'image/webp'];
const FILES: Record<string, { kind: string; required: boolean }> = {
  fNabl: { kind: 'nabl', required: false }, fLicence: { kind: 'licence', required: true },
  fPath: { kind: 'pathologist', required: true }, fMenu: { kind: 'menu', required: false },
};

// POST /api/lab-applications — multipart form from partner.html. Creates a pending lab for admin review.
export async function POST(req: Request) {
  if (rateLimited(req, 'lab', 3)) return json(req, { error: 'Too many attempts. Please wait a minute.' }, 429);
  const form = await req.formData().catch(() => null);
  if (!form) return json(req, { error: 'Bad request' }, 400);
  const fields = Object.fromEntries([...form.entries()].filter(([, v]) => typeof v === 'string'));
  const p = labApplicationSchema.safeParse({ ...fields, slots: form.getAll('slots') });
  if (!p.success) return json(req, { error: 'Please check the highlighted fields.', fields: fieldErrors(p.error) }, 400);

  const files: { kind: string; file: File }[] = [];
  for (const [field, rule] of Object.entries(FILES)) {
    const f = form.get(field);
    if (!(f instanceof File) || f.size === 0) { if (rule.required) return json(req, { error: 'Please upload the required documents.', fields: { [field]: 'Required' } }, 400); continue; }
    if (f.size > MAX_BYTES || !TYPES.includes(f.type)) return json(req, { error: 'Documents must be PDF or images under 5 MB.', fields: { [field]: 'PDF/JPG/PNG under 5 MB' } }, 400);
    files.push({ kind: rule.kind, file: f });
  }

  const d = p.data, db = adminClient();
  const { data: lab, error } = await db.from('labs').insert({
    name: d.labName, contact_name: d.contact, phone: d.phone, email: d.email, district: d.district, address: d.address, pincode: d.pin,
    nabl_no: d.nabl, licence_no: d.licence, pathologist_name: d.pathologist, pathologist_reg: d.pathReg, gstin: d.gst,
    tests_offered: d.tests, report_tat: d.tat, slots: d.slots, phlebo_count: d.phlebos, daily_capacity: d.capacity,
  }).select('id, ref').single();
  if (error || !lab) return dbError(req, error ?? { message: 'insert failed' });

  const uploaded: string[] = [];
  const steps = [
    db.from('lab_pincodes').insert(d.pins.map((pin) => ({ lab_id: lab.id, pincode: pin }))),
    db.from('lab_bank_accounts').insert({ lab_id: lab.id, holder_name: d.accName, account_no: d.accNo, ifsc: d.ifsc }),
    ...files.map(async ({ kind, file }) => {
      const path = `${lab.id}/${kind}-${Date.now()}.${file.name.split('.').pop()?.toLowerCase() || 'bin'}`;
      const up = await db.storage.from('lab-documents').upload(path, file, { contentType: file.type });
      if (up.error) return up;
      uploaded.push(path);
      return db.from('lab_documents').insert({ lab_id: lab.id, kind, storage_path: path });
    }),
  ];
  const results = await Promise.all(steps);
  const failed = results.find((r) => r && 'error' in r && r.error);
  if (failed) {
    // Roll back so a half-saved application does not reach the admin queue.
    if (uploaded.length) await db.storage.from('lab-documents').remove(uploaded);
    await db.from('labs').delete().eq('id', lab.id);
    return dbError(req, (failed as { error: { message: string } }).error);
  }
  return json(req, { ok: true, ref: lab.ref }, 201);
}
