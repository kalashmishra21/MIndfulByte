import { createClient } from '@supabase/supabase-js';

// This public key identifies the project; access is governed by RLS.
export const supabase = createClient(
  import.meta.env.VITE_SUPABASE_URL || 'https://esrahkpsdjzxyjakynwi.supabase.co',
  import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY || 'sb_publishable_KCJIWP1zwkT0cedNk8ypbA_wr0NciPz',
  { auth: { autoRefreshToken: true, persistSession: true, detectSessionInUrl: true } },
);
