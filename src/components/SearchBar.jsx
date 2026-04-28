import { Search } from 'lucide-react';

export default function SearchBar({ searchTerm, onSearchChange }) {
  return (
    <div className="flex items-center bg-white rounded-full pl-5 pr-2 py-2 shadow-sm border border-gray-100 w-full max-w-xl">
       <Search className="w-5 h-5 text-gray-400 mr-3 shrink-0" strokeWidth={2.5} />
       <input 
         type="text" 
         placeholder="Search hospitals, doctors, or illness" 
         value={searchTerm || ''}
         onChange={(e) => onSearchChange && onSearchChange(e.target.value)}
         className="flex-1 outline-none bg-transparent py-2 text-sm font-medium text-gray-500 placeholder-gray-500"
       />
    </div>
  )
}
