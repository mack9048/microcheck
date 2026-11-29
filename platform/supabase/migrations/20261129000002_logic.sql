-- MicroCheck platform: access helpers, order workflow functions, row-level security.
-- All state changes to orders go through the functions below; tables have no direct write policies.

-- ───────────────────────── Helpers ─────────────────────────
create or replace function public.my_role() returns public.app_role
language sql stable security definer set search_path = public as $$
  select role from public.profiles where id = auth.uid()
$$;

create or replace function public.is_admin() returns boolean
language sql stable security definer set search_path = public as $$
  select coalesce((select role = 'admin' from public.profiles where id = auth.uid()), false)
$$;

create or replace function public.my_lab_id() returns uuid
language sql stable security definer set search_path = public as $$
  select lab_id from public.profiles where id = auth.uid() and role in ('lab_admin', 'lab_staff', 'phlebo')
$$;

create or replace function public.my_phlebo_id() returns uuid
language sql stable security definer set search_path = public as $$
  select id from public.phlebotomists where profile_id = auth.uid() and active
$$;

create or replace function public.is_lab_user() returns boolean
language sql stable security definer set search_path = public as $$
  select coalesce((select role in ('lab_admin', 'lab_staff') from public.profiles where id = auth.uid()), false)
$$;

-- New sign-ups get a customer profile.
create or replace function public.handle_new_user() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  insert into public.profiles (id, phone, full_name)
  values (new.id, new.phone, new.raw_user_meta_data ->> 'full_name')
  on conflict (id) do nothing;
  return new;
end $$;
create trigger on_auth_user_created after insert on auth.users
  for each row execute function public.handle_new_user();

-- Order history: every status change is logged with who made it.
create or replace function public.log_order_status() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if tg_op = 'INSERT' or new.status is distinct from old.status then
    insert into public.order_events (order_id, status, note, actor)
    values (new.id, new.status, current_setting('mc.note', true), auth.uid());
  end if;
  new.updated_at := now();
  return new;
end $$;
create trigger orders_status_log before update on public.orders
  for each row execute function public.log_order_status();
create or replace function public.log_order_created() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  insert into public.order_events (order_id, status, note, actor) values (new.id, new.status, 'Order placed', auth.uid());
  return new;
end $$;
create trigger orders_created_log after insert on public.orders
  for each row execute function public.log_order_created();

create or replace function public._note(p text) returns void language sql as $$
  select set_config('mc.note', coalesce(p, ''), true)
$$;

-- ───────────────────────── Booking ─────────────────────────
-- Called by the API (service role) after validating input. Prices always come from the catalogue.
create or replace function public.create_order(p jsonb) returns public.orders
language plpgsql security definer set search_path = public as $$
declare
  ids text[] := array(select jsonb_array_elements_text(p -> 'package_ids'));
  v_mode public.payment_mode := (p ->> 'payment_mode')::public.payment_mode;
  v_sub int; v_mrp int; v_cnt int; v_disc int;
  o public.orders;
begin
  if coalesce(array_length(ids, 1), 0) = 0 then raise exception 'NO_ITEMS'; end if;
  select count(*), sum(price), sum(mrp) into v_cnt, v_sub, v_mrp
    from public.packages where id = any(ids) and active;
  if v_cnt <> (select count(distinct x) from unnest(ids) x) then raise exception 'UNKNOWN_PACKAGE'; end if;
  if (p ->> 'slot_date')::date < current_date then raise exception 'SLOT_IN_PAST'; end if;
  v_disc := case when v_mode = 'online' then round(v_sub * 0.10) else 0 end;

  insert into public.orders (customer_id, patient_name, patient_age, patient_sex, phone, address_line, landmark,
    district, pincode, slot_date, slot, payment_mode, mrp_total, subtotal, online_discount, total, notes)
  values (nullif(p ->> 'customer_id', '')::uuid, p ->> 'patient_name', nullif(p ->> 'patient_age', '')::int,
    nullif(p ->> 'patient_sex', ''), p ->> 'phone', p ->> 'address_line', nullif(p ->> 'landmark', ''),
    p ->> 'district', p ->> 'pincode', (p ->> 'slot_date')::date, p ->> 'slot', v_mode,
    v_mrp, v_sub, v_disc, v_sub - v_disc, nullif(p ->> 'notes', ''))
  returning * into o;

  insert into public.order_items (order_id, package_id, name, price, mrp)
    select o.id, id, name, price, mrp from public.packages where id = any(ids);

  -- Cash orders go to a lab straight away; online orders wait for payment (see mark_paid).
  if v_mode = 'cash' then perform public.route_order(o.id); end if;
  select * into o from public.orders where id = o.id;
  return o;
end $$;

-- Offer the order to the best available lab: approved, accepting, covers the PIN code, runs every package,
-- not offered this order before; least busy first.
create or replace function public.route_order(p_order uuid) returns uuid
language plpgsql security definer set search_path = public as $$
declare o public.orders; v_lab uuid;
begin
  select * into o from public.orders where id = p_order for update;
  if o.status not in ('booked', 'offered', 'unassigned') then return o.lab_id; end if;
  select l.id into v_lab
  from public.labs l
  join public.lab_pincodes lp on lp.lab_id = l.id and lp.pincode = o.pincode
  where l.status = 'approved' and l.accepting
    and not exists (select 1 from public.order_offers f where f.order_id = o.id and f.lab_id = l.id)
    and (not exists (select 1 from public.lab_packages x where x.lab_id = l.id)
         or not exists (select 1 from public.order_items i where i.order_id = o.id
                        and not exists (select 1 from public.lab_packages x where x.lab_id = l.id and x.package_id = i.package_id and x.active)))
  order by (select count(*) from public.orders b where b.lab_id = l.id and b.status in ('lab_accepted', 'phlebo_assigned', 'on_the_way', 'collected', 'at_lab')), l.created_at
  limit 1;

  if v_lab is null then
    perform public._note('No partner lab available for ' || o.pincode);
    update public.orders set status = 'unassigned' where id = o.id;
    return null;
  end if;
  insert into public.order_offers (order_id, lab_id) values (o.id, v_lab);
  perform public._note('Offered to lab');
  update public.orders set status = 'offered' where id = o.id;
  return v_lab;
end $$;

-- Lab accepts or declines an offer. Declining (or letting it expire) moves the order to the next lab.
create or replace function public.respond_offer(p_offer uuid, p_accept boolean) returns public.order_status
language plpgsql security definer set search_path = public as $$
declare f public.order_offers; s public.order_status;
begin
  select * into f from public.order_offers where id = p_offer for update;
  if f.id is null or f.lab_id is distinct from public.my_lab_id() or not public.is_lab_user() then raise exception 'NOT_ALLOWED'; end if;
  if f.status <> 'offered' or f.expires_at < now() then raise exception 'OFFER_CLOSED'; end if;
  update public.order_offers set status = case when p_accept then 'accepted' else 'declined' end::public.offer_status, responded_at = now() where id = f.id;
  if p_accept then
    perform public._note('Accepted by lab');
    update public.orders set lab_id = f.lab_id, status = 'lab_accepted' where id = f.order_id and status = 'offered';
  else
    perform public.route_order(f.order_id);
  end if;
  select status into s from public.orders where id = f.order_id;
  return s;
end $$;

-- Run every minute (pg_cron): expire unanswered offers and re-route.
create or replace function public.expire_offers() returns int
language plpgsql security definer set search_path = public as $$
declare r record; n int := 0;
begin
  for r in update public.order_offers set status = 'expired', responded_at = now()
           where status = 'offered' and expires_at < now() returning order_id loop
    perform public.route_order(r.order_id); n := n + 1;
  end loop;
  return n;
end $$;

create or replace function public.admin_assign_lab(p_order uuid, p_lab uuid) returns void
language plpgsql security definer set search_path = public as $$
begin
  if not public.is_admin() then raise exception 'NOT_ALLOWED'; end if;
  if not exists (select 1 from public.labs where id = p_lab and status = 'approved') then raise exception 'LAB_NOT_APPROVED'; end if;
  update public.order_offers set status = 'expired', responded_at = now() where order_id = p_order and status = 'offered';
  perform public._note('Assigned by admin');
  update public.orders set lab_id = p_lab, status = 'lab_accepted'
   where id = p_order and status in ('booked', 'offered', 'unassigned', 'lab_accepted');
  if not found then raise exception 'BAD_STATUS'; end if;
end $$;

-- ───────────────────────── Lab & phlebo workflow ─────────────────────────
create or replace function public.assign_phlebo(p_order uuid, p_phlebo uuid) returns void
language plpgsql security definer set search_path = public as $$
begin
  if not public.is_lab_user() then raise exception 'NOT_ALLOWED'; end if;
  if not exists (select 1 from public.phlebotomists where id = p_phlebo and lab_id = public.my_lab_id() and active) then raise exception 'BAD_PHLEBO'; end if;
  perform public._note('Phlebotomist assigned');
  update public.orders set phlebo_id = p_phlebo, status = 'phlebo_assigned'
   where id = p_order and lab_id = public.my_lab_id() and status in ('lab_accepted', 'phlebo_assigned');
  if not found then raise exception 'BAD_STATUS'; end if;
end $$;

create or replace function public.start_visit(p_order uuid) returns void
language plpgsql security definer set search_path = public as $$
begin
  perform public._note('Phlebotomist on the way');
  update public.orders set status = 'on_the_way'
   where id = p_order and phlebo_id = public.my_phlebo_id() and status = 'phlebo_assigned';
  if not found then raise exception 'NOT_ALLOWED'; end if;
end $$;

-- The customer reads the OTP to the phlebo at the door; samples are recorded by barcode.
create or replace function public.confirm_collection(p_order uuid, p_otp text, p_barcodes text[]) returns void
language plpgsql security definer set search_path = public as $$
declare o public.orders;
begin
  select * into o from public.orders where id = p_order for update;
  if o.id is null or o.phlebo_id is distinct from public.my_phlebo_id() then raise exception 'NOT_ALLOWED'; end if;
  if o.status not in ('phlebo_assigned', 'on_the_way') then raise exception 'BAD_STATUS'; end if;
  if o.collection_otp <> p_otp then raise exception 'WRONG_OTP'; end if;
  if coalesce(array_length(p_barcodes, 1), 0) = 0 then raise exception 'NO_SAMPLES'; end if;
  insert into public.samples (order_id, barcode) select o.id, b from unnest(p_barcodes) b;
  perform public._note(array_length(p_barcodes, 1) || ' sample(s) collected');
  update public.orders set status = 'collected' where id = o.id;
end $$;

create or replace function public.receive_at_lab(p_order uuid) returns void
language plpgsql security definer set search_path = public as $$
begin
  if not public.is_lab_user() then raise exception 'NOT_ALLOWED'; end if;
  perform public._note('Received at lab');
  update public.orders set status = 'at_lab' where id = p_order and lab_id = public.my_lab_id() and status = 'collected';
  if not found then raise exception 'BAD_STATUS'; end if;
end $$;

-- p_values: [{"test_name","value","unit","ref_low","ref_high","flag"}]
create or replace function public.release_report(p_order uuid, p_path text, p_pathologist text, p_values jsonb default '[]') returns uuid
language plpgsql security definer set search_path = public as $$
declare r uuid;
begin
  if not public.is_lab_user() then raise exception 'NOT_ALLOWED'; end if;
  if not exists (select 1 from public.orders where id = p_order and lab_id = public.my_lab_id() and status = 'at_lab') then raise exception 'BAD_STATUS'; end if;
  if coalesce(p_pathologist, '') = '' then raise exception 'PATHOLOGIST_REQUIRED'; end if;
  insert into public.reports (order_id, storage_path, approved_by_pathologist, released_at)
  values (p_order, p_path, p_pathologist, now()) returning id into r;
  insert into public.report_values (report_id, test_name, value, value_text, unit, ref_low, ref_high, flag)
    select r, v ->> 'test_name', nullif(v ->> 'value', '')::numeric, v ->> 'value_text', v ->> 'unit',
           nullif(v ->> 'ref_low', '')::numeric, nullif(v ->> 'ref_high', '')::numeric, v ->> 'flag'
    from jsonb_array_elements(p_values) v;
  perform public._note('Report released');
  update public.orders set status = 'report_ready' where id = p_order;
  return r;
end $$;

-- ───────────────────────── Payments & cancellation ─────────────────────────
-- Called by the payment webhook (service role) after the signature is verified.
create or replace function public.mark_paid(p_order uuid, p_provider_order text, p_provider_payment text, p_amount int, p_raw jsonb) returns void
language plpgsql security definer set search_path = public as $$
declare o public.orders;
begin
  select * into o from public.orders where id = p_order for update;
  if o.id is null then raise exception 'NO_ORDER'; end if;
  if o.payment_status = 'paid' then return; end if;           -- webhooks can arrive twice
  if p_amount <> o.total * 100 then raise exception 'AMOUNT_MISMATCH'; end if;  -- Razorpay amounts are in paise
  update public.payments set provider_payment_id = p_provider_payment, status = 'paid', raw = p_raw
   where provider_order_id = p_provider_order;
  if not found then
    insert into public.payments (order_id, provider_order_id, provider_payment_id, amount, status, raw)
    values (o.id, p_provider_order, p_provider_payment, p_amount, 'paid', p_raw);
  end if;
  perform public._note('Payment received');
  update public.orders set payment_status = 'paid' where id = o.id;
  if o.status = 'booked' then perform public.route_order(o.id); end if;
end $$;

create or replace function public.cancel_order(p_order uuid, p_reason text) returns void
language plpgsql security definer set search_path = public as $$
declare o public.orders;
begin
  select * into o from public.orders where id = p_order for update;
  if o.id is null then raise exception 'NO_ORDER'; end if;
  if not (public.is_admin() or (o.customer_id = auth.uid() and o.status in ('booked', 'offered', 'unassigned', 'lab_accepted', 'phlebo_assigned'))) then
    raise exception 'NOT_ALLOWED';
  end if;
  if o.status in ('report_ready', 'completed', 'cancelled') then raise exception 'BAD_STATUS'; end if;
  update public.order_offers set status = 'expired', responded_at = now() where order_id = o.id and status = 'offered';
  perform public._note(coalesce(p_reason, 'Cancelled'));
  update public.orders set status = 'cancelled', cancel_reason = p_reason where id = o.id;
end $$;

-- The customer (and only the customer) can read their collection OTP.
create or replace function public.my_order_otp(p_order uuid) returns text
language sql stable security definer set search_path = public as $$
  select collection_otp from public.orders where id = p_order and customer_id = auth.uid()
$$;

create or replace function public.review_lab(p_lab uuid, p_status public.lab_status, p_note text, p_commission numeric default null) returns void
language plpgsql security definer set search_path = public as $$
begin
  if not public.is_admin() then raise exception 'NOT_ALLOWED'; end if;
  update public.labs set status = p_status, admin_note = p_note,
    commission_pct = coalesce(p_commission, commission_pct),
    approved_at = case when p_status = 'approved' then now() else approved_at end,
    approved_by = case when p_status = 'approved' then auth.uid() else approved_by end
  where id = p_lab;
  insert into public.audit_log (actor, action, entity, entity_id, detail)
  values (auth.uid(), 'review_lab', 'labs', p_lab::text, jsonb_build_object('status', p_status, 'note', p_note));
end $$;

-- ───────────────────────── Function permissions ─────────────────────────
revoke execute on all functions in schema public from public, anon, authenticated;
grant execute on function public.my_role(), public.is_admin(), public.my_lab_id(), public.my_phlebo_id(), public.is_lab_user() to authenticated;
grant execute on function public.respond_offer(uuid, boolean), public.admin_assign_lab(uuid, uuid), public.assign_phlebo(uuid, uuid),
  public.start_visit(uuid), public.confirm_collection(uuid, text, text[]), public.receive_at_lab(uuid),
  public.release_report(uuid, text, text, jsonb), public.cancel_order(uuid, text), public.my_order_otp(uuid),
  public.review_lab(uuid, public.lab_status, text, numeric) to authenticated;
grant execute on function public.create_order(jsonb), public.route_order(uuid), public.expire_offers(), public.mark_paid(uuid, text, text, int, jsonb) to service_role;

-- ───────────────────────── Row-level security ─────────────────────────
do $$ declare t text; begin
  for t in select tablename from pg_tables where schemaname = 'public' loop
    execute format('alter table public.%I enable row level security', t);
  end loop;
end $$;

-- Public catalogue
create policy "read districts" on public.districts for select using (true);
create policy "read active packages" on public.packages for select using (active or public.is_admin());
create policy "read clubs" on public.clubs for select using (true);
create policy "read club plans" on public.club_plans for select using (active or public.is_admin());
create policy "admin manages packages" on public.packages for all using (public.is_admin()) with check (public.is_admin());

-- People
create policy "own profile" on public.profiles for select using (id = auth.uid() or public.is_admin()
  or (lab_id is not null and lab_id = public.my_lab_id() and public.my_role() = 'lab_admin'));
create policy "admin manages profiles" on public.profiles for update using (public.is_admin()) with check (public.is_admin());
create policy "own addresses" on public.addresses for all using (user_id = auth.uid()) with check (user_id = auth.uid());
create policy "own family" on public.family_members for all using (user_id = auth.uid()) with check (user_id = auth.uid());

-- Labs
create policy "lab reads itself" on public.labs for select using (id = public.my_lab_id() or public.is_admin());
create policy "admin manages labs" on public.labs for update using (public.is_admin()) with check (public.is_admin());
create policy "lab pincodes read" on public.lab_pincodes for select using (lab_id = public.my_lab_id() or public.is_admin());
create policy "lab admin edits pincodes" on public.lab_pincodes for all
  using (public.is_admin() or (lab_id = public.my_lab_id() and public.my_role() = 'lab_admin'))
  with check (public.is_admin() or (lab_id = public.my_lab_id() and public.my_role() = 'lab_admin'));
create policy "lab packages" on public.lab_packages for all
  using (public.is_admin() or (lab_id = public.my_lab_id() and public.my_role() = 'lab_admin'))
  with check (public.is_admin() or (lab_id = public.my_lab_id() and public.my_role() = 'lab_admin'));
create policy "lab documents read" on public.lab_documents for select using (lab_id = public.my_lab_id() or public.is_admin());
create policy "admin verifies documents" on public.lab_documents for update using (public.is_admin()) with check (public.is_admin());
create policy "bank details admin only" on public.lab_bank_accounts for all using (public.is_admin()) with check (public.is_admin());
create policy "phlebos read" on public.phlebotomists for select
  using (public.is_admin() or lab_id = public.my_lab_id());
create policy "lab admin manages phlebos" on public.phlebotomists for all
  using (public.is_admin() or (lab_id = public.my_lab_id() and public.my_role() = 'lab_admin'))
  with check (public.is_admin() or (lab_id = public.my_lab_id() and public.my_role() = 'lab_admin'));

-- Orders: customer sees own, lab sees its orders and open offers, phlebo sees assigned visits, admin sees all.
create policy "orders visible" on public.orders for select using (
  public.is_admin()
  or customer_id = auth.uid()
  or (lab_id is not null and lab_id = public.my_lab_id() and public.is_lab_user())
  or (phlebo_id is not null and phlebo_id = public.my_phlebo_id())
  or (public.is_lab_user() and exists (select 1 from public.order_offers f where f.order_id = orders.id and f.lab_id = public.my_lab_id() and f.status = 'offered'))
);
-- Defence in depth: these tables change only through the workflow functions above.
revoke insert, update, delete on public.orders, public.order_items, public.order_offers, public.order_events, public.samples,
  public.reports, public.report_values, public.payments, public.payouts, public.labs, public.lab_documents, public.lab_bank_accounts,
  public.profiles, public.audit_log from anon, authenticated;
grant update on public.labs, public.lab_documents, public.lab_bank_accounts, public.profiles to authenticated;  -- admin only, enforced by policies
grant insert, delete on public.lab_bank_accounts to authenticated;                                                    -- admin only, enforced by policy
-- The collection OTP is readable only through my_order_otp(): hide the column from API roles.
revoke select on public.orders from anon, authenticated;
grant select (id, code, customer_id, patient_name, patient_age, patient_sex, phone, address_line, landmark, district, pincode,
  slot_date, slot, status, payment_mode, payment_status, mrp_total, subtotal, online_discount, total, lab_id, phlebo_id,
  notes, cancel_reason, created_at, updated_at) on public.orders to authenticated;

create policy "items follow order" on public.order_items for select using (exists (select 1 from public.orders o where o.id = order_id));
create policy "events follow order" on public.order_events for select using (exists (select 1 from public.orders o where o.id = order_id));
create policy "offers to my lab" on public.order_offers for select using (public.is_admin() or lab_id = public.my_lab_id());
create policy "samples follow order" on public.samples for select using (exists (select 1 from public.orders o where o.id = order_id));
create policy "reports follow order" on public.reports for select using (
  exists (select 1 from public.orders o where o.id = order_id)
  and (released_at is not null or public.is_lab_user() or public.is_admin()));
create policy "report values follow report" on public.report_values for select using (exists (select 1 from public.reports r where r.id = report_id));
create policy "payments follow order" on public.payments for select using (exists (select 1 from public.orders o where o.id = order_id and (o.customer_id = auth.uid() or public.is_admin())));
create policy "payouts" on public.payouts for select using (public.is_admin() or lab_id = public.my_lab_id() and public.my_role() = 'lab_admin');

-- Clubs and inbound forms (written by the API with the service role)
create policy "own memberships" on public.club_memberships for select using (user_id = auth.uid() or public.is_admin());
create policy "admin waitlist" on public.club_waitlist for select using (public.is_admin());
create policy "admin phlebo apps" on public.phlebo_applications for all using (public.is_admin()) with check (public.is_admin());
create policy "admin messages" on public.contact_messages for all using (public.is_admin()) with check (public.is_admin());
create policy "admin callbacks" on public.callback_requests for all using (public.is_admin()) with check (public.is_admin());
create policy "admin audit" on public.audit_log for select using (public.is_admin());
