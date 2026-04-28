import { createContext, useContext, useEffect, useState } from 'react';
import { supabase } from '../lib/supabaseClient';

const AuthContext = createContext();

export const useAuth = () => {
  return useContext(AuthContext);
};

export const AuthProvider = ({ children }) => {
  const [session, setSession] = useState(null);
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);

  const [profile, setProfile] = useState(null);

  useEffect(() => {
    let isMounted = true;
    let profileSubscription = null;

    console.log('[AuthContext] Mounting AuthProvider...');

    const fetchProfile = async (userId) => {
      try {
        console.log(`[AuthContext] Fetching profile for user: ${userId}`);
        const { data, error } = await supabase
          .from('profiles')
          .select('*')
          .eq('id', userId)
          .single();
          
        if (error && error.code !== 'PGRST116') {
          console.error('[AuthContext] Error fetching profile:', error.message);
        } else if (data) {
          console.log('[AuthContext] Profile fetched successfully');
          if (data.avatar_path) {
            const { data: storageData } = supabase.storage.from('profile-images').getPublicUrl(data.avatar_path);
            data.avatar_url = storageData.publicUrl;
          }
          if (isMounted) setProfile(data);
        }
      } catch (err) {
        console.error('[AuthContext] Unexpected profile fetch error:', err);
      }
    };

    const subscribeToProfile = (userId) => {
      if (profileSubscription) {
        console.log('[AuthContext] Removing existing profile subscription');
        supabase.removeChannel(profileSubscription);
      }
      console.log(`[AuthContext] Subscribing to real-time profile updates for user: ${userId}`);
      profileSubscription = supabase.channel(`profile-updates-${userId}-${Date.now()}`)
        .on('postgres_changes', { event: '*', schema: 'public', table: 'profiles', filter: `id=eq.${userId}` }, (payload) => {
          if (isMounted) {
            console.log('[AuthContext] Real-time profile update received:', payload.new);
            const updatedProfile = payload.new;
            if (updatedProfile.avatar_path) {
              const { data: storageData } = supabase.storage.from('profile-images').getPublicUrl(updatedProfile.avatar_path);
              updatedProfile.avatar_url = storageData.publicUrl;
            }
            setProfile(updatedProfile);
          }
        })
        .subscribe();
    };

    const initializeAuth = async () => {
      try {
        console.log('[AuthContext] Initializing auth...');
        const { data: { session }, error } = await supabase.auth.getSession();
        
        if (error) {
          console.error('[AuthContext] getSession error:', error.message);
          throw error;
        }

        console.log('[AuthContext] Session initialized:', session?.user?.id || 'No session');
        
        if (isMounted) {
          setSession(session);
          setUser(session?.user || null);
        }
      } catch (error) {
        console.error('[AuthContext] Critical error during initializeAuth:', error);
      } finally {
        if (isMounted) {
          console.log('[AuthContext] Setting loading to false from initializeAuth');
          setLoading(false);
        }
      }
    };

    initializeAuth();

    const { data: authListener } = supabase.auth.onAuthStateChange(
      async (event, session) => {
        console.log(`[AuthContext] Auth state changed: ${event}`, session?.user?.id || 'No session');
        
        if (isMounted) {
          setSession(session);
          setUser(session?.user || null);
          
          if (session?.user) {
             // Only fetch and subscribe if it's a true login or we haven't subscribed yet
             if (event === 'SIGNED_IN' || event === 'INITIAL_SESSION' || !profileSubscription) {
               fetchProfile(session.user.id);
               subscribeToProfile(session.user.id);
             }
          } else if (event === 'SIGNED_OUT') {
             setProfile(null);
             if (profileSubscription) {
               console.log('[AuthContext] Unsubscribing from profile updates (SIGNED_OUT)');
               supabase.removeChannel(profileSubscription);
               profileSubscription = null;
             }
          }
          
          console.log('[AuthContext] Setting loading to false from onAuthStateChange');
          setLoading(false);
        }
      }
    );

    return () => {
      console.log('[AuthContext] Unmounting AuthProvider...');
      isMounted = false;
      if (authListener?.subscription) {
        authListener.subscription.unsubscribe();
      }
      if (profileSubscription) {
        supabase.removeChannel(profileSubscription);
      }
    };
  }, []);

  const logout = async () => {
    try {
      setLoading(true);
      await supabase.auth.signOut();
      setSession(null);
      setUser(null);
      console.log('[AuthContext] Successfully logged out');
    } catch (error) {
      console.error('[AuthContext] Error during logout:', error.message);
    } finally {
      setLoading(false);
    }
  };

  const value = {
    session,
    user,
    profile,
    loading,
    logout
  };

  return (
    <AuthContext.Provider value={value}>
      {/* Either wait for loading or render children with loading state internally handled by components */}
      {children}
    </AuthContext.Provider>
  );
};
