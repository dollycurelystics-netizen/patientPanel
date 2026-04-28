import SearchBar from './SearchBar';
import heroBg from '../assets/herosection.png';
import { useTranslation } from 'react-i18next';

export default function HeroSection({ onBookAppointment, searchTerm, onSearchChange }) {
  const { t } = useTranslation();
  return (
    <div
      className="relative rounded-2xl overflow-hidden mt-2 shadow-sm border border-black min-h-[220px] sm:min-h-[280px] md:min-h-[340px] bg-cover bg-center"
      style={{ backgroundImage: `url(${heroBg})` }}
    >
      <div className="bg-black/20 p-4 sm:p-6 rounded-xl w-full h-full min-h-[220px] sm:min-h-[280px] md:min-h-[340px] flex flex-col items-start justify-center">
        {/* Left Content */}
        <div className="w-full sm:max-w-[70%] md:max-w-[55%] z-10 py-4 sm:py-6 md:py-10">
          <h1 className="font-semibold text-[20px] leading-[26px] sm:text-[26px] sm:leading-[34px] md:text-[30px] md:leading-[44px] lg:text-[48px] lg:leading-[60px] tracking-[0px] text-[#0F172A] max-w-[680px] mb-3 sm:mb-5 md:mb-8 break-words">
            {t("Your Journey to") || "Your Journey to"}<span className="text-blue-500"> {t("Better Care") || "Better Care"}</span><br /> {t("Starts Here") || "Starts Here"}
          </h1>
          <div className="w-full">
            <SearchBar searchTerm={searchTerm} onSearchChange={onSearchChange} />
          </div>
        </div>
      </div>
    </div>
  )
}
