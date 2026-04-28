import { useState, useEffect } from 'react';
import { Outlet, useLocation } from 'react-router-dom';
import { Menu } from 'lucide-react';
import Sidebar from './Sidebar';

export default function Layout() {
  const [isSidebarOpen, setIsSidebarOpen] = useState(false);
  const location = useLocation();
  
  // Close sidebar on route change
  useEffect(() => {
    setIsSidebarOpen(false);
  }, [location.pathname]);

  const hideOnRoutes = ["/payment"];
  const shouldHide = hideOnRoutes.includes(location.pathname);

  return (
    <div className="flex min-h-screen bg-[#f8fafc] relative">
      <Sidebar isOpen={isSidebarOpen} onClose={() => setIsSidebarOpen(false)} />
      
      {!shouldHide && (
        <button
          onClick={() => setIsSidebarOpen(true)}
          className="lg:hidden fixed top-4 left-4 z-50 p-2.5 rounded-xl bg-white shadow-md border border-gray-100 text-slate-800 hover:text-blue-600 transition-transform duration-300 active:scale-95 outline-none"
        >
          <Menu className="w-5 h-5 sm:w-6 sm:h-6" strokeWidth={2.5} />
        </button>
      )}

      {/* Main Content wrapper */}
      <div className="flex-1 w-full lg:ml-[260px] transition-all duration-300 flex flex-col min-h-screen">
        <Outlet context={{ setIsSidebarOpen }} />
      </div>
    </div>
  );
}

