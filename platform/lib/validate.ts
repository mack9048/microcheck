import { z } from 'zod';

export const DISTRICTS = ['Thiruvananthapuram', 'Kollam', 'Pathanamthitta', 'Alappuzha', 'Kottayam', 'Idukki', 'Ernakulam',
  'Thrissur', 'Palakkad', 'Malappuram', 'Kozhikode', 'Wayanad', 'Kannur', 'Kasaragod'] as const;

const digits = (s: string) => s.replace(/\D/g, '');
// Accepts 10-digit Indian mobiles with or without +91 / 91; stores as 91XXXXXXXXXX.
export const phone = z.string().transform(digits).transform((d) => (d.length === 12 && d.startsWith('91') ? d.slice(2) : d))
  .refine((d) => /^[6-9]\d{9}$/.test(d), 'Enter a valid 10-digit mobile number').transform((d) => '91' + d);
export const pincode = z.string().trim().regex(/^\d{6}$/, 'PIN code must be 6 digits');
export const district = z.enum(DISTRICTS);
const text = (max: number) => z.string().trim().min(1).max(max);
const optText = (max: number) => z.string().trim().max(max).optional().or(z.literal('').transform(() => undefined));

export const bookingSchema = z.object({
  patient_name: text(80),
  patient_age: z.coerce.number().int().min(0).max(120).optional(),
  patient_sex: z.enum(['male', 'female', 'other']).optional(),
  phone,
  address_line: text(240),
  landmark: optText(120),
  district,
  pincode,
  slot_date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  slot: text(30),
  payment_mode: z.enum(['online', 'cash']),
  package_ids: z.array(z.string().min(1).max(20)).min(1).max(20),
  notes: optText(500),
});

export const contactSchema = z.object({ name: text(80), phone, topic: optText(60), message: text(2000) });
export const callbackSchema = z.object({ phone, source: optText(40) });
export const phleboSchema = z.object({
  name: text(80), phone, district, qualification: text(60), experience: optText(40),
  two_wheeler: z.enum(['Yes', 'No']).optional(), areas: optText(300),
});
export const clubRequestSchema = z.object({
  kind: z.enum(['join', 'waitlist']), club_id: z.string().max(20), plan_id: z.string().max(30).optional(), name: optText(80), phone,
});
export const labApplicationSchema = z.object({
  labName: text(120), contact: text(80), phone, email: z.string().trim().email().max(120), district,
  address: text(400), pin: pincode, branches: optText(20),
  nabl: optText(40), licence: text(60), pathologist: text(80), pathReg: text(40),
  gst: z.string().trim().toUpperCase().regex(/^[0-9A-Z]{15}$/, 'GSTIN must be 15 characters').optional().or(z.literal('').transform(() => undefined)),
  pins: z.string().transform((s) => Array.from(new Set(s.split(/[\s,]+/).filter(Boolean))))
    .refine((a) => a.length > 0 && a.length <= 200 && a.every((p) => /^\d{6}$/.test(p)), 'List 6-digit PIN codes separated by commas'),
  tests: optText(40), tat: optText(40), slots: z.array(z.string().max(20)).max(8).default([]),
  phlebos: z.coerce.number().int().min(0).max(1000), capacity: z.coerce.number().int().min(0).max(5000).optional(),
  accName: text(120), ifsc: z.string().trim().toUpperCase().regex(/^[A-Z]{4}0[A-Z0-9]{6}$/, 'Enter a valid IFSC'),
  accNo: z.string().trim().regex(/^\d{9,18}$/, 'Account number must be 9–18 digits'),
  agree: z.literal('on'),
});

export type Booking = z.infer<typeof bookingSchema>;

export function fieldErrors(e: z.ZodError) {
  return Object.fromEntries(e.issues.map((i) => [i.path.join('.') || 'form', i.message]));
}
