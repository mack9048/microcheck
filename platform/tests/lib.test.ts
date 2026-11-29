import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createHmac } from 'node:crypto';
import { verifyPaymentSignature, verifyWebhookSignature } from '../lib/razorpay.ts';
import { bookingSchema, labApplicationSchema, phone } from '../lib/validate.ts';

test('payment signature: accepts the right one, rejects tampering', () => {
  const sig = createHmac('sha256', 'secret').update('order_1|pay_1').digest('hex');
  assert.equal(verifyPaymentSignature('order_1', 'pay_1', sig, 'secret'), true);
  assert.equal(verifyPaymentSignature('order_1', 'pay_2', sig, 'secret'), false);
  assert.equal(verifyPaymentSignature('order_1', 'pay_1', 'short', 'secret'), false);
});

test('webhook signature is computed over the raw body', () => {
  const body = '{"event":"payment.captured"}';
  const sig = createHmac('sha256', 'whsec').update(body).digest('hex');
  assert.equal(verifyWebhookSignature(body, sig, 'whsec'), true);
  assert.equal(verifyWebhookSignature(body + ' ', sig, 'whsec'), false);
});

test('phone numbers are normalised to 91XXXXXXXXXX', () => {
  assert.equal(phone.parse('+91 98765 43210'), '919876543210');
  assert.equal(phone.parse('9876543210'), '919876543210');
  assert.equal(phone.safeParse('12345').success, false);
  assert.equal(phone.safeParse('1234567890').success, false); // Indian mobiles start 6-9
});

test('booking: valid input passes, bad district and empty cart fail', () => {
  const ok = { patient_name: 'Anjali', phone: '9876543210', address_line: 'Rose Villa', district: 'Ernakulam', pincode: '682030',
    slot_date: '2026-12-01', slot: '7-8 AM', payment_mode: 'online', package_ids: ['fb1'] };
  assert.equal(bookingSchema.safeParse(ok).success, true);
  assert.equal(bookingSchema.safeParse({ ...ok, district: 'Chennai' }).success, false);
  assert.equal(bookingSchema.safeParse({ ...ok, package_ids: [] }).success, false);
});

test('lab application: PIN list, IFSC and agreement are checked', () => {
  const ok = { labName: 'Lab', contact: 'A', phone: '9876543210', email: 'a@b.in', district: 'Ernakulam', address: 'x', pin: '682030',
    licence: 'L1', pathologist: 'Dr', pathReg: 'T1', pins: '682030, 682021 682021', phlebos: '3', accName: 'Lab', ifsc: 'sbin0000001', accNo: '123456789', agree: 'on' };
  const r = labApplicationSchema.parse(ok);
  assert.deepEqual(r.pins, ['682030', '682021']);
  assert.equal(r.ifsc, 'SBIN0000001');
  assert.equal(labApplicationSchema.safeParse({ ...ok, pins: '68203' }).success, false);
  assert.equal(labApplicationSchema.safeParse({ ...ok, agree: undefined }).success, false);
});
