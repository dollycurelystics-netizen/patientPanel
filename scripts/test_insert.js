import { createClient } from '@supabase/supabase-js';

const supabase = createClient('https://owuxxxkcwuzinzsozbmd.supabase.co', 'sb_publishable_o17cjfzmbnPHS1v5qoF40g_V258kSjE');

async function check() {
  const { data, error } = await supabase.from('appointments').select('*').limit(1);
  console.log(data);
  if (error) console.error(error);
}

check();
