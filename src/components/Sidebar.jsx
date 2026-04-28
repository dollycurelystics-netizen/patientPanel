import React, { useState } from 'react';
import { X, Calendar, LayoutList, User, Settings as SettingsIcon, LogOut, Home, ArrowLeftRight } from 'lucide-react';
import { useLocation, useNavigate } from 'react-router-dom';
import logo from '../assets/logo.png';
import { useAuth } from '../context/AuthContext';
import { useTranslation } from 'react-i18next';
import LogoutModal from './LogoutModal';
import SwitchProfileModal from './SwitchProfileModal';

export default function Sidebar({ isOpen, onClose, onNavigate }) {
  const [isLogoutModalOpen, setIsLogoutModalOpen] = useState(false);
  const [isSwitchModalOpen, setIsSwitchModalOpen] = useState(false);
  const location = useLocation();
  const navigate = useNavigate();
  const { logout } = useAuth();
  const { t } = useTranslation();

  const menuItems = [
    { nameKey: 'nav.homePage', id: 'Home Page', icon: Home, route: 'dashboard' },
    { nameKey: 'nav.myBooking', id: 'My Booking', icon: Calendar, route: 'mybookings' },
    { nameKey: 'nav.tokenQueue', id: 'Token Queue', icon: LayoutList, route: 'token-queue' },
    { nameKey: 'nav.profile', id: 'Profile', icon: User, route: 'profile' },
    { nameKey: 'nav.settings', id: 'Settings', icon: SettingsIcon, route: 'settings' },
  ];

  const isActive = (route) => {
    if (!route) return false;
    if (route === 'profile') {
      return location.pathname.startsWith('/profile') || location.pathname.startsWith('/add-family-member');
    }
    if (route === 'mybookings') {
      return location.pathname.startsWith('/mybookings') || location.pathname.startsWith('/booking-details');
    }
    return location.pathname === `/${route}`;
  };

  const handleMenuClick = (route) => {
    if (route) {
      if (onNavigate) {
        onNavigate(route);
      } else {
        navigate(`/${route}`);
      }
    }
    onClose();
  };

  const confirmLogout = async () => {
    setIsLogoutModalOpen(false);
    await logout();
    onClose();
    navigate('/login');
  };

  return (
    <>
      {/* Overlay - Only visible on small screens when open */}
      {isOpen && (
        <div
          className="fixed inset-0 bg-black/40 z-40 lg:hidden transition-opacity"
          onClick={onClose}
        />
      )}

      {/* Sidebar drawer */}
      <div
        className={`fixed left-0 top-0 h-full w-[260px] bg-white z-50 transform transition-transform duration-300 ease-in-out shadow-sm flex flex-col border-r border-[#E2E8F0] ${isOpen ? 'translate-x-0' : '-translate-x-full'
          } lg:translate-x-0`}
      >
        {/* Header */}
        <div className="flex items-center justify-between border-b border-gray-100 px-5">
          <div className="flex items-center py-4">
            <img
              src={logo}
              alt="Curelystics Logo"
              className="h-9 w-auto object-contain"
            />
          </div>
          <button
            onClick={onClose}
            className="p-2 rounded-lg text-gray-400 hover:text-gray-600 hover:bg-gray-50 transition-colors lg:hidden"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Nav items */}
        <div className="flex-1 overflow-y-auto py-6 px-4 flex flex-col gap-1">
          {menuItems.map((item) => {
            const Icon = item.icon;
            const active = isActive(item.route);

            return (
              <button
                key={item.id}
                id={`sidebar-menu-${item.id.toLowerCase().replace(/\s+/g, '-')}`}
                onClick={() => handleMenuClick(item.route)}
                className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition-all text-left ${active
                    ? 'bg-blue-600 text-white'
                    : 'text-gray-600 hover:bg-gray-50 hover:text-gray-900'
                  }`}
              >
                <Icon className={`w-[18px] h-[18px] shrink-0 ${active ? 'text-white' : 'text-gray-400'}`} />
                <span>{t(item.nameKey)}</span>
              </button>
            );
          })}
        </div>

        {/* Footer: Switch User + Log Out */}
        <div className="px-4 pb-6 flex flex-col gap-1 border-t border-gray-100 pt-4">
          <button
            onClick={() => setIsSwitchModalOpen(true)}
            className="w-full flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium text-gray-600 hover:bg-gray-50 hover:text-gray-900 transition-all text-left"
          >
            <ArrowLeftRight className="w-[18px] h-[18px] text-gray-400" />
            <span>{t('nav.switchUser')}</span>
          </button>
          <button
            id="sidebar-signout-btn"
            onClick={() => setIsLogoutModalOpen(true)}
            className="w-full flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium text-red-500 hover:bg-red-50 transition-all text-left"
          >
            <LogOut className="w-[18px] h-[18px] text-red-400" />
            <span>{t('nav.logOut')}</span>
          </button>
        </div>
      </div>

      <LogoutModal 
        isOpen={isLogoutModalOpen} 
        onClose={() => setIsLogoutModalOpen(false)} 
        onConfirm={confirmLogout} 
      />

      <SwitchProfileModal 
        isOpen={isSwitchModalOpen}
        onClose={() => setIsSwitchModalOpen(false)}
      />
    </>
  );
}
