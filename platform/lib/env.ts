// Server-only configuration. Throws a clear error when a required variable is missing.
function need(name: string): string {
  const v = process.env[name];
  if (!v) throw new Error(`Missing environment variable ${name}. See .env.example.`);
  return v;
}
export const env = {
  supabaseUrl: () => need('NEXT_PUBLIC_SUPABASE_URL'),
  supabaseAnonKey: () => need('NEXT_PUBLIC_SUPABASE_ANON_KEY'),
  serviceRoleKey: () => need('SUPABASE_SERVICE_ROLE_KEY'),
  razorpayKeyId: () => need('RAZORPAY_KEY_ID'),
  razorpayKeySecret: () => need('RAZORPAY_KEY_SECRET'),
  razorpayWebhookSecret: () => need('RAZORPAY_WEBHOOK_SECRET'),
  siteOrigins: () => (process.env.SITE_ORIGINS ?? '').split(',').map((s) => s.trim()).filter(Boolean),
};
