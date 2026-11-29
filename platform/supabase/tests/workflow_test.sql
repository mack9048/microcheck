-- End-to-end test of the order workflow and access rules. Run with: npm run db:test
\set ON_ERROR_STOP on
\set QUIET on
set client_min_messages = warning;

-- Helpers to act as a signed-in user, as the server (service role), or to expect a failure.
create or replace function pg_temp.as_user(uid uuid) returns void language plpgsql as $$
begin perform set_config('request.jwt.claim.sub', coalesce(uid::text, ''), false); execute 'set role authenticated'; end $$;
create or replace function pg_temp.as_server() returns void language plpgsql as $$
begin perform set_config('request.jwt.claim.sub', '', false); execute 'set role service_role'; end $$;
create or replace function pg_temp.check(ok boolean, msg text) returns void language plpgsql as $$
begin if not coalesce(ok, false) then raise exception 'FAIL: %', msg; end if; raise notice 'ok  %', msg; end $$;
create or replace function pg_temp.fails(stmt text, expect text, msg text) returns void language plpgsql as $$
begin
  begin execute stmt; exception when others then
    if sqlerrm ~ expect then raise notice 'ok  % (%)', msg, sqlerrm; return; end if;
    raise exception 'FAIL: % — expected %, got %', msg, expect, sqlerrm;
  end;
  raise exception 'FAIL: % — statement succeeded but should have failed', msg;
end $$;
set client_min_messages = notice;

-- ── Fixtures (as superuser) ──
insert into auth.users (id, phone) values
  ('00000000-0000-0000-0000-0000000000a1', '919000000001'),   -- admin
  ('00000000-0000-0000-0000-0000000000c1', '919000000002'),   -- customer Anjali
  ('00000000-0000-0000-0000-0000000000c2', '919000000003'),   -- another customer
  ('00000000-0000-0000-0000-0000000000b1', '919000000004'),   -- CityCare lab admin
  ('00000000-0000-0000-0000-0000000000b2', '919000000005'),   -- Malabar lab admin
  ('00000000-0000-0000-0000-0000000000d1', '919000000006');   -- CityCare phlebo
select pg_temp.check((select count(*) from public.profiles) = 6, 'sign-up creates a customer profile');

insert into public.labs (id, name, contact_name, phone, email, district, address, pincode, licence_no, pathologist_name, pathologist_reg, status, created_at) values
  ('10000000-0000-0000-0000-000000000001', 'CityCare Diagnostics', 'Arun', '9000000011', 'c@x.in', 'Ernakulam', 'Kakkanad', '682030', 'L1', 'Dr A', 'TCMC1', 'approved', now() - interval '2 days'),
  ('10000000-0000-0000-0000-000000000002', 'Malabar Lab', 'Faizal', '9000000012', 'm@x.in', 'Ernakulam', 'Edappally', '682024', 'L2', 'Dr B', 'TCMC2', 'approved', now() - interval '1 day'),
  ('10000000-0000-0000-0000-000000000003', 'Pending Lab', 'Nisha', '9000000013', 'p@x.in', 'Ernakulam', 'Aluva', '683101', 'L3', 'Dr C', 'TCMC3', 'pending', now());
insert into public.lab_pincodes values
  ('10000000-0000-0000-0000-000000000001', '682030'), ('10000000-0000-0000-0000-000000000002', '682030'), ('10000000-0000-0000-0000-000000000003', '682030');
insert into public.lab_bank_accounts (lab_id, holder_name, account_no, ifsc) values ('10000000-0000-0000-0000-000000000001', 'CityCare', '1234567890', 'SBIN0000001');
update public.profiles set role = 'admin' where id = '00000000-0000-0000-0000-0000000000a1';
update public.profiles set role = 'lab_admin', lab_id = '10000000-0000-0000-0000-000000000001' where id = '00000000-0000-0000-0000-0000000000b1';
update public.profiles set role = 'lab_admin', lab_id = '10000000-0000-0000-0000-000000000002' where id = '00000000-0000-0000-0000-0000000000b2';
update public.profiles set role = 'phlebo', lab_id = '10000000-0000-0000-0000-000000000001' where id = '00000000-0000-0000-0000-0000000000d1';
insert into public.phlebotomists (id, lab_id, profile_id, name, phone) values
  ('20000000-0000-0000-0000-000000000001', '10000000-0000-0000-0000-000000000001', '00000000-0000-0000-0000-0000000000d1', 'Rahul K', '9000000021');

-- ── 1. Cash booking is routed to an approved lab straight away ──
select pg_temp.as_server();
select (public.create_order(jsonb_build_object('customer_id', '00000000-0000-0000-0000-0000000000c1', 'patient_name', 'Anjali M',
  'phone', '919000000002', 'address_line', 'Rose Villa', 'district', 'Ernakulam', 'pincode', '682030', 'slot_date', current_date + 1,
  'slot', '7-8 AM', 'payment_mode', 'cash', 'package_ids', jsonb_build_array('fb1', 'th1')))).id as o1 \gset
reset role;
select pg_temp.check((select status = 'offered' and total = 1299 + 399 and online_discount = 0 from public.orders where id = :'o1'), 'cash order: prices from catalogue, offered to a lab');
select pg_temp.check((select lab_id from public.order_offers where order_id = :'o1') = '10000000-0000-0000-0000-000000000001', 'offered to the least busy, oldest approved lab covering the PIN');
select pg_temp.check(not exists (select 1 from public.order_offers where lab_id = '10000000-0000-0000-0000-000000000003'), 'pending lab never gets orders');
select id as off1 from public.order_offers where order_id = :'o1' \gset

-- ── 2. Access: customers and labs see only what they should ──
select pg_temp.as_user('00000000-0000-0000-0000-0000000000c1');
select pg_temp.check((select count(*) from public.orders) = 1, 'customer sees own order');
select pg_temp.fails('select collection_otp from public.orders', 'permission denied', 'customer cannot read OTP column directly');
select pg_temp.check(length(public.my_order_otp(:'o1')) = 4, 'customer reads own OTP via my_order_otp()');
select pg_temp.fails($$insert into public.orders (patient_name, phone, address_line, district, pincode, slot_date, slot, payment_mode, mrp_total, subtotal, total) values ('x','9000000000','x','Ernakulam','682030',current_date,'x','cash',1,1,1)$$, 'permission denied|row-level security', 'customer cannot insert orders directly');
select pg_temp.fails(format('update public.orders set total = 1 where id = %L', :'o1'), 'permission denied|row-level security', 'customer cannot edit orders');
reset role;
select pg_temp.as_user('00000000-0000-0000-0000-0000000000c2');
select pg_temp.check((select count(*) from public.orders) = 0, 'other customer sees nothing');
select pg_temp.check(public.my_order_otp(:'o1') is null, 'other customer cannot get the OTP');
reset role;
select pg_temp.as_user('00000000-0000-0000-0000-0000000000b2');
select pg_temp.check((select count(*) from public.orders) = 0, 'lab without the offer cannot see the order');
select pg_temp.fails(format('select public.respond_offer(%L, true)', :'off1'), 'NOT_ALLOWED', 'lab cannot accept another lab''s offer');
reset role;
select pg_temp.as_user('00000000-0000-0000-0000-0000000000b1');
select pg_temp.check((select count(*) from public.orders) = 1, 'offered lab can see the order details');
select pg_temp.check((select count(*) from public.lab_bank_accounts) = 0, 'lab admin cannot read bank details table');

-- ── 3. Decline moves the order to the next lab, which accepts ──
select pg_temp.check(public.respond_offer(:'off1', false) = 'offered', 'CityCare declines; order re-offered');
reset role;
select pg_temp.check((select lab_id from public.order_offers where order_id = :'o1' and status = 'offered') = '10000000-0000-0000-0000-000000000002', 'next lab gets the offer');
select id as off2 from public.order_offers where order_id = :'o1' and status = 'offered' \gset
select pg_temp.as_user('00000000-0000-0000-0000-0000000000b2');
select pg_temp.check(public.respond_offer(:'off2', true) = 'lab_accepted', 'Malabar accepts');
select pg_temp.fails(format('select public.respond_offer(%L, true)', :'off2'), 'OFFER_CLOSED', 'an offer cannot be answered twice');
reset role;
select pg_temp.as_user('00000000-0000-0000-0000-0000000000b1');
select pg_temp.check((select count(*) from public.orders) = 0, 'declining lab loses access to the order');
reset role;

-- ── 4. Full visit at CityCare: second order, accept, assign phlebo, OTP, samples, report ──
select pg_temp.as_server();
select (public.create_order(jsonb_build_object('customer_id', '00000000-0000-0000-0000-0000000000c1', 'patient_name', 'Anjali M',
  'phone', '919000000002', 'address_line', 'Rose Villa', 'district', 'Ernakulam', 'pincode', '682030', 'slot_date', current_date + 1,
  'slot', '7-8 AM', 'payment_mode', 'cash', 'package_ids', jsonb_build_array('db1')))).id as o2 \gset
reset role;
select id as off3 from public.order_offers where order_id = :'o2' and status = 'offered' \gset
select pg_temp.check((select lab_id from public.order_offers where id = :'off3') = '10000000-0000-0000-0000-000000000001', 'least busy lab (CityCare, 0 active) gets the next order');
select pg_temp.as_user('00000000-0000-0000-0000-0000000000b1');
select public.respond_offer(:'off3', true);
select public.assign_phlebo(:'o2', '20000000-0000-0000-0000-000000000001');
reset role;
select pg_temp.as_user('00000000-0000-0000-0000-0000000000d1');
select pg_temp.check((select count(*) from public.orders) = 1, 'phlebo sees only assigned visit');
select public.start_visit(:'o2');
select pg_temp.fails(format('select public.confirm_collection(%L, %L, array[%L])', :'o2', 'xxxx', 'BC1'), 'WRONG_OTP', 'wrong OTP is rejected');
reset role;
select collection_otp as otp from public.orders where id = :'o2' \gset
select pg_temp.as_user('00000000-0000-0000-0000-0000000000d1');
select public.confirm_collection(:'o2', :'otp', array['MC-BC-1', 'MC-BC-2']);
reset role;
select pg_temp.check((select count(*) from public.samples where order_id = :'o2') = 2, 'two barcoded samples recorded');
select pg_temp.as_user('00000000-0000-0000-0000-0000000000b1');
select pg_temp.fails(format('select public.release_report(%L, %L, %L)', :'o2', 'r.pdf', 'Dr A'), 'BAD_STATUS', 'report cannot be released before the sample reaches the lab');
select public.receive_at_lab(:'o2');
select public.release_report(:'o2', 'reports/o2.pdf', 'Dr A', '[{"test_name":"HbA1c","value":"6.1","unit":"%","ref_low":"4","ref_high":"5.6","flag":"high"}]');
reset role;
select pg_temp.as_user('00000000-0000-0000-0000-0000000000c1');
select pg_temp.check((select status from public.orders where id = :'o2') = 'report_ready', 'customer sees report ready');
select pg_temp.check((select count(*) from public.report_values) = 1, 'customer can read result values');
reset role;
select pg_temp.check((select array_agg(status::text order by id) from public.order_events where order_id = :'o2')
  = array['booked','offered','lab_accepted','phlebo_assigned','on_the_way','collected','at_lab','report_ready'], 'every status change is in the order history');

-- ── 5. Online payment: waits for payment, checks the amount, ignores duplicate webhooks ──
select pg_temp.as_server();
select (public.create_order(jsonb_build_object('patient_name', 'Guest', 'phone', '919111111111', 'address_line', 'X', 'district', 'Ernakulam',
  'pincode', '682030', 'slot_date', current_date + 2, 'slot', '8-9 AM', 'payment_mode', 'online', 'package_ids', jsonb_build_array('fb1')))).id as o3 \gset
reset role;
select pg_temp.check((select status = 'booked' and online_discount = 130 and total = 1169 from public.orders where id = :'o3'), 'online order: 10% off, waits for payment');
select pg_temp.as_server();
select pg_temp.fails(format('select public.mark_paid(%L, %L, %L, 100, null)', :'o3', 'order_A', 'pay_A'), 'AMOUNT_MISMATCH', 'wrong amount is rejected');
select public.mark_paid(:'o3', 'order_A', 'pay_A', 116900, '{}');
select public.mark_paid(:'o3', 'order_A', 'pay_A', 116900, '{}');
reset role;
select pg_temp.check((select payment_status = 'paid' and status = 'offered' from public.orders where id = :'o3'), 'paid order is routed to a lab');
select pg_temp.check((select count(*) from public.payments where order_id = :'o3') = 1, 'duplicate webhook does not double-record');

-- ── 6. Expired offers move on; no coverage goes to admin ──
update public.order_offers set expires_at = now() - interval '1 minute' where order_id = :'o3' and status = 'offered';
select pg_temp.as_server(); select public.expire_offers(); reset role;
select pg_temp.check((select count(*) from public.order_offers where order_id = :'o3') = 2, 'expired offer goes to the next lab');
select pg_temp.as_server();
select (public.create_order(jsonb_build_object('patient_name', 'Far away', 'phone', '919222222222', 'address_line', 'Hill', 'district', 'Wayanad',
  'pincode', '670645', 'slot_date', current_date + 1, 'slot', '7-8 AM', 'payment_mode', 'cash', 'package_ids', jsonb_build_array('th1')))).id as o4 \gset
reset role;
select pg_temp.check((select status from public.orders where id = :'o4') = 'unassigned', 'no lab covers the PIN: order waits for admin');
select pg_temp.as_user('00000000-0000-0000-0000-0000000000b1');
select pg_temp.fails(format('select public.admin_assign_lab(%L, %L)', :'o4', '10000000-0000-0000-0000-000000000001'), 'NOT_ALLOWED', 'only admin assigns manually');
reset role;
select pg_temp.as_user('00000000-0000-0000-0000-0000000000a1');
select public.admin_assign_lab(:'o4', '10000000-0000-0000-0000-000000000001');
select pg_temp.check((select count(*) from public.orders) = 4, 'admin sees all orders');
select pg_temp.check((select count(*) from public.lab_bank_accounts) = 1, 'admin can read bank details');
reset role;

-- ── 7. Bad input ──
select pg_temp.as_server();
select pg_temp.fails($$select public.create_order('{"patient_name":"x","phone":"9000000000","address_line":"x","district":"Ernakulam","pincode":"682030","slot_date":"2000-01-01","slot":"x","payment_mode":"cash","package_ids":["fb1"]}')$$, 'SLOT_IN_PAST', 'past slot rejected');
select pg_temp.fails($$select public.create_order('{"patient_name":"x","phone":"9000000000","address_line":"x","district":"Ernakulam","pincode":"682030","slot_date":"2999-01-01","slot":"x","payment_mode":"cash","package_ids":["nope"]}')$$, 'UNKNOWN_PACKAGE', 'unknown package rejected');
select pg_temp.fails($$select public.create_order('{"patient_name":"x","phone":"12","address_line":"x","district":"Ernakulam","pincode":"682030","slot_date":"2999-01-01","slot":"x","payment_mode":"cash","package_ids":["fb1"]}')$$, 'check constraint', 'bad phone rejected');
reset role;
reset role;
\echo 'ALL TESTS PASSED'
