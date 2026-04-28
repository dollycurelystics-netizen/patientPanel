import { createClient } from '@supabase/supabase-js';

const supabase = createClient(
  'https://owuxxxkcwuzinzsozbmd.supabase.co',
  'sb_publishable_o17cjfzmbnPHS1v5qoF40g_V258kSjE'
);

async function check() {
  console.log("Checking patients table...");
  const p = await supabase.from('patients').select('*').limit(1);
  console.log("Patients response:", p);

  console.log("Checking profiles table...");
  const pr = await supabase.from('profiles').select('*').limit(1);
  console.log("Profiles response:", pr);
}

check();
