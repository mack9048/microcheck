-- MicroCheck platform: core schema (Phase 1)
-- Roles: customer, lab_admin, lab_staff, phlebo, admin. Orders are routed to approved partner labs by PIN code.

create extension if not exists pgcrypto;

-- ───────────────────────── Types ─────────────────────────
create type public.app_role as enum ('customer', 'lab_admin', 'lab_staff', 'phlebo', 'admin');
create type public.lab_status as enum ('pending', 'changes_requested', 'approved', 'rejected', 'suspended');
create type public.order_status as enum (
  'booked',            -- created, waiting for payment (online) or routing (cash)
  'offered',           -- offered to a lab, waiting for accept
  'unassigned',        -- no lab accepted; admin must assign
  'lab_accepted',
  'phlebo_assigned',
  'on_the_way',
  'collected',
  'at_lab',
  'report_ready',
  'completed',
  'cancelled'
);
create type public.payment_mode as enum ('online', 'cash');
create type public.payment_status as enum ('pending', 'paid', 'failed', 'refunded');
create type public.offer_status as enum ('offered', 'accepted', 'declined', 'expired');

create table public.districts (name text primary key);
insert into public.districts(name) values
  ('Thiruvananthapuram'),('Kollam'),('Pathanamthitta'),('Alappuzha'),('Kottayam'),('Idukki'),('Ernakulam'),
  ('Thrissur'),('Palakkad'),('Malappuram'),('Kozhikode'),('Wayanad'),('Kannur'),('Kasaragod');

-- ───────────────────────── Labs ─────────────────────────
create table public.labs (
  id uuid primary key default gen_random_uuid(),
  ref text unique not null default ('LAB-' || upper(substr(replace(gen_random_uuid()::text, '-', ''), 1, 6))),
  name text not null,
  contact_name text not null,
  phone text not null check (phone ~ '^\+?[0-9]{10,13}$'),
  email text not null,
  district text not null references public.districts(name),
  address text not null,
  pincode text not null check (pincode ~ '^[0-9]{6}$'),
  nabl_no text,
  licence_no text not null,
  pathologist_name text not null,
  pathologist_reg text not null,
  gstin text,
  tests_offered text,
  report_tat text,
  slots text[] not null default '{}',
  phlebo_count int not null default 0 check (phlebo_count >= 0),
  daily_capacity int check (daily_capacity >= 0),
  status public.lab_status not null default 'pending',
  admin_note text,
  commission_pct numeric(5,2) not null default 15 check (commission_pct between 0 and 100),
  accepting boolean not null default true,
  created_at timestamptz not null default now(),
  approved_at timestamptz,
  approved_by uuid
);

create table public.lab_pincodes (
  lab_id uuid not null references public.labs(id) on delete cascade,
  pincode text not null check (pincode ~ '^[0-9]{6}$'),
  primary key (lab_id, pincode)
);
create index on public.lab_pincodes(pincode);

create table public.lab_documents (
  id uuid primary key default gen_random_uuid(),
  lab_id uuid not null references public.labs(id) on delete cascade,
  kind text not null check (kind in ('nabl', 'licence', 'pathologist', 'gst', 'menu', 'photo', 'other')),
  storage_path text not null,
  verified boolean not null default false,
  created_at timestamptz not null default now()
);

-- Bank details: admin-only table, never exposed to lab staff or the public.
create table public.lab_bank_accounts (
  lab_id uuid primary key references public.labs(id) on delete cascade,
  holder_name text not null,
  account_no text not null,
  ifsc text not null check (ifsc ~ '^[A-Z]{4}0[A-Z0-9]{6}$'),
  razorpay_account_id text,
  updated_at timestamptz not null default now()
);

-- ───────────────────────── People ─────────────────────────
create table public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  full_name text,
  phone text,
  role public.app_role not null default 'customer',
  lab_id uuid references public.labs(id),
  created_at timestamptz not null default now(),
  check ((role in ('lab_admin', 'lab_staff', 'phlebo')) = (lab_id is not null))
);

create table public.phlebotomists (
  id uuid primary key default gen_random_uuid(),
  lab_id uuid not null references public.labs(id) on delete cascade,
  profile_id uuid unique references public.profiles(id),
  name text not null,
  phone text not null,
  active boolean not null default true,
  created_at timestamptz not null default now()
);

create table public.addresses (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  label text,
  line text not null,
  landmark text,
  district text not null references public.districts(name),
  pincode text not null check (pincode ~ '^[0-9]{6}$'),
  created_at timestamptz not null default now()
);

create table public.family_members (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  name text not null,
  age int check (age between 0 and 120),
  sex text check (sex in ('male', 'female', 'other')),
  created_at timestamptz not null default now()
);

-- ───────────────────────── Catalogue ─────────────────────────
create table public.packages (
  id text primary key,
  category text not null,
  name text not null,
  tag text,
  tests_count int not null check (tests_count > 0),
  report_hours int not null check (report_hours > 0),
  includes text[] not null default '{}',
  fasting boolean not null default false,
  price int not null check (price > 0),          -- rupees, what the customer pays
  mrp int not null check (mrp >= price),
  active boolean not null default true,
  sort int not null default 100
);

-- Which approved labs can run which packages. A lab with no rows here is treated as offering every package.
create table public.lab_packages (
  lab_id uuid not null references public.labs(id) on delete cascade,
  package_id text not null references public.packages(id) on delete cascade,
  active boolean not null default true,
  primary key (lab_id, package_id)
);

-- ───────────────────────── Orders ─────────────────────────
create sequence public.order_code_seq start 1001;

create table public.orders (
  id uuid primary key default gen_random_uuid(),
  code text unique not null default ('MC-' || nextval('public.order_code_seq')),
  customer_id uuid references public.profiles(id),
  patient_name text not null,
  patient_age int check (patient_age between 0 and 120),
  patient_sex text check (patient_sex in ('male', 'female', 'other')),
  phone text not null check (phone ~ '^\+?[0-9]{10,13}$'),
  address_line text not null,
  landmark text,
  district text not null references public.districts(name),
  pincode text not null check (pincode ~ '^[0-9]{6}$'),
  slot_date date not null,
  slot text not null,
  status public.order_status not null default 'booked',
  payment_mode public.payment_mode not null,
  payment_status public.payment_status not null default 'pending',
  mrp_total int not null,
  subtotal int not null,
  online_discount int not null default 0,
  total int not null check (total >= 0),
  lab_id uuid references public.labs(id),
  phlebo_id uuid references public.phlebotomists(id),
  collection_otp text not null default lpad((floor(random() * 10000))::int::text, 4, '0'),
  notes text,
  cancel_reason text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index on public.orders(status);
create index on public.orders(lab_id, status);
create index on public.orders(customer_id);

create table public.order_items (
  order_id uuid not null references public.orders(id) on delete cascade,
  package_id text not null references public.packages(id),
  name text not null,
  price int not null,
  mrp int not null,
  primary key (order_id, package_id)
);

create table public.order_offers (
  id uuid primary key default gen_random_uuid(),
  order_id uuid not null references public.orders(id) on delete cascade,
  lab_id uuid not null references public.labs(id),
  status public.offer_status not null default 'offered',
  offered_at timestamptz not null default now(),
  expires_at timestamptz not null default now() + interval '10 minutes',
  responded_at timestamptz,
  unique (order_id, lab_id)
);
create index on public.order_offers(lab_id, status);

create table public.order_events (
  id bigserial primary key,
  order_id uuid not null references public.orders(id) on delete cascade,
  status public.order_status not null,
  note text,
  actor uuid,
  created_at timestamptz not null default now()
);
create index on public.order_events(order_id, created_at);

create table public.samples (
  id uuid primary key default gen_random_uuid(),
  order_id uuid not null references public.orders(id) on delete cascade,
  barcode text unique not null,
  tube text,
  collected_at timestamptz not null default now()
);

create table public.reports (
  id uuid primary key default gen_random_uuid(),
  order_id uuid not null unique references public.orders(id) on delete cascade,
  storage_path text not null,
  approved_by_pathologist text,
  released_at timestamptz,
  created_at timestamptz not null default now()
);

create table public.report_values (
  id bigserial primary key,
  report_id uuid not null references public.reports(id) on delete cascade,
  test_name text not null,
  value numeric,
  value_text text,
  unit text,
  ref_low numeric,
  ref_high numeric,
  flag text check (flag in ('low', 'normal', 'high', 'borderline'))
);

-- ───────────────────────── Money ─────────────────────────
create table public.payments (
  id uuid primary key default gen_random_uuid(),
  order_id uuid not null references public.orders(id) on delete cascade,
  provider text not null default 'razorpay',
  provider_order_id text unique,
  provider_payment_id text unique,
  amount int not null,
  status public.payment_status not null default 'pending',
  raw jsonb,
  created_at timestamptz not null default now()
);

create table public.payouts (
  id uuid primary key default gen_random_uuid(),
  lab_id uuid not null references public.labs(id),
  period_start date not null,
  period_end date not null,
  gross int not null,
  commission int not null,
  net int not null,
  status text not null default 'pending' check (status in ('pending', 'paid', 'held')),
  paid_at timestamptz,
  unique (lab_id, period_start)
);

-- ───────────────────────── Clubs ─────────────────────────
create table public.clubs (
  id text primary key,
  name text not null,
  status text not null default 'coming_soon' check (status in ('open', 'coming_soon', 'closed'))
);
create table public.club_plans (
  id text primary key,
  club_id text not null references public.clubs(id),
  tier int not null,
  name text not null,
  description text,
  active boolean not null default true
);
create table public.club_memberships (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references public.profiles(id),
  plan_id text not null references public.club_plans(id),
  name text not null,
  phone text not null,
  status text not null default 'requested' check (status in ('requested', 'active', 'paused', 'ended')),
  created_at timestamptz not null default now()
);
create table public.club_waitlist (
  id uuid primary key default gen_random_uuid(),
  club_id text not null references public.clubs(id),
  phone text not null,
  created_at timestamptz not null default now(),
  unique (club_id, phone)
);

-- ───────────────────────── Inbound forms ─────────────────────────
create table public.phlebo_applications (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  phone text not null,
  district text not null references public.districts(name),
  qualification text not null,
  experience text,
  two_wheeler boolean,
  areas text,
  status text not null default 'new' check (status in ('new', 'contacted', 'placed', 'rejected')),
  created_at timestamptz not null default now()
);
create table public.contact_messages (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  phone text not null,
  topic text,
  message text not null,
  handled boolean not null default false,
  created_at timestamptz not null default now()
);
create table public.callback_requests (
  id uuid primary key default gen_random_uuid(),
  phone text not null,
  source text,
  handled boolean not null default false,
  created_at timestamptz not null default now()
);

create table public.audit_log (
  id bigserial primary key,
  actor uuid,
  action text not null,
  entity text not null,
  entity_id text,
  detail jsonb,
  created_at timestamptz not null default now()
);
