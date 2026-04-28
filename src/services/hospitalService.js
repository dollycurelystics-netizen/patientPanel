import { supabase } from '../lib/supabaseClient';
import { safeFetch } from '../utils/safeFetch';

/**
 * Normalize raw hospital row from DB to a consistent shape used by all components.
 */
const normalizeHospital = (h) => ({
  id: h.hospital_id,
  name: h.name,
  address: h.address,
  location: h.city,
  rating: h.rating ?? 0,
  totalReviews: h.total_reviews ?? 0,
  medicalSystem: h.medical_system || 'Allopathy',
  image_url: h.image_url || null,
});

export const getHospitalsByFilter = async (filter) => {
  let query = supabase
    .from('hospitals')
    .select('*');
    
  if (filter && filter !== 'ALL') {
    query = query.eq('medical_system', filter);
  }

  const data = await safeFetch(query, []);
  return data.map(normalizeHospital);
};

export const searchHospitals = async (filter, searchTerm, locationCity) => {
  let query = supabase
    .from('hospitals')
    .select('*');
    
  if (filter && filter !== 'ALL') {
    query = query.eq('medical_system', filter);
  }

  if (searchTerm) {
    query = query.or(`name.ilike.%${searchTerm}%,city.ilike.%${searchTerm}%`);
  }

  if (locationCity && locationCity !== 'Select Location') {
    const parsedCity = locationCity.split(',')[0].trim();
    query = query.ilike('city', `%${parsedCity}%`);
  }

  const data = await safeFetch(query, []);
  return data.map(normalizeHospital);
};

export const getTopHospitals = async (filter, locationCity) => {
  let query = supabase
    .from('hospitals')
    .select('*')
    .order('rating', { ascending: false })
    .limit(2);

  if (filter && filter !== 'ALL') {
    query = query.eq('medical_system', filter);
  }

  if (locationCity && locationCity !== 'Select Location') {
    const parsedCity = locationCity.split(',')[0].trim();
    query = query.ilike('city', `%${parsedCity}%`);
  }

  const data = await safeFetch(query, []);
  return data.map(normalizeHospital);
};
