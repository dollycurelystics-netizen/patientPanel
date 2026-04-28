import { useState, useEffect, useMemo } from 'react';
import {
  User, Activity, Stethoscope, Calendar, ChevronDown,
  ChevronLeft, ChevronRight, Star, CheckCircle2, Clock,
  Users, CreditCard, Smartphone, XCircle, ArrowLeft
} from 'lucide-react';
import { getPatients } from '../services/patientService';
import { getDoctors, filterDoctorsByIllness, ILLNESS_SPECIALIZATION_MAP } from '../services/doctorService';
import { createAppointment } from '../services/appointmentService';
import { getSlotCounts, MAX_PER_SLOT, subscribeToAppointments } from '../services/queueService';
import { useTranslation } from 'react-i18next';
import { useAuth } from '../context/AuthContext';
import { useProfiles } from '../context/ProfileContext';
import { supabase } from '../lib/supabaseClient';

// ─── Constants ───────────────────────────────────────────────────────────────

const ILLNESSES = [
  'Fever', 'Skin', 'Heart', 'General', 'Bone',
  'Dental', 'Eye', 'Neuro', 'Pediatric', 'Gynae',
];

// All possible time slots — booked ones are excluded dynamically
const BASE_TIME_SLOTS = [
  '09:00 AM', '09:30 AM', '10:00 AM', '10:30 AM',
  '11:00 AM', '11:30 AM', '12:00 PM', '12:30 PM',
  '02:00 PM', '02:30 PM', '03:00 PM', '03:30 PM',
  '04:00 PM', '04:30 PM', '05:00 PM',
];

const CONVENIENCE_FEE = 15;

// Generate next 7 days from today
function getNextDays(count = 7) {
  const days = [];
  for (let i = 0; i < count; i++) {
    const d = new Date();
    d.setDate(d.getDate() + i);
    days.push(d);
  }
  return days;
}

function formatDate(date) {
  return date.toISOString().split('T')[0]; // "YYYY-MM-DD"
}

function formatDisplayDate(date) {
  return {
    day: date.toLocaleDateString('en-US', { weekday: 'short' }),
    month: date.toLocaleDateString('en-US', { month: 'short' }).toUpperCase(),
    num: date.getDate(),
  };
}

// ─── Sub-components ──────────────────────────────────────────────────────────

/** Step indicator pill */
function StepIndicator({ step, label, current, completed }) {
  const isCurrent = step === current;
  const isDone = step < current || completed;

  return (
    <div className="flex items-center gap-2">
      <div
        className={`w-7 h-7 rounded-full flex items-center justify-center text-xs font-semibold shrink-0 transition-all duration-200 ${
          isDone
            ? 'bg-blue-600 text-white'
            : isCurrent
            ? 'bg-blue-600 text-white ring-4 ring-blue-100'
            : 'bg-gray-100 text-gray-400'
        }`}
      >
        {isDone && !isCurrent ? <CheckCircle2 className="w-4 h-4" /> : step}
      </div>
      <span
        className={`hidden sm:block text-xs uppercase tracking-wide ${
          isCurrent ? 'text-blue-600 font-semibold' : 'text-gray-400 font-medium'
        }`}
      >
        {label}
      </span>
    </div>
  );
}

/** Horizontal connector between steps */
function StepConnector({ current, idx }) {
  return (
    <div
      className={`flex-1 h-0.5 mx-2 rounded transition-all duration-300 ${
        idx < current - 1 ? 'bg-blue-500' : 'bg-gray-200'
      }`}
    />
  );
}

/** Star rating display */
function StarRating({ rating }) {
  return (
    <div className="flex items-center gap-0.5">
      {[1, 2, 3, 4, 5].map((s) => (
        <Star
          key={s}
          className={`w-3.5 h-3.5 ${
            s <= Math.round(rating) ? 'text-orange-400 fill-current' : 'text-gray-200'
          }`}
          strokeWidth={s <= Math.round(rating) ? 0 : 1.5}
        />
      ))}
      <span className="text-xs font-semibold text-gray-600 ml-1">{Number(rating).toFixed(1)}</span>
    </div>
  );
}

/** Doctor card */
function DoctorCard({ doctor, selected, onSelect }) {
  const { t } = useTranslation();
  return (
    <div
      className={`flex flex-col sm:flex-row sm:items-center justify-between p-4 rounded-xl shadow-sm border cursor-pointer transition-all duration-200 gap-4 sm:gap-0 ${
        selected
          ? 'border-blue-500 bg-blue-50'
          : 'border-gray-200 bg-white hover:border-blue-200'
      }`}
      onClick={onSelect}
    >
      <div className="flex items-center gap-3 sm:gap-4 flex-1 min-w-0">
        {/* Avatar placeholder */}
        <div className="w-12 h-12 rounded-xl bg-gradient-to-br from-blue-100 to-indigo-200 flex items-center justify-center shrink-0 font-semibold text-blue-700 text-base">
          {doctor.name.charAt(0)}
        </div>
        <div className="min-w-0 flex-1">
          <div className="flex items-center gap-2 mb-0.5 flex-wrap">
            <h4 className="text-base font-semibold text-gray-900 truncate">{doctor.name}</h4>
            <span className="text-[10px] font-semibold bg-green-100 text-green-700 px-2 py-0.5 rounded-full shrink-0">{t('booking.available')}</span>
          </div>
          <p className="text-xs text-gray-500 mb-1 truncate">
            {doctor.specialization}
            {doctor.experience ? ` · ${doctor.experience} Years Exp.` : ''}
          </p>
          <div className="flex items-center gap-2 flex-wrap">
            <StarRating rating={doctor.rating} />
            {doctor.hospital_name && (
              <span className="text-xs text-gray-500 truncate">· {doctor.hospital_name}</span>
            )}
          </div>
        </div>
      </div>

      <button
        className={`w-full sm:w-auto px-4 py-2.5 sm:py-2 rounded-xl text-xs sm:text-sm font-semibold transition-colors shrink-0 min-h-[44px] sm:min-h-[auto] ${
          selected
            ? 'bg-blue-600 text-white shadow-sm'
            : 'bg-gray-100 text-slate-600 hover:bg-blue-600 hover:text-white'
        }`}
        onClick={(e) => { e.stopPropagation(); onSelect(); }}
      >
        {selected ? 'Selected' : 'Select'}
      </button>
    </div>
  );
}

// ─── Main Component ──────────────────────────────────────────────────────────

export default function BookAppointment({ onBack, onProceedToPayment }) {
  const { t } = useTranslation();
  const { user } = useAuth();
  const { allProfiles, loading: contextProfilesLoading } = useProfiles();
  // ── State ──
  const [step, setStep] = useState(1);
  const [profiles, setProfiles] = useState([]);       // all user profiles (primary + family)
  const [doctors, setDoctors] = useState([]);
  const [loadingProfiles, setLoadingProfiles] = useState(true);
  const [loadingDoctors, setLoadingDoctors] = useState(true);
  const [bookingLoading, setBookingLoading] = useState(false);
  const [slotCounts, setSlotCounts] = useState({});     // { '09:00 AM': 2, ... }
  const [loadingSlots, setLoadingSlots] = useState(false);

  // Selections
  const [selectedPatient, setSelectedPatient] = useState(null);   // profile object
  const [selectedIllness, setSelectedIllness] = useState('');     // string
  const [illnessInput, setIllnessInput] = useState('');           // typed text
  const [showIllnessDropdown, setShowIllnessDropdown] = useState(false);
  const [selectedDoctor, setSelectedDoctor] = useState(null);     // full doctor object
  const [selectedDate, setSelectedDate] = useState('');           // "YYYY-MM-DD"
  const [selectedSlot, setSelectedSlot] = useState('');           // "HH:MM AM/PM"
  const [paymentMethod, setPaymentMethod] = useState('card');

  // Notification
  const [notification, setNotification] = useState(null); // {type:'success'|'error', msg:string}

  const days = useMemo(() => getNextDays(7), []);

  // ── Effects ──

  // ── Sync profiles from context to utilize avatar_url without new API calls ──
  useEffect(() => {
    if (!contextProfilesLoading) {
      // Sort primary first
      const sorted = [...(allProfiles || [])].sort((a, b) => (b.is_primary ? 1 : 0) - (a.is_primary ? 1 : 0));
      setProfiles(sorted);
      setLoadingProfiles(false);
    }
  }, [allProfiles, contextProfilesLoading]);

  useEffect(() => {
    const fetch = async () => {
      setLoadingDoctors(true);
      const data = await getDoctors();
      setDoctors(data);
      setLoadingDoctors(false);
    };
    fetch();
  }, []);

  // Auto-set first date
  useEffect(() => {
    if (days.length > 0 && !selectedDate) {
      setSelectedDate(formatDate(days[0]));
    }
  }, [days]);

  // ── Fetch slot counts whenever doctor or date changes ──
  useEffect(() => {
    if (!selectedDoctor?.doctor_id || !selectedDate) {
      setSlotCounts({});
      return;
    }
    let cancelled = false;
    const fetchCounts = async () => {
      setLoadingSlots(true);
      setSelectedSlot(''); // reset on change
      const counts = await getSlotCounts(selectedDoctor.doctor_id, selectedDate);
      if (!cancelled) {
        setSlotCounts(counts);
        setLoadingSlots(false);
      }
    };
    fetchCounts();

    // Realtime: refresh slot counts when any appointment changes
    const channel = subscribeToAppointments(() => {
      if (!cancelled) fetchCounts();
    }, { doctor_id: selectedDoctor.doctor_id, appointment_date: selectedDate });

    return () => {
      cancelled = true;
      supabase.removeChannel(channel);
    };
  }, [selectedDoctor, selectedDate]);

  // ── Derived ──

  const filteredDoctors = useMemo(
    () => filterDoctorsByIllness(doctors, selectedIllness || illnessInput),
    [doctors, selectedIllness, illnessInput]
  );

  const filteredIllnessSuggestions = useMemo(() => {
    if (!illnessInput) return ILLNESSES;
    return ILLNESSES.filter((i) => i.toLowerCase().includes(illnessInput.toLowerCase()));
  }, [illnessInput]);

  const canBook =
    !!selectedPatient &&
    !!selectedDoctor &&
    !!selectedDate &&
    !!selectedSlot;

  // ── Handlers ──

  const handleSelectIllness = (illness) => {
    setSelectedIllness(illness);
    setIllnessInput(illness);
    setShowIllnessDropdown(false);
    setSelectedDoctor(null); // reset doctor when illness changes
  };

  const handleIllnessInputChange = (e) => {
    setIllnessInput(e.target.value);
    setSelectedIllness(''); // free-type clears preset
    setSelectedDoctor(null);
    setShowIllnessDropdown(true);
  };

  const handleNextStep = () => {
    if (step === 1 && !selectedPatient) {
      showNotification('error', 'Please select a patient to continue.');
      return;
    }
    if (step === 2 && !illnessInput) {
      showNotification('error', 'Please select or type an illness to continue.');
      return;
    }
    if (step === 3 && !selectedDoctor) {
      showNotification('error', 'Please select a doctor to continue.');
      return;
    }
    setStep((s) => Math.min(s + 1, 4));
  };

  const handlePrevStep = () => setStep((s) => Math.max(s - 1, 1));

  const showNotification = (type, msg) => {
    setNotification({ type, msg });
    setTimeout(() => setNotification(null), 4000);
  };

  const handleBook = async () => {
    if (!canBook) {
      showNotification('error', 'Please complete all steps before booking.');
      return;
    }
    if (!selectedPatient?.id) {
      showNotification('error', 'No profile selected. Please select a patient.');
      return;
    }

    setBookingLoading(true);
    try {
      const { data, error } = await createAppointment({
        profile_id:       selectedPatient.id,
        doctor_id:        selectedDoctor.doctor_id,
        hospital_id:      selectedDoctor.hospital_id,
        appointment_date: selectedDate,
        time_slot:        selectedSlot,
        user_id:          user?.id,
        specialization:   selectedDoctor.specialization || 'General',
      });

      if (error) {
        showNotification('error', error.message || 'Booking failed.');
      } else {
        if (onProceedToPayment) {
          onProceedToPayment({
            patientName:    selectedPatient.full_name || selectedPatient.name || 'Patient',
            hospitalName:   selectedDoctor.hospital_name || 'N/A',
            doctorName:     selectedDoctor.name,
            date:           selectedDate,
            time:           selectedSlot,
            appointmentId:  data?.appointment_id,
            tokenNumber:    data?.token_number,
            tokenLabel:     data?.token_label,
            hospital_id:    selectedDoctor.hospital_id,
            doctor_id:      selectedDoctor.doctor_id,
            illness:        selectedIllness || illnessInput,
            specialization: selectedDoctor.specialization,
          });
        } else {
          showNotification('success',
            `Booked! Token: ${data?.token_label} for ${selectedDate} at ${selectedSlot}`);
        }
      }
    } catch (err) {
      console.error('[BookAppointment] Unexpected error:', err);
      showNotification('error', 'Something went wrong. Please try again.');
    } finally {
      setBookingLoading(false);
    }
  };

  // ── Render ──

  const steps = [
    { label: t('booking.step1') },
    { label: t('booking.step2') },
    { label: t('booking.step3') },
    { label: t('booking.step4') },
  ];

  return (
    <div className="min-h-screen bg-[#f8fafc] relative overflow-hidden pb-16">
      <div className="absolute inset-0 pointer-events-none">
        <div className="absolute top-10 left-1/3 text-blue-400 opacity-20 text-2xl">+</div>
        <div className="absolute top-32 right-20 text-blue-400 opacity-20 text-xl">+</div>
        <div className="absolute bottom-20 left-10 text-blue-400 opacity-20 text-2xl">+</div>
        <div className="absolute top-20 left-10 w-2 h-2 bg-gray-300 rounded-full opacity-30"></div>
        <div className="absolute bottom-40 right-32 w-2 h-2 bg-gray-300 rounded-full opacity-30"></div>
      </div>
      <div className="absolute inset-0 backdrop-blur-[2px] opacity-70 pointer-events-none"></div>

      <div className="relative z-10 w-full px-4 sm:px-6 lg:px-8">

        {/* Top back button + title */}
        <div className="pt-6 sm:pt-8 pb-2 flex items-center gap-3">
          {onBack && (
            <button
              onClick={onBack}
              className="p-2 rounded-xl bg-white border border-gray-100 shadow-sm text-slate-500 hover:text-blue-600 hover:border-blue-200 transition-all shrink-0"
            >
              <ArrowLeft className="w-5 h-5" />
            </button>
          )}
          <div>
            <h1 className="text-[22px] sm:text-[28px] md:text-[32px] font-semibold text-gray-900">{t('booking.title')}</h1>
            <p className="text-xs sm:text-sm text-gray-500">{t('booking.subtitle')}</p>
          </div>
        </div>

        {/* Stepper */}
        <div className="bg-white rounded-xl shadow-sm border border-gray-100 p-4 flex items-center mt-5 mb-6">
          {steps.map((s, idx) => (
            <div key={idx} className="flex items-center flex-1 last:flex-none">
              <StepIndicator step={idx + 1} label={s.label} current={step} />
              {idx < steps.length - 1 && <StepConnector current={step} idx={idx} />}
            </div>
          ))}
        </div>

        {/* Notification banner */}
        {notification && (
          <div
            className={`flex items-center gap-3 px-5 py-3.5 rounded-2xl mb-4 text-sm font-semibold border shadow-sm transition-all ${
              notification.type === 'success'
                ? 'bg-green-50 text-green-700 border-green-200'
                : 'bg-red-50 text-red-700 border-red-200'
            }`}
          >
            {notification.type === 'success'
              ? <CheckCircle2 className="w-5 h-5 shrink-0" />
              : <XCircle className="w-5 h-5 shrink-0" />}
            {notification.msg}
          </div>
        )}

        {/* Body: left form */}
        <div className="w-full">
          {/* ── Form Steps ── */}
          <div className="flex flex-col gap-4">

            {/* ── STEP 1: Select Patient ── */}
            <section className="bg-white rounded-xl shadow-sm border border-gray-100 p-4 space-y-3">
              <StepHeader num={1} title={t('booking.step1')} active={step >= 1} />

              {loadingProfiles ? (
                <div className="text-slate-400 text-sm font-medium py-4">{t('booking.loadingProfiles')}</div>
              ) : profiles.length === 0 ? (
                <div className="text-slate-400 text-sm font-medium py-4">{t('booking.noProfilesFound')}</div>
              ) : (
                <div className="flex flex-wrap gap-3 mt-4">
                  {profiles.map((p) => (
                    <button
                      key={p.id}
                      onClick={() => { setSelectedPatient(p); setStep(2); }}
                      className={`flex items-center gap-3 p-4 rounded-xl shadow-sm border transition-all duration-200 ${
                        selectedPatient?.id === p.id
                          ? 'border-blue-500 bg-blue-50'
                          : 'border-gray-200 bg-white hover:border-blue-200'
                      }`}
                    >
                      <div className="w-9 h-9 rounded-full bg-gradient-to-br from-blue-100 to-indigo-200 flex items-center justify-center font-semibold text-blue-700 text-sm shrink-0 overflow-hidden border border-blue-50">
                        {p.avatar_url ? (
                          <img src={p.avatar_url} alt={p.full_name} className="w-full h-full object-cover" />
                        ) : (
                          (p.full_name || '?').charAt(0)
                        )}
                      </div>
                      <div className="text-left">
                        <p className="text-sm text-gray-700 font-medium">{p.full_name || 'Unnamed'}</p>
                        <p className="text-xs text-gray-400">
                          {p.is_primary ? t('booking.youPrimary') : (p.relationship || 'Family Member')}
                        </p>
                      </div>
                      {selectedPatient?.id === p.id && (
                        <CheckCircle2 className="w-4 h-4 text-blue-600 ml-1" />
                      )}
                    </button>
                  ))}
                </div>
              )}
            </section>

            {/* ── STEP 2: Select Illness ── */}
            <section className="bg-white rounded-xl shadow-sm border border-gray-100 p-4 space-y-3">
              <StepHeader num={2} title={t('booking.step2')} active={step >= 2} />

              {step >= 2 ? (
                <>
                  <div className="relative mt-4" onBlur={() => setTimeout(() => setShowIllnessDropdown(false), 150)}>
                    <input
                      type="text"
                      value={illnessInput}
                      onChange={handleIllnessInputChange}
                      onFocus={() => setShowIllnessDropdown(true)}
                      placeholder={t('booking.selectSymptom')}
                      className="w-full border border-gray-200 rounded-xl px-4 py-3 text-sm font-medium text-slate-700 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-300 focus:border-blue-400 transition-all pr-10"
                    />
                    <ChevronDown className="absolute right-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400 pointer-events-none" />

                    {showIllnessDropdown && filteredIllnessSuggestions.length > 0 && (
                      <div className="absolute z-20 top-full mt-1 w-full bg-white border border-gray-100 rounded-xl shadow-lg overflow-hidden">
                        {filteredIllnessSuggestions.map((illness) => (
                          <button
                            key={illness}
                            type="button"
                            className="w-full text-left px-4 py-2.5 text-sm font-medium text-slate-700 hover:bg-blue-50 hover:text-blue-700 transition-colors"
                            onMouseDown={() => {
                              handleSelectIllness(illness);
                              setStep(3);
                            }}
                          >
                            {illness}
                          </button>
                        ))}
                      </div>
                    )}
                  </div>
                </>
              ) : (
                <div className="mt-3 text-sm text-slate-400 font-medium italic">{t('booking.completeStepToContinue', { step: 1 })}</div>
              )}
            </section>

            {/* ── STEP 3: Choose a Doctor ── */}
            <section className="bg-white rounded-xl shadow-sm border border-gray-100 p-4 space-y-3">
              <StepHeader num={3} title={t('booking.step3')} active={step >= 3} />

              {step >= 3 ? (
                <>
                  {loadingDoctors ? (
                    <div className="text-slate-400 text-sm font-medium py-4">{t('booking.loadingDoctors')}</div>
                  ) : filteredDoctors.length === 0 ? (
                    <div className="text-slate-400 text-sm font-medium py-4">
                      {t('booking.noDoctorsFound', { illness: illnessInput })}
                    </div>
                  ) : (
                    <div className="flex flex-col gap-3 mt-4">
                      {filteredDoctors.map((d) => (
                        <DoctorCard
                          key={d.doctor_id}
                          doctor={d}
                          selected={selectedDoctor?.doctor_id === d.doctor_id}
                          onSelect={() => {
                            setSelectedDoctor(d);
                            setStep(4);
                          }}
                        />
                      ))}
                    </div>
                  )}
                </>
              ) : (
                <div className="mt-3 text-sm text-slate-400 font-medium italic">{t('booking.completeStepToContinue', { step: 2 })}</div>
              )}
            </section>

            {/* ── STEP 4: Date & Time ── */}
            <section className="bg-white rounded-xl shadow-sm border border-gray-100 p-4 space-y-3">
              <StepHeader num={4} title={t('booking.step4')} active={step >= 4} />

              {step >= 4 ? (
                <>
                  {/* Date picker */}
                  <div className="mt-4 mb-5">
                    <div className="flex items-center gap-2 overflow-x-auto pb-1 scrollbar-hide">
                      {days.map((d, idx) => {
                        const isoDate = formatDate(d);
                        const { day, month, num } = formatDisplayDate(d);
                        const isSelected = selectedDate === isoDate;
                        return (
                          <button
                            key={idx}
                            onClick={() => setSelectedDate(isoDate)}
                            className={`flex flex-col items-center px-4 py-3 rounded-2xl min-w-[60px] transition-all duration-200 border-2 ${
                              isSelected
                                ? 'bg-blue-600 text-white border-blue-600 shadow-md shadow-blue-200'
                                : 'bg-white text-slate-600 border-gray-100 hover:border-blue-200'
                            }`}
                          >
                            <span className={`text-[9px] font-semibold uppercase tracking-wider mb-0.5 ${isSelected ? 'text-blue-100' : 'text-slate-400'}`}>
                              {month}
                            </span>
                            <span className="text-lg font-semibold leading-none">{num}</span>
                            <span className={`text-[9px] font-semibold uppercase tracking-wide mt-0.5 ${isSelected ? 'text-blue-100' : 'text-slate-400'}`}>
                              {day}
                            </span>
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  {/* Time slots — dynamic availability from DB */}
                  {loadingSlots ? (
                    <div className="text-slate-400 text-sm font-medium py-4">Loading slot availability...</div>
                  ) : (
                    <div className="grid grid-cols-3 sm:grid-cols-4 gap-2">
                      {BASE_TIME_SLOTS.map((slot) => {
                        const count = slotCounts[slot] || 0;
                        const isFull = count >= MAX_PER_SLOT;
                        const isSelected = selectedSlot === slot;
                        // Disable past slots for today
                        const today = new Date().toISOString().split('T')[0];
                        let isPast = false;
                        if (selectedDate === today) {
                          const now = new Date();
                          const [timePart, period] = slot.split(' ');
                          const [hh, mm] = timePart.split(':').map(Number);
                          let hours24 = period === 'PM' && hh !== 12 ? hh + 12 : period === 'AM' && hh === 12 ? 0 : hh;
                          isPast = now.getHours() > hours24 || (now.getHours() === hours24 && now.getMinutes() > mm);
                        }
                        const disabled = isFull || isPast;
                        return (
                          <button
                            key={slot}
                            onClick={() => !disabled && setSelectedSlot(slot)}
                            disabled={disabled}
                            className={`flex flex-col items-center p-3 rounded-xl border shadow-sm text-xs transition-all duration-200 ${
                              disabled
                                ? 'border-gray-100 bg-gray-50 text-gray-300 cursor-not-allowed opacity-60'
                                : isSelected
                                ? 'border-blue-500 bg-blue-50 text-blue-700'
                                : 'border-gray-200 bg-white hover:border-blue-200 text-slate-600'
                            }`}
                          >
                            <span className="font-semibold text-[11px]">{slot}</span>
                            <span className={`text-[9px] font-semibold mt-1 ${
                              isPast ? 'text-gray-300'
                                : isFull ? 'text-red-400'
                                : count > 0 ? 'text-amber-500'
                                : 'text-green-500'
                            }`}>
                              {isPast ? 'Passed' : isFull ? 'Full' : `${count}/${MAX_PER_SLOT}`}
                            </span>
                          </button>
                        );
                      })}
                    </div>
                  )}


                </>
              ) : (
                <div className="mt-3 text-sm text-slate-400 font-medium italic">{t('booking.completeStepToContinue', { step: 3 })}</div>
              )}
            </section>

            {/* Bottom Proceed to Pay Button */}
            <div className="mt-4 flex flex-col items-center">
              <button
                onClick={handleBook}
                disabled={!canBook || bookingLoading}
                className={`w-full max-w-md py-3.5 rounded-xl font-medium text-base transition-all duration-200 shadow-sm ${
                  canBook && !bookingLoading
                    ? 'bg-blue-600 text-white hover:bg-blue-700 shadow-blue-200 active:scale-95'
                    : 'bg-gray-200 text-gray-400 cursor-not-allowed'
                }`}
              >
                {bookingLoading ? 'Booking...' : 'Proceed To Pay'}
              </button>
            </div>

          </div>
        </div>

      </div>
    </div>
  );
}

// ── Helper: Step section header ──────────────────────────────────────────────

function StepHeader({ num, title, active }) {
  return (
    <div className="flex items-center gap-3">
      <div
        className={`w-7 h-7 rounded-full flex items-center justify-center text-xs font-semibold shrink-0 ${
          active ? 'bg-blue-600 text-white' : 'bg-gray-100 text-gray-400'
        }`}
      >
        {num}
      </div>
      <h2 className={`text-sm font-semibold ${active ? 'text-gray-900' : 'text-gray-400'}`}>{title}</h2>
    </div>
  );
}

// ── Helper: Next/Prev navigation ─────────────────────────────────────────────

function StepNav({ onNext, onPrev, showPrev }) {
  return (
    <div className={`flex mt-5 gap-3 ${showPrev ? 'justify-between' : 'justify-end'}`}>
      {showPrev && (
        <button
          onClick={onPrev}
          className="flex items-center gap-1.5 px-4 py-2.5 rounded-xl border border-gray-200 text-sm font-medium text-gray-600 hover:bg-gray-50 transition-all"
        >
          <ChevronLeft className="w-4 h-4" /> Back
        </button>
      )}
      <button
        onClick={onNext}
        className="flex items-center gap-1.5 px-6 py-2.5 rounded-xl bg-blue-600 text-white text-sm font-medium hover:bg-blue-700 shadow-sm transition-all active:scale-95"
      >
        Continue <ChevronRight className="w-4 h-4" />
      </button>
    </div>
  );
}
