import React, { useState, useEffect } from 'react';
import toast from 'react-hot-toast';
import { useNavigate } from 'react-router-dom';
import { Loader2, ArrowRight } from 'lucide-react';
import { supabase } from '../lib/supabaseClient';
import { useAuth } from '../context/AuthContext';

export default function CompleteProfile() {
  const navigate = useNavigate();
  const { user, session } = useAuth();
  const [loading, setLoading] = useState(false);
  const [fetching, setFetching] = useState(true);

  const [fullName, setFullName] = useState('');
  const [age, setAge] = useState('');
  const [phone, setPhone] = useState('');
  const [location, setLocation] = useState('');
  const [gender, setGender] = useState('Male');

  useEffect(() => {
    // If not logged in, boot back to login
    if (!session) {
      navigate('/login', { replace: true });
      return;
    }
    
    // Load existing metadata so they don't have to retype full name
    setFullName(user?.user_metadata?.full_name || '');
    setFetching(false);
  }, [user, session, navigate]);

  const handleSubmit = async (e) => {
    e.preventDefault();

    if (!fullName.trim() || !age.trim() || !phone.trim() || !location.trim()) {
      return toast.error("All fields are required");
    }

    if (isNaN(Number(age)) || Number(age) <= 0) {
      return toast.error("Age must be a valid number");
    }

    const cleanedPhone = phone.replace(/\D/g, '');
    if (cleanedPhone.length !== 10) {
      return toast.error("Mobile number must be exactly 10 digits");
    }

    setLoading(true);

    // Using UPSERT (which operates like update by primary key) ensures 
    // we satisfy both "Do NOT create duplicate profile rows" and handle cases 
    // where the initial profile insert failed due to network errors.
    const { error: profileError } = await supabase.from('profiles').upsert({
      id: user.id,
      full_name: fullName,
      age: parseInt(age, 10),
      phone: cleanedPhone,
      location,
      gender,
      is_primary: true,
      relationship: 'self'
    }, {
      onConflict: 'id' // Updates existing row or creates a single new one
    });

    if (profileError) {
      setLoading(false);
      return toast.error(`Profile update failed: ${profileError.message}`);
    }

    // Attempt to upsert the patient record by checking existence first
    try {
      const { data: existingPatient } = await supabase
        .from('patients')
        .select('id')
        .eq('user_id', user.id)
        .limit(1)
        .single();
        
      const patientPayload = {
        name: fullName,
        email: user.email,
        age: parseInt(age, 10),
        mobile: cleanedPhone,
        gender: gender
      };

      if (existingPatient) {
        await supabase.from('patients').update(patientPayload).eq('id', existingPatient.id);
      } else {
        await supabase.from('patients').insert({ ...patientPayload, user_id: user.id });
      }
    } catch (err) {
      console.warn('[CompleteProfile] Patient sync error:', err.message);
    }

    setLoading(false);
    toast.success("Profile completed successfully!");
    navigate('/dashboard', { replace: true });
  };

  if (fetching) return null;

  return (
    <div className="flex flex-col items-center justify-center min-h-screen bg-[#f8fafc] px-4 py-12">
      
      {/* Header */}
      <h1 className="text-[28px] font-bold text-[#111827] text-center tracking-tight leading-tight">Complete Your Profile</h1>
      <p className="text-[14px] text-[#475569] text-center max-w-[360px] mt-[6px] leading-[1.6] font-medium">
        Please fill out your missing details to continue using Curelystics
      </p>

      {/* Main Card */}
      <div className="bg-white rounded-[24px] shadow-[0_8px_40px_rgb(0,0,0,0.06)] p-8 w-full max-w-[440px] mt-[32px] mb-8 border border-gray-50/50">
        
        <div className="mb-[20px]">
          <label className="block text-[13px] font-semibold text-[#1e293b] mb-[8px]">Full Name</label>
          <input
            type="text"
            value={fullName}
            onChange={(e) => setFullName(e.target.value)}
            placeholder="Alex Johnson"
            className="w-full px-[16px] py-[14px] rounded-[12px] bg-[#f1f5f9] text-[#334155] outline-none placeholder:text-[#94a3b8] text-[14px] font-medium transition focus:ring-2 focus:ring-[#2563eb]/30"
          />
        </div>

        <div className="mb-[20px]">
          <label className="block text-[13px] font-semibold text-[#1e293b] mb-[8px]">Age</label>
          <input
            type="text"
            value={age}
            onChange={(e) => setAge(e.target.value)}
            placeholder="28"
            className="w-full px-[16px] py-[14px] rounded-[12px] bg-[#f1f5f9] text-[#334155] outline-none placeholder:text-[#94a3b8] text-[14px] font-medium transition focus:ring-2 focus:ring-[#2563eb]/30"
          />
        </div>

        <div className="mb-[20px]">
          <label className="block text-[13px] font-semibold text-[#1e293b] mb-[8px]">Mobile Number</label>
          <input
            type="tel"
            value={phone}
            onChange={(e) => setPhone(e.target.value)}
            placeholder="+1 (555) 000-0000"
            className="w-full px-[16px] py-[14px] rounded-[12px] bg-[#f1f5f9] text-[#334155] outline-none placeholder:text-[#94a3b8] text-[14px] font-medium transition focus:ring-2 focus:ring-[#2563eb]/30"
          />
        </div>

        <div className="mb-[20px]">
          <label className="block text-[13px] font-semibold text-[#1e293b] mb-[8px]">Location</label>
          <input
            type="text"
            value={location}
            onChange={(e) => setLocation(e.target.value)}
            placeholder="New York, NY"
            className="w-full px-[16px] py-[14px] rounded-[12px] bg-[#f1f5f9] text-[#334155] outline-none placeholder:text-[#94a3b8] text-[14px] font-medium transition focus:ring-2 focus:ring-[#2563eb]/30"
          />
        </div>

        {/* Gender Segmented Control */}
        <div className="mb-[32px]">
          <label className="block text-[13px] font-semibold text-[#1e293b] mb-[8px]">Gender</label>
          <div className="flex bg-[#f1f5f9]/80 p-[6px] rounded-[16px]">
            {['Male', 'Female', 'Other'].map((option) => (
              <button
                key={option}
                type="button"
                onClick={() => setGender(option)}
                className={`flex-1 py-[10px] text-[12px] font-bold rounded-[12px] transition duration-200 ${
                  gender === option
                    ? 'bg-white text-[#2563eb] shadow-[0_2px_8px_rgb(0,0,0,0.04)] ring-1 ring-black/5'
                    : 'text-[#64748b] hover:text-[#334155]'
                }`}
              >
                {option}
              </button>
            ))}
          </div>
        </div>

        <button 
          onClick={handleSubmit}
          disabled={loading}
          className={`w-full py-[15px] rounded-[12px] text-white font-bold text-[15px] flex items-center justify-center gap-2 transition duration-200 ${loading ? 'bg-[#2563eb]/70 cursor-not-allowed shadow-none' : 'bg-[#2563eb] hover:bg-[#1d4ed8] hover:shadow-lg hover:shadow-blue-500/25'}`}
        >
          {loading ? <Loader2 className="w-[18px] h-[18px] animate-spin" /> : <>Complete Profile <ArrowRight className="w-[18px] h-[18px] mt-[1px]" strokeWidth={2.5} /></>}
        </button>

      </div>
    </div>
  );
}
