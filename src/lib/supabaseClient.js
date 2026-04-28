import { createClient } from '@supabase/supabase-js';

const supabaseUrl = import.meta.env.VITE_SUPABASE_URL;
const supabaseKey = import.meta.env.VITE_SUPABASE_ANON_KEY;

if (!supabaseUrl || !supabaseKey) {
  console.error(
    '[supabaseClient] Missing VITE_SUPABASE_URL or VITE_SUPABASE_ANON_KEY in .env'
  );
}

const customFetch = async (url, options) => {
  const retries = 3;
  const TIMEOUT_MS = 10000;
  
  for (let i = 0; i < retries; i++) {
    const controller = new AbortController();
    const id = setTimeout(() => controller.abort(), TIMEOUT_MS);
    
    try {
      const res = await fetch(url, { ...options, signal: controller.signal });
      clearTimeout(id);
      
      // If server error, bubble it up to trigger retry
      if (!res.ok && res.status >= 500) {
        throw new Error('Supabase Server Error');
      }
      return res;
    } catch (err) {
      clearTimeout(id);
      // E.g. network timeout or server error.
      if (i === retries - 1) throw err;
      
      // Exponential backoff
      await new Promise(resolve => setTimeout(resolve, 1000 * Math.pow(2, i)));
    }
  }
};

export const supabase = createClient(supabaseUrl, supabaseKey, {
  auth: {
    autoRefreshToken: true,
    persistSession: true,
    detectSessionInUrl: true
  },
  global: {
    fetch: customFetch
  }
});
