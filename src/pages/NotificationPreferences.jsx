import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  ArrowLeft,
  CalendarCheck,
  Hourglass,
  Users,
  Save,
} from 'lucide-react';
import { supabase } from '../lib/supabaseClient';

export default function NotificationPreferences() {
  const navigate = useNavigate();
  const [loading, setLoading] = useState(false);
  const [initialLoading, setInitialLoading] = useState(true);

  const [preferences, setPreferences] = useState({
    visit: { push: true, sms: true, email: false },
    delays: { push: true, sms: true, email: true },
    queue: { push: true, sms: false, email: false }
  });

  useEffect(() => {
    // Optionally fetch existing data
    const loadData = async () => {
      try {
        const { data: userData, error: userError } = await supabase.auth.getUser();
        if (userData?.user) {
          const { data, error } = await supabase
            .from('notification_preferences')
            .select('preferences')
            .eq('user_id', userData.user.id)
            .single();

          if (data?.preferences) {
            setPreferences(data.preferences);
          }
        } else {
          // Look in local storage as fallback for demo
          const localPrefs = localStorage.getItem('notification_preferences');
          if (localPrefs) {
            setPreferences(JSON.parse(localPrefs));
          }
        }
      } catch (err) {
        console.error('Failed to load preferences:', err);
      } finally {
        setInitialLoading(false);
      }
    };
    loadData();
  }, []);

  const handleToggle = (category, type) => {
    setPreferences((prev) => ({
      ...prev,
      [category]: {
        ...prev[category],
        [type]: !prev[category][type],
      },
    }));
  };

  const handleSave = async () => {
    setLoading(true);
    try {
      const { data: userData } = await supabase.auth.getUser();
      if (userData?.user) {
        const { error } = await supabase
          .from('notification_preferences')
          .upsert({
            user_id: userData.user.id,
            preferences: preferences,
          });
        
        if (error) throw error;
      } else {
        // Fallback to local storage
        localStorage.setItem('notification_preferences', JSON.stringify(preferences));
      }
      
      alert('Notification preferences updated successfully');
      navigate('/settings');
    } catch (err) {
      console.error('Error saving preferences:', err);
      alert('Failed to save preferences. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  if (initialLoading) {
    return <div className="min-h-screen flex items-center justify-center">Loading...</div>;
  }

  const CustomToggle = ({ label, checked, onChange }) => (
    <div 
      onClick={onChange}
      className={`cursor-pointer flex-1 flex flex-col items-center justify-center gap-4 rounded-lg p-4 border transition-all duration-300 ease-in-out ${checked ? 'border-blue-500 bg-blue-50' : 'border-gray-200 bg-white hover:border-blue-500 hover:bg-gray-50'}`}
    >
      <span className="text-[11px] font-semibold text-gray-800 tracking-wider uppercase">
        {label}
      </span>
      <div className={`w-10 h-6 rounded-full relative transition-all duration-300 ease-in-out ${checked ? 'bg-blue-600' : 'bg-gray-300'}`}>
        <div className={`w-5 h-5 bg-white rounded-full absolute top-0.5 left-0.5 transform transition-transform duration-300 ease-in-out ${checked ? 'translate-x-4' : 'translate-x-0'}`}></div>
      </div>
    </div>
  );

  return (
    <div className="flex-1 px-6 py-6 pb-20 bg-[#f8fafc] min-h-screen font-sans">
      <div className="space-y-8">
        
        {/* Back Link */}
        <button 
          onClick={() => navigate('/settings')}
          className="flex items-center gap-2 text-blue-600 font-semibold text-sm hover:text-blue-700 transition-colors"
        >
          <ArrowLeft className="w-4 h-4" />
          Notification preference
        </button>

        {/* Header */}
        <div>
          <h1 className="text-2xl font-semibold text-gray-900 leading-tight">
            Notification Preference
          </h1>
          <p className="text-sm font-normal text-gray-500 mt-2 leading-relaxed">
            Tailor how you receive vital clinical updates. We ensure you're informed about visit reminders, schedule adjustments, and real-time queue status without the noise.
          </p>
        </div>

        {/* Cards container */}
        <div className="space-y-4">
          
          {/* Visit Reminders */}
          <div className="bg-[#f3f5f8] rounded-2xl p-6">
            <div className="flex items-start gap-4 mb-5">
              <div className="bg-[#e2e8f0] w-10 h-10 rounded-[10px] flex items-center justify-center shrink-0">
                <CalendarCheck className="w-5 h-5 text-gray-800" />
              </div>
              <div className="mt-0.5">
                <h3 className="text-base font-semibold text-gray-900 leading-none mb-1">
                  Visit Reminders
                </h3>
                <p className="text-sm text-gray-500 font-normal">
                  24h and 1h notifications before your scheduled slot.
                </p>
              </div>
            </div>
            <div className="flex gap-3">
              <CustomToggle 
                label="Push" 
                checked={preferences.visit.push} 
                onChange={() => handleToggle('visit', 'push')} 
              />
              <CustomToggle 
                label="SMS" 
                checked={preferences.visit.sms} 
                onChange={() => handleToggle('visit', 'sms')} 
              />
              <CustomToggle 
                label="Email" 
                checked={preferences.visit.email} 
                onChange={() => handleToggle('visit', 'email')} 
              />
            </div>
          </div>

          {/* Physician Delays */}
          <div className="bg-[#f3f5f8] rounded-2xl p-6">
            <div className="flex items-start gap-4 mb-5">
              <div className="bg-[#e2e8f0] w-10 h-10 rounded-[10px] flex items-center justify-center shrink-0">
                <Hourglass className="w-5 h-5 text-gray-800" />
              </div>
              <div className="mt-0.5">
                <h3 className="text-base font-semibold text-gray-900 leading-none mb-1">
                  Physician Delays
                </h3>
                <p className="text-[13px] text-gray-500 font-medium">
                  Real-time alerts if your provider is running behind schedule.
                </p>
              </div>
            </div>
            <div className="flex gap-3">
              <CustomToggle 
                label="Push" 
                checked={preferences.delays.push} 
                onChange={() => handleToggle('delays', 'push')} 
              />
              <CustomToggle 
                label="SMS" 
                checked={preferences.delays.sms} 
                onChange={() => handleToggle('delays', 'sms')} 
              />
              <CustomToggle 
                label="Email" 
                checked={preferences.delays.email} 
                onChange={() => handleToggle('delays', 'email')} 
              />
            </div>
          </div>

          {/* Queue Progress */}
          <div className="bg-[#f3f5f8] rounded-2xl p-6">
            <div className="flex items-start gap-4 mb-5">
              <div className="bg-[#e2e8f0] w-10 h-10 rounded-[10px] flex items-center justify-center shrink-0">
                <Users className="w-5 h-5 text-gray-800" />
              </div>
              <div className="mt-0.5">
                <h3 className="text-base font-semibold text-gray-900 leading-none mb-1">
                  Queue Progress
                </h3>
                <p className="text-[13px] text-gray-500 font-medium">
                  "You are next" and "Room assigned" notifications.
                </p>
              </div>
            </div>
            <div className="flex gap-3">
              <CustomToggle 
                label="Push" 
                checked={preferences.queue.push} 
                onChange={() => handleToggle('queue', 'push')} 
              />
              <CustomToggle 
                label="SMS" 
                checked={preferences.queue.sms} 
                onChange={() => handleToggle('queue', 'sms')} 
              />
              <CustomToggle 
                label="Email" 
                checked={preferences.queue.email} 
                onChange={() => handleToggle('queue', 'email')} 
              />
            </div>
          </div>

        </div>

        {/* Save Button */}
        <button
          onClick={handleSave}
          disabled={loading}
          className="w-full flex items-center justify-center gap-2 bg-blue-600 text-white font-medium text-sm py-3.5 rounded-xl hover:bg-blue-700 transition-colors mt-6 shadow-sm disabled:opacity-70 disabled:cursor-not-allowed"
        >
          <Save className="w-5 h-5" />
          {loading ? 'Saving...' : 'Update My Preferences'}
        </button>

      </div>
    </div>
  );
}
