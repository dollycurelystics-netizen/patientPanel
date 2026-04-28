import { useState, useEffect, useMemo } from 'react';
import { MapPin, Star } from 'lucide-react';
import { searchHospitals } from '../services/hospitalService';

function HospitalCard({ hospital, onBookAppointment }) {
  const rating = hospital.rating || 4.5;
  const distance = hospital.distance || '2.1km';
  const spec = hospital.specialization || hospital.medicalSystem || 'Multispeciality';

  return (
    <div className="flex bg-white rounded-xl shadow-sm border border-gray-200 p-3 gap-3 md:gap-4 items-stretch transition-all duration-200 hover:shadow-md hover:border-blue-200 overflow-hidden flex-col sm:flex-row">

      {/* LEFT: IMAGE */}
      <div className="w-full sm:w-[150px] shrink-0 h-[150px]">
        <img
          src={hospital.image_url || 'https://images.unsplash.com/photo-1586773860418-d37222d8fce3?w=500&h=500&fit=crop'}
          alt={hospital.name}
          className="w-full h-full object-cover rounded-lg"
        />
      </div>

      {/* RIGHT: DETAILS */}
      <div className="flex-1 flex flex-col py-1 pr-1">

        {/* Name */}
        <h4 className="text-base font-semibold text-gray-900 mb-1">{hospital.name}</h4>

        {/* Category */}
        <p className="text-sm text-gray-500 mb-2">{spec}</p>

        {/* Ratings */}
        <div className="flex items-center gap-1.5 mb-auto">
          <div className="flex gap-0.5 text-[#FFB800]">
            {[...Array(5)].map((_, idx) => {
              const full = idx < Math.floor(rating);
              return <Star key={idx} className={`w-[14px] h-[14px] ${full ? 'fill-current' : 'text-gray-200'}`} strokeWidth={full ? 0 : 2} />;
            })}
          </div>
          <span className="text-sm font-medium text-gray-900 ml-0.5">{rating.toFixed(1)}</span>
        </div>

        {/* Footer: Distance + Button */}
        <div className="flex items-center justify-between mt-3">
          <div className="flex items-center gap-1.5 bg-gray-100 px-3 py-1.5 rounded-lg text-xs font-medium text-gray-600">
            <MapPin className="w-3.5 h-3.5 text-gray-400" />
            <span>{distance}</span>
          </div>

          <button
            onClick={() => onBookAppointment && onBookAppointment()}
            className="bg-blue-600 text-white px-4 py-2 rounded-lg text-sm font-medium hover:bg-blue-700 transition-colors"
          >
            Book Appointment
          </button>
        </div>

      </div>
    </div>
  );
}

const illnessMap = {
  heart: "cardio",
  skin: "derma",
  child: "pediatric",
  brain: "neuro",
  tooth: "dental",
  teeth: "dental",
  eye: "ophthal",
  stomach: "gastro",
  bone: "ortho",
  ayurveda: "ayurveda",
  allopathy: "allopathy",
  homeopathy: "homeopathy"
};

export default function HospitalList({ onBookAppointment, selectedFilter, searchTerm }) {
  const [hospitals, setHospitals] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchHospitals = async () => {
      setLoading(true);
      // Fetch all hospitals for the selected filter without passing searchTerm to backend
      const data = await searchHospitals(selectedFilter, '');

      const enrichedData = (data || []).map(h => ({
        ...h,
        distance: h.distance || ((Math.random() * 3) + 1).toFixed(1) + 'km',
        isFavorite: h.isFavorite || false
      }));

      setHospitals(enrichedData);
      setLoading(false);
    };
    fetchHospitals();
  }, [selectedFilter]);

  const filteredHospitals = useMemo(() => {
    if (!searchTerm || !searchTerm.trim()) return hospitals;
    
    const query = searchTerm.toLowerCase().trim();
    
    let mappedQuery = query;
    for (const [key, val] of Object.entries(illnessMap)) {
      if (query.includes(key)) {
        mappedQuery = val;
        break;
      }
    }

    return hospitals.filter(h => {
      const spec = h.specialization || h.medicalSystem || 'Multispeciality';
      
      const nameMatch = h.name?.toLowerCase().includes(query) || h.name?.toLowerCase().includes(mappedQuery);
      const specMatch = spec.toLowerCase().includes(query) || spec.toLowerCase().includes(mappedQuery);
      const locMatch = h.location?.toLowerCase().includes(query) || h.location?.toLowerCase().includes(mappedQuery);
      
      return nameMatch || specMatch || locMatch;
    });
  }, [hospitals, searchTerm]);

  return (
    <div className="mb-8">
      {searchTerm && searchTerm.trim() !== '' ? (
        <h2 className="text-[18px] sm:text-[20px] font-semibold text-gray-900 mb-6 flex items-center gap-2">
          Search results for <span className="text-blue-600 font-bold">"{searchTerm}"</span>
          <span className="text-gray-400 font-normal text-sm ml-2">({filteredHospitals.length} found)</span>
        </h2>
      ) : (
        <h2 className="text-[20px] font-semibold text-gray-900 mb-4">Browse Hospitals</h2>
      )}

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4 md:gap-6">
        {loading ? (
          <div className="col-span-1 md:col-span-2 text-center text-gray-500 py-8 font-medium">Loading hospitals...</div>
        ) : filteredHospitals.length === 0 ? (
          <div className="col-span-1 md:col-span-2 text-center text-gray-500 py-8 font-medium">No hospitals found.</div>
        ) : filteredHospitals.map((h) => {
          const key = h.id || h.hospital_id || h.name;
          return (
            <HospitalCard
              key={key}
              hospital={h}
              onBookAppointment={onBookAppointment}
            />
          );
        })}
      </div>
    </div>
  )
}
