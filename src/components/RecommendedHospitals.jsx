import { useState, useEffect } from 'react';
import { useTranslation } from 'react-i18next';
import HospitalCard from './HospitalCard';
import { getTopHospitals } from '../services/hospitalService';
import { getHospitalQueueCount } from '../services/queueService';

export default function RecommendedHospitals({ t: parentT,  onBookAppointment, selectedFilter }) {
  const { t } = useTranslation();
   const [hospitals, setHospitals] = useState([]);
   const [loading, setLoading] = useState(true);

   useEffect(() => {
      const fetchTopHospitals = async () => {
         setLoading(true);
         const data = await getTopHospitals(selectedFilter);

         // Fetch live queue counts for each hospital in parallel
         const formatted = await Promise.all(
           (data || []).map(async (h, idx) => {
             const waitingCount = await getHospitalQueueCount(h.hospital_id);
             return {
               hospital_id: h.hospital_id,
               name: h.name,
               specialityBadge: h.medicalSystem,
               rating: h.rating ?? 0,
               reviews: h.totalReviews ?? 0,
               tags: [h.location || 'N/A', 'Consultation'],
               nextSlot: waitingCount > 0 ? 'Slots filling up' : 'Available now',
               waiting: waitingCount,
               image_url: h.image_url,
               PrimaryAction: idx === 0,
             };
           })
         );

         setHospitals(formatted);
         setLoading(false);
      };
      fetchTopHospitals();
   }, [selectedFilter]);

   return (
      <div className="mb-8">
         <div className="flex items-center justify-between mb-4">
            <h2 className="text-[20px] font-semibold text-gray-900">{t('dashboard.recommendedHospitals')}</h2>
            <button onClick={() => { }} className="text-blue-600 font-medium text-sm cursor-not-allowed opacity-70">
               View All +
            </button>
         </div>
         <div className="grid grid-cols-1 md:grid-cols-2 gap-4 md:gap-6">
            {loading ? (
               <div className="col-span-2 text-center text-gray-500 py-8 font-medium">Loading recommendations...</div>
            ) : hospitals.length === 0 ? (
               <div className="col-span-2 text-center text-gray-500 py-8 font-medium">No recommendations available.</div>
            ) : hospitals.map((h, idx) => (
               <HospitalCard key={idx} data={h} onBookAppointment={onBookAppointment} />
            ))}
         </div>
      </div>
   )
}
