import { Star } from 'lucide-react';

export default function HospitalCard({ data, onBookAppointment }) {
  return (
    <div className="bg-white rounded-xl p-4 md:p-5 shadow-sm border border-gray-200 flex flex-col overflow-hidden">
       
       {/* Image */}
       <div className="w-full h-32 mb-4 rounded-lg overflow-hidden shrink-0 bg-gray-50">
          <img 
            src={data.image_url || 'https://images.unsplash.com/photo-1586773860418-d37222d8fce3?w=500&h=300&fit=crop'} 
            alt={data.name} 
            className="w-full h-full object-cover" 
          />
       </div>

       <div className="flex justify-between items-start mb-1">
         <h3 className="text-base font-semibold text-gray-900">{data.name}</h3>
         <span className="bg-blue-50 text-blue-600 px-2.5 py-1 text-[10px] font-semibold rounded-md tracking-wider shrink-0 uppercase">
           {data.specialityBadge}
         </span>
       </div>
       
       <div className="flex items-center gap-1.5 mb-4">
         <Star className="w-3.5 h-3.5 text-orange-400 fill-current" />
         <span className="text-blue-600 font-semibold text-[13px]">{data.rating}</span>
         <span className="text-gray-400 text-[13px] font-medium">({data.reviews} reviews)</span>
       </div>

       <div className="flex flex-wrap gap-2 mb-4">
         {data.tags.map((tag, i) => (
           <span key={i} className="bg-gray-50 text-gray-600 px-3 py-1 rounded-full text-[11px] font-medium border border-gray-100">
             {tag}
           </span>
         ))}
       </div>

       {/* Live Queue Box */}
       <div className="bg-gray-50 rounded-lg p-3 mb-4 mt-auto border border-gray-100 flex flex-col gap-1">
          <div className="text-blue-600 text-[11px] font-semibold tracking-wide uppercase">Live Queue Status</div>
          <div className="text-xs font-semibold text-gray-900">
             Next slot: {data.nextSlot} <span className="text-gray-300 font-normal mx-1">|</span> 
             <span className={data.waiting > 3 ? "text-red-500" : "text-emerald-500"}>{data.waiting} waiting</span>
          </div>
       </div>

       <button 
         onClick={() => onBookAppointment && onBookAppointment()}
         className="w-full py-2.5 rounded-lg font-medium text-sm transition-colors bg-blue-600 text-white hover:bg-blue-700"
       >
         Book Now
       </button>
    </div>
  )
}
