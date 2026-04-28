import { useState, useEffect } from 'react';
import { ArrowLeft, Calendar, MapPin, CreditCard, User, Stethoscope } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { supabase } from '../lib/supabaseClient';
import { useAuth } from '../context/AuthContext';
import { useTranslation } from 'react-i18next';
import { subscribeToAppointments } from '../services/queueService';

// ─── Constants ────────────────────────────────────────────────────────────────

const HOSPITAL_FALLBACK =
  'https://images.unsplash.com/photo-1519494026892-80bbd2d6fd0d?w=400&h=240&fit=crop&auto=format';

// ─── Helpers ──────────────────────────────────────────────────────────────────

function formatBookingDate(dateStr) {
  if (!dateStr) return '—';
  // Parse as local date to avoid UTC shift
  const [year, month, day] = dateStr.split('-').map(Number);
  const d = new Date(year, month - 1, day);
  return d.toLocaleDateString('en-US', {
    month: 'long',
    day: 'numeric',
    year: 'numeric',
  });
}

// ─── Sub-components ───────────────────────────────────────────────────────────

function StatusBadge({ status }) {
  const s = (status || '').toLowerCase();
  if (s === 'booked' || s === 'active') {
    return (
      <span className="inline-flex items-center bg-green-100 text-green-600 text-xs font-medium px-2 py-1 rounded-full">
        CONFIRMED
      </span>
    );
  }
  if (s === 'completed') {
    return (
      <span className="inline-flex items-center bg-gray-100 text-gray-600 text-xs font-medium px-2 py-1 rounded-full">
        VISITED
      </span>
    );
  }
  if (s === 'cancelled') {
    return (
      <span className="inline-flex items-center bg-red-100 text-red-600 text-xs font-medium px-2 py-1 rounded-full">
        CANCELLED
      </span>
    );
  }
  return (
    <span className="inline-flex items-center bg-gray-100 text-gray-500 text-xs font-medium px-2 py-1 rounded-full">
      {status?.toUpperCase() || '—'}
    </span>
  );
}

function TokenBadge({ tokenText }) {
  if (!tokenText || tokenText === 'TOKEN Pending') {
    return (
      <span className="inline-flex items-center bg-orange-100 text-orange-600 text-xs font-medium px-2 py-1 rounded-full">
        TOKEN Pending
      </span>
    );
  }
  return (
    <span className="inline-flex items-center bg-orange-100 text-orange-600 text-xs font-medium px-2 py-1 rounded-full">
      TOKEN {tokenText}
    </span>
  );
}

function BookingCard({ appt, t }) {
  const navigate = useNavigate();
  const imageUrl = appt.image || HOSPITAL_FALLBACK;
  const time = appt.time || 'Time not available';

  return (
    <div className="bg-white rounded-2xl border border-gray-100 shadow-sm overflow-hidden flex flex-col sm:flex-row">
      {/* Hospital Image */}
      <div className="w-full sm:w-[180px] md:w-[220px] h-[160px] sm:h-auto shrink-0 relative">
        <img
          src={imageUrl}
          alt={appt.hospital || 'Hospital'}
          className="w-full h-full object-cover"
          onError={(e) => { e.target.src = HOSPITAL_FALLBACK; }}
        />
      </div>

      {/* Card Content */}
      <div className="flex-1 p-4 sm:p-5 flex flex-col justify-between space-y-3 sm:space-y-4">
        {/* Top: badges + action */}
        <div className="flex items-center justify-between gap-3">
          <div className="flex items-center gap-2 flex-wrap">
            <StatusBadge status={appt.status} />
            <TokenBadge tokenText={appt.token} />
          </div>
          <button
            id={`view-booking-${appt.id}`}
            onClick={() => navigate(`/booking-details/${appt.id}`)}
            className="text-xs sm:text-sm font-medium text-blue-600 px-2.5 sm:px-3 py-1 border border-blue-200 rounded-md hover:bg-blue-50 whitespace-nowrap shrink-0"
          >
            {t('myBookings.viewDetails')}
          </button>
        </div>

        {/* Hospital name & specialization */}
        <div className="space-y-0.5">
          <h3 className="text-[15px] sm:text-[18px] font-semibold text-blue-600">
            {appt.hospital || 'Hospital N/A'}
          </h3>
          <p className="text-sm text-gray-600 font-normal">
            {appt.specialization || 'Multispecialty'}
          </p>
        </div>

        {/* Details row */}
        <div className="space-y-1">
          <div className="flex items-center gap-2 text-sm text-gray-600 font-normal">
            <User className="w-4 h-4 text-gray-400 shrink-0" />
            <span className="truncate">Patient: {appt.patientName || 'N/A'}</span>
          </div>
          <div className="flex items-center gap-2 text-sm text-gray-600 font-normal">
            <Stethoscope className="w-4 h-4 text-gray-400 shrink-0" />
            <span className="truncate">Dr. {appt.doctor || 'N/A'}</span>
          </div>
          <div className="flex items-center gap-2 text-sm text-gray-600 font-normal">
            <Calendar className="w-4 h-4 text-gray-400 shrink-0" />
            <span className="truncate">{formatBookingDate(appt.date)} · {time}</span>
          </div>
          <div className="flex items-center gap-2 text-sm text-gray-600 font-normal">
            <MapPin className="w-4 h-4 text-gray-400 shrink-0" />
            <span>Consultation Room</span>
          </div>
        </div>

        {/* Payment row */}
        <div className="flex justify-between items-center border-t border-gray-100 pt-3 sm:pt-4">
          <div className="flex items-center gap-1.5 text-xs text-gray-500 font-medium">
            <CreditCard className="w-4 h-4 text-gray-500" />
            <span>PAID VIA UPI</span>
          </div>
          <div className="text-right flex flex-col items-end">
            <p className="text-xs uppercase text-gray-400 font-medium tracking-wide">TOTAL AMOUNT</p>
            <p className="text-base sm:text-lg font-semibold text-gray-900">₹15</p>
          </div>
        </div>
      </div>
    </div>
  );
}

function EmptyState({ message }) {
  return (
    <div className="py-10 text-center">
      <div className="w-16 h-16 mx-auto bg-slate-100 rounded-full flex items-center justify-center mb-4">
        <Calendar className="w-7 h-7 text-slate-300" />
      </div>
      <p className="text-gray-400 font-medium text-sm">{message}</p>
    </div>
  );
}

// ─── Main Page ────────────────────────────────────────────────────────────────

export default function MyBookings({ onBack }) {
  const { t } = useTranslation();
  const [mappedBookings, setMappedBookings] = useState([]);
  const [upcoming, setUpcoming] = useState([]);
  const [past, setPast] = useState([]);
  const [loading, setLoading] = useState(true);
  const [fetchError, setFetchError] = useState(null);
  const [debugInfo, setDebugInfo] = useState('');
  const { user } = useAuth();

  useEffect(() => {
    const fetchBookings = async () => {
      setLoading(true);
      setFetchError(null);

      try {
        const { data: appointments, error: apptError } = await supabase
          .from('appointments')
          .select(`
            appointment_id, 
            appointment_date, 
            time_slot, 
            status, 
            profile_id, 
            hospital_id, 
            doctor_id, 
            token_number, 
            token_label,
            created_at,
            profiles!appointments_patient_id_fkey(full_name)
          `)
          .eq('user_id', user?.id)
          .order('created_at', { ascending: false });

        console.log('APPOINTMENTS RAW:', appointments);

        if (apptError) {
          console.error('Supabase appointments error:', apptError);
          setFetchError(`DB Error: ${apptError.message}`);
          setLoading(false);
          return;
        }

        if (!appointments || appointments.length === 0) {
          setDebugInfo('No appointments found in database.');
          setLoading(false);
          return;
        }

        // Fetch hospitals separately
        const hospitalIds = [...new Set(appointments.map(a => a.hospital_id).filter(Boolean))];
        const { data: hospitals } = await supabase
          .from('hospitals')
          .select('hospital_id, name, image_url')
          .in('hospital_id', hospitalIds);

        // Fetch doctors separately
        const doctorIds = [...new Set(appointments.map(a => a.doctor_id).filter(Boolean))];
        const { data: doctors } = await supabase
          .from('doctors')
          .select('doctor_id, name, specialization')
          .in('doctor_id', doctorIds);

        // Build lookup maps
        const hospitalMap = {};
        (hospitals || []).forEach(h => { hospitalMap[h.hospital_id] = h; });

        const doctorMap = {};
        (doctors || []).forEach(d => { doctorMap[d.doctor_id] = d; });

        // Map appointments to display format
        const today = new Date();
        today.setHours(0, 0, 0, 0);

        const mapped = appointments.map(a => {
          const hospital = hospitalMap[a.hospital_id];
          const doctor = doctorMap[a.doctor_id];
          // Use token_label from appointments directly (set by RPC)
          const tokenDisplay = a.token_label || (a.token_number ? `T-${String(a.token_number).padStart(2, '0')}` : null);

          return {
            raw: a,
            id: a.appointment_id,
            hospital: hospital?.name || 'Unknown Hospital',
            image: hospital?.image_url || null,
            doctor: doctor?.name || 'Unknown Doctor',
            specialization: doctor?.specialization || 'Specialist',
            patientName: a.profiles?.full_name || 'Patient',
            date: a.appointment_date,
            time: a.time_slot,
            status: a.status,
            token: tokenDisplay || 'TOKEN Pending',
          };
        });

        // Store all mapped bookings and let the interval hook handle sorting
        setMappedBookings(mapped);

      } catch (err) {
        console.error('Unexpected error:', err);
        setFetchError(`Unexpected error: ${err.message}`);
      } finally {
        setLoading(false);
      }
    };

    if (user?.id) {
      fetchBookings();

      // Realtime: re-fetch when any appointment changes
      const channel = subscribeToAppointments(() => {
        console.log('[MyBookings] Realtime update — refetching');
        fetchBookings();
      });

      return () => supabase.removeChannel(channel);
    }
  }, [user]);

  // ── FILTERING & REAL-TIME CLOCK ──
  useEffect(() => {
    if (!mappedBookings.length) {
      setUpcoming([]);
      setPast([]);
      return;
    }

    const updateLists = () => {
      const now = new Date();

      const parseDateTime = (dateStr, timeStr) => {
        if (!timeStr) {
          const [y, m, d] = dateStr.split('-').map(Number);
          return new Date(y, m - 1, d, 23, 59, 59); // Fallback to end of day
        }
        const [time, period] = timeStr.split(' ');
        if (!time || !period) {
          const [y, m, d] = dateStr.split('-').map(Number);
          return new Date(y, m - 1, d, 23, 59, 59);
        }
        let [hh, mm] = time.split(':').map(Number);
        if (period === 'PM' && hh !== 12) hh += 12;
        if (period === 'AM' && hh === 12) hh = 0;

        const [y, m, d] = dateStr.split('-').map(Number);
        return new Date(y, m - 1, d, hh, mm, 0);
      };

      const upcomingList = [];
      const pastList = [];

      mappedBookings.forEach(a => {
        const appointmentDateTime = parseDateTime(a.date, a.time);

        // Exact time-based logic requested
        if (appointmentDateTime > now && (a.status || '').toLowerCase() !== 'completed' && (a.status || '').toLowerCase() !== 'cancelled') {
          upcomingList.push({ ...a, _dt: appointmentDateTime });
        } else {
          pastList.push({ ...a, _dt: appointmentDateTime });
        }
      });

      // Sort: Upcoming (Ascending - soonest first), Past (Descending - latest first)
      upcomingList.sort((a, b) => a._dt - b._dt);
      pastList.sort((a, b) => b._dt - a._dt);

      setUpcoming(upcomingList);
      setPast(pastList);
      setDebugInfo(`Loaded ${mappedBookings.length} appointment(s) — ${upcomingList.length} upcoming, ${pastList.length} past.`);
    };

    updateLists();
    const interval = setInterval(updateLists, 60000); // Re-evaluate exactly every 60s
    return () => clearInterval(interval);
  }, [mappedBookings]);

  const totalCount = upcoming.length + past.length;

  return (
    <div className="min-h-screen bg-[#f8fafc] pb-16">
      <div className="w-full px-4 sm:px-6 py-6 sm:py-10">

        {/* Header */}
        <div className="flex items-center gap-3 sm:gap-4 mb-7 sm:mb-10">
          <button
            id="my-bookings-back-btn"
            onClick={onBack}
            className="p-2 rounded-xl bg-white border border-gray-100 shadow-sm text-slate-500 hover:text-blue-600 hover:border-blue-200 transition-all shrink-0"
          >
            <ArrowLeft className="w-5 h-5" />
          </button>
          <div>
            <h1 className="text-xl sm:text-2xl font-semibold text-gray-900">{t("myBookings.title")}</h1>
            <p className="text-sm text-gray-500 font-normal">Your appointment history</p>
          </div>
        </div>

        {/* Error state */}
        {fetchError && (
          <div className="mb-6 px-5 py-4 bg-red-50 border border-red-200 text-red-700 rounded-2xl text-sm font-semibold">
            {fetchError}
          </div>
        )}

        {/* Loading state */}
        {loading ? (
          <div className="flex flex-col gap-4">
            {[1, 2, 3].map((i) => (
              <div key={i} className="h-44 bg-white rounded-2xl border border-gray-100 animate-pulse" />
            ))}
          </div>
        ) : (
          <div className="space-y-6">
            {/* ── Upcoming Visit ── */}
            <section className="space-y-4">
              <h2 className="text-[22px] md:text-[24px] font-semibold text-gray-900">
                Upcoming Visit
                {upcoming.length > 0 && (
                  <span className="ml-2 bg-green-100 text-green-600 text-xs font-medium px-2 py-1 rounded-full">
                    {upcoming.length}
                  </span>
                )}
              </h2>
              {upcoming.length === 0 ? (
                <EmptyState message="No upcoming appointments" />
              ) : (
                <div className="flex flex-col gap-4">
                  {upcoming.map((appt) => (
                    <BookingCard key={appt.id} appt={appt} t={t} />
                  ))}
                </div>
              )}
            </section>

            {/* ── Past Visits ── */}
            <section className="space-y-4">
              <h2 className="text-[22px] md:text-[24px] font-semibold text-gray-900">
                Past Visits
                {past.length > 0 && (
                  <span className="ml-2 bg-gray-100 text-gray-600 text-xs font-medium px-2 py-1 rounded-full">
                    {past.length}
                  </span>
                )}
              </h2>
              {past.length === 0 ? (
                <EmptyState message="No past visits" />
              ) : (
                <div className="flex flex-col gap-4">
                  {past.map((appt) => (
                    <BookingCard key={appt.id} appt={appt} t={t} />
                  ))}
                </div>
              )}
            </section>

            {/* Footer */}
            {totalCount > 0 && (
              <p className="text-center text-sm text-gray-400 font-medium">
                Showing {totalCount} booking{totalCount !== 1 ? 's' : ''} total
              </p>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
