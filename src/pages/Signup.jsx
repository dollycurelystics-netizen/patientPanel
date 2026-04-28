import { useTranslation } from 'react-i18next';
import React, { useState, useEffect, useRef } from 'react';
import toast from 'react-hot-toast';
import { Eye, EyeOff, ArrowRight, Loader2, CheckCircle2, XCircle, MapPin } from 'lucide-react';
import { useNavigate, Link } from 'react-router-dom';
import { supabase } from '../lib/supabaseClient';
import { addPatient } from '../services/patientService';
import { INDIAN_CITIES } from '../utils/locationData';

// ── Validation helpers ─────────────────────────────────────────────────────────
const REGEXES = {
  name:     /^[A-Za-z]+(?:\s[A-Za-z]+)*$/,
  email:    /^[^\s@]+@[^\s@]+\.[^\s@]+$/,
  phone:    /^[6-9]\d{9}$/,
  password: /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[@$!%*?&]).{8,}$/,
};

// INDIAN_CITIES is now imported from src/utils/locationData.js — single source of truth.

function validate(fields) {
  const e = {};
  const name = fields.fullName.trim();
  if (!name) e.fullName = 'Full name is required';
  else if (name.length < 2) e.fullName = 'Name must be at least 2 characters';
  else if (name.length > 50) e.fullName = 'Name must be under 50 characters';
  else if (!REGEXES.name.test(name)) e.fullName = 'Name should contain only letters and spaces';

  const age = Number(fields.age);
  if (!fields.age) e.age = 'Age is required';
  else if (!Number.isInteger(age) || age < 1 || age > 120) e.age = 'Age must be between 1 and 120';

  const phone = fields.phone.replace(/\D/g, '');
  if (!phone) e.phone = 'Phone number is required';
  else if (!REGEXES.phone.test(phone)) e.phone = 'Enter a valid 10-digit Indian mobile number (starts with 6-9)';

  if (!fields.location) e.location = 'Please select a city from the suggestions';
  if (!INDIAN_CITIES.includes(fields.location)) e.location = 'Please select a valid location from the list';

  if (!fields.email) e.email = 'Email is required';
  else if (!REGEXES.email.test(fields.email.trim())) e.email = 'Enter a valid email address';

  if (!fields.gender) e.gender = 'Please select a gender';

  if (!fields.password) e.password = 'Password is required';
  else if (!REGEXES.password.test(fields.password)) e.password = 'Password does not meet requirements';

  if (!fields.confirmPassword) e.confirmPassword = 'Please confirm your password';
  else if (fields.password !== fields.confirmPassword) e.confirmPassword = 'Passwords do not match';

  return e;
}

function pwChecks(pw) {
  return {
    length:    pw.length >= 8,
    upper:     /[A-Z]/.test(pw),
    lower:     /[a-z]/.test(pw),
    number:    /\d/.test(pw),
    special:   /[@$!%*?&]/.test(pw),
  };
}

// ── Input class helper ─────────────────────────────────────────────────────────
function inputCls(err, touched, value) {
  const base = 'w-full h-[46px] px-4 rounded-xl text-[14px] text-[#334155] placeholder:text-[#94a3b8] outline-none transition border ';
  if (!touched || !value) return base + 'bg-[#f1f5f9] border-transparent focus:bg-white focus:ring-2 focus:ring-[#0066FF]/20 focus:border-[#0066FF]/30';
  if (err) return base + 'bg-red-50 border-red-300 focus:ring-2 focus:ring-red-100';
  return base + 'bg-green-50 border-green-300 focus:ring-2 focus:ring-green-100';
}

// ── Main Component ─────────────────────────────────────────────────────────────
export default function Signup() {
  const { t } = useTranslation();
  const navigate = useNavigate();

  const [fields, setFields] = useState({
    fullName: '', age: '', phone: '', location: '',
    email: '', gender: '', password: '', confirmPassword: '',
  });
  const [touched, setTouched] = useState({});
  const [errors, setErrors] = useState({});
  const [loading, setLoading] = useState(false);

  // Location autocomplete
  const [cityQuery, setCityQuery] = useState('');
  const [citySuggestions, setCitySuggestions] = useState([]);
  const [showCityDropdown, setShowCityDropdown] = useState(false);
  const cityRef = useRef(null);

  // Password UI
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPass, setShowConfirmPass] = useState(false);
  const checks = pwChecks(fields.password);

  // Debounced validation
  useEffect(() => {
    const t = setTimeout(() => {
      const e = validate(fields);
      // Only show errors for touched fields
      const filtered = {};
      Object.keys(e).forEach(k => { if (touched[k]) filtered[k] = e[k]; });
      setErrors(filtered);
    }, 350);
    return () => clearTimeout(t);
  }, [fields, touched]);

  // City filter
  useEffect(() => {
    if (!cityQuery.trim()) { setCitySuggestions([]); return; }
    const q = cityQuery.toLowerCase();
    setCitySuggestions(INDIAN_CITIES.filter(c => c.toLowerCase().includes(q)).slice(0, 8));
  }, [cityQuery]);

  // Close city dropdown on outside click
  useEffect(() => {
    const handler = (e) => { if (cityRef.current && !cityRef.current.contains(e.target)) setShowCityDropdown(false); };
    document.addEventListener('mousedown', handler);
    return () => document.removeEventListener('mousedown', handler);
  }, []);

  const set = (key, val) => {
    setFields(f => ({ ...f, [key]: val }));
    setTouched(t => ({ ...t, [key]: true }));
  };

  const selectCity = (city) => {
    set('location', city);
    setCityQuery(city);
    setShowCityDropdown(false);
  };

  const allValid = Object.keys(validate(fields)).length === 0;

  // OAuth
  const handleOAuth = async (provider) => {
    const { error } = await supabase.auth.signInWithOAuth({ provider, options: { redirectTo: window.location.origin } });
    if (error) toast.error(error.message);
  };

  const handleSignup = async (e) => {
    e.preventDefault();
    // Touch all fields to reveal all errors
    const allTouched = Object.fromEntries(Object.keys(fields).map(k => [k, true]));
    setTouched(allTouched);
    const errs = validate(fields);
    if (Object.keys(errs).length > 0) { setErrors(errs); toast.error('Please fix the errors before continuing.'); return; }

    setLoading(true);
    const cleanEmail = fields.email.trim().toLowerCase();
    const cleanPhone = fields.phone.replace(/\D/g, '');
    const cleanName  = fields.fullName.trim();

    // Backend validation (never trust frontend alone)
    if (!REGEXES.phone.test(cleanPhone)) { toast.error('Invalid phone number'); setLoading(false); return; }
    if (!REGEXES.name.test(cleanName))   { toast.error('Invalid name format'); setLoading(false); return; }
    if (!REGEXES.email.test(cleanEmail)) { toast.error('Invalid email format'); setLoading(false); return; }

    try {
      const { data, error } = await supabase.auth.signUp({
        email: cleanEmail, password: fields.password,
        options: { emailRedirectTo: `${window.location.origin}/auth/callback` },
      });

      if (error) {
        if (error.message.toLowerCase().includes("already registered")) {
          toast.error("Account already exists. Please login instead.");
        } else {
          toast.error(error.message);
        }
        setLoading(false);
        return;
      }

      const user = data?.user;

      if (!user) {
        throw new Error("Signup failed: No user returned");
      }

      // Supabase returns an empty identities array if the email is already taken
      if (user.identities && user.identities.length === 0) {
        toast.error("Account already exists. Please login instead.");
        setLoading(false);
        return;
      }
      
      if (user) {
        // Direct insert into profiles table as requested
        // Using the user.id from the signup response to ensure consistency
        const { error: profileError } = await supabase.from('profiles').insert({
          id: user.id,
          full_name: cleanName,
          email: cleanEmail,
          phone: cleanPhone,
          location: fields.location,
          gender: fields.gender,
          age: Number(fields.age),
          is_primary: true,
          relationship: 'self'
        });

        if (profileError) {
          console.error('Profile insertion failed:', profileError);
          // If this fails due to RLS, it might be because email confirmation is on
          // but we follow user instruction to use direct insert.
          throw new Error(profileError.message || 'Failed to create user profile');
        }

        // Add to patients table as a secondary operation (allow failure here gracefully)
        const { error: patientError } = await addPatient(user.id, {
          name: cleanName, email: cleanEmail,
          age: Number(fields.age), mobile: cleanPhone, gender: fields.gender,
        });
        
        if (patientError) {
          console.error('Patient error (non-fatal):', patientError.message);
        }
      }

      toast.success('Account created! Check your email to verify.');
      navigate('/verify-email', { state: { email: cleanEmail } });
    } catch (err) {
      console.error('Signup error:', err);
      toast.error(err.message || 'An unexpected error occurred during signup.');
    } finally {
      setLoading(false);
    }
  };

  const Err = ({ field }) => errors[field]
    ? <p className="text-[12px] text-red-500 mt-1 flex items-center gap-1"><XCircle className="w-3 h-3" />{errors[field]}</p>
    : null;

  return (
    <div className="min-h-screen w-full flex flex-col items-center justify-center p-4 sm:p-6 bg-[#f8fafc]">
      <div className="w-full max-w-[480px] bg-white rounded-2xl shadow-[0_8px_30px_rgb(0,0,0,0.06)] p-8 sm:p-10 border border-[#f1f5f9]">

        {/* Header */}
        <div className="text-center mb-8">
          <h1 className="text-[26px] font-bold text-[#0f172a] tracking-tight mb-2">{t("auth.signupTitle")}</h1>
          <p className="text-[14px] text-[#64748b] leading-relaxed">{t("auth.signupSubtitle")}</p>
        </div>

        <form onSubmit={handleSignup} noValidate className="flex flex-col gap-5">

          {/* Full Name */}
          <div>
            <label className="block text-[13px] font-semibold text-[#334155] mb-[6px]">{t("auth.fullName")}</label>
            <input
              type="text" value={fields.fullName} placeholder="Alex Johnson"
              onChange={e => set('fullName', e.target.value)}
              onBlur={() => setTouched(t => ({ ...t, fullName: true }))}
              maxLength={50}
              className={inputCls(errors.fullName, touched.fullName, fields.fullName)}
            />
            <Err field="fullName" />
          </div>

          {/* Age + Gender side by side */}
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-[13px] font-semibold text-[#334155] mb-[6px]">{t("auth.age")}</label>
              <input
                type="number" value={fields.age} placeholder="28"
                inputMode="numeric" min={1} max={120}
                onChange={e => { const v = e.target.value.replace(/\D/g,''); set('age', v); }}
                onBlur={() => setTouched(t => ({ ...t, age: true }))}
                className={inputCls(errors.age, touched.age, fields.age)}
              />
              <Err field="age" />
            </div>
            <div>
              <label className="block text-[13px] font-semibold text-[#334155] mb-[6px]">{t("auth.gender")}</label>
              <div className={`flex h-[46px] p-1 rounded-xl transition border ${touched.gender && errors.gender ? 'bg-red-50 border-red-300' : touched.gender && !errors.gender ? 'bg-green-50 border-green-300' : 'bg-[#f1f5f9] border-transparent'}`}>
                {['Male','Female','Other'].map(opt => (
                  <button key={opt} type="button" onClick={() => set('gender', opt)}
                    className={`flex-1 text-[12px] font-bold rounded-lg transition duration-200 ${fields.gender === opt ? 'bg-white text-[#0066FF] shadow-sm' : 'text-[#64748b] hover:text-[#334155]'}`}>
                    {opt}
                  </button>
                ))}
              </div>
              <Err field="gender" />
            </div>
          </div>

          {/* Phone */}
          <div>
            <label className="block text-[13px] font-semibold text-[#334155] mb-[6px]">{t("auth.phone")}</label>
            <div className="relative">
              <span className="absolute left-4 top-1/2 -translate-y-1/2 text-[13px] font-semibold text-[#64748b]">+91</span>
              <input
                type="tel" value={fields.phone} placeholder="9876543210"
                inputMode="numeric" maxLength={10}
                onChange={e => { const v = e.target.value.replace(/\D/g,'').slice(0,10); set('phone', v); }}
                onBlur={() => setTouched(t => ({ ...t, phone: true }))}
                className={inputCls(errors.phone, touched.phone, fields.phone) + ' pl-12'}
              />
            </div>
            <Err field="phone" />
          </div>

          {/* Location */}
          <div ref={cityRef}>
            <label className="block text-[13px] font-semibold text-[#334155] mb-[6px]">{t("auth.location")}</label>
            <div className="relative">
              <MapPin className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-[#94a3b8] pointer-events-none" />
              <input
                type="text" value={cityQuery}
                placeholder="Search city..."
                onChange={e => { setCityQuery(e.target.value); set('location', ''); setShowCityDropdown(true); }}
                onFocus={() => setShowCityDropdown(true)}
                onBlur={() => setTouched(t => ({ ...t, location: true }))}
                className={inputCls(errors.location, touched.location, fields.location) + ' pl-9'}
              />
              {showCityDropdown && citySuggestions.length > 0 && (
                <div className="absolute z-20 top-full mt-1 w-full bg-white border border-gray-100 rounded-xl shadow-lg overflow-hidden">
                  {citySuggestions.map(city => (
                    <button key={city} type="button"
                      onMouseDown={() => selectCity(city)}
                      className="w-full text-left px-4 py-2.5 text-[13px] text-[#334155] hover:bg-blue-50 hover:text-blue-700 transition-colors flex items-center gap-2">
                      <MapPin className="w-3 h-3 text-gray-400 shrink-0" />{city}
                    </button>
                  ))}
                </div>
              )}
            </div>
            <Err field="location" />
          </div>

          {/* Email */}
          <div>
            <label className="block text-[13px] font-semibold text-[#334155] mb-[6px]">{t("auth.email")}</label>
            <input
              type="email" value={fields.email} placeholder="alex@example.com"
              onChange={e => set('email', e.target.value)}
              onBlur={() => setTouched(t => ({ ...t, email: true }))}
              className={inputCls(errors.email, touched.email, fields.email)}
            />
            <Err field="email" />
          </div>

          {/* Password */}
          <div>
            <label className="block text-[13px] font-semibold text-[#334155] mb-[6px]">{t("auth.password")}</label>
            <div className="relative">
              <input
                type={showPassword ? 'text' : 'password'} value={fields.password}
                placeholder="••••••••"
                onChange={e => set('password', e.target.value)}
                onBlur={() => setTouched(t => ({ ...t, password: true }))}
                className={inputCls(errors.password, touched.password, fields.password) + ' pr-11 tracking-widest'}
              />
              <button type="button" onClick={() => setShowPassword(s => !s)}
                className="absolute right-4 top-1/2 -translate-y-1/2 text-[#94a3b8] hover:text-[#64748b] transition">
                {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
              </button>
            </div>
            {/* Live checklist */}
            {fields.password && (
              <div className="mt-2 grid grid-cols-2 gap-x-4 gap-y-1">
                {[
                  { key: 'length',  label: '8+ characters' },
                  { key: 'upper',   label: 'Uppercase (A-Z)' },
                  { key: 'lower',   label: 'Lowercase (a-z)' },
                  { key: 'number',  label: 'Number (0-9)' },
                  { key: 'special', label: 'Special char (@$!%*?&)' },
                ].map(({ key, label }) => (
                  <span key={key} className={`flex items-center gap-1.5 text-[11px] font-medium ${checks[key] ? 'text-green-600' : 'text-gray-400'}`}>
                    {checks[key] ? <CheckCircle2 className="w-3 h-3" /> : <XCircle className="w-3 h-3" />}
                    {label}
                  </span>
                ))}
              </div>
            )}
            <Err field="password" />
          </div>

          {/* Confirm Password */}
          <div>
            <label className="block text-[13px] font-semibold text-[#334155] mb-[6px]">{t("auth.confirmPassword")}</label>
            <div className="relative">
              <input
                type={showConfirmPass ? 'text' : 'password'} value={fields.confirmPassword}
                placeholder="••••••••"
                onChange={e => set('confirmPassword', e.target.value)}
                onBlur={() => setTouched(t => ({ ...t, confirmPassword: true }))}
                className={inputCls(errors.confirmPassword, touched.confirmPassword, fields.confirmPassword) + ' pr-11 tracking-widest'}
              />
              <button type="button" onClick={() => setShowConfirmPass(s => !s)}
                className="absolute right-4 top-1/2 -translate-y-1/2 text-[#94a3b8] hover:text-[#64748b] transition">
                {showConfirmPass ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
              </button>
            </div>
            <Err field="confirmPassword" />
          </div>

          {/* Submit */}
          <button type="submit" disabled={loading}
            className={`w-full h-[46px] mt-1 rounded-xl text-white font-bold text-[14px] flex items-center justify-center gap-2 transition duration-200 active:scale-[0.98] ${
              loading ? 'bg-[#0066FF]/70 cursor-not-allowed'
                : !allValid ? 'bg-[#0066FF]/60 cursor-not-allowed'
                : 'bg-[#0066FF] hover:bg-[#0052cc] shadow-[0_4px_14px_rgb(0,102,255,0.25)]'
            }`}>
            {loading ? <Loader2 className="w-[18px] h-[18px] animate-spin" /> : <> Continue <ArrowRight className="w-[17px] h-[17px]" strokeWidth={2.5} /></>}
          </button>

          {/* Divider */}
          <div className="flex items-center gap-3 mt-1">
            <div className="flex-1 h-px bg-gray-200" />
            <span className="text-[11px] font-semibold text-[#64748b] tracking-wider uppercase">{t("auth.orContinueWith")}</span>
            <div className="flex-1 h-px bg-gray-200" />
          </div>

          {/* OAuth */}
          <div className="flex gap-4">
            <button type="button" onClick={() => handleOAuth('google')} disabled={loading}
              className="flex-1 flex items-center justify-center gap-[10px] py-[12px] rounded-xl border border-gray-300 bg-white text-[13px] font-bold text-[#334155] hover:bg-gray-50 transition shadow-sm disabled:opacity-60">
              <svg className="w-[18px] h-[18px]" viewBox="0 0 24 24">
                <path fill="#4285F4" d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z" />
                <path fill="#34A853" d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.86C3.99 20.53 7.7 23 12 23z" />
                <path fill="#FBBC05" d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.05H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.95l3.66-2.86z" />
                <path fill="#EA4335" d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.05l3.66 2.86c.87-2.6 3.3-4.53 6.16-4.53z" />
              </svg>
              Google
            </button>
            <button type="button" onClick={() => handleOAuth('apple')} disabled={loading}
              className="flex-1 flex items-center justify-center gap-[10px] py-[12px] rounded-xl bg-black border border-black text-[13px] font-bold text-white hover:bg-gray-900 transition shadow-sm disabled:opacity-60">
              <svg className="w-[18px] h-[18px]" fill="currentColor" viewBox="0 0 24 24">
                <path d="M17.05 20.28c-.98.95-2.05.8-3.08.35-1.09-.46-2.09-.48-3.24 0-1.44.62-2.2.44-3.06-.35C2.79 15.25 3.51 7.59 9.05 7.31c1.35.07 2.29.74 3.08.8 1.18-.04 2.26-.79 3.59-.84 1.54-.08 2.81.65 3.65 1.87-3.08 1.83-2.58 5.76.5 7.02-.73 1.63-1.61 3.25-2.82 4.12zM12.03 7.25c-.15-2.23 1.66-4.07 3.74-4.25.29 2.58-2.01 4.56-3.74 4.25z"/>
              </svg>
              Apple
            </button>
          </div>

        </form>

        <p className="text-center text-[13px] text-[#64748b] font-medium mt-6">
          Already have an account?{' '}
          <Link to="/login" className="text-[#0066FF] font-semibold hover:underline">{t("auth.signIn")}</Link>
        </p>
      </div>
    </div>
  );
}
