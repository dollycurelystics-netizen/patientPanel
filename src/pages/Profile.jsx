import { useTranslation } from 'react-i18next';
import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { Check, Phone, Edit2, UserPlus, FileText, Activity, Users, AlertCircle, Loader2 } from 'lucide-react';
import { useProfiles } from '../context/ProfileContext';
import { useAuth } from '../context/AuthContext';
import { getRecentVitals } from '../services/patientService';

const AsteriskIcon = ({ className }) => (
  <svg className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
    <path d="M12 6v12M17.196 9 6.804 15M6.804 9l10.392 6" />
  </svg>
);
const UserIconCard = ({ className }) => (
  <svg className={className} viewBox="0 0 24 24" fill="currentColor" stroke="none">
    <rect x="2" y="4" width="20" height="16" rx="2" />
    <circle cx="12" cy="10" r="3" fill="white" />
    <path d="M7 17v-1a4 4 0 0 1 8 0v1" fill="white" />
  </svg>
);
const Card = ({ children, className = '' }) => (
  <div className={`bg-[#F9FAFB] border-2 border-white rounded-[16px] p-5 md:p-6 shadow-[0_4px_20px_rgba(0,0,0,0.05)] ${className}`}>
    {children}
  </div>
);
const InfoField = ({ label, value, placeholder, span2 = false }) => {
  const has = value && String(value).trim() !== '';
  return (
    <div className={`flex flex-col gap-1 ${span2 ? 'md:col-span-2' : ''}`}>
      <p className="text-[13px] font-semibold text-gray-500 capitalize tracking-wide">{label}</p>
      <p className={`text-[14px] md:text-[15px] leading-relaxed ${has ? 'font-medium text-gray-900' : 'text-[#9CA3AF] italic font-normal'}`}>
        {has ? value : placeholder || '—'}
      </p>
    </div>
  );
};

const ProfileHeader = ({ profile, onAddFamilyMember, t, onAvatarUpload, isUploading }) => (
  <div className="flex flex-col md:flex-row justify-between items-start md:items-center mb-6 gap-4">
    <div className="flex items-center gap-4">
      <div className="relative shrink-0">
        <label className={`w-20 h-20 sm:w-24 sm:h-24 rounded-2xl overflow-hidden border-[3px] border-white shadow-[0_4px_10px_rgba(0,0,0,0.1)] bg-gray-200 flex items-center justify-center cursor-pointer relative group ${isUploading ? 'opacity-70 pointer-events-none' : ''}`}>
          <input type="file" className="hidden" accept="image/png, image/jpeg, image/jpg" onChange={onAvatarUpload} />
          {profile?.avatar_url
            ? <img src={profile.avatar_url} alt="Profile" className="w-full h-full object-cover" />
            : <span className="text-2xl sm:text-3xl font-bold text-blue-400">{profile?.full_name?.[0]?.toUpperCase() || '?'}</span>
          }
          {/* Hover overlay for upload */}
          <div className="absolute inset-0 bg-black/40 flex-col items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity hidden sm:flex">
             <span className="text-white text-[11px] font-medium mt-1">Upload</span>
          </div>
          {isUploading && (
             <div className="absolute inset-0 flex items-center justify-center bg-black/20">
                <Loader2 className="w-6 h-6 animate-spin text-white" />
             </div>
          )}
        </label>
        <div className="absolute -bottom-1 -right-1 bg-emerald-400 w-7 h-7 rounded-full flex items-center justify-center border-2 border-white shadow-sm">
          <Check className="w-3.5 h-3.5 text-white" strokeWidth={3} />
        </div>
      </div>
      <div>
        <p className="text-[12px] font-semibold text-blue-600 uppercase tracking-[0.05em] mb-1">{t("profile.primaryAccount") || "PATIENT PROFILE"}</p>
        <h1 className="text-[22px] sm:text-[28px] md:text-[32px] font-semibold text-gray-900 leading-tight">{profile?.full_name || 'Your Name'}</h1>
      </div>
    </div>
    <div className="flex items-center gap-2 sm:gap-3 w-full sm:w-auto">
      <button className="flex items-center justify-center gap-2 bg-blue-600 text-white px-4 sm:px-5 py-2.5 rounded-xl text-[13px] sm:text-[14px] font-medium hover:bg-blue-700 transition-colors shadow-sm flex-1 sm:flex-none min-h-[44px]">
        <Edit2 className="w-4 h-4" /> Edit Profile
      </button>
      <button onClick={onAddFamilyMember} className="flex items-center justify-center gap-2 bg-blue-600 text-white px-4 sm:px-5 py-2.5 rounded-xl text-[13px] sm:text-[14px] font-medium hover:bg-blue-700 transition-colors shadow-sm flex-1 sm:flex-none min-h-[44px]">
        <UserPlus className="w-4 h-4" /> Add Family
      </button>
    </div>
  </div>
);

const PersonalDetailsCard = ({ profile, userEmail, t }) => (
  <Card className="lg:col-span-2 flex flex-col">
    <div className="flex items-center gap-2 mb-6"><FileText className="w-5 h-5 text-blue-600" /><h2 className="text-[18px] md:text-[20px] font-semibold text-gray-900">{t("profile.title") || "Personal Details"}</h2></div>
    <div className="grid grid-cols-1 md:grid-cols-2 gap-y-6 gap-x-8">
      <InfoField label={t("profile.phone") || "Phone Number"}  value={profile?.phone}    placeholder="Add phone number" />
      <InfoField label="Email Address" value={userEmail}          placeholder="Add email address" />
      <InfoField label={t("profile.gender") || "Gender"}        value={profile?.gender}   placeholder="Add gender" />
      <InfoField label={t("profile.age") || "Date of Birth"} value={profile?.dob}      placeholder="Add date of birth" />
      <InfoField label={t("profile.location") || "Location"}      value={profile?.location} placeholder="Add your city" span2 />
    </div>
  </Card>
);

const EmergencyCard = ({ contact, t }) => (
  <div className="bg-[#EAF4FF] border-2 border-white rounded-[16px] p-5 md:p-6 shadow-[0_4px_20px_rgba(0,0,0,0.05)] flex flex-col h-full">
    <div className="flex items-center gap-2 mb-6"><AsteriskIcon className="w-5 h-5 text-blue-600" /><h2 className="text-[18px] md:text-[20px] font-semibold text-blue-600">{t("profile.emergencyContact") || "Emergency Contact"}</h2></div>
    {!contact ? (
      <div className="flex flex-col items-center justify-center flex-1 py-6 gap-3">
        <AlertCircle className="w-10 h-10 text-blue-200" />
        <p className="text-[14px] text-gray-500 text-center">No emergency contact added.<br/>Add a family member first.</p>
      </div>
    ) : (
      <div className="flex flex-col gap-6 flex-1">
        <div className="flex items-center gap-4">
          <div className="w-10 h-10 rounded-xl bg-white flex items-center justify-center shadow-sm shrink-0 border border-blue-100">
            <UserIconCard className="w-5 h-5 text-gray-500" />
          </div>
          <div>
            <p className="text-[15px] font-semibold text-gray-900">{contact.full_name}</p>
            <p className="text-[13px] font-medium text-gray-500 capitalize">{contact.relationship || 'Family'}</p>
          </div>
        </div>
        <div className="flex flex-col gap-1">
          <p className="text-[13px] font-semibold text-gray-500 tracking-wide">Contact Number</p>
          <p className="text-[15px] font-semibold text-blue-600">{contact.phone || 'No number'}</p>
        </div>
        <div className="mt-auto pt-2">
          <button onClick={() => contact.phone && (window.location.href = `tel:${contact.phone.replace(/\s+/g,'')}`) } className="w-full flex items-center justify-center gap-2 bg-blue-600 text-white font-medium text-[14px] px-4 py-3 rounded-xl hover:bg-blue-700 transition-colors shadow-sm">
            <Phone className="w-4 h-4" /> Quick Call
          </button>
        </div>
      </div>
    )}
  </div>
);

const VitalsCard = ({ vitals }) => {
  const empty = !vitals;
  const d = empty ? { heart_rate:'0', spo2:'0', blood_sugar:'0', blood_pressure:'0/0' } : vitals;
  const items = [
    { label:'Heart Rate',     value:d.heart_rate,     unit:'bpm',   border:'border-b-blue-600' },
    { label:'SpO2',           value:d.spo2,           unit:'%',     border:'border-b-blue-400' },
    { label:'Blood Sugar',    value:d.blood_sugar,    unit:'mg/dL', border:'border-b-amber-700' },
    { label:'Blood Pressure', value:d.blood_pressure, unit:'mmHg',  border:'border-b-gray-300' },
  ];
  return (
    <Card>
      <div className="flex items-center gap-2 mb-6"><Activity className="w-5 h-5 text-blue-600" /><h2 className="text-[18px] md:text-[20px] font-semibold text-gray-900">Recent Vitals</h2></div>
      <div className={`grid grid-cols-2 md:grid-cols-4 gap-4 md:gap-5 transition-opacity ${empty ? 'opacity-60' : ''}`}>
        {items.map(({ label, value, unit, border }) => (
          <div key={label} className={`bg-white rounded-[12px] p-4 md:p-5 shadow-sm border-b-4 ${border} border border-gray-100`}>
            <p className="text-[13px] font-semibold text-gray-500 capitalize mb-2 tracking-wide">{label}</p>
            <div className="flex items-baseline gap-1.5 mt-3">
              <span className="text-[24px] md:text-[28px] font-semibold text-gray-900">{value}</span>
              <span className="text-[12px] text-gray-400 font-medium">{unit}</span>
            </div>
          </div>
        ))}
      </div>
      {empty && <p className="mt-6 text-[14px] text-gray-500 text-center leading-relaxed">No hospital visits yet. Your vitals will appear here after your first appointment.</p>}
    </Card>
  );
};

const FamilyMembersCard = ({ familyMembers, onAddFamilyMember, t }) => (
  <Card>
    <div className="flex items-center gap-2 mb-6"><Users className="w-5 h-5 text-blue-600" /><h2 className="text-[18px] md:text-[20px] font-semibold text-gray-900">{t("profile.familyMembers")}</h2></div>
    {familyMembers.length === 0 ? (
      <div className="flex flex-col items-center justify-center py-10 gap-4">
        <Users className="w-12 h-12 text-gray-200" />
        <p className="text-[15px] text-gray-500 text-center">No family members added yet.<br/><span className="text-[14px] text-gray-400">Add a member to manage their healthcare together.</span></p>
        <button onClick={onAddFamilyMember} className="flex items-center gap-2 bg-blue-600 text-white font-medium text-[14px] px-6 py-3 rounded-xl hover:bg-blue-700 transition-colors shadow-sm">
          <UserPlus className="w-4 h-4" /> Add Family Member
        </button>
      </div>
    ) : (
      <div className="space-y-3">
        {familyMembers.map(m => (
          <div key={m.id} className="bg-white rounded-xl p-4 border border-gray-100 shadow-sm flex items-center gap-4">
            {/* Avatar: image if available, initials as fallback */}
            <div className="w-11 h-11 rounded-full bg-blue-50 flex items-center justify-center shrink-0 overflow-hidden border border-blue-100">
              {m.avatar_url ? (
                <img
                  src={m.avatar_url}
                  alt={m.full_name}
                  className="w-full h-full object-cover"
                  onError={(e) => { e.target.style.display = 'none'; e.target.nextSibling.style.display = 'flex'; }}
                />
              ) : null}
              <span
                className="text-blue-600 font-bold text-lg w-full h-full flex items-center justify-center"
                style={{ display: m.avatar_url ? 'none' : 'flex' }}
              >
                {m.full_name?.[0]?.toUpperCase() || '?'}
              </span>
            </div>
            <div className="flex-1 min-w-0">
              <p className="text-[15px] font-semibold text-gray-900 truncate">{m.full_name}</p>
              <p className="text-[13px] text-gray-500 capitalize">{m.relationship || 'Family'}</p>
            </div>
            <div className="text-right">
              <p className="text-[13px] text-gray-500">{m.phone || '—'}</p>
              {m.is_emergency_contact && <span className="text-[11px] font-semibold text-emerald-600 bg-emerald-50 px-2 py-0.5 rounded-full">Emergency</span>}
            </div>
          </div>
        ))}
        <button onClick={onAddFamilyMember} className="flex items-center gap-2 text-blue-600 font-medium text-[14px] px-2 py-2 rounded-xl hover:bg-blue-50 transition-colors mt-2">
          <UserPlus className="w-4 h-4" /> Add Another Member
        </button>
      </div>
    )}
  </Card>
);

export default function Profile() {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const { user } = useAuth();
  const { primaryProfile, familyMembers, emergencyContact, loading, loadProfiles } = useProfiles();
  const [vitals, setVitals] = useState(null);
  const [isUploading, setIsUploading] = useState(false);

  useEffect(() => { 
    if (user?.id) {
      console.log('[Profile] Current User ID:', user.id);
      getRecentVitals(user.id).then(setVitals); 
    }
  }, [user?.id]);

  useEffect(() => {
    if (primaryProfile) {
      console.log('[Profile] Loaded Profile Data:', primaryProfile);
    }
  }, [primaryProfile]);

  const handleAvatarUpload = async (e) => {
    const file = e.target.files?.[0];
    if (!file || !user?.id) return;
    
    // Validate
    if (!['image/jpeg', 'image/png', 'image/jpg'].includes(file.type)) {
      alert('Only JPG and PNG images are allowed.');
      return;
    }
    if (file.size > 2 * 1024 * 1024) {
      alert('Image size must be less than 2MB.');
      return;
    }

    try {
      setIsUploading(true);
      const ext = file.name.split('.').pop();
      const filePath = `${user.id}/${Date.now()}.${ext}`;

      // Import supabase dynamically to avoid top level issues if not imported
      const { supabase } = await import('../lib/supabaseClient');

      // 1. Upload to Storage
      const { error: uploadError } = await supabase.storage
        .from('profile-images')
        .upload(filePath, file, { upsert: true });

      if (uploadError) throw uploadError;

      // 2. Update DB with path
      const { error: dbError } = await supabase
        .from('profiles')
        .update({ avatar_path: filePath })
        .eq('id', user.id);

      if (dbError) throw dbError;

      // 3. Trigger reload of profiles context
      await loadProfiles();
      
    } catch (err) {
      console.error('Error uploading avatar:', err);
      alert('Failed to upload image. Please try again.');
    } finally {
      setIsUploading(false);
      e.target.value = ''; // Reset input
    }
  };

  if (loading) {
    return (
      <div className="w-full flex-1 p-6 md:p-8 bg-[#f4f7f9] min-h-screen animate-pulse space-y-6">
        <div className="flex items-center gap-5 mb-8">
          <div className="w-24 h-24 rounded-2xl bg-gray-200" />
          <div className="space-y-3"><div className="h-3 bg-gray-200 rounded w-24"/><div className="h-8 bg-gray-200 rounded w-48"/></div>
        </div>
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          <div className="lg:col-span-2 h-48 bg-white rounded-2xl"/>
          <div className="h-48 bg-white rounded-2xl"/>
        </div>
        <div className="h-32 bg-white rounded-2xl"/>
      </div>
    );
  }

  return (
    <div className="w-full flex-1 p-4 sm:p-6 md:p-8 bg-[#f4f7f9] min-h-screen" style={{ fontFamily:"'Poppins', sans-serif", letterSpacing:'0.3px' }}>
      <ProfileHeader 
        t={t} 
        profile={primaryProfile} 
        onAddFamilyMember={() => navigate('/add-family-member')} 
        onAvatarUpload={handleAvatarUpload}
        isUploading={isUploading}
      />
      <div className="flex flex-col space-y-5 sm:space-y-6">
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-5 sm:gap-6">
          <PersonalDetailsCard t={t} profile={primaryProfile} userEmail={user?.email} />
          <EmergencyCard t={t} contact={emergencyContact} />
        </div>
        <VitalsCard t={t} vitals={vitals} />
        <FamilyMembersCard t={t} familyMembers={familyMembers} onAddFamilyMember={() => navigate('/add-family-member')} />
      </div>
    </div>
  );
}
