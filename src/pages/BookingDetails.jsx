import React, { useState, useEffect } from 'react';
import { useLocation, useNavigate, useParams } from 'react-router-dom';
import { Search, Bell, Clock, Users, HelpCircle, ChevronRight, Stethoscope, Menu, ArrowLeft, Loader2 } from 'lucide-react';
import Sidebar from '../components/Sidebar';
import { supabase } from '../lib/supabaseClient';
import { getQueuePosition, subscribeToAppointments, AVG_CONSULTATION_MINS } from '../services/queueService';
import { useTranslation } from 'react-i18next';

export default function BookingDetails({ onNavigate }) {
  const { t } = useTranslation();
  const { id } = useParams();
  const navigate = useNavigate();
  const [isSidebarOpen, setIsSidebarOpen] = useState(false);

  const [loading, setLoading] = useState(true);
  const [bookingData, setBookingData] = useState(null);
  const [error, setError] = useState(null);
  const [queueInfo, setQueueInfo] = useState(null); // { patientsAhead, estimatedWaitMins, nowServing }

  useEffect(() => {
    if (!id) return;
    const fetchBookingDetails = async () => {
      setLoading(true);
      setError(null);
      try {
        const { data: appt, error: apptError } = await supabase
          .from("appointments")
          .select("*, profiles!appointments_patient_id_fkey(full_name)")
          .eq("appointment_id", id)
          .single();

        if (apptError) throw apptError;
        if (!appt) throw new Error("Booking not found");

        // Fetch hospital + doctor details (no tokens table needed — token lives on appointment row)
        const [hospitalRes, doctorRes] = await Promise.all([
          supabase.from("hospitals").select("name, image_url").eq("hospital_id", appt.hospital_id).single(),
          supabase.from("doctors").select("name, specialization").eq("doctor_id", appt.doctor_id).single(),
        ]);

        const mergedData = {
          ...appt,
          hospitals: hospitalRes.data || {},
          doctors: doctorRes.data || {},
        };

        console.log("Booking Details:", mergedData);
        setBookingData(mergedData);
      } catch (err) {
        console.error("Error fetching booking details:", err);
        setError(err.message || "Failed to load booking details");
      } finally {
        setLoading(false);
      }
    };
    fetchBookingDetails();
  }, [id]);

  // ── Live queue data ──
  useEffect(() => {
    if (!bookingData) return;
    const fetchQueue = async () => {
      const myTokenNum = bookingData.token_number;
      if (!myTokenNum || !bookingData.doctor_id || !bookingData.appointment_date) return;
      const info = await getQueuePosition(
        bookingData.doctor_id,
        bookingData.appointment_date,
        myTokenNum
      );
      setQueueInfo(info);
    };
    fetchQueue();

    // Realtime updates
    const channel = subscribeToAppointments(() => fetchQueue(), {
      doctor_id: bookingData.doctor_id,
      appointment_date: bookingData.appointment_date,
    });
    return () => supabase.removeChannel(channel);
  }, [bookingData]);

  // Intercept navigation for sidebar linkage
  const handleNavigate = (route) => {
    if (onNavigate) {
      onNavigate(route);
    } else {
      navigate('/' + route);
    }
  };

  if (!id) {
    return <div className="p-10 text-center text-red-500 font-semibold">No booking ID provided!</div>;
  }

  if (loading) {
    return (
      <div className="min-h-screen bg-[#F8FAFC] flex flex-col items-center justify-center gap-4">
        <Loader2 className="w-10 h-10 text-blue-600 animate-spin" />
        <span className="text-slate-500 font-medium text-lg">Loading booking info...</span>
      </div>
    );
  }

  if (error || !bookingData) {
    return (
      <div className="min-h-screen bg-[#F8FAFC] flex flex-col items-center justify-center">
        <h2 className="text-2xl font-semibold text-gray-700 mb-2">Booking Not Found</h2>
        <p className="text-slate-500 mb-6">{error}</p>
        <button
          onClick={() => navigate(-1)}
          className="px-6 py-3 bg-blue-600 text-white rounded-xl font-medium hover:bg-blue-700 transition"
        >
          Go Back
        </button>
      </div>
    );
  }

  const hospital = bookingData.hospitals || {};
  const doctor = bookingData.doctors || {};
  const appointmentDate = bookingData.appointment_date;
  const timeSlot = bookingData.time_slot || 'Time not specified';
  const status = (bookingData.status || 'active').toLowerCase();

  // Token data lives directly on the appointment row (set by atomic RPC)
  const hasToken = !!bookingData.token_number;

  const tokenDisplay = bookingData.token_label
    || (hasToken ? `T-${String(bookingData.token_number).padStart(2, '0')}` : 'No Token Assigned');

  // Format date accurately for "Sun, 24 Oct" format
  let formattedDate = appointmentDate;
  if (appointmentDate) {
    try {
      const [y, m, d] = appointmentDate.split('-').map(Number);
      const dateObj = new Date(y, m - 1, d);
      formattedDate = dateObj.toLocaleDateString('en-US', { weekday: 'short', day: 'numeric', month: 'short' });
    } catch (e) { }
  }

  const statusDisplay = status === 'active' || status === 'booked' ? 'Confirmed' :
    status === 'completed' ? 'Completed' :
      status === 'cancelled' ? 'Cancelled' : status.toUpperCase();

  const statusBg = status === 'active' || status === 'booked' ? 'bg-[#86EFAC] text-teal-900 border-[#86EFAC]' :
    status === 'completed' ? 'bg-slate-200 text-slate-700 border-slate-300' :
      status === 'cancelled' ? 'bg-red-200 text-red-900 border-red-300' : 'bg-gray-200 text-gray-800 border-gray-300';

  return (
    <>
      <Sidebar isOpen={isSidebarOpen} onClose={() => setIsSidebarOpen(false)} onNavigate={handleNavigate} />
      <div className="min-h-screen bg-[#F8FAFC] font-sans pb-16">

        {/* ── HEADER ── */}


        {/* ── TITLE BLOCK ── */}
        <div className="w-full px-4 sm:px-6 lg:px-8 mt-6 sm:mt-8 mb-5 sm:mb-6 flex flex-col gap-3">
          <div>
            <button
              onClick={() => navigate(-1)}
              className="flex items-center gap-2 px-3 py-2 rounded-xl bg-white border border-slate-200 shadow-sm text-slate-500 hover:text-blue-600 hover:border-blue-200 transition-all text-sm font-semibold w-fit"
            >
              <ArrowLeft className="w-4 h-4" />
              Back
            </button>
          </div>
          <div>
            <h1 className="text-[24px] sm:text-[28px] lg:text-[32px] font-semibold text-blue-600 tracking-tight leading-tight">{t('bookingDetails.title')}</h1>
            <p className="text-slate-600 font-medium text-sm sm:text-base">Review your clinical consultation details</p>
          </div>
        </div>

        {/* ── CONTENT GRID ── */}
        <div className="w-full px-4 sm:px-6 lg:px-8 flex flex-col lg:flex-row gap-6 lg:gap-8 items-start relative z-0">

          {/* LEFT SECTION (MAIN CARD) */}
          <div className="flex-1 bg-white rounded-[16px] border border-slate-200 shadow-sm p-4 sm:p-6 w-full">
            {/* Top Row */}
            <div className="flex items-start gap-4 sm:gap-6">
              <img src={hospital.image_url || 'https://images.unsplash.com/photo-1519494026892-80bbd2d6fd0d?w=400&h=240&fit=crop'} alt={hospital.name || 'Hospital'} className="w-[90px] h-[90px] rounded-2xl object-cover shrink-0" />
              <div className="pt-2">
                <h2 className="text-[20px] font-semibold text-blue-600 leading-tight mb-1">{hospital.name || 'Hospital N/A'}</h2>
                <p className="text-slate-500 font-medium mb-3">{doctor.specialization || 'General'}</p>
                <div className="flex items-center gap-2 text-slate-600 font-medium text-[14px]">
                  <Stethoscope className="w-4 h-4 text-slate-500" strokeWidth={2.5} />
                  Dr. {doctor.name || 'N/A'}
                </div>
              </div>
            </div>

            <hr className="my-6 border-slate-200 border-dashed" />

            {/* Booking Info Row */}
            <div className="grid grid-cols-1 sm:grid-cols-4 gap-4 mb-8">
              <div>
                <p className="text-[11px] font-semibold text-gray-800 uppercase tracking-wider mb-2">PATIENT</p>
                <p className="text-[15px] font-semibold text-gray-900 truncate">{bookingData.profiles?.full_name || 'Patient'}</p>
              </div>
              <div>
                <p className="text-[11px] font-semibold text-gray-800 uppercase tracking-wider mb-2">DATE</p>
                <p className="text-[15px] font-semibold text-gray-900">{formattedDate}</p>
              </div>
              <div>
                <p className="text-[11px] font-semibold text-gray-800 uppercase tracking-wider mb-2">TIME</p>
                <p className="text-[15px] font-semibold text-gray-900">{timeSlot}</p>
              </div>
              <div className="flex items-start flex-col">
                <p className="text-[11px] font-semibold text-gray-800 uppercase tracking-wider mb-2">STATUS</p>
                <span className={`inline-block border font-semibold px-3 py-1 rounded-full text-[12px] ${statusBg}`}>
                  {statusDisplay}
                </span>
              </div>
            </div>

            {/* Added details to fill the left section if needed, or just let it breathe */}
            <div className="bg-[#F8FAFC] rounded-xl p-5 border border-slate-100 flex flex-col gap-3">
              <p className="text-sm text-slate-600">
                <strong className="text-slate-800">Note:</strong> Please arrive at the hospital 15 minutes before your scheduled time to complete any necessary paperwork.
              </p>
              <p className="text-sm text-slate-600">
                Bring any previous medical records, prescriptions, or test reports that might be relevant to your consultation.
              </p>
            </div>
          </div>

          {/* RIGHT SECTION (VISIT SUMMARY) */}
          <div className="w-full lg:w-[400px] flex flex-col gap-5 lg:gap-6 shrink-0">
            <div className="bg-white rounded-[24px] p-5 sm:p-6 border border-slate-200 shadow-sm relative overflow-hidden flex flex-col">
              <h3 className="text-lg font-semibold text-gray-900 mb-5">Visit Summary</h3>

              <div className="flex flex-col gap-4 flex-1">
                <div className="flex justify-between items-center pb-4 border-b border-slate-100">
                  <span className="text-sm font-medium text-slate-500">Patient</span>
                  <span className="text-sm font-semibold text-gray-900 text-right">{bookingData.profiles?.full_name || 'Patient'}</span>
                </div>
                <div className="flex justify-between items-center pb-4 border-b border-slate-100">
                  <span className="text-sm font-medium text-slate-500">Status</span>
                  <span className={`inline-block font-semibold px-2.5 py-1 rounded-md text-[12px] ${statusBg}`}>
                    {statusDisplay}
                  </span>
                </div>

                <div className="flex justify-between items-center pb-4 border-b border-slate-100">
                  <span className="text-sm font-medium text-slate-500">Doctor</span>
                  <span className="text-sm font-semibold text-gray-900 text-right">Dr. {doctor.name || 'N/A'}</span>
                </div>

                <div className="flex justify-between items-center pb-4 border-b border-slate-100">
                  <span className="text-sm font-medium text-slate-500">Hospital</span>
                  <span className="text-sm font-semibold text-gray-900 text-right">{hospital.name || 'N/A'}</span>
                </div>

                <div className="flex justify-between items-center pb-4 border-b border-slate-100">
                  <span className="text-sm font-medium text-slate-500">Date & Time</span>
                  <div className="text-right">
                    <p className="text-sm font-semibold text-gray-900">{formattedDate}</p>
                    <p className="text-xs text-slate-500 mt-0.5">{timeSlot}</p>
                  </div>
                </div>

                <div className="flex justify-between items-center pb-4 border-b border-slate-100">
                  <span className="text-sm font-medium text-slate-500">Consultation Type</span>
                  <span className="text-sm font-semibold text-gray-900 text-right">In-Person</span>
                </div>
              </div>

              {/* Info alerts */}
              <div className="mt-5 flex flex-col gap-2.5 mb-6">
                <div className="bg-blue-50/50 text-blue-700 text-xs px-3.5 py-3 rounded-xl font-medium flex items-center gap-2.5 border border-blue-100/50">
                  <div className="w-1.5 h-1.5 rounded-full bg-blue-500 shrink-0 shadow-[0_0_8px_rgba(59,130,246,0.6)]"></div>
                  Arrive 10 mins early
                </div>
                <div className="bg-blue-50/50 text-blue-700 text-xs px-3.5 py-3 rounded-xl font-medium flex items-center gap-2.5 border border-blue-100/50">
                  <div className="w-1.5 h-1.5 rounded-full bg-blue-500 shrink-0 shadow-[0_0_8px_rgba(59,130,246,0.6)]"></div>
                  Carry previous reports
                </div>
              </div>

              {/* Actions */}
              <div className="mt-auto flex flex-col gap-3">
                <button
                  onClick={() => navigate('/book', { state: { hospitalId: bookingData.hospital_id, doctorId: bookingData.doctor_id } })}
                  className="w-full bg-blue-600 text-white hover:bg-blue-700 font-semibold py-3.5 rounded-xl transition-all shadow-sm shadow-blue-200 text-sm"
                >
                  Rebook
                </button>
              </div>

            </div>

            {/* Support Box */}
            <div className="bg-[#F1F5F9] rounded-[24px] p-6 border border-slate-200">
              <p className="text-[11px] font-semibold text-gray-600 uppercase tracking-wide mb-3 text-center">NEED ASSISTANCE?</p>
              <button className="w-full bg-white text-gray-800 font-medium py-3.5 px-5 rounded-xl flex items-center justify-between shadow-sm transition-all hover:shadow hover:border-gray-300 border border-transparent">
                <div className="flex items-center gap-3">
                  <div className="w-6 h-6 bg-teal-100 text-teal-600 rounded flex items-center justify-center">
                    <HelpCircle className="w-4 h-4" strokeWidth={2.5} />
                  </div>
                  <span className="text-[14px]">Support & FAQ</span>
                </div>
                <ChevronRight className="w-4 h-4 text-slate-400" strokeWidth={3} />
              </button>
            </div>
          </div>

        </div>
      </div>
    </>
  );
}
