import { useState, useEffect, useRef } from 'react';
import { ChevronDown, MapPin, Loader2, User, CheckCircle } from 'lucide-react';
// Bell import kept but hidden — do not remove (temporary UI change)
// import { Bell } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useTranslation } from 'react-i18next';
import { supabase } from '../lib/supabaseClient';
import { getNearbyLocations, resolveCityKey, DEFAULT_NEARBY_LOCATIONS } from '../utils/locationData';

// ── localStorage key ────────────────────────────────────────────────────────
const LS_KEY = 'navbar_selected_location';
const DEFAULT_CITY = 'Hyderabad';

export default function Navbar({ onNavigate }) {
  // ── Location States ────────────────────────────────────────────────────────
  const [isDropdownOpen, setIsDropdownOpen] = useState(false);
  const [location, setLocation] = useState(
    () => localStorage.getItem(LS_KEY) || 'Detecting...'
  );
  const [nearbyLocations, setNearbyLocations] = useState(DEFAULT_NEARBY_LOCATIONS);
  const [isLocating, setIsLocating] = useState(false);
  const [locationError, setLocationError] = useState('');
  const [detectedCity, setDetectedCity] = useState(null);
  const dropdownRef = useRef(null);

  const { user: authUser, profile } = useAuth();
  const { t } = useTranslation();

  // ── Close dropdown on outside click ───────────────────────────────────────
  useEffect(() => {
    function handleClickOutside(event) {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target)) {
        setIsDropdownOpen(false);
      }
    }
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  // ── Sync from profile (if already saved) ──────────────────────────────────
  useEffect(() => {
    if (profile?.location) {
      const saved = profile.location;
      setLocation(saved);
      localStorage.setItem(LS_KEY, saved);
      // Resolve nearby list based on profile city
      setNearbyLocations(getNearbyLocations(saved));
      setDetectedCity(saved);
    }
  }, [profile]);

  // ── Auto-detect location on mount (only if not already persisted) ─────────
  useEffect(() => {
    const persisted = localStorage.getItem(LS_KEY);
    if (persisted) {
      // Already have a choice — just resolve nearby list
      setNearbyLocations(getNearbyLocations(persisted));
      setDetectedCity(persisted);
      return;
    }

    // No persisted value → try geolocation
    detectLocation();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // ── Geolocation + Reverse Geocoding ───────────────────────────────────────
  const detectLocation = () => {
    setLocationError('');
    setIsLocating(true);

    if (!navigator.geolocation) {
      applyCity(DEFAULT_CITY);
      setIsLocating(false);
      return;
    }

    navigator.geolocation.getCurrentPosition(
      async (position) => {
        try {
          const { latitude, longitude } = position.coords;
          const res = await fetch(
            `https://nominatim.openstreetmap.org/reverse?format=json&lat=${latitude}&lon=${longitude}`
          );
          const data = await res.json();

          if (data?.address) {
            const rawCity =
              data.address.city ||
              data.address.town ||
              data.address.village ||
              data.address.county ||
              DEFAULT_CITY;

            applyCity(rawCity);
          } else {
            applyCity(DEFAULT_CITY);
          }
        } catch {
          applyCity(DEFAULT_CITY);
        } finally {
          setIsLocating(false);
        }
      },
      () => {
        // Permission denied or any error → fallback
        applyCity(DEFAULT_CITY);
        setIsLocating(false);
      },
      { timeout: 8000 }
    );
  };

  /**
   * Apply a city: resolve nearby list, update state + localStorage + Supabase.
   * This is the single source of truth for any location change.
   */
  const applyCity = async (cityName) => {
    const key = resolveCityKey(cityName);
    const displayName = key
      ? getNearbyLocations(cityName)[0]  // first entry = the city itself
      : cityName;

    setLocation(displayName);
    setNearbyLocations(getNearbyLocations(cityName));
    setDetectedCity(displayName);
    localStorage.setItem(LS_KEY, displayName);

    if (authUser?.id) {
      const { error } = await supabase
        .from('profiles')
        .update({ location: displayName })
        .eq('id', authUser.id);
      if (error) console.error('Error updating location:', error.message);
    }
  };

  // ── User selects a location from the list ─────────────────────────────────
  const handleSelectLocation = async (selected) => {
    setLocation(selected);
    setNearbyLocations(getNearbyLocations(selected));
    setDetectedCity(selected);
    localStorage.setItem(LS_KEY, selected);
    setIsDropdownOpen(false);

    if (authUser?.id) {
      const { error } = await supabase
        .from('profiles')
        .update({ location: selected })
        .eq('id', authUser.id);
      if (error) console.error('Error updating location:', error.message);
    }
  };

  return (
    <>
      <div className="bg-white rounded-2xl shadow-sm border border-slate-200 p-3 sm:p-4 pl-14 sm:pl-16 md:px-6 md:py-4 flex items-center justify-between mb-4 md:mb-8 transition-all duration-200 hover:shadow-md gap-2">

        {/* ── LEFT SIDE: Avatar + Welcome Text ── */}
        <div className="flex items-center gap-2 md:gap-5 min-w-0">
          <div className="flex items-center gap-2 md:gap-4 min-w-0">
            {profile?.avatar_url ? (
              <img
                src={profile.avatar_url}
                alt="User Profile"
                className="w-9 h-9 sm:w-10 sm:h-10 md:w-[52px] md:h-[52px] rounded-full object-cover shrink-0"
              />
            ) : (
              <div className="w-9 h-9 sm:w-10 sm:h-10 md:w-[52px] md:h-[52px] rounded-full bg-blue-100 flex items-center justify-center shrink-0 border border-blue-200">
                <User className="w-4 h-4 sm:w-5 sm:h-5 text-blue-500" />
              </div>
            )}
            <h2 className="text-[#333333] font-medium text-[14px] sm:text-[16px] md:text-[20px] leading-tight truncate max-w-[100px] sm:max-w-[160px] md:max-w-none">
              {t('dashboard.welcomeBack')} {profile?.full_name || 'User'}
            </h2>
          </div>
        </div>

        {/* ── RIGHT SIDE: Location Dropdown (Bell removed temporarily) ── */}
        <div className="flex items-center shrink-0">

          {/* ── LOCATION DROPDOWN ── */}
          <div className="relative" ref={dropdownRef}>
            <button
              onClick={() => setIsDropdownOpen(!isDropdownOpen)}
              className="flex items-center gap-1.5 sm:gap-2 bg-[#f4f6f8] hover:bg-gray-100 transition-colors
                         px-3 sm:px-4 md:px-5 py-2 md:py-2.5 rounded-xl border border-gray-200
                         focus:outline-none focus:ring-2 focus:ring-blue-100 min-w-[130px] sm:min-w-[160px] md:min-w-[200px]"
            >
              {isLocating ? (
                <Loader2 className="w-3.5 h-3.5 text-blue-500 animate-spin shrink-0" />
              ) : (
                <MapPin className="w-3.5 h-3.5 text-blue-500 shrink-0" />
              )}
              <span className="text-[12px] sm:text-[13px] md:text-[14px] font-semibold text-slate-800 truncate flex-1">
                {isLocating ? 'Detecting…' : location}
              </span>
              <ChevronDown
                className={`w-3.5 h-3.5 sm:w-4 sm:h-4 text-slate-500 transition-transform duration-200 shrink-0 ${isDropdownOpen ? 'rotate-180' : ''}`}
                strokeWidth={2.5}
              />
            </button>

            {/* ── DROPDOWN PANEL ── */}
            {isDropdownOpen && (
              <div className="absolute right-0 top-[calc(100%+8px)] w-[220px] sm:w-[240px] md:w-[260px] bg-white rounded-2xl shadow-[0_4px_24px_rgba(0,0,0,0.09)] border border-slate-100 overflow-hidden z-50">

                {/* Header */}
                <div className="px-4 pt-4 pb-2">
                  <p className="text-[11px] font-bold text-slate-400 uppercase tracking-wider">Nearby Areas</p>
                </div>

                {/* Location list */}
                <ul className="pb-2">
                  {nearbyLocations.map((loc) => {
                    const isSelected = loc === location;
                    return (
                      <li key={loc}>
                        <button
                          onClick={() => handleSelectLocation(loc)}
                          className={`w-full flex items-center justify-between px-4 py-2.5 text-[13px] font-medium transition-colors
                            ${isSelected
                              ? 'bg-blue-50 text-blue-700'
                              : 'text-slate-700 hover:bg-slate-50 hover:text-slate-900'
                            }`}
                        >
                          <span className="flex items-center gap-2.5">
                            <MapPin className={`w-3.5 h-3.5 shrink-0 ${isSelected ? 'text-blue-500' : 'text-slate-300'}`} />
                            {loc}
                          </span>
                          {isSelected && (
                            <CheckCircle className="w-3.5 h-3.5 text-blue-500 shrink-0" />
                          )}
                        </button>
                      </li>
                    );
                  })}
                </ul>

                {/* Re-detect footer */}
                <div className="border-t border-slate-100 px-4 py-3">
                  <button
                    onClick={() => { setIsDropdownOpen(false); detectLocation(); }}
                    disabled={isLocating}
                    className="w-full flex items-center justify-center gap-2 text-[12px] font-semibold text-blue-600 hover:text-blue-800 transition-colors disabled:opacity-50"
                  >
                    {isLocating
                      ? <Loader2 className="w-3.5 h-3.5 animate-spin" />
                      : <MapPin className="w-3.5 h-3.5" />
                    }
                    {isLocating ? 'Detecting location…' : 'Auto-detect my location'}
                  </button>
                </div>

                {/* Error */}
                {locationError && (
                  <p className="text-red-500 text-[11px] font-medium px-4 pb-3 text-center leading-snug">
                    {locationError}
                  </p>
                )}
              </div>
            )}
          </div>

          {/* ── NOTIFICATION BELL — temporarily hidden (DO NOT DELETE) ── */}
          {/* 
          <button onClick={() => {}} className="text-slate-800 hover:text-blue-600 transition-colors p-1.5 sm:p-2 relative outline-none shrink-0 ml-1.5 sm:ml-2 md:ml-5">
            <div className="absolute top-[8px] right-[8px] w-[8px] h-[8px] bg-red-500 rounded-full border-2 border-white"></div>
            <Bell className="w-5 h-5" strokeWidth={2.5} />
          </button>
          */}

        </div>

      </div>
    </>
  );
}
