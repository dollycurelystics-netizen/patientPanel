import React, { useState, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import { ChevronDown, Loader2, Camera, User } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useProfiles } from '../context/ProfileContext';
import { createFamilyMember } from '../services/profileService';
import { supabase } from '../lib/supabaseClient';
import toast from 'react-hot-toast';

// Convert any date value to ISO YYYY-MM-DD for Supabase DATE column
const formatDate = (dateStr) => {
  if (!dateStr) return null;
  const d = new Date(dateStr);
  if (isNaN(d.getTime())) return null;
  return d.toISOString().split('T')[0];
};

const RELATIONSHIPS = ['Spouse', 'Child', 'Parent', 'Sibling', 'Other'];
const GENDERS = ['Male', 'Female', 'Other'];

const ACCEPTED_TYPES = ['image/jpeg', 'image/jpg', 'image/png', 'image/webp'];
const MAX_FILE_SIZE = 2 * 1024 * 1024; // 2 MB

export default function AddFamilyMember() {
  const navigate = useNavigate();
  const { user } = useAuth();
  const { loadProfiles } = useProfiles();
  const fileInputRef = useRef(null);

  const [formData, setFormData] = useState({
    fullName: '', relationship: 'Spouse', dob: '', gender: 'Male', email: '', phone: '',
  });
  const [errors, setErrors] = useState({});
  const [saving, setSaving] = useState(false);

  // Avatar states
  const [avatarFile, setAvatarFile] = useState(null);
  const [avatarPreview, setAvatarPreview] = useState(null);

  // ── File pick handler ──────────────────────────────────────────────────────
  const handleAvatarChange = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;

    // Type validation
    if (!ACCEPTED_TYPES.includes(file.type)) {
      toast.error('Only JPG, PNG, or WebP images are allowed.');
      e.target.value = '';
      return;
    }
    // Size validation
    if (file.size > MAX_FILE_SIZE) {
      toast.error('Image must be smaller than 2 MB.');
      e.target.value = '';
      return;
    }

    setAvatarFile(file);
    // Instant preview via object URL
    setAvatarPreview(URL.createObjectURL(file));
  };

  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormData(prev => ({ ...prev, [name]: value }));
    if (errors[name]) setErrors(prev => ({ ...prev, [name]: '' }));
  };

  const validate = () => {
    const e = {};
    if (!formData.fullName.trim()) e.fullName = 'Full name is required';
    if (!formData.relationship)    e.relationship = 'Relationship is required';
    if (!formData.phone.trim())    e.phone = 'Phone number is required';
    return e;
  };

  // ── Save handler ───────────────────────────────────────────────────────────
  const handleSave = async () => {
    const errs = validate();
    if (Object.keys(errs).length > 0) { setErrors(errs); return; }
    if (!user?.id) { toast.error('You must be logged in'); return; }

    const formattedDob = formatDate(formData.dob);
    if (formData.dob && !formattedDob) {
      setErrors(prev => ({ ...prev, dob: 'Invalid date format' }));
      return;
    }

    setSaving(true);
    let avatarPath = null;

    try {
      // 1. Upload avatar if selected
      if (avatarFile) {
        const filePath = `family/${user.id}/${Date.now()}-${avatarFile.name}`;
        const { error: uploadError } = await supabase.storage
          .from('profile-images')
          .upload(filePath, avatarFile, { upsert: true });

        if (uploadError) {
          // Show exact error — do not silently swallow
          toast.error(`Avatar upload failed: ${uploadError.message}`);
          setSaving(false);
          return;
        }
        avatarPath = filePath;
      }

      // 2. Insert family member row (avatar_path goes into DB)
      const { data, error } = await createFamilyMember({
        userId:       user.id,
        fullName:     formData.fullName.trim(),
        relationship: formData.relationship,
        dob:          formattedDob,
        gender:       formData.gender,
        email:        formData.email.trim(),
        phone:        formData.phone.trim(),
        avatarPath,
      });

      if (error) throw error;

      toast.success(`${data.full_name} added successfully!`);
      await loadProfiles();
      navigate('/profile');
    } catch (err) {
      console.error('[AddFamilyMember] save error:', err);
      const msg = err?.message || err?.details || 'Failed to save. Please try again.';
      toast.error(msg);
    } finally {
      setSaving(false);
    }
  };

  const inputClass = (field) =>
    `w-full bg-white px-4 py-3.5 rounded-xl text-[14px] text-gray-900 placeholder-gray-400 outline-none transition-shadow shadow-sm ${
      errors[field]
        ? 'border border-red-300 focus:ring-2 focus:ring-red-100'
        : 'border border-transparent focus:ring-2 focus:ring-blue-100 focus:border-blue-200'
    }`;

  return (
    <div className="w-full flex-1 p-4 sm:p-6 md:p-8 bg-[#f4f7f9] min-h-screen" style={{ fontFamily: "'Inter', sans-serif" }}>
      <div className="w-full">
        {/* Header */}
        <div className="mb-6 sm:mb-8">
          <h1 className="text-[24px] sm:text-[32px] font-semibold text-[#1e293b] mb-2 sm:mb-3" style={{ fontFamily: "'Poppins', sans-serif" }}>
            Add Family Member
          </h1>
          <p className="text-[13px] sm:text-[14px] text-gray-500 max-w-2xl leading-relaxed">
            Extend your premium care benefits to your loved ones. Once added, you can manage their appointments, lab reports, and medical history seamlessly.
          </p>
        </div>

        {/* Form Card */}
        <div className="bg-[#f8fafc] rounded-3xl p-6 md:p-10">

          {/* ── Avatar Upload ── */}
          <div className="flex flex-col items-start mb-10">
            <input
              ref={fileInputRef}
              type="file"
              accept="image/jpeg,image/jpg,image/png,image/webp"
              className="hidden"
              onChange={handleAvatarChange}
            />
            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              className="relative w-24 h-24 rounded-full overflow-hidden group focus:outline-none focus:ring-2 focus:ring-blue-300 shadow-sm border border-gray-100 bg-white flex items-center justify-center"
              title="Click to upload photo"
            >
              {/* Preview or placeholder */}
              {avatarPreview ? (
                <img src={avatarPreview} alt="Preview" className="w-full h-full object-cover" />
              ) : (
                <User className="w-9 h-9 text-gray-300" />
              )}

              {/* Hover overlay */}
              <div className="absolute inset-0 bg-black/40 flex flex-col items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity duration-200">
                <Camera className="w-5 h-5 text-white" />
                <span className="text-white text-[10px] font-semibold mt-1">
                  {avatarPreview ? 'Change' : 'Upload'}
                </span>
              </div>

              {/* Blue + badge */}
              <div className="absolute top-0 right-0 bg-blue-600 text-white w-6 h-6 rounded-full flex items-center justify-center border-2 border-white shadow-sm pointer-events-none">
                <span className="text-base font-medium leading-none">+</span>
              </div>
            </button>

            <p className="mt-2 text-[11px] text-gray-400">
              JPG, PNG or WebP · Max 2 MB
            </p>
          </div>

          <div className="space-y-10">
            {/* Identification Details */}
            <section>
              <div className="flex items-center gap-3 mb-6">
                <div className="w-1 h-5 bg-blue-600 rounded-full" />
                <h2 className="text-[15px] font-bold text-gray-800" style={{ fontFamily: "'Manrope', sans-serif" }}>Identification Details</h2>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div className="flex flex-col gap-2">
                  <label className="text-[11px] font-medium text-gray-500 uppercase tracking-wider">Full Legal Name *</label>
                  <input type="text" name="fullName" value={formData.fullName} onChange={handleChange} placeholder="e.g. Eleanor Vance" className={inputClass('fullName')} />
                  {errors.fullName && <p className="text-[12px] text-red-500">{errors.fullName}</p>}
                </div>

                <div className="flex flex-col gap-2">
                  <label className="text-[11px] font-medium text-gray-500 uppercase tracking-wider">Relationship *</label>
                  <div className="relative">
                    <select name="relationship" value={formData.relationship} onChange={handleChange} className={`${inputClass('relationship')} appearance-none cursor-pointer pr-10`}>
                      {RELATIONSHIPS.map(r => <option key={r} value={r}>{r}</option>)}
                    </select>
                    <ChevronDown className="absolute right-4 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-500 pointer-events-none" />
                  </div>
                </div>

                <div className="flex flex-col gap-2">
                  <label className="text-[11px] font-medium text-gray-500 uppercase tracking-wider">Date of Birth</label>
                  <input type="date" name="dob" value={formData.dob} onChange={handleChange} className={inputClass('dob')} />
                  {errors.dob && <p className="text-[12px] text-red-500">{errors.dob}</p>}
                </div>

                <div className="flex flex-col gap-2">
                  <label className="text-[11px] font-medium text-gray-500 uppercase tracking-wider">Gender</label>
                  <div className="flex gap-3">
                    {GENDERS.map(g => (
                      <button key={g} type="button" onClick={() => setFormData(p => ({ ...p, gender: g }))}
                        className={`flex-1 py-3.5 px-4 rounded-xl text-[13px] transition-all shadow-sm ${formData.gender === g ? 'bg-white text-blue-600 border border-blue-200' : 'bg-white text-gray-500 border border-transparent hover:bg-gray-50'}`}>
                        {g}
                      </button>
                    ))}
                  </div>
                </div>
              </div>
            </section>

            {/* Contact Information */}
            <section>
              <div className="flex items-center gap-3 mb-6">
                <div className="w-1 h-5 bg-blue-600 rounded-full" />
                <h2 className="text-[15px] font-bold text-gray-800" style={{ fontFamily: "'Manrope', sans-serif" }}>Contact Information</h2>
              </div>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div className="flex flex-col gap-2">
                  <label className="text-[11px] font-medium text-gray-500 uppercase tracking-wider">Email Address</label>
                  <input type="email" name="email" value={formData.email} onChange={handleChange} placeholder="family@member.com" className={inputClass('email')} />
                </div>
                <div className="flex flex-col gap-2">
                  <label className="text-[11px] font-medium text-gray-500 uppercase tracking-wider">Phone Number *</label>
                  <input type="tel" name="phone" value={formData.phone} onChange={handleChange} placeholder="+91 98765 43210" className={inputClass('phone')} />
                  {errors.phone && <p className="text-[12px] text-red-500">{errors.phone}</p>}
                </div>
              </div>
            </section>

            {/* Actions */}
            <div className="pt-6 border-t border-gray-100/60 flex flex-col sm:flex-row justify-between items-stretch sm:items-center gap-3">
              <button onClick={() => navigate('/profile')} className="text-blue-600 text-[14px] hover:text-blue-700 transition-colors px-2 text-center sm:text-left min-h-[44px]">
                Cancel
              </button>
              <button onClick={handleSave} disabled={saving}
                className="flex items-center justify-center gap-2 bg-blue-600 hover:bg-blue-700 disabled:bg-blue-400 text-white px-8 sm:px-10 py-3 rounded-xl text-[14px] transition-colors shadow-sm w-full sm:w-auto min-h-[48px]">
                {saving && <Loader2 className="w-4 h-4 animate-spin" />}
                {saving ? 'Saving...' : 'Save'}
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
