import React, { useState, useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import { ArrowLeft, Search, Languages, Check, Info } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { supabase } from '../lib/supabaseClient';

const AVAILABLE_LANGUAGES = [
  { id: 'en', name: 'English', native: 'English' },
  { id: 'hi', name: 'Hindi', native: 'हिन्दी' },
  { id: 'mr', name: 'Marathi', native: 'मराठी' },
  { id: 'bn', name: 'Bengali', native: 'বাংলা' },
  { id: 'ta', name: 'Tamil', native: 'தமிழ்' },
  { id: 'te', name: 'Telugu', native: 'తెలుగు' },
  { id: 'kn', name: 'Kannada', native: 'ಕನ್ನಡ' },
  { id: 'gu', name: 'Gujarati', native: 'ગુજરાતી' },
  { id: 'ml', name: 'Malayalam', native: 'മലയാളം' },
];

export default function LanguagePage() {
  const navigate = useNavigate();
  const { i18n } = useTranslation();
  
  // Temporary selection state, initialized to current global i18n.language
  const [selectedLang, setSelectedLang] = useState(i18n.language);
  const [searchQuery, setSearchQuery] = useState('');
  const [isSaving, setIsSaving] = useState(false);
  const [showToast, setShowToast] = useState(false);

  const filteredLanguages = useMemo(() => {
    return AVAILABLE_LANGUAGES.filter(
      lang => 
        lang.name.toLowerCase().includes(searchQuery.toLowerCase()) || 
        lang.native.toLowerCase().includes(searchQuery.toLowerCase())
    );
  }, [searchQuery]);

  const handleSave = async () => {
    setIsSaving(true);
    
    try {
      // 1. Apply globally
      i18n.changeLanguage(selectedLang);
      
      // 2. Save locally
      localStorage.setItem('i18nextLng', selectedLang);

      // 3. Save to backend
      const { data: userData } = await supabase.auth.getUser();
      if (userData?.user) {
        await supabase
          .from('user_preferences')
          .upsert({
            user_id: userData.user.id,
            language: selectedLang
          });
      }

      // 4. Show success toast
      setShowToast(true);

      // 5. Navigate back after short delay
      setTimeout(() => {
        navigate('/settings');
      }, 1000);

    } catch (error) {
      console.error('Error saving language preference:', error);
      alert('Could not update language to server, but updated locally.');
      navigate('/settings');
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#f8fafc] font-sans pb-24 pt-8 px-6 md:px-8 relative">
      
      {/* Toast Notification */}
      {showToast && (
        <div className="fixed top-6 right-6 bg-green-50 text-green-700 border border-green-200 px-4 py-3 rounded-xl shadow-lg z-50 flex items-center gap-2 animate-in slide-in-from-top-2 fade-in">
          <Check className="w-5 h-5" />
          <span className="font-semibold text-sm">Language updated successfully</span>
        </div>
      )}

      <div className="w-full space-y-8">
        
        {/* Back Link */}
        <button 
          onClick={() => navigate('/settings')}
          className="flex items-center gap-2 text-blue-600 font-semibold text-sm hover:text-blue-700 transition-colors"
        >
          <ArrowLeft className="w-4 h-4" />
          Language
        </button>

        {/* Header */}
        <div>
          <h1 className="text-[32px] font-semibold text-gray-900 tracking-tight leading-tight">
            Select Language
          </h1>
        </div>

        {/* Search Bar */}
        <div className="relative">
          <div className="absolute inset-y-0 left-0 pl-4 flex items-center pointer-events-none">
            <Search className="h-5 w-5 text-gray-400" />
          </div>
          <input
            type="text"
            className="block w-full pl-11 pr-4 py-4 bg-[#e2e8f0]/40 border-transparent rounded-xl text-gray-900 placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:bg-white transition-colors"
            placeholder="Search for your language..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
          />
        </div>

        {/* Language Grid */}
        <div className="grid grid-cols-2 md:grid-cols-3 gap-4">
          {filteredLanguages.map((lang) => {
            const isSelected = selectedLang === lang.id;
            
            return (
              <div
                key={lang.id}
                onClick={() => setSelectedLang(lang.id)}
                className={`relative flex flex-col items-start p-5 rounded-xl cursor-pointer transition-all duration-200 border-2 ${
                  isSelected 
                    ? 'border-blue-500 bg-white shadow-sm' 
                    : 'border-transparent bg-[#f3f5f8] hover:bg-gray-100'
                }`}
              >
                {/* Top Row: Icon & Badge */}
                <div className="w-full flex justify-between items-start mb-4 h-8">
                  <div className={`w-8 h-8 rounded-full flex items-center justify-center shrink-0 ${isSelected ? 'bg-blue-100' : ''}`}>
                    {isSelected ? (
                      <Check className="w-4 h-4 text-blue-600 stroke-[3]" />
                    ) : (
                      <Languages className="w-5 h-5 text-gray-400" />
                    )}
                  </div>
                  
                  {isSelected && (
                    <span className="bg-blue-100 text-blue-700 text-[9px] font-semibold uppercase tracking-wider px-2 py-1 rounded-full whitespace-nowrap">
                      Current Selection
                    </span>
                  )}
                </div>

                {/* Text Context */}
                <h3 className="font-semibold text-base text-gray-900 leading-tight">
                  {lang.name}
                </h3>
                <p className={`text-sm mt-0.5 ${isSelected ? 'text-gray-600' : 'text-gray-500'}`}>
                  {lang.native}
                </p>
              </div>
            );
          })}
        </div>

        {/* Sticky/Bottom Save Card */}
        <div className="bg-white border border-gray-100 rounded-2xl p-6 flex flex-col md:flex-row items-center justify-between gap-4 shadow-sm mt-8">
          <div className="flex items-center gap-3 text-gray-600">
            <Info className="w-5 h-5 text-blue-600 shrink-0" />
            <p className="text-sm font-medium">
              Changing your language will update your profile settings across all devices.
            </p>
          </div>
          <button
            onClick={handleSave}
            disabled={isSaving || selectedLang === i18n.language}
            className="w-full md:w-auto px-6 py-3 bg-blue-600 text-white font-medium rounded-xl hover:bg-blue-700 transition-colors disabled:opacity-50 disabled:cursor-not-allowed whitespace-nowrap"
          >
            {isSaving ? 'Saving...' : 'Save and Continue'}
          </button>
        </div>

      </div>
    </div>
  );
}
