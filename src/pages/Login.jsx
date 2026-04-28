import { useTranslation } from 'react-i18next';
import React, { useState } from 'react';
import { ArrowRight, Loader2 } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import toast from 'react-hot-toast';
import { useAuth } from '../context/AuthContext';
import { getPatientProfile } from '../services/patientService';
import { supabase } from '../lib/supabaseClient';
import AuthLayout from '../layouts/AuthLayout';

export default function Login() {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const { session } = useAuth();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);

  const handleGoogleLogin = async () => {
    const { error } = await supabase.auth.signInWithOAuth({
      provider: "google",
      options: {
        redirectTo: window.location.origin
      }
    });
    if (error) {
      console.error("Google login error:", error);
      toast.error(error.message);
    }
  };

  const handleAppleLogin = async () => {
    const { error } = await supabase.auth.signInWithOAuth({
      provider: "apple",
      options: {
        redirectTo: window.location.origin
      }
    });
    if (error) {
      console.error("Apple login error:", error);
      toast.error(error.message);
    }
  };

  const handleLogin = async () => {
    if (!email) return toast.error("Email is required");
    if (!password) return toast.error("Password is required");

    setLoading(true);
    const cleanEmail = email.trim().toLowerCase();
    console.log(`[Login] Attempting login for email: ${cleanEmail}`);
    
    const { data, error } = await supabase.auth.signInWithPassword({ 
      email: cleanEmail, 
      password 
    });
    setLoading(false);

    if (error) {
      console.error('[Login] Authentication failed:', error.message);
      const msg = error.message?.toLowerCase() || '';
      if (msg.includes('email not confirmed') || msg.includes('not confirmed') || msg.includes('email_not_confirmed')) {
        toast.error('Please verify your email before logging in');
      } else if (msg.includes('invalid login credentials') || msg.includes('invalid credentials')) {
        toast.error('Invalid email or password');
      } else {
        toast.error(error.message);
      }
    } else {
      // Fetch profile and patient after login
      const user = data?.user;
      if (user?.id) {
        // 1. Fetch from profiles table
        const { data: profile } = await supabase
          .from('profiles')
          .select('*')
          .eq('id', user.id)
          .single();
        
        // If profile fetch fails (e.g. no row found) or crucial fields are missing
        if (!profile || !profile.age || (!profile.mobile && !profile.phone)) {
          toast.success('Please complete your profile');
          navigate('/complete-profile');
          return;
        }

        // 2. Profile is valid. Now check if patient record exists in patients table
        const { data: existingPatient, error: checkError } = await supabase
          .from('patients')
          .select('id')
          .eq('user_id', user.id)
          .limit(1)
          .maybeSingle();

        // 3. If patient record is missing, sync it explicitly using authenticated data
        if (!existingPatient) {
          console.log('[Login] Syncing missing patient record from profile data...');
          const patientPayload = {
            user_id: user.id,
            name: profile.full_name,
            email: user.email,
            age: profile.age,
            mobile: profile.phone || profile.mobile,
            gender: profile.gender || 'Male'
          };

          const { error: syncError } = await supabase.from('patients').insert([patientPayload]);
          if (syncError) {
            console.error('[Login] Failed to sync patient record:', syncError.message);
          } else {
            console.log('[Login] Patient record created successfully.');
          }
        }
      }
      
      toast.success('Welcome back!');
      navigate('/dashboard');
    }
  };

  return (
    <AuthLayout>
      {/* Centering overlay */}
      <div className="min-h-screen flex items-center justify-center bg-white/65 backdrop-blur-md px-4 sm:px-6 py-8 sm:py-12">
        {/* Width cap */}
        <div className="w-full max-w-[520px] flex flex-col items-center">

          <h1 className="text-[26px] sm:text-[32px] font-bold text-[#111827] text-center tracking-tight leading-tight">{t("auth.loginTitle")}</h1>
          <p className="text-[13px] sm:text-[14px] text-[#475569] text-center max-w-[360px] mt-[6px] leading-[1.6] font-medium">
            Sign in to manage your appointments and stay updated on your visit
          </p>

          {/* Main Card */}
          <div className="w-full max-w-[520px] bg-white rounded-2xl shadow-lg p-5 sm:p-8 mt-6 sm:mt-[32px] mb-8 flex flex-col gap-4 sm:gap-5 border border-gray-50/50">

            {/* Email Address */}
            <div>
              <label className="block text-[12px] font-semibold text-[#1e293b] mb-2">Email Address</label>
              <input
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="admin@hospitalgroup.org"
                className="w-full h-12 px-4 rounded-lg border border-gray-300 bg-gray-100 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500 hover:border-gray-400 transition text-[13px] font-medium text-[#334155] placeholder:text-[#94a3b8]"
              />
            </div>

            {/* Password */}
            <div>
              <label className="block text-[12px] font-semibold text-[#1e293b] mb-2">Password</label>
              <input
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="••••••••••••"
                className="w-full h-12 px-4 rounded-lg border border-gray-300 bg-gray-100 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500 hover:border-gray-400 transition tracking-widest font-medium text-[13px] text-[#334155] placeholder:text-[#94a3b8]"
              />
            </div>

            {/* Sign In Button */}
            <button
              onClick={handleLogin}
              disabled={loading}
              className={`w-full py-[14px] mt-2 rounded-[13px] text-white font-bold text-[14px] flex items-center justify-center gap-2 transition duration-200 active:scale-[0.98] min-h-[48px] ${loading ? 'bg-[#0066FF]/70 cursor-not-allowed shadow-none' : 'bg-[#0066FF] hover:bg-[#0052cc] hover:shadow-[0_4px_14px_rgb(0,102,255,0.25)]'}`}
            >
              {loading ? <Loader2 className="w-[18px] h-[18px] animate-spin" /> : <>Sign in <ArrowRight className="w-[17px] h-[17px] mt-[1px]" strokeWidth={2.5} /></>}
            </button>

            {/* Divider */}
            <div className="flex items-center gap-3 mt-4 mb-2">
              <div className="flex-1 h-px bg-gray-200"></div>
              <span className="text-[11px] font-semibold text-[#64748b] tracking-wider uppercase">{t("auth.orContinueWith")}</span>
              <div className="flex-1 h-px bg-gray-200"></div>
            </div>

            {/* Social Buttons */}
            <div className="flex flex-col sm:flex-row gap-3 sm:gap-[16px] mb-2">
              <button type="button" onClick={handleGoogleLogin} disabled={loading} className="flex-1 flex items-center justify-center gap-[10px] py-[12px] rounded-xl border border-gray-300 bg-white text-[13px] font-bold text-[#334155] hover:bg-gray-50 transition shadow-sm disabled:opacity-60 disabled:cursor-not-allowed min-h-[44px]">
                <svg className="w-[18px] h-[18px]" viewBox="0 0 24 24">
                  <path fill="#4285F4" d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z" />
                  <path fill="#34A853" d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.86C3.99 20.53 7.7 23 12 23z" />
                  <path fill="#FBBC05" d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.05H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.95l3.66-2.86z" />
                  <path fill="#EA4335" d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.05l3.66 2.86c.87-2.6 3.3-4.53 6.16-4.53z" />
                </svg>
                Google
              </button>

              <button type="button" onClick={handleAppleLogin} disabled={loading} className="flex-1 flex items-center justify-center gap-[10px] py-[12px] rounded-xl bg-black border border-black text-[13px] font-bold text-white hover:bg-gray-900 transition shadow-sm disabled:opacity-60 disabled:cursor-not-allowed min-h-[44px]">
                <svg className="w-[18px] h-[18px]" fill="currentColor" viewBox="0 0 24 24">
                  <path d="M17.05 20.28c-.98.95-2.05.8-3.08.35-1.09-.46-2.09-.48-3.24 0-1.44.62-2.2.44-3.06-.35C2.79 15.25 3.51 7.59 9.05 7.31c1.35.07 2.29.74 3.08.8 1.18-.04 2.26-.79 3.59-.84 1.54-.08 2.81.65 3.65 1.87-3.08 1.83-2.58 5.76.5 7.02-.73 1.63-1.61 3.25-2.82 4.12zM12.03 7.25c-.15-2.23 1.66-4.07 3.74-4.25.29 2.58-2.01 4.56-3.74 4.25z"/>
                </svg>
                Apple
              </button>
            </div>

            {/* Footer Text */}
            <div className="text-center flex flex-col gap-[12px]">
              <p className="text-[13px] font-bold text-[#0f172a]">
                New to Curelystics?{' '}
                <button onClick={() => navigate('/signup')} className="text-[#2563eb] hover:text-[#1d4ed8] hover:underline">
                  Create Account
                </button>
              </p>
              <p className="text-[11px] text-[#475569] leading-relaxed max-w-[280px] mx-auto font-medium mt-[4px]">
                By creating an account, you agree to our{' '}
                <button onClick={() => {}} className="text-[#2563eb] hover:underline font-semibold cursor-pointer">Terms of Service</button> and{' '}
                <button onClick={() => {}} className="text-[#2563eb] hover:underline font-semibold cursor-pointer">Privacy Policy</button>
              </p>
            </div>

          </div>
        </div>
      </div>
    </AuthLayout>
  );
}
