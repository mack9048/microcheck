import { createClient } from '@supabase/supabase-js';
import { env } from '@/lib/env';

// Service-role client: bypasses row-level security. Use only in server code, only after validating input.
export function adminClient() {
  return createClient(env.supabaseUrl(), env.serviceRoleKey(), { auth: { persistSession: false, autoRefreshToken: false } });
}
