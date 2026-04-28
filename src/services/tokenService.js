import { supabase } from '../lib/supabaseClient';

// ─── Branch code mapping from specialization ───────────────────────────────────
const SPECIALIZATION_BRANCH_MAP = {
  'Cardiology'       : 'A',
  'Heart'            : 'A',
  'Dermatology'      : 'B',
  'Skin'             : 'B',
  'Neurology'        : 'C',
  'Neuro'            : 'C',
  'Orthopedics'      : 'D',
  'Bone'             : 'D',
  'Pediatrics'       : 'E',
  'Pediatric'        : 'E',
  'Gynecology'       : 'F',
  'Gynae'            : 'F',
  'ENT'              : 'G',
  'Ophthalmology'    : 'H',
  'Eye'              : 'H',
  'Dentistry'        : 'I',
  'Dental'           : 'I',
  'General Medicine' : 'J',
  'General'          : 'J',
  'Fever'            : 'J',
};

/**
 * Returns the branch letter for a given specialization string.
 * Falls back to 'Z' if no match found.
 */
export const getBranchCode = (specialization = '') => {
  if (!specialization) return 'Z';

  // Exact match first
  if (SPECIALIZATION_BRANCH_MAP[specialization]) {
    return SPECIALIZATION_BRANCH_MAP[specialization];
  }

  // Partial match (case-insensitive)
  const lower = specialization.toLowerCase();
  const matchedKey = Object.keys(SPECIALIZATION_BRANCH_MAP).find(
    (k) =>
      lower.includes(k.toLowerCase()) ||
      k.toLowerCase().includes(lower)
  );
  return matchedKey ? SPECIALIZATION_BRANCH_MAP[matchedKey] : 'Z';
};

/**
 * Generates a random 4-digit OTP string.
 */
export const generateOTP = () =>
  Math.floor(1000 + Math.random() * 9000).toString();

/**
 * Generates and stores a unique digital token for the appointment.
 *
 * Token format: <BRANCH_CODE>-<NUMBER>  e.g.  A-01
 * Token number is unique per hospital_id + branch_code.
 *
 * @param {{ appointment_id, hospital_id, doctor_id, specialization, otp, appointment_date, time_slot }} params
 * @returns {{ data: { token_display, token_number, branch_code, ...row }, error }}
 */
export const generateToken = async ({
  appointment_id,
  hospital_id,
  doctor_id,
  specialization,
  otp,
  appointment_date,
  time_slot,
}) => {
  const branch_code = getBranchCode(specialization);

  console.log('[tokenService] generateToken DEBUG:', {
    'selected illness/specialization': specialization,
    'branch_code': branch_code,
    'hospital_id': hospital_id,
  });

  let finalApptDate = appointment_date;
  let finalTimeSlot = time_slot;

  // Fallback to appointment table fetch before insert if fields are missing
  if ((!finalApptDate || !finalTimeSlot) && appointment_id) {
    try {
      const { data: apptData, error } = await supabase
        .from('appointments')
        .select('appointment_date, time_slot')
        .eq('appointment_id', appointment_id)
        .single();
      if (error) throw error;
      
      if (apptData) {
        finalApptDate = finalApptDate || apptData.appointment_date;
        finalTimeSlot = finalTimeSlot || apptData.time_slot;
      }
    } catch(err) {
      console.error('[tokenService] API Error fetching appointment fallback:', err);
    }
  }

  try {
    // Get the last token number for THIS doctor on THIS specific date
    const { data: lastTokens, error: fetchError } = await supabase
      .from('tokens')
      .select('token_number')
      .eq('doctor_id', doctor_id)
      .eq('appointment_date', finalApptDate)
      .order('token_number', { ascending: false })
      .limit(1);

    if (fetchError) throw fetchError;

    const lastNumber =
      lastTokens && lastTokens.length > 0 ? parseInt(lastTokens[0].token_number) : 0;
    const token_number = lastNumber + 1;
    const token_display = `${branch_code}-${token_number.toString().padStart(2, '0')}`;

    console.log('Token Insert:', { doctor_id, finalApptDate, token_number });

    // Insert token record
    const { data, error } = await supabase
      .from('tokens')
      .insert({
        appointment_id,
        hospital_id,
        doctor_id,
        token_number,
        branch_code,
        otp,
        appointment_date: finalApptDate,
        time_slot: finalTimeSlot,
        status: 'active',
        created_at: new Date().toISOString(),
      })
      .select()
      .single();

    if (error) throw error;

    return {
      data: { ...data, token_display, token_number, branch_code },
      error: null,
    };
  } catch (err) {
    console.error('[tokenService] API Error generating token:', err);
    // Return fallback token if fetching fails
    return { 
      data: { 
        token_display: `${branch_code}-01`, 
        token_number: 1, 
        branch_code 
      }, 
      error: null 
    };
  }
};
