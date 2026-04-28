import { useTranslation } from 'react-i18next';
import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { supabase } from '../lib/supabaseClient';
import { Loader2, CheckCircle2, XCircle } from 'lucide-react';

/**
 * AuthCallback — Landing page for Supabase email verification links.
 *
 * Supabase appends the auth token as a URL hash fragment:
 *   http://localhost:5173/auth/callback#access_token=...&type=signup
 *
 * With detectSessionInUrl: true, the Supabase client automatically
 * detects and exchanges the token, firing onAuthStateChange(SIGNED_IN).
 * This component simply waits for that event, then navigates to /dashboard.
 */
export default function AuthCallback() {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const [status, setStatus] = useState('loading'); // 'loading' | 'success' | 'error'
  const [errorMsg, setErrorMsg] = useState('');

  useEffect(() => {
    // Listen for the auth state change triggered by Supabase processing the URL hash
    const { data: { subscription } } = supabase.auth.onAuthStateChange((event, session) => {
      if (event === 'SIGNED_IN' && session) {
        setStatus('success');
        setTimeout(() => navigate('/dashboard', { replace: true }), 1000);
      } else if (event === 'TOKEN_REFRESHED' && session) {
        setStatus('success');
        setTimeout(() => navigate('/dashboard', { replace: true }), 1000);
      }
    });

    // Fallback: if session already exists (e.g. token was processed instantly), redirect
    supabase.auth.getSession().then(({ data: { session }, error }) => {
      if (error) {
        setStatus('error');
        setErrorMsg(error.message);
        return;
      }
      if (session) {
        setStatus('success');
        setTimeout(() => navigate('/dashboard', { replace: true }), 1000);
      }
    });

    // Safety timeout — if nothing fires after 8s, show an error
    const timeout = setTimeout(() => {
      setStatus((prev) => {
        if (prev === 'loading') {
          setErrorMsg('The verification link may have expired. Please request a new one.');
          return 'error';
        }
        return prev;
      });
    }, 8000);

    return () => {
      subscription.unsubscribe();
      clearTimeout(timeout);
    };
  }, [navigate]);

  return (
    <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-blue-50 via-white to-indigo-50">
      <div className="bg-white rounded-2xl shadow-xl px-10 py-12 flex flex-col items-center max-w-sm w-full text-center">
        {status === 'loading' && (
          <>
            <Loader2 className="w-12 h-12 text-blue-600 animate-spin mb-4" />
            <h2 className="text-lg font-bold text-gray-800 mb-1">{t("auth.verifyEmail")}</h2>
            <p className="text-sm text-gray-500">{t("auth.pleaseWait")}</p>
          </>
        )}

        {status === 'success' && (
          <>
            <CheckCircle2 className="w-12 h-12 text-green-500 mb-4" />
            <h2 className="text-lg font-bold text-gray-800 mb-1">{t("auth.emailVerified")}</h2>
            <p className="text-sm text-gray-500">{t("auth.redirecting")}</p>
          </>
        )}

        {status === 'error' && (
          <>
            <XCircle className="w-12 h-12 text-red-400 mb-4" />
            <h2 className="text-lg font-bold text-gray-800 mb-2">Verification Failed</h2>
            <p className="text-sm text-gray-500 mb-5">{errorMsg}</p>
            <button
              onClick={() => navigate('/signup', { replace: true })}
              className="px-6 py-2.5 rounded-xl bg-blue-600 text-white font-semibold text-sm hover:bg-blue-700 transition-all"
            >
              Back to Sign Up
            </button>
          </>
        )}
      </div>
    </div>
  );
}
