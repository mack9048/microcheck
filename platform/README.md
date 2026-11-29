# MicroCheck platform (Phase 1 backend)

Next.js 14 + Supabase. Bookings, lab partner onboarding, order routing to labs, phlebo visits, reports and payments.

## What's here

| Path | What it does |
|---|---|
| `supabase/migrations/…_core.sql` | Tables: labs (+ PIN codes, documents, bank), profiles & roles, catalogue, orders, offers, history, samples, reports, payments, payouts, clubs, inbound forms |
| `supabase/migrations/…_logic.sql` | Order workflow functions and row-level security (each role sees only its own data) |
| `supabase/migrations/…_storage.sql` | Private buckets for lab documents and reports, and the every-minute offer expiry job |
| `supabase/seed.sql` | Sample catalogue (same as the website), clubs and plans |
| `supabase/tests/` | End-to-end database test on a throwaway Postgres (`npm run db:test`) |
| `app/api/*` | API routes used by the website |
| `tests/` | Unit tests for validation and payment signatures (`npm test`) |

## Order flow

`booked` → (online: paid) → `offered` to the least-busy approved lab covering the PIN code → lab accepts within 10 min
(decline or timeout → next lab; none left → `unassigned`, admin assigns) → `phlebo_assigned` → `on_the_way` →
`collected` (customer's 4-digit OTP + tube barcodes) → `at_lab` → `report_ready` (pathologist named) → `completed`.
Every change is written to `order_events`.

## API

| Endpoint | Body | Notes |
|---|---|---|
| `POST /api/bookings` | patient, phone, address, district, pincode, slot, `payment_mode` (`online`/`cash`), `package_ids` | Prices come from the database. Online returns a Razorpay order for Checkout. |
| `POST /api/payments/razorpay/verify` | Checkout success payload | Verifies the signature, marks paid, routes the order. |
| `POST /api/payments/razorpay/webhook` | Razorpay event | Set the webhook URL in Razorpay for `payment.captured`. Idempotent. |
| `POST /api/lab-applications` | multipart form from `partner.html` | Creates a pending lab with PIN codes, bank details and documents. |
| `POST /api/phlebo-applications`, `/api/contact`, `/api/callbacks`, `/api/club-requests` | JSON | Inbound forms for the admin. |

## Setup (client's accounts)

1. Create a Supabase project (region **Mumbai, ap-south-1**). Enable **pg_cron** under Database → Extensions.
2. Run the migrations and seed: `supabase link --project-ref <ref>` then `supabase db push` and run `supabase/seed.sql` in the SQL editor.
3. Auth → Providers → **Phone**: connect an SMS provider (e.g. MSG91 or Twilio) for OTP login.
4. Copy `.env.example` to `.env.local` and fill in the Supabase and Razorpay keys. Never commit them.
5. Make the first admin: in the SQL editor, `update profiles set role = 'admin' where phone = '91XXXXXXXXXX';` after that person signs in once.
6. Deploy to Vercel (region `bom1`) with the same environment variables. Set `SITE_ORIGINS` to the website's domain.

## Before launch

- Replace the sample prices in `seed.sql` with the real catalogue.
- Put a shared rate limiter (e.g. Upstash) in front of the public form endpoints.
- Legal review of privacy, terms and refund pages (DPDP Act 2023 consent for health data).
