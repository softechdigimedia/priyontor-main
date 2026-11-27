import { createClient } from '@supabase/supabase-js';

console.log("SUPABASE_URL:", process.env.SUPABASE_URL ? "found" : "MISSING");
console.log("SERVICE_ROLE_KEY:", process.env.SUPABASE_SERVICE_ROLE_KEY ? "found" : "MISSING");

export const supabaseAdmin = createClient(
  process.env.SUPABASE_URL,
  process.env.SUPABASE_SERVICE_ROLE_KEY,
  { auth: { persistSession: false } }

  
);
