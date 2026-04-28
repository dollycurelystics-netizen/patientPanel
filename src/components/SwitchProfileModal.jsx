import React, { useState, useEffect } from 'react';
import { UserPlus, CheckCircle2, Loader2, AlertCircle, ShieldAlert } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { useProfiles } from '../context/ProfileContext';

// ── Profile completeness check ────────────────────────────────────────────────
// Returns null if complete, or a human-readable reason string if incomplete.
// Uses optional chaining so it never crashes when a column doesn't exist.
function getIncompleteReason(profile) {
  if (!profile.full_name?.trim())  return 'Missing name';
  if (!profile.phone?.trim())      return 'Phone number missing';

  // email_verified: only check if the column is explicitly false (not null/undefined)
  if (profile.email_verified === false) return 'Email not verified';

  // profile_status: only block if column exists and is NOT 'active'
  if (profile.profile_status && profile.profile_status !== 'active')
    return 'Account not active';

  return null; // all good
}

export default function SwitchProfileModal({ isOpen, onClose }) {
  const navigate = useNavigate();
  const { allProfiles, activeProfileId, switchActiveProfile, loading } = useProfiles();

  const [selectedId, setSelectedId]     = useState(activeProfileId);
  const [switchError, setSwitchError]   = useState('');

  // Sync selectedId + clear error when modal opens
  useEffect(() => {
    if (isOpen) {
      setSelectedId(activeProfileId);
      setSwitchError('');
    }
  }, [isOpen, activeProfileId]);

  // ESC key
  useEffect(() => {
    const handler = (e) => { if (e.key === 'Escape') onClose(); };
    if (isOpen) document.addEventListener('keydown', handler);
    return () => document.removeEventListener('keydown', handler);
  }, [isOpen, onClose]);

  // Lock scroll
  useEffect(() => {
    document.body.style.overflow = isOpen ? 'hidden' : 'unset';
    return () => { document.body.style.overflow = 'unset'; };
  }, [isOpen]);

  if (!isOpen) return null;

  // ── Handlers ────────────────────────────────────────────────────────────────

  const handleSelect = (profileId) => {
    setSelectedId(profileId);
    setSwitchError(''); // clear error on new selection
  };

  const handleSwitch = () => {
    if (!selectedId) return;

    const target = allProfiles.find(p => p.id === selectedId);
    if (!target) return;

    // ── Validate target profile before switching ──
    const reason = getIncompleteReason(target);
    if (reason) {
      setSwitchError(`Account not completed yet. ${reason}. Please update this profile before switching.`);
      return; // block switch — do NOT close modal
    }

    // All good → proceed
    setSwitchError('');
    switchActiveProfile(selectedId);
    onClose();
  };

  const handleAddNew = () => {
    onClose();
    navigate('/add-family-member');
  };

  const getStatusLabel = (profile) => {
    if (profile.id === activeProfileId) return 'Active now';
    if (profile.is_primary) return 'Primary account';
    return profile.relationship || 'Family member';
  };

  return (
    <div
      className="fixed inset-0 z-[100] flex items-center justify-center bg-black/40 backdrop-blur-sm"
      onClick={onClose}
    >
      <div
        className="bg-[#e5e7eb] rounded-[24px] w-[90%] max-w-[400px] shadow-2xl overflow-hidden flex flex-col"
        style={{ animation: 'fadeInScale 0.2s ease-out forwards' }}
        onClick={(e) => e.stopPropagation()}
      >
        <style>{`@keyframes fadeInScale { from { opacity:0; transform:scale(0.95); } to { opacity:1; transform:scale(1); } }`}</style>

        {/* Header + profile list */}
        <div className="p-6 pb-2">
          <h2 className="text-[22px] font-bold text-blue-600 mb-1 leading-tight">Switch Profile</h2>
          <p className="text-[14px] text-[#4b5563] mb-6">Select the account you want to access</p>

          <div className="flex flex-col gap-2 mb-2">
            {loading ? (
              <div className="flex justify-center py-8">
                <Loader2 className="w-6 h-6 animate-spin text-blue-400" />
              </div>
            ) : allProfiles.length === 0 ? (
              <p className="text-[14px] text-gray-500 text-center py-6">No profiles found.</p>
            ) : (
              allProfiles.map((profile) => {
                const isSelected   = selectedId === profile.id;
                const isActive     = profile.id === activeProfileId;
                const incompleteReason = getIncompleteReason(profile);
                const isIncomplete = !!incompleteReason;

                return (
                  <div
                    key={profile.id}
                    onClick={() => handleSelect(profile.id)}
                    className={`flex items-center justify-between p-3 rounded-xl cursor-pointer transition-all ${
                      isSelected
                        ? 'bg-white shadow-sm'
                        : 'hover:bg-gray-200/50'
                    }`}
                  >
                    <div className="flex items-center gap-4 min-w-0">
                      {/* Avatar */}
                      <div className="relative shrink-0">
                        <div className={`w-12 h-12 rounded-full overflow-hidden border-2 flex items-center justify-center bg-blue-50 ${
                          isSelected ? 'border-blue-600' : 'border-transparent'
                        }`}>
                          {profile.avatar_url
                            ? <img src={profile.avatar_url} alt={profile.full_name} className="w-full h-full object-cover" />
                            : <span className="text-blue-600 font-bold text-lg">{profile.full_name?.[0]?.toUpperCase() || '?'}</span>
                          }
                        </div>
                        {/* Active dot */}
                        {isActive && (
                          <div className="absolute bottom-0 right-0 w-3.5 h-3.5 bg-blue-600 border-2 border-white rounded-full" />
                        )}
                        {/* Incomplete warning dot */}
                        {isIncomplete && !isActive && (
                          <div className="absolute bottom-0 right-0 w-3.5 h-3.5 bg-amber-400 border-2 border-white rounded-full flex items-center justify-center">
                            <span className="text-white text-[6px] font-black leading-none">!</span>
                          </div>
                        )}
                      </div>

                      {/* Name + status */}
                      <div className="min-w-0">
                        <p className="text-[15px] font-semibold text-gray-900 flex items-center gap-2 flex-wrap">
                          {profile.full_name}
                          {profile.is_primary && (
                            <span className="text-[12px] font-medium text-gray-500">(Primary)</span>
                          )}
                        </p>
                        <div className="flex items-center gap-2 flex-wrap mt-0.5">
                          <p className="text-[12px] text-gray-500 capitalize">{getStatusLabel(profile)}</p>
                          {/* "Not Verified" badge for incomplete profiles */}
                          {isIncomplete && (
                            <span className="inline-flex items-center gap-1 text-[10px] font-semibold text-amber-700 bg-amber-50 border border-amber-200 px-1.5 py-0.5 rounded-full">
                              <ShieldAlert className="w-2.5 h-2.5" />
                              Incomplete
                            </span>
                          )}
                        </div>
                      </div>
                    </div>

                    {/* Check icon when selected */}
                    {isSelected && (
                      <CheckCircle2 className="w-5 h-5 text-blue-600 fill-blue-600 shrink-0 ml-2" />
                    )}
                  </div>
                );
              })
            )}

            {/* Add New Profile */}
            <div
              onClick={handleAddNew}
              className="flex items-center gap-4 p-3 rounded-xl cursor-pointer hover:bg-gray-200/50 transition-all mt-2"
            >
              <div className="w-12 h-12 bg-blue-100 text-blue-600 rounded-full flex items-center justify-center shrink-0">
                <UserPlus className="w-6 h-6" />
              </div>
              <div>
                <p className="text-[15px] font-semibold text-blue-600">Add New Profile</p>
                <p className="text-[12px] text-gray-500">Securely connect family members</p>
              </div>
            </div>
          </div>

          {/* ── Inline error — shown above footer, inside the modal body ── */}
          {switchError && (
            <div className="flex items-start gap-2 bg-red-50 border border-red-200 rounded-xl px-4 py-3 mb-3 mt-1">
              <AlertCircle className="w-4 h-4 text-red-500 shrink-0 mt-0.5" />
              <p className="text-[13px] text-red-600 font-medium leading-snug">{switchError}</p>
            </div>
          )}
        </div>

        {/* Bottom actions */}
        <div className="bg-[#f3f4f6] px-6 py-5 flex items-center justify-between border-t border-gray-200/50">
          <button
            onClick={onClose}
            className="flex-1 py-3 px-4 text-gray-700 font-semibold text-[15px] hover:text-gray-900 transition-colors"
          >
            Cancel
          </button>
          <button
            onClick={handleSwitch}
            disabled={!selectedId || selectedId === activeProfileId}
            className={`flex-1 py-3 px-4 rounded-xl font-semibold text-[15px] transition-colors shadow-sm ${
              selectedId && selectedId !== activeProfileId
                ? 'bg-blue-600 text-white hover:bg-blue-700'
                : 'bg-blue-200 text-white cursor-not-allowed'
            }`}
          >
            Switch Profile
          </button>
        </div>
      </div>
    </div>
  );
}
