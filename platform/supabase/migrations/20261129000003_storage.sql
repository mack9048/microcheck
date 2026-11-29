-- Private storage for lab documents and reports (Supabase only; skipped by the local test runner).
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types) values
  ('lab-documents', 'lab-documents', false, 5242880, array['application/pdf', 'image/jpeg', 'image/png', 'image/webp']),
  ('reports', 'reports', false, 10485760, array['application/pdf'])
on conflict (id) do nothing;

-- Files are stored under <lab_id>/... (documents) and <order_id>/... (reports).
create policy "admin reads lab documents" on storage.objects for select
  using (bucket_id = 'lab-documents' and public.is_admin());
create policy "lab reads own documents" on storage.objects for select
  using (bucket_id = 'lab-documents' and (storage.foldername(name))[1] = public.my_lab_id()::text);

create policy "lab uploads reports for its orders" on storage.objects for insert
  with check (bucket_id = 'reports' and public.is_lab_user()
    and exists (select 1 from public.orders o where o.id::text = (storage.foldername(name))[1] and o.lab_id = public.my_lab_id()));
create policy "reports readable with the order" on storage.objects for select
  using (bucket_id = 'reports' and exists (
    select 1 from public.reports r join public.orders o on o.id = r.order_id
    where o.id::text = (storage.foldername(name))[1]
      and (public.is_admin() or (o.lab_id = public.my_lab_id() and public.is_lab_user()) or (o.customer_id = auth.uid() and r.released_at is not null))));

-- Expire unanswered lab offers every minute (requires the pg_cron extension, enabled in the Supabase dashboard).
select cron.schedule('expire-lab-offers', '* * * * *', $$select public.expire_offers()$$);
