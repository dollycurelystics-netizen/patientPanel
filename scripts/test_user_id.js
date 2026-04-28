import { createClient } from '@supabase/supabase-js';

const supabaseUrl = 'https://owuxxxkcwuzinzsozbmd.supabase.co';
const supabaseKey = 'sb_publishable_o17cjfzmbnPHS1v5qoF40g_V258kSjE';
const supabase = createClient(supabaseUrl, supabaseKey);

async function testInsert() {
  const { data, error } = await supabase
    .from('appointments')
    .insert({
      user_id: 1, // Let's see if this errors out
      patient_id: 1,
      doctor_id: 1,
      hospital_id: 1,
      appointment_date: '2026-05-01',
      time_slot: '10:00 AM',
      status: 'Confirmed'
    })
    .select();
  console.log('Error:', error);
}
testInsert();
