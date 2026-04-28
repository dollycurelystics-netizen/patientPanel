import { createClient } from '@supabase/supabase-js';
import dotenv from 'dotenv';
dotenv.config();

const supabaseUrl = process.env.VITE_SUPABASE_URL;
const supabaseKey = process.env.VITE_SUPABASE_ANON_KEY;

if (!supabaseUrl || !supabaseKey) {
  console.error("Missing Supabase credentials in .env");
  process.exit(1);
}

const supabase = createClient(supabaseUrl, supabaseKey);

async function checkSchema() {
  const { data, error } = await supabase.from('patients').select('*').limit(1);
  if (error) {
    console.error("Error fetching patients:", error.message);
  } else {
    console.log("Found patients data, fields: ", data.length > 0 ? Object.keys(data[0]) : "No data, can't infer schema.");
  }
}

checkSchema();
