import { supabase } from '../lib/supabaseClient';
import { safeFetch } from '../utils/safeFetch';
import { validatePatientData, calculateAgeFromDOB } from '../utils/validation';

/**
 * Fetch a single patient profile by ID.
 */
export const getPatientProfile = async (user_id) => {
  if (!user_id) {
    console.error('[patientService] getPatientProfile: Missing user_id');
    return null;
  }

  const query = supabase
    .from('patients')
    .select('*')
    .eq('user_id', user_id)
    .single();

  const data = await safeFetch(query, null);
  if (!data) {
    console.warn(`[patientService] No patient found for user_id: ${user_id}`);
  }
  return data;
};

/**
 * Fetch ALL patients for selection in booking flow.
 */
export const getPatients = async (user_id) => {
  if (!user_id) return [];

  const query = supabase
    .from('patients')
    .select('*')
    .eq('user_id', user_id)
    .order('name', { ascending: true });

  return await safeFetch(query, []);
};

export const updatePatientProfile = async (user_id, updates) => {
  if (!user_id) throw new Error("User not logged in");

  // Backend Validation strictness
  const ageForVal = updates.dob ? calculateAgeFromDOB(updates.dob) : updates.age;
  const { isValid, errors } = validatePatientData({ 
    name: updates.name, 
    age: ageForVal, 
    mobile: updates.mobile || updates.emergency_phone 
  });
  
  if (!isValid) {
    throw new Error(`Validation blocked update: ${Object.values(errors).join(' ')}`);
  }

  // Note: Pass updates directly, allowing extended fields (like profile_pic_url) to flow through if present.
  try {
    const { data, error } = await supabase
      .from("patients")
      .update(updates)
      .eq("user_id", user_id)
      .select()
      .single();

    console.log("UPDATE RESPONSE:", data, error);

    if (error) throw error;
    return data;
  } catch (err) {
    console.error("API Update error:", err);
    throw err;
  }
};

/**
 * Add a new patient/family member
 */
export const addPatient = async (user_id, patientData) => {
  if (!user_id) return { data: null, error: new Error('User not logged in') };

  const { isValid, errors } = validatePatientData({ 
    name: patientData.name, 
    age: patientData.age, 
    mobile: patientData.mobile 
  });
  
  if (!isValid) {
    return { data: null, error: new Error(`Validation blocked insert: ${Object.values(errors).join(' ')}`) };
  }

  const { data, error } = await supabase
    .from('patients')
    .insert([{ ...patientData, user_id }])
    .select()
    .single();

  if (error) {
    console.error('[patientService] API Error adding patient:', error.message);
    return { data: null, error: new Error(error.message) };
  }
  return { data, error: null };
};

/**
 * Fetch recent vitals for a patient.
 */
export const getRecentVitals = async (user_id) => {
  if (!user_id) return null;

  const query = supabase
    .from('patient_vitals')
    .select('*')
    .eq('user_id', user_id)
    .order('created_at', { ascending: false })
    .limit(1)
    .maybeSingle();

  return await safeFetch(query, null);
};
