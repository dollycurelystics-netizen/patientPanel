import React, { useEffect } from 'react';
import { AlertTriangle } from 'lucide-react';

export default function DeleteAccountModal({ isOpen, onClose, onDelete }) {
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
        className="bg-white rounded-3xl w-[90%] max-w-[400px] p-8 shadow-xl transform scale-95 opacity-0 animate-fade-in-scale relative overflow-hidden flex flex-col items-center text-center"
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
        
        {/* Top red gradient border effect */}
        <div className="absolute top-0 left-0 right-0 h-2 bg-gradient-to-r from-red-700 via-red-500 to-red-700"></div>

        <div className="w-16 h-16 bg-[#fee2e2] rounded-full flex items-center justify-center mb-6 mt-2">
          <AlertTriangle className="w-8 h-8 text-red-600" strokeWidth={1.5} />
        </div>
        
        <h2 className="text-[24px] font-bold text-gray-900 mb-4 leading-tight">
          Delete your account?
        </h2>
        
        <p className="text-gray-500 text-[15px] leading-relaxed mb-8">
          This action is permanent and cannot be undone.<br />
          All your medical history, dashboard, and upcoming bookings will be immediately purged from the system.
        </p>
        
        <div className="flex flex-col gap-3 w-full">
          <button 
            onClick={onDelete}
            className="w-full py-3.5 px-4 rounded-xl bg-[#b91c1c] text-white font-semibold text-[15px] hover:bg-red-800 transition-colors shadow-sm"
          >
            Delete
          </button>
          <button 
            onClick={onClose}
            className="w-full py-3.5 px-4 rounded-xl text-blue-600 font-semibold text-[15px] hover:bg-blue-50 transition-colors"
          >
            Cancel
          </button>
        </div>
      </div>
    </div>
  );
}
