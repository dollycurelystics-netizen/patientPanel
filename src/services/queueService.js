import { supabase } from '../lib/supabaseClient';

// ─── Constants ──────────────────────────────────────────────────────────────
export const MAX_PER_SLOT = 3;
export const AVG_CONSULTATION_MINS = 5;

// ─── Branch Code Map ────────────────────────────────────────────────────────
const BRANCH_MAP = {
  'Cardiology': 'A', 'Heart': 'A',
  'Dermatology': 'B', 'Skin': 'B',
  'Neurology': 'C', 'Neuro': 'C',
  'Orthopedics': 'D', 'Bone': 'D',
  'Pediatrics': 'E', 'Pediatric': 'E',
  'Gynecology': 'F', 'Gynae': 'F',
  'ENT': 'G',
  'Ophthalmology': 'H', 'Eye': 'H',
  'Dentistry': 'I', 'Dental': 'I',
  'General Medicine': 'J', 'General': 'J', 'Fever': 'J',
};

export function getBranchCode(specialization = '') {
  if (!specialization) return 'Z';
  if (BRANCH_MAP[specialization]) return BRANCH_MAP[specialization];
  const lower = specialization.toLowerCase();
  const key = Object.keys(BRANCH_MAP).find(
    k => lower.includes(k.toLowerCase()) || k.toLowerCase().includes(lower)
  );
  return key ? BRANCH_MAP[key] : 'Z';
}

// ─── Slot counts for a doctor on a date ─────────────────────────────────────
/**
 * Returns { slotName: count } map for all booked (non-cancelled) slots.
 * Used by BookAppointment to show X/3 and disable full slots.
 */
export async function getSlotCounts(doctor_id, appointment_date) {
  if (!doctor_id || !appointment_date) return {};
  const { data, error } = await supabase
    .from('appointments')
    .select('time_slot')
    .eq('doctor_id', doctor_id)
    .eq('appointment_date', appointment_date)
    .neq('status', 'Cancelled');

  if (error) {
    console.error('[queueService] getSlotCounts error:', error.message);
    return {};
  }
  const counts = {};
  (data || []).forEach(row => {
    counts[row.time_slot] = (counts[row.time_slot] || 0) + 1;
  });
  return counts;
}

// ─── Full queue for a doctor on a date ──────────────────────────────────────
/**
 * Returns all non-cancelled appointments ordered by token_number.
 */
export async function getQueueForDoctor(doctor_id, appointment_date) {
  if (!doctor_id || !appointment_date) return [];
  const { data, error } = await supabase
    .from('appointments')
    .select('appointment_id, token_number, token_label, time_slot, status, profile_id, user_id')
    .eq('doctor_id', doctor_id)
    .eq('appointment_date', appointment_date)
    .neq('status', 'Cancelled')
    .order('token_number', { ascending: true });

  if (error) {
    console.error('[queueService] getQueueForDoctor error:', error.message);
    return [];
  }
  return data || [];
}

// ─── Queue position + wait time ─────────────────────────────────────────────
/**
 * Given a token number, returns:
 *   { position, patientsAhead, estimatedWaitMins, nowServing, totalInQueue }
 */
export async function getQueuePosition(doctor_id, appointment_date, myTokenNumber) {
  const queue = await getQueueForDoctor(doctor_id, appointment_date);
  const total = queue.length;

  // "Now serving" = lowest token_number that is still 'Booked' (not completed)
  const serving = queue.find(q => q.status === 'Booked') || queue[0] || null;
  const nowServingNum = serving?.token_number ?? 0;
  const nowServingLabel = serving?.token_label ?? '—';

  const ahead = queue.filter(
    q => q.token_number < myTokenNumber && q.status === 'Booked'
  ).length;

  return {
    position: ahead + 1,
    patientsAhead: ahead,
    estimatedWaitMins: Math.max(1, ahead * AVG_CONSULTATION_MINS),
    nowServing: nowServingLabel,
    nowServingNum,
    totalInQueue: total,
  };
}

// ─── Today's total queue count for a hospital ───────────────────────────────
/**
 * Returns the count of active bookings for a hospital today.
 * Used by Dashboard HospitalCard to show live waiting count.
 */
export async function getHospitalQueueCount(hospital_id) {
  if (!hospital_id) return 0;
  const today = new Date().toISOString().split('T')[0];
  const { count, error } = await supabase
    .from('appointments')
    .select('appointment_id', { count: 'exact', head: true })
    .eq('hospital_id', hospital_id)
    .eq('appointment_date', today)
    .eq('status', 'Booked');

  if (error) {
    console.error('[queueService] getHospitalQueueCount error:', error.message);
    return 0;
  }
  return count || 0;
}

// ─── Realtime subscription ──────────────────────────────────────────────────
/**
 * Subscribes to changes in the appointments table.
 * Returns the channel object — caller must cleanup with supabase.removeChannel().
 *
 * @param {Function} callback — called with (payload) on any INSERT/UPDATE/DELETE
 * @param {Object} [filter] — optional { doctor_id, appointment_date }
 */
export function subscribeToAppointments(callback, filter = {}) {
  const channelName = filter.doctor_id
    ? `queue:${filter.doctor_id}:${filter.appointment_date || 'all'}`
    : 'queue:global';

  const channel = supabase
    .channel(channelName)
    .on(
      'postgres_changes',
      { event: '*', schema: 'public', table: 'appointments' },
      (payload) => {
        console.log('[queueService] Realtime event:', payload.eventType, payload.new?.appointment_id);
        callback(payload);
      }
    )
    .subscribe();

  return channel;
}
