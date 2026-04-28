import { useState } from 'react';
import Navbar from '../components/Navbar';
import HeroSection from '../components/HeroSection';
import FilterChips from '../components/FilterChips';
import RecommendedHospitals from '../components/RecommendedHospitals';
import HospitalList from '../components/HospitalList';
import RecentVisits from '../components/RecentVisits';

export default function Dashboard({ onBookAppointment, onNavigate }) {
  const [selectedFilter, setSelectedFilter] = useState('ALL');
  const [searchTerm, setSearchTerm] = useState('');

  return (
    <div className="min-h-screen bg-[#f8fafc] pb-16">
      <div className="w-full px-4 sm:px-6 md:px-8 pt-4 md:pt-6">
        <Navbar onNavigate={onNavigate} />
        <HeroSection
          onBookAppointment={onBookAppointment}
          searchTerm={searchTerm}
          onSearchChange={setSearchTerm}
        />
        {searchTerm.trim() === '' && (
          <>
            <FilterChips
              selectedFilter={selectedFilter}
              onFilterChange={setSelectedFilter}
            />
            <RecommendedHospitals
              onBookAppointment={onBookAppointment}
              selectedFilter={selectedFilter}
            />
          </>
        )}
        <div className={searchTerm.trim() !== '' ? 'mt-8 md:mt-10' : ''}>
          <HospitalList
            onBookAppointment={onBookAppointment}
            selectedFilter={selectedFilter}
            searchTerm={searchTerm}
          />
        </div>
        <RecentVisits />
      </div>
    </div>
  )
}
