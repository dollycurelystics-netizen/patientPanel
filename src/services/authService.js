import { supabase } from '../lib/supabaseClient';

/**
 * Sign up a new user.
 * Only full_name is stored in user_metadata — all other profile
 * fields are inserted separately into the profiles table.
 */
export const signUpUser = async ({ email, password, fullName }) => {
  return await supabase.auth.signUp({
    email,
    password,
    options: {
      data: { full_name: fullName },
    },
  });
};

/**
 * Sign in a user with email + password.
 */
export const signInUser = async ({ email, password }) => {
  return await supabase.auth.signInWithPassword({ email, password });
};

/**
 * Resend the signup verification email.
 */
export const resendVerificationEmail = async (email) => {
  return await supabase.auth.resend({ type: 'signup', email });
};

/**
 * Sign out the current user.
 */
export const signOutUser = async () => {
  return await supabase.auth.signOut();
};

/**
 * Get the current session.
 */
export const getSession = async () => {
  return await supabase.auth.getSession();
};
