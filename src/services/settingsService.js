import { supabase } from '../lib/supabaseClient';

const DEFAULT_SETTINGS = {
  appointment_reminders: false,
  token_updates: true,
  doctor_delay_alerts: false,
  push_notifications: false,
  sms_notifications: false,
  whatsapp_notifications: false,
  language: 'en'
};

/**
 * Fetch user settings from Supabase.
 * Returns the settings object or null if none exist.
 */
export const getUserSettings = async (userId) => {
  try {
    const { data, error } = await supabase
      .from('user_settings')
      .select('*')
      .eq('user_id', userId)
      .single();

    // PGRST116 means 'No rows found', which is fine for a first-time fetch
    if (error && error.code !== 'PGRST116') {
      throw error;
    }

    console.log("fetch result:", data);
    return data || null;
  } catch (error) {
    console.error("fetch settings error:", error);
    throw new Error("Connection error: failed to fetch settings.");
  }
};

/**
 * Automatically insert a default row for that user
 */
export const createDefaultSettings = async (userId) => {
  try {
    const { data, error } = await supabase
      .from('user_settings')
      .insert([{ user_id: userId }])
      .select()
      .single();

    if (error) {
      throw error;
    }
    
    console.log("insert result:", data);
    return data;
  } catch (error) {
    console.error("create defaults error:", error);
    throw new Error("Failed to initialize user settings.");
  }
};

/**
 * Securely updates the user settings
 */
export const safeUpdateSettings = async (userId, updates) => {
  try {
    const safeUpdates = { ...updates };
    delete safeUpdates.user_id; // prevent primary key modification
    delete safeUpdates.id;
    safeUpdates.updated_at = new Date().toISOString();

    const { data, error } = await supabase
      .from('user_settings')
      .update(safeUpdates)
      .eq('user_id', userId)
      .select()
      .single();

    if (error) {
      throw error;
    }

    console.log("update result:", data);
    return data;
  } catch (error) {
    console.error("safe update error:", error);
    throw new Error("Failed to update settings safely.");
  }
};
