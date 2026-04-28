import { Check } from 'lucide-react';

export default function FilterChips({ selectedFilter, onFilterChange }) {
  const chips = [
    { label: 'All', active: selectedFilter === 'ALL' },
    { label: 'Allopathy', active: selectedFilter === 'Allopathy' },
    { label: 'Ayurveda', active: selectedFilter === 'Ayurveda' },
    { label: 'Homeopathy', active: selectedFilter === 'Homeopathy' },
  ];

  return (
    <div className="flex flex-wrap items-center gap-3 mt-6 md:mt-8 mb-6 md:mb-8">
       {chips.map((chip, idx) => (
         <button 
           key={idx} 
           onClick={() => onFilterChange && onFilterChange(chip.label === 'All' ? 'ALL' : chip.label)}
           className={`flex items-center gap-2 px-4 py-2 rounded-full text-sm font-medium transition-all duration-200
             ${chip.active ? 'bg-blue-600 text-white' : 'bg-gray-100 text-blue-600'}`}
         >
           {chip.active && (
             <span className="w-2 h-2 bg-white rounded-full"></span>
           )}
           {chip.label}
         </button>
       ))}
    </div>
  )
}
