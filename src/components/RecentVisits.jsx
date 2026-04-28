import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { Stethoscope, Pill, Smile, Calendar } from 'lucide-react';
import { getPatientAppointments } from '../services/appointmentService';
import { useAuth } from '../context/AuthContext';
import { useTranslation } from 'react-i18next';

export default function RecentVisits() {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const [visits, setVisits] = useState([]);
  const [loading, setLoading] = useState(true);

  const { user } = useAuth();

  useEffect(() => {
    const fetchVisits = async () => {
      setLoading(true);
      if (!user?.id) {
        setLoading(false);
        return;
      }
      const data = await getPatientAppointments(user.id);
      
      const formatted = (data || []).map((apt, i) => {
        const icons = [
          <Stethoscope className="w-5 h-5 text-orange-500" strokeWidth={1.5} />,
          <Pill className="w-5 h-5 text-blue-500" strokeWidth={1.5} />,
          <Smile className="w-5 h-5 text-teal-500" strokeWidth={1.5} />
        ];
        const bgClasses = ['bg-orange-50', 'bg-blue-50', 'bg-teal-50'];
        
        return {
          id: apt.appointment_id,
          doctorId: apt.doctor_id,
          hospitalId: apt.hospital_id,
          doctor: apt.doctors?.name || 'Doctor not assigned',
          hospital: apt.hospitals?.name || 'Hospital not available',
          details: `${apt.time_slot || ''} • ${new Date(apt.appointment_date + 'T00:00:00').toLocaleDateString()}`,
          icon: icons[i % 3],
          bgClass: bgClasses[i % 3]
        };
      });

      setVisits(formatted);
      setLoading(false);
    };
    fetchVisits();
  }, []);

  return (
    <div className="mb-8">
       <h2 className="text-[20px] font-semibold text-gray-900 mb-4">{t('dashboard.recentVisits') || 'Recent Visits'}</h2>
       
       <div className="bg-white rounded-xl shadow-sm border border-gray-200 overflow-hidden divide-y divide-gray-100 flex flex-col">
         {loading ? (
            <div className="text-center text-gray-500 py-8 font-medium">{t('common.loading')}</div>
         ) : visits.length === 0 ? (
            <div className="text-center text-gray-500 py-8 flex flex-col items-center justify-center">
               <Calendar className="w-8 h-8 text-gray-300 mb-2" />
               <span className="font-medium">{t('myBookings.noBookingsDesc')}</span>
            </div>
         ) : visits.map((v, i) => (
            <div key={i} className="flex flex-col sm:flex-row items-start sm:items-center justify-between p-4 md:p-5 hover:bg-gray-50 transition-colors gap-4 sm:gap-0">
               <div className="flex items-center gap-3 md:gap-4 w-full sm:w-auto">
                  <div className={`w-10 h-10 rounded-full flex items-center justify-center shrink-0 ${v.bgClass}`}>
                     {v.icon}
                  </div>
                  <div className="flex flex-col gap-0.5">
                     <h4 className="font-semibold text-sm text-gray-900">{v.doctor}</h4>
                     <p className="text-sm font-medium text-gray-600">{v.hospital}</p>
                     <p className="text-xs font-medium text-gray-400 mt-0.5">{v.details}</p>
                  </div>
               </div>
               
               <div className="flex items-center justify-between sm:justify-end gap-3 md:gap-6 w-full sm:w-auto">
                  <button 
                     onClick={() => navigate(`/booking-details/${v.id}`)} 
                     aria-label="View booking summary"
                     disabled={!v.id}
                     className="bg-gray-100 text-gray-700 px-4 py-2 rounded-lg text-xs font-medium hover:bg-gray-200 transition-colors flex-1 sm:flex-none disabled:opacity-50 disabled:cursor-not-allowed"
                  >
                     View Summary
                  </button>
                  <button 
                     onClick={() => navigate('/book', { state: { hospitalId: v.hospitalId, doctorId: v.doctorId } })} 
                     aria-label="Rebook appointment"
                     disabled={!v.hospitalId || !v.doctorId}
                     className="text-gray-500 hover:text-gray-900 text-xs font-medium transition-colors flex-1 sm:flex-none text-right sm:text-left disabled:opacity-50 disabled:cursor-not-allowed"
                  >
                     Rebook
                  </button>
               </div>
            </div>
         ))}
       </div>
    </div>
  )
}
