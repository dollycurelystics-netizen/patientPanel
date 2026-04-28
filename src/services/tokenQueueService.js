import { supabase } from '../lib/supabaseClient';

/**
 * Fetch the most recent active token for the patient, joined manually
 * with appointment, hospital, and doctor data (bypassing foreign key ambiguities).
 */
export const getActiveTokenForPatient = async (user_id) => {
  if (!user_id) return { data: null, error: new Error('User not logged in') };

  // 1. Fetch appointments for patient
  const { data: appts, error: apptsError } = await supabase
    .from("appointments")
    .select("*")
    .eq("user_id", user_id)
    .order("appointment_date", { ascending: false });

  if (apptsError) {
    console.error("[tokenQueueService] active token fetch error (appointments):", apptsError);
    return { data: null, error: apptsError };
  }

  if (!appts || appts.length === 0) return { data: null, error: null };
  const apptIds = appts.map(a => a.appointment_id);

  // 2. Fetch specific active token
  const { data: tokens, error: tokensError } = await supabase
    .from("tokens")
    .select("*")
    .eq("status", "active")
    .in("appointment_id", apptIds)
    .order("created_at", { ascending: false });

  if (tokensError) {
    console.error("[tokenQueueService] active token fetch error (tokens):", tokensError);
    return { data: null, error: tokensError };
  }

  if (!tokens || tokens.length === 0) return { data: null, error: null };

  const activeToken = tokens[0];
  const appt = appts.find(a => a.appointment_id === activeToken.appointment_id) || {};

  // 3. Manual join for hospital and doctor
  const [hospitalRes, doctorRes] = await Promise.all([
    appt.hospital_id 
      ? supabase.from("hospitals").select("hospital_id, name, city, phone").eq("hospital_id", appt.hospital_id).single()
      : Promise.resolve({ data: null }),
    appt.doctor_id 
      ? supabase.from("doctors").select("doctor_id, name, specialization").eq("doctor_id", appt.doctor_id).single()
      : Promise.resolve({ data: null })
  ]);

  const hospital = hospitalRes.data || {};
  const doctor = doctorRes.data || {};

  return {
    data: {
      appointmentId   : activeToken.appointment_id || appt.appointment_id,
      appointmentDate : appt.appointment_date || null,
      timeSlot        : appt.time_slot || null,
      hospitalId      : appt.hospital_id || null,
      hospitalName    : hospital.name  || 'Unknown Hospital',
      hospitalCity    : hospital.city  || '',
      hospitalPhone   : hospital.phone || '',
      doctorName      : doctor.name    || 'Unknown Doctor',
      specialization  : doctor.specialization || 'General',
      tokenNumber     : activeToken.token_number,
      branchCode      : activeToken.branch_code || 'TKN',
      tokenDisplay    : `${activeToken.branch_code || 'TKN'}-${String(activeToken.token_number).padStart(2, '0')}`,
      tokenStatus     : activeToken.status,
      otp             : activeToken.otp,
    },
    error: null,
  };
};

/**
 * Fetch all tokens for the same hospital + branch_code today,
 * ordered by token_number. Used to compute queue position and
 * "now serving" info.
 */
export const getQueueForBranch = async (hospitalId, branchCode) => {
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const startOfDay = today.toISOString();

  const { data, error } = await supabase
    .from('tokens')
    .select('token_number, branch_code, status')
    .eq('hospital_id', hospitalId)
    .eq('branch_code', branchCode)
    .gte('created_at', startOfDay)
    .order('token_number', { ascending: true });

  if (error) {
    console.error('[tokenQueueService] queue fetch error:', error);
    return [];
  }

  return data || [];
};
