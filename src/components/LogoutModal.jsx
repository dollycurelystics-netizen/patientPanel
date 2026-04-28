import React, { useEffect } from 'react';
import { LogOut } from 'lucide-react';

export default function LogoutModal({ isOpen, onClose, onConfirm }) {
  // Handle ESC key
  useEffect(() => {
    const handleKeyDown = (e) => {
      if (e.key === 'Escape') {
        onClose();
      }
    };
    if (isOpen) {
      document.addEventListener('keydown', handleKeyDown);
    }
    return () => document.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, onClose]);

  // Prevent background scrolling
  useEffect(() => {
    if (isOpen) {
      document.body.style.overflow = 'hidden';
    } else {
      document.body.style.overflow = 'unset';
    }
    return () => {
      document.body.style.overflow = 'unset';
    };
  }, [isOpen]);

  if (!isOpen) return null;

  return (
    <div 
      className="fixed inset-0 z-[100] flex items-center justify-center bg-black/40 backdrop-blur-sm transition-opacity duration-300"
      onClick={onClose}
    >
      <div 
        className="bg-white rounded-2xl w-[90%] max-w-[400px] p-6 shadow-xl transform scale-95 opacity-0 animate-fade-in-scale"
        onClick={(e) => e.stopPropagation()}
        style={{ animation: 'fadeInScale 0.2s ease-out forwards' }}
      >
        <style>
          {`
            @keyframes fadeInScale {
              from {
                opacity: 0;
                transform: scale(0.95);
              }
              to {
                opacity: 1;
                transform: scale(1);
              }
            }
          `}
        </style>
        
        <div className="w-14 h-14 bg-[#eef4fc] rounded-full flex items-center justify-center mb-5">
          <LogOut className="w-7 h-7 text-blue-600" />
        </div>
        
        <h2 className="text-[22px] font-bold text-blue-600 mb-3 leading-tight">
          Log out from all devices?
        </h2>
        
        <p className="text-[#4b5563] text-[15px] leading-relaxed mb-8">
          This will log you out of your account on all currently active sessions across mobile and web. You will need to sign in again to access your account.
        </p>
        
        <div className="flex gap-3 w-full">
          <button 
            onClick={onClose}
            className="flex-1 py-3 px-4 rounded-xl border border-gray-200 text-gray-700 font-semibold text-[15px] hover:bg-gray-50 transition-colors"
          >
            Cancel
          </button>
          <button 
            onClick={onConfirm}
            className="flex-1 py-3 px-4 rounded-xl bg-blue-600 text-white font-semibold text-[15px] hover:bg-blue-700 transition-colors shadow-sm"
          >
            Confirm
          </button>
        </div>
      </div>
    </div>
  );
}
