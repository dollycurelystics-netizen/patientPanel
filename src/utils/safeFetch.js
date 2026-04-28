/**
 * A safe API wrapper to handle network failures, offline status, and Supabase API errors gracefully.
 * 
 * @param {Promise} fn The Supabase promise (e.g. supabase.from('...').select())
 * @param {any} defaultReturn The fallback data to return if the request fails (defaults to empty array)
 * @returns {Promise<any>}
 */
export async function safeFetch(fn, defaultReturn = []) {
  if (!navigator.onLine) {
    console.warn("API WARN: System is offline.");
    return defaultReturn;
  }
  
  try {
    const { data, error } = await fn;
    
    if (error) {
       // Suppress exactly one row error if we expect single but got nothing
       if (error.code === 'PGRST116') {
         return defaultReturn;
       }
       throw error;
    }
    
    return data || defaultReturn;
  } catch (err) {
    console.error("API ERROR:", err.message || err);
    return defaultReturn;
  }
}
