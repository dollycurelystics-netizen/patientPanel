import { createClient } from '@supabase/supabase-js';

const supabase = createClient('https://owuxxxkcwuzinzsozbmd.supabase.co', 'sb_publishable_o17cjfzmbnPHS1v5qoF40g_V258kSjE');

async function check() {
  const { data, error } = await supabase.from('appointments').select('*').limit(1);
  console.log('Error:', error);
  if (data && data.length > 0) {
    console.log('Columns:', Object.keys(data[0]));
  } else {
    // If no data, we can't get columns this way easily, let's just insert one fake and see if it fails on user_id
    const { error: insertError } = await supabase.from('appointments').insert({ user_id: '11111111-1111-1111-1111-111111111111' }).select();
    console.log('Insert error with user_id:', insertError);
  }
}

check();
