import { useState } from 'react';
import { Menu, X, ArrowRight } from 'lucide-react';
import logo from "../assets/logo.png";

export default function TopNav() {
  const [isOpen, setIsOpen] = useState(false);

  return (
    <nav className="fixed top-0 left-0 w-full z-50 bg-[#F8FAFC] shadow-sm border-b border-slate-200">
      <div className="max-w-[1240px] mx-auto px-6 lg:px-8">
        <div className="flex justify-between items-center h-[72px]">
          
          {/* ── LEFT SECTION (LOGO) ── */}
          <div className="flex-shrink-0 flex items-center">
            <img 
              src={logo} 
              alt="Curelystics Logo" 
              className="h-10 w-auto object-contain"
            />
          </div>

          {/* ── CENTER SECTION (NAV LINKS) ── */}
          <div className="hidden md:flex items-center space-x-10">
            <a href="#" className="text-slate-700 font-semibold hover:text-blue-600 transition-colors text-[15px]">Home</a>
            <a href="#" className="text-slate-700 font-semibold hover:text-blue-600 transition-colors text-[15px]">About</a>
            <a href="#" className="text-slate-700 font-semibold hover:text-blue-600 transition-colors text-[15px]">Features</a>
            <a href="#" className="text-slate-700 font-semibold hover:text-blue-600 transition-colors text-[15px]">Contact us</a>
          </div>

          {/* ── RIGHT SECTION (CTA) ── */}
          <div className="hidden md:flex items-center space-x-6">
            <button className="text-blue-600 font-semibold hover:text-blue-800 transition-colors text-[15px]">
              Partner with us
            </button>
            <button className="bg-blue-600 hover:bg-blue-700 text-white font-medium py-2.5 px-5 rounded-lg flex items-center gap-2 transition-all shadow hover:shadow-md text-[15px]">
              Get Started
              <ArrowRight className="w-4.5 h-4.5" strokeWidth={2.5} />
            </button>
          </div>

          {/* ── MOBILE HAMBURGER ICON ── */}
          <div className="md:hidden flex items-center">
            <button 
              onClick={() => setIsOpen(!isOpen)}
              className="text-slate-600 hover:text-blue-600 focus:outline-none transition-colors"
            >
              {isOpen ? <X className="w-6 h-6" strokeWidth={2.5} /> : <Menu className="w-6 h-6" strokeWidth={2.5} />}
            </button>
          </div>

        </div>
      </div>

      {/* ── MOBILE MENU COLLAPSE ── */}
      {isOpen && (
        <div className="md:hidden bg-white border-b border-gray-100 shadow-sm animate-in slide-in-from-top-2 duration-200">
          <div className="px-6 pt-4 pb-6 space-y-4">
            <a href="#" className="block text-slate-700 font-semibold text-[16px] hover:text-blue-600">Home</a>
            <a href="#" className="block text-slate-700 font-semibold text-[16px] hover:text-blue-600">About</a>
            <a href="#" className="block text-slate-700 font-semibold text-[16px] hover:text-blue-600">Features</a>
            <a href="#" className="block text-slate-700 font-semibold text-[16px] hover:text-blue-600">Contact us</a>
            
            <div className="pt-5 border-t border-gray-100 flex flex-col gap-4 mt-2">
              <button className="text-blue-600 font-semibold text-left text-base">Partner with us</button>
              <button className="bg-blue-600 text-white font-medium py-3 px-4 rounded-lg flex items-center justify-center gap-2 w-full text-base shadow-sm">
                Get Started
                <ArrowRight className="w-4 h-4" strokeWidth={2.5} />
              </button>
            </div>
          </div>
        </div>
      )}
    </nav>
  );
}
