import { supabase } from '../lib/supabaseClient';
import { safeFetch } from '../utils/safeFetch';

/**
 * Fetch all appointments for a given patient (used on the dashboard).
 */
export const getPatientAppointments = async (user_id) => {
  if (!user_id) {
    return [];
  }

  const query = supabase
    .from('appointments')
    .select(`
      *,
      doctors!appointments_doctor_id_fkey(name),
      hospitals!appointments_hospital_id_fkey(name),
      profiles!appointments_patient_id_fkey(full_name)
    `)
    .eq('user_id', user_id)
    .order('created_at', { ascending: false })
    .limit(5);

  return await safeFetch(query, []);
};

/**
 * Fetch all appointments with full relational data for My Bookings page.
 * READ ONLY — no mutations.
 *
 * @param {number} patientId
 * @returns {Array}
 */
export const getMyBookings = async (user_id) => {
  if (!user_id) return [];
  const query = supabase
    .from('appointments')
    .select(`
      appointment_id,
      appointment_date,
      time_slot,
      status,
      token_number,
      token_label,
      hospitals!appointments_hospital_id_fkey(name, image_url),
      doctors!appointments_doctor_id_fkey(name, specialization),
      profiles!appointments_patient_id_fkey(full_name)
    `)
    .eq('user_id', user_id)
    .order('created_at', { ascending: false });

  return await safeFetch(query, []);
};

/**
 * Book appointment via atomic RPC — enforces max 3/slot, generates token.
 *
 * @param {{ profile_id, doctor_id, hospital_id, appointment_date, time_slot, user_id, specialization }} p
 * @returns {{ data: { appointment_id, token_number, token_label, success }, error }}
 */
export const createAppointment = async ({
  profile_id,
  doctor_id,
  hospital_id,
  appointment_date,
  time_slot,
  user_id,
  specialization = 'General',
}) => {
  if (!doctor_id || !hospital_id || !appointment_date || !time_slot) {
    const msg = 'Missing required booking fields';
    console.error('[appointmentService]', msg);
    return { data: null, error: new Error(msg) };
  }
  if (!user_id) {
    return { data: null, error: new Error('Not authenticated') };
  }

  console.log('[appointmentService] Calling book_appointment_atomic RPC...');

  const { data, error } = await supabase.rpc('book_appointment_atomic', {
    p_profile_id: profile_id || null,
    p_doctor_id: Number(doctor_id),
    p_hospital_id: Number(hospital_id),
    p_appointment_date: appointment_date,
    p_time_slot: time_slot,
    p_user_id: user_id,
    p_specialization: specialization,
  });

  if (error) {
    console.error('[appointmentService] RPC error:', error.message);
    return { data: null, error: new Error(error.message) };
  }

  if (!data?.success) {
    const msg = data?.message || 'Booking failed';
    return { data: null, error: new Error(msg) };
  }

  console.log('[appointmentService] Booked — token:', data.token_label,
    '| id:', data.appointment_id);
  return { data, error: null };
};




/**
 * Fetch the full queue for a doctor on a given date.
 * Returns appointments ordered by token_number ASC.
 */
export const getAppointmentQueue = async ({ doctor_id, appointment_date }) => {
  if (!doctor_id || !appointment_date) return [];
  const { data, error } = await supabase
    .from('appointments')
    .select('appointment_id, token_number, token_label, time_slot, status, profile_id')
    .eq('doctor_id', doctor_id)
    .eq('appointment_date', appointment_date)
    .order('token_number', { ascending: true });
  if (error) {
    console.error('[appointmentService] getAppointmentQueue error:', error.message);
    return [];
  }
  return data || [];
};



/**
 * Fetch the active token queue data for a patient linked to their Booked appointment.
 * Since tokens are related independently, we join tokens to appointments.
 */
export const getActiveToken = async (user_id) => {
  if (!user_id) {
    return null;
  }

  const query = supabase
    .from('appointments')
    .select(`
      appointment_id,
      appointment_date,
      time_slot,
      token_number,
      token_label,
      hospitals!appointments_hospital_id_fkey(name, address),
      doctors!appointments_doctor_id_fkey(name, specialization),
      profiles!appointments_patient_id_fkey(full_name)
    `)
    .eq('user_id', user_id)
    .eq('status', 'Booked')
    .order('created_at', { ascending: false })
    .limit(1)
    .single();

  return await safeFetch(query, null);
};
