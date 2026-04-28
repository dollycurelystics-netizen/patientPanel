import { supabase } from '../lib/supabaseClient';
import { safeFetch } from '../utils/safeFetch';

/**
 * Illness → specialization keyword mapping.
 * Used to filter doctors by the patient's selected illness.
 */
export const ILLNESS_SPECIALIZATION_MAP = {
  Fever:     ['General', 'Internal Medicine', 'General Physician'],
  'Skin':    ['Dermatology', 'Skin', 'Dermatologist'],
  Heart:     ['Cardiology', 'Cardiac', 'Cardiologist', 'Cardiovascular'],
  General:   ['General', 'Internal Medicine', 'General Physician', 'Family Medicine'],
  Bone:      ['Orthopedics', 'Orthopaedics', 'Orthopedic', 'Bone'],
  Dental:    ['Dentistry', 'Dental', 'Orthodontics'],
  Eye:       ['Ophthalmology', 'Eye', 'Optometry'],
  Neuro:     ['Neurology', 'Neurologist', 'Neurosurgery'],
  Pediatric: ['Pediatrics', 'Paediatrics', 'Child', 'Pediatric'],
  Gynae:     ['Gynaecology', 'Gynecology', 'Obstetrics', 'Gynaecologist'],
};

/**
 * Fetch ALL doctors with their linked hospital info.
 * Returns normalized doctor objects.
 */
export const getDoctors = async () => {
  const query = supabase
    .from('doctors')
    .select(`
      doctor_id,
      name,
      specialization,
      hospital_id,
      hospitals (
        hospital_id,
        name,
        city,
        rating
      )
    `)
    .order('name', { ascending: true });

  const data = await safeFetch(query, []);

  return data.map((d) => ({
    doctor_id: d.doctor_id,
    name: d.name,
    specialization: d.specialization || 'General',
    hospital_id: d.hospital_id,
    hospital_name: d.hospitals?.name || 'Unknown Hospital',
    hospital_city: d.hospitals?.city || '',
    hospital_rating: d.hospitals?.rating ?? 0,
    // Doctor rating from DB if present, else derive from hospital rating
    rating: d.rating ?? d.hospitals?.rating ?? 4.0,
    experience: d.experience ?? null,
  }));
};

/**
 * Filter doctors by illness string.
 * Matches specialization keywords against the illness → specialization map.
 * Falls back to all doctors if no illness is given.
 */
export const filterDoctorsByIllness = (doctors, illness) => {
  if (!illness) return doctors;

  // Try exact key match first
  const keywords = ILLNESS_SPECIALIZATION_MAP[illness];
  if (keywords) {
    const filtered = doctors.filter((d) =>
      keywords.some((kw) =>
        d.specialization?.toLowerCase().includes(kw.toLowerCase())
      )
    );
    // If nothing matches, return all (fallback)
    return filtered.length > 0 ? filtered : doctors;
  }

  // Free-text search: match specialization against the typed illness
  const lower = illness.toLowerCase();
  const filtered = doctors.filter((d) =>
    d.specialization?.toLowerCase().includes(lower) ||
    d.name?.toLowerCase().includes(lower)
  );
  return filtered.length > 0 ? filtered : doctors;
};
