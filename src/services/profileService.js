import { supabase } from '../lib/supabaseClient';
import { safeFetch } from '../utils/safeFetch';

/**
 * Fetch ALL profiles belonging to the logged-in user.
 * Returns: { primaryProfile, familyMembers, emergencyContact }
 */
export const getAllProfiles = async (userId) => {
  if (!userId) return { primaryProfile: null, familyMembers: [], emergencyContact: null };

  // Fetch both primary and family members in one go
  // Primary profile MUST have id = userId
  // Family members MUST have owner_id = userId
  const { data: rows, error } = await supabase
    .from('profiles')
    .select('*')
    .or(`id.eq.${userId},owner_id.eq.${userId}`)
    .order('is_primary', { ascending: false }) // Primary (true) first
    .order('created_at', { ascending: true });

  if (error) {
    console.error('[profileService] getAllProfiles error:', error.message);
    return { primaryProfile: null, familyMembers: [], emergencyContact: null };
  }

  const profiles = rows || [];
  
  // Attach public URL for avatars
  for (const p of profiles) {
    if (p.avatar_path) {
      const { data } = supabase.storage.from('profile-images').getPublicUrl(p.avatar_path);
      p.avatar_url = data?.publicUrl;
    }
  }

  const primaryProfile   = profiles.find(p => p.id === userId && p.is_primary === true) 
                           || profiles.find(p => p.id === userId) 
                           || null;
  const familyMembers    = profiles.filter(p => p.id !== userId);
  const emergencyContact = profiles.find(p => p.is_emergency_contact === true) || familyMembers[0] || null;

  console.log(`[profileService] Found primary: ${!!primaryProfile}, family: ${familyMembers.length}`);
  return { primaryProfile, familyMembers, emergencyContact };
};

/**
 * Fetch a single profile row by its own PK id.
 */
export const getProfileById = async (profileId) => {
  if (!profileId) return null;

  const query = supabase
    .from('profiles')
    .select('*')
    .eq('id', profileId)
    .maybeSingle();

  return await safeFetch(query, null);
};

/**
 * Ensure the primary profile row exists after signup.
 * Called once after first login. Upserts on conflict of id.
 */
export const upsertPrimaryProfile = async ({ userId, fullName, phone, gender, location, age }) => {
  const { data, error } = await supabase
    .from('profiles')
    .upsert({
      id: userId,         // PK = auth.users.id for primary row
      full_name: fullName || '',
      phone: phone || '',
      gender: gender || '',
      location: location || '',
      age: age ? parseInt(age, 10) : null,
      is_primary: true,
      is_emergency_contact: false,
      relationship: 'self',
    }, { onConflict: 'id' })
    .select()
    .single();

  if (error) {
    console.error('[profileService] upsertPrimaryProfile error:', error.message);
    return null;
  }
  console.log('[profileService] Primary profile upserted:', data?.id);
  return data;
};

/**
 * Add a new family member profile row.
 * is_primary = false, owner_id = logged-in user's id.
 */
export const createFamilyMember = async ({ userId, fullName, relationship, dob, gender, email, phone, avatarPath }) => {
  if (!userId) return { data: null, error: new Error('Not authenticated') };
  if (!fullName?.trim()) return { data: null, error: new Error('Full name is required') };
  if (!phone?.trim())    return { data: null, error: new Error('Phone number is required') };

  // DOB must be YYYY-MM-DD for Supabase DATE column
  const formattedDob = dob ? new Date(dob).toISOString().split('T')[0] : null;

  // Build payload — email + avatar_path spread in only if provided
  const payload = {
    id:                   crypto.randomUUID(),
    owner_id:             userId,
    full_name:            fullName.trim(),
    phone:                phone.trim(),
    gender:               gender || '',
    relationship:         relationship || 'Other',
    dob:                  formattedDob,
    is_primary:           false,
    is_emergency_contact: false,
    ...(email?.trim()   ? { email: email.trim() }         : {}),
    ...(avatarPath      ? { avatar_path: avatarPath }     : {}),
  };

  // Mandatory diagnostic log — always check this in browser console
  console.log('[profileService] INSERT payload:', payload);

  const { data, error } = await supabase
    .from('profiles')
    .insert([payload])
    .select()
    .single();

  if (error) {
    console.error(
      '[profileService] Insert FAILED\n',
      '  message:', error.message, '\n',
      '  code:',    error.code,    '\n',
      '  details:', error.details, '\n',
      '  hint:',    error.hint
    );
    return { data: null, error };
  }

  console.log('[profileService] Insert SUCCESS — id:', data?.id);
  return { data, error: null };
};



/**
 * Update any profile row by its PK id.
 */
export const updateProfileById = async (profileId, updates) => {
  if (!profileId) return { data: null, error: new Error('Missing profileId') };

  const { data, error } = await supabase
    .from('profiles')
    .update(updates)
    .eq('id', profileId)
    .select()
    .single();

  if (error) {
    console.error('[profileService] updateProfileById error:', error.message);
    return { data: null, error };
  }
  return { data, error: null };
};

/**
 * Mark a family member as the emergency contact.
 * Clears flag from all others first, then sets it on the target.
 */
export const setEmergencyContact = async (userId, profileId) => {
  if (!userId || !profileId) return;

  // Clear existing emergency contact flag for this user
  await supabase
    .from('profiles')
    .update({ is_emergency_contact: false })
    .eq('owner_id', userId);

  // Set the new one
  const { error } = await supabase
    .from('profiles')
    .update({ is_emergency_contact: true })
    .eq('id', profileId);

  if (error) {
    console.error('[profileService] setEmergencyContact error:', error.message);
  }
};

/**
 * Delete a family member profile row.
 * Can only delete non-primary rows.
 */
export const deleteFamilyMember = async (profileId) => {
  if (!profileId) return;

  const { error } = await supabase
    .from('profiles')
    .delete()
    .eq('id', profileId)
    .eq('is_primary', false);   // safety guard — never delete primary

  if (error) {
    console.error('[profileService] deleteFamilyMember error:', error.message);
  }
};
