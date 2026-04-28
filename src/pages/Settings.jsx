import React, { useState, useEffect, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { signOutUser } from '../services/authService';
import { getUserSettings, createDefaultSettings, safeUpdateSettings } from '../services/settingsService';
import { supabase } from '../lib/supabaseClient';
import { LANGUAGES } from '../i18n/languages';
import DeleteAccountModal from '../components/DeleteAccountModal';
import toast from 'react-hot-toast';
import {
  Bell,
  Globe,
  ShieldCheck,
  Headset,
  LogOut,
  Trash2,
  MessageSquare,
  Phone,
  MessageCircle,
  HelpCircle,
  ChevronDown,
  Check,
  ChevronRight,
  ExternalLink,
  Circle
} from 'lucide-react';

export default function Settings() {
  const navigate = useNavigate();
  const { t, i18n  } = useTranslation();
  
  const [userId, setUserId] = useState(null);
  const [isLoading, setIsLoading] = useState(true);

  // Single centralized state object
  const [settings, setSettings] = useState({
    appointment_reminders: false,
    token_updates: false,
    doctor_delay_alerts: false,
    push_notifications: false,
    sms_notifications: false,
    whatsapp_notifications: false,
    language: 'en'
  });

  const [isLanguageOpen, setIsLanguageOpen] = useState(false);
  const [isDeleteModalOpen, setIsDeleteModalOpen] = useState(false);

  // References to prevent race conditions and batched debounced updates
  const pendingUpdates = useRef({});
  const timerRef = useRef(null);
  
  // Track fully synced settings strictly for rollback safety!
  const syncedSettings = useRef({});

  useEffect(() => {
    let isMounted = true; // Safety measure for component unmount
    
    const fetchAuthAndSettings = async () => {
      try {
        const { data: { user }, error: authError } = await supabase.auth.getUser();
        
        if (authError || !user) {
          navigate('/login');
          return;
        }

        console.log("user.id:", user.id);

        if (isMounted) setUserId(user.id);
        
        let userSettings = await getUserSettings(user.id);
        
        if (!userSettings) {
          // Handle Missing Row: Automatically insert default row based on exact requirement!
          await createDefaultSettings(user.id);
          userSettings = await getUserSettings(user.id);
        }

        if (userSettings && isMounted) {
          const loadedSettings = {
            appointment_reminders: userSettings.appointment_reminders ?? false,
            token_updates: userSettings.token_updates ?? false,
            doctor_delay_alerts: userSettings.doctor_delay_alerts ?? false,
            push_notifications: userSettings.push_notifications ?? false,
            sms_notifications: userSettings.sms_notifications ?? false,
            whatsapp_notifications: userSettings.whatsapp_notifications ?? false,
            language: userSettings.language || 'en'
          };
          
          setSettings(loadedSettings);
          syncedSettings.current = loadedSettings;
          i18n.changeLanguage(loadedSettings.language);
        }

      } catch (error) {
        console.error("Error loading settings:", error);
        toast.error("Connection error: Failed to load settings");
      } finally {
        if (isMounted) setIsLoading(false);
      }
    };

    fetchAuthAndSettings();
    
    return () => {
      isMounted = false;
      if (timerRef.current) clearTimeout(timerRef.current);
    };
  }, [navigate]);

  const commitUpdates = async () => {
    const updatesToSend = { ...pendingUpdates.current };
    pendingUpdates.current = {}; // reset queue immediately

    if (Object.keys(updatesToSend).length === 0 || !userId) return;

    try {
      const result = await safeUpdateSettings(userId, updatesToSend);
      // Synchronize back the validated snapshot from database 
      syncedSettings.current = { ...syncedSettings.current, ...result };
      toast.success("Settings saved");
    } catch (error) {
      console.error("Safe update error: ", error);
      // Rollback UI locally on failure exactly as asked! 
      setSettings({ ...syncedSettings.current });
      toast.error("Failed to update settings");
    }
  };

  const handleSettingChange = (key, newValue) => {
    // Prevent Unnecessary Writes perfectly 
    if (settings[key] === newValue) return;

    // Optimistic UI Update
    setSettings(prev => ({ ...prev, [key]: newValue }));

    // Accumulate the batch logic
    pendingUpdates.current[key] = newValue;
    
    if (timerRef.current) {
      clearTimeout(timerRef.current);
    }
    
    // Batch and Debounce updates securely (400ms)
    timerRef.current = setTimeout(() => {
      commitUpdates();
    }, 400);
  };

  const handleLogout = async () => {
    try {
      await signOutUser();
      navigate('/login');
    } catch (error) {
      console.error("Logout failed", error);
      toast.error("Connection error: Failed to log out.");
    }
  };

  const updateLanguage = (lang) => {
    handleSettingChange('language', lang);
    i18n.changeLanguage(lang);
    setIsLanguageOpen(false);
  };

  const Toggle = ({ checked, onChange, disabled }) => (
    <button
      type="button"
      onClick={onChange}
      disabled={disabled}
      className={`relative inline-flex h-6 w-11 flex-shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors duration-200 ease-in-out focus:outline-none ${disabled ? 'opacity-50 cursor-not-allowed' : ''} ${checked ? 'bg-blue-600' : 'bg-gray-200'}`}
    >
      <span className={`pointer-events-none inline-block h-5 w-5 transform rounded-full bg-white shadow ring-0 transition duration-200 ease-in-out ${checked ? 'translate-x-5' : 'translate-x-0'}`} />
    </button>
  );

  // Render comprehensive skeleton framework while loading
  if (isLoading) {
    return (
      <div className="min-h-screen bg-[#f4f7f9] pt-10 px-6 md:px-8">
        <div className="w-full space-y-6 animate-pulse">
          <div className="mb-8">
            <div className="h-8 bg-gray-200 rounded w-1/4 mb-4"></div>
            <div className="h-4 bg-gray-200 rounded w-2/3"></div>
          </div>
          <div className="h-64 bg-white rounded-2xl shadow-sm"></div>
          <div className="h-40 bg-white rounded-2xl shadow-sm"></div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#f4f7f9] pb-20 pt-6 sm:pt-10 px-4 sm:px-6 md:px-8" style={{ fontFamily: "'Poppins', sans-serif" }}>
      <div className="w-full space-y-5 sm:space-y-6">
        
        {/* Header */}
        <div className="mb-6 sm:mb-8">
          <h1 className="text-2xl sm:text-3xl font-semibold text-gray-900 mb-2">Settings</h1>
          <p className="text-[13px] sm:text-[14px] text-gray-500">
            Manage your account, security, notifications and preferences to make your<br className="hidden md:block"/> experience safer and easier.
          </p>
        </div>

        {/* Notifications Card */}
        <div className="bg-white rounded-2xl shadow-[0_2px_10px_-4px_rgba(0,0,0,0.05)] p-6 md:p-8">
          <div className="flex items-start gap-4 mb-8">
            <div className="bg-blue-50 w-12 h-12 rounded-xl flex items-center justify-center flex-shrink-0">
              <Bell className="w-6 h-6 text-blue-500 fill-blue-500" />
            </div>
            <div>
              <h2 className="text-[17px] font-semibold text-gray-900 leading-tight">Notifications</h2>
              <p className="text-[14px] text-gray-500 mt-0.5">Stay updated on your health journey and doctor schedules.</p>
            </div>
          </div>
          
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-y-4 gap-x-16 ml-0 sm:ml-1">
            <div className="flex items-center justify-between">
              <span className="text-[14px] text-gray-800 font-medium tracking-wide">Appointment Reminders</span>
              <Toggle checked={settings.appointment_reminders} onChange={() => handleSettingChange('appointment_reminders', !settings.appointment_reminders)} />
            </div>
            <div className="flex items-center justify-between">
              <span className="text-[14px] text-gray-800 font-medium tracking-wide">Token Updates</span>
              <Toggle checked={settings.token_updates} onChange={() => handleSettingChange('token_updates', !settings.token_updates)} />
            </div>
            <div className="flex items-center justify-between">
              <span className="text-[14px] text-gray-800 font-medium tracking-wide">Doctor Delay Alerts</span>
              <Toggle checked={settings.doctor_delay_alerts} onChange={() => handleSettingChange('doctor_delay_alerts', !settings.doctor_delay_alerts)} />
            </div>
            <div className="flex items-center justify-between">
              <span className="text-[14px] text-gray-800 font-medium tracking-wide">Push Notifications</span>
              <Toggle checked={settings.push_notifications} onChange={() => handleSettingChange('push_notifications', !settings.push_notifications)} />
            </div>
            <div className="flex items-center justify-between">
              <span className="text-[14px] text-gray-800 font-medium tracking-wide">SMS Notifications</span>
              <Toggle checked={settings.sms_notifications} onChange={() => handleSettingChange('sms_notifications', !settings.sms_notifications)} />
            </div>
            <div className="flex items-center justify-between">
              <span className="text-[14px] text-gray-800 font-medium tracking-wide">WhatsApp Notifications</span>
              <Toggle checked={settings.whatsapp_notifications} onChange={() => handleSettingChange('whatsapp_notifications', !settings.whatsapp_notifications)} />
            </div>
          </div>
        </div>

        {/* Language Card */}
        <div className="bg-white rounded-2xl shadow-[0_2px_10px_-4px_rgba(0,0,0,0.05)] p-6 md:p-8">
          <div className="flex justify-between items-start mb-6">
            <div>
              <h2 className="text-[17px] font-semibold text-gray-900 leading-tight">{t("settings.language")}</h2>
              <p className="text-[14px] text-gray-500 mt-0.5">{t("settings.chooseLanguage")}</p>
            </div>
            <Globe className="w-6 h-6 text-blue-500" />
          </div>

          <div className="mt-6 w-full md:w-[70%]">
            <span className="text-[13px] font-semibold text-blue-600 mb-3 block">{t("settings.interfaceLanguage")}</span>
            
            <div className="relative rounded-xl transition-all">
              <button 
                onClick={() => setIsLanguageOpen(!isLanguageOpen)}
                className="w-full flex items-center justify-between p-3.5 bg-gray-50 border border-gray-200 hover:bg-gray-100 transition-colors rounded-xl"
              >
                <div className="flex items-center gap-3">
                  <span className={`w-8 h-8 rounded bg-white flex items-center justify-center text-[12px] font-bold shadow-[0_1px_2px_rgba(0,0,0,0.05)] border border-gray-100 text-gray-700`}>
                    {settings.language ? settings.language.toUpperCase() : 'EN'}
                  </span>
                  <span className="text-[14.5px] font-semibold text-gray-900">
                    {LANGUAGES.find(l => l.code === settings.language)?.label || 'English'} ({LANGUAGES.find(l => l.code === settings.language)?.native || 'English'})
                  </span>
                </div>
                <ChevronDown className={`w-4 h-4 text-gray-600 transition-transform ${isLanguageOpen ? 'rotate-180' : ''}`} />
              </button>

              {isLanguageOpen && (
                <div className="mt-3 bg-white shadow-[0_4px_20px_-4px_rgba(0,0,0,0.08)] border border-gray-100 rounded-xl overflow-hidden max-h-80 overflow-y-auto">
                  <div className="p-2 space-y-1">
                    {LANGUAGES.map((lang) => (
                      <div 
                        key={lang.code}
                        onClick={() => updateLanguage(lang.code)}
                        className={`flex items-center justify-between p-3 rounded-lg cursor-pointer transition-colors ${settings.language === lang.code ? 'bg-[#eef4fc]' : 'hover:bg-gray-50'}`}
                      >
                        <div className="flex items-center gap-3">
                          <span className={`w-8 h-8 rounded ${settings.language === lang.code ? 'bg-white text-blue-600' : 'bg-gray-50 text-gray-600'} flex items-center justify-center text-[12px] font-bold shadow-sm border border-gray-100`}>{lang.code.toUpperCase()}</span>
                          <div className="flex flex-col items-start leading-tight">
                            <span className="text-[14.5px] font-bold text-gray-900">{lang.label}</span>
                            <span className="text-[11px] font-medium text-blue-600 mt-0.5">{lang.native}</span>
                          </div>
                        </div>
                        {settings.language === lang.code ? (
                          <div className="bg-gray-900 text-white rounded-full p-0.5">
                             <Check className="w-3.5 h-3.5" strokeWidth={3} />
                          </div>
                        ) : (
                          <Circle className="w-[18px] h-[18px] text-gray-300" strokeWidth={2} />
                        )}
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {/* Security Card */}
          <div className="bg-white rounded-2xl shadow-[0_2px_10px_-4px_rgba(0,0,0,0.05)] p-6 md:p-8">
            <div className="flex items-center gap-3 mb-8">
              <ShieldCheck className="w-6 h-6 text-blue-600" />
              <h2 className="text-[17px] font-semibold text-gray-900">Security</h2>
            </div>
            <div className="space-y-6">
              <div className="flex items-center justify-between cursor-pointer group">
                <span className="text-[14px] text-gray-800 font-medium tracking-wide">Change Password</span>
                <ChevronRight className="w-4 h-4 text-[#aab8c2] group-hover:text-gray-600" />
              </div>
              <div className="flex items-center justify-between cursor-pointer group" onClick={handleLogout}>
                <span className="text-[14px] text-gray-800 font-medium tracking-wide">Logout from all devices</span>
                <ChevronRight className="w-4 h-4 text-[#aab8c2] group-hover:text-gray-600" />
              </div>
            </div>
          </div>

          {/* Help & Support Card */}
          <div className="bg-white rounded-2xl shadow-[0_2px_10px_-4px_rgba(0,0,0,0.05)] p-6 md:p-8">
            <div className="flex items-center gap-3 mb-6">
              <Headset className="w-6 h-6 text-blue-600" />
              <h2 className="text-[17px] font-semibold text-gray-900">Help & Support</h2>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <button className="flex flex-col items-center justify-center py-4 bg-gray-50 rounded-xl hover:bg-gray-100 transition-colors gap-2">
                <MessageSquare className="w-5 h-5 text-blue-600" />
                <span className="text-[12px] font-semibold text-gray-800">Chat with Support</span>
              </button>
              <button className="flex flex-col items-center justify-center py-4 bg-gray-50 rounded-xl hover:bg-gray-100 transition-colors gap-2">
                <Phone className="w-5 h-5 text-blue-600" />
                <span className="text-[12px] font-semibold text-gray-800">Call Support</span>
              </button>
              <button className="flex flex-col items-center justify-center py-4 bg-gray-50 rounded-xl hover:bg-gray-100 transition-colors gap-2">
                <MessageCircle className="w-5 h-5 text-blue-600" />
                <span className="text-[12px] font-semibold text-gray-800">WhatsApp Support</span>
              </button>
              <button className="flex flex-col items-center justify-center py-4 bg-gray-50 rounded-xl hover:bg-gray-100 transition-colors gap-2">
                <HelpCircle className="w-5 h-5 text-blue-600" />
                <span className="text-[12px] font-semibold text-gray-800">FAQs</span>
              </button>
            </div>
          </div>
        </div>

        {/* Privacy & Legal Card */}
        <div className="bg-white rounded-2xl shadow-[0_2px_10px_-4px_rgba(0,0,0,0.05)] p-6 md:p-8">
          <h2 className="text-[17px] font-semibold text-gray-900 mb-6">Privacy & Legal</h2>
          <div className="space-y-6">
            <div className="flex items-center justify-between cursor-pointer group">
              <span className="text-[14px] font-medium text-gray-800 tracking-wide">Privacy Policy</span>
              <ExternalLink className="w-[18px] h-[18px] text-[#bfd1e6] group-hover:text-blue-500 transition-colors" />
            </div>
            <div className="flex items-center justify-between cursor-pointer group">
              <span className="text-[14px] font-medium text-gray-800 tracking-wide">Terms & Conditions</span>
              <ExternalLink className="w-[18px] h-[18px] text-[#bfd1e6] group-hover:text-blue-500 transition-colors" />
            </div>
          </div>
        </div>

        {/* Danger Zone Card */}
        <div className="bg-white rounded-2xl shadow-[0_2px_10px_-4px_rgba(0,0,0,0.05)] border border-l-4 border-l-red-500 border-gray-100 p-6 md:p-8 mt-8">
          <h2 className="text-[17px] font-semibold text-red-600 mb-1">Danger Zone</h2>
          <p className="text-[14px] text-gray-500 mb-6">Irreversible actions regarding your clinical account.</p>
          <div className="flex flex-col sm:flex-row gap-3 sm:gap-4">
            <button 
              onClick={handleLogout}
              className="flex items-center justify-center gap-2 px-5 py-3 sm:py-2.5 bg-white border border-gray-200 shadow-sm rounded-lg text-gray-800 font-semibold text-[14px] hover:bg-gray-50 transition-colors w-full sm:w-auto min-h-[44px]"
            >
              <LogOut className="w-[18px] h-[18px]" />
              Log Out
            </button>
            <button 
              onClick={() => setIsDeleteModalOpen(true)}
              className="flex items-center justify-center gap-2 px-5 py-3 sm:py-2.5 bg-[#d92d20] text-white rounded-lg font-semibold text-[14px] hover:bg-red-700 transition-colors shadow-sm w-full sm:w-auto min-h-[44px]"
            >
              <Trash2 className="w-[18px] h-[18px]" />
              Delete Account
            </button>
          </div>
        </div>

      </div>
      
      <DeleteAccountModal 
        isOpen={isDeleteModalOpen} 
        onClose={() => setIsDeleteModalOpen(false)} 
        onDelete={() => {}} 
      />
    </div>
  );
}
