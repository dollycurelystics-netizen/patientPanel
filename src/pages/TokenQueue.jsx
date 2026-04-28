import { useState, useEffect, useCallback } from 'react';
import {
  Building2, Stethoscope, Clock, MapPin, Phone,
  Bell, ChevronRight, Loader2, RefreshCw, AlertCircle,
} from 'lucide-react';
import {
  getQueuePosition,
  subscribeToAppointments,
  AVG_CONSULTATION_MINS,
} from '../services/queueService';
import { supabase } from '../lib/supabaseClient';
import { useAuth } from '../context/AuthContext';
import { useTranslation } from 'react-i18next';
// ─── Constants ────────────────────────────────────────────────────────────────
const POLL_INTERVAL_MS = 30_000; // refresh every 30 s
const MINS_PER_PATIENT = 3;      // average 3 min per patient

// 3 possible slot states
const SLOT_STATE = {
  BEFORE:  'BEFORE',   // current_time < appointment_datetime
  ACTIVE:  'ACTIVE',   // appointment_datetime <= current_time <= +10 min
  EXPIRED: 'EXPIRED',  // current_time > appointment_datetime + 10 min
};

/**
 * Parse "appointment_date" (YYYY-MM-DD) + "time_slot" (e.g. "10:30 AM - 11:00 AM")
 * into a single JS Date object using the START time of the slot.
 */
function parseAppointmentDatetime(dateStr, timeSlot) {
  if (!dateStr || !timeSlot) return null;
  try {
    const startPart = timeSlot.split('-')[0].trim();
    const [time, period] = startPart.split(' ');
    if (!time || !period) return null;
    let [hh, mm] = time.split(':').map(Number);
    if (period === 'PM' && hh !== 12) hh += 12;
    if (period === 'AM' && hh === 12) hh = 0;
    const [y, mo, day] = dateStr.split('-').map(Number);
    return new Date(y, mo - 1, day, hh, mm, 0);
  } catch {
    return null;
  }
}

function getSlotState(appointmentDt) {
  if (!appointmentDt) return SLOT_STATE.EXPIRED;
  const now = Date.now();
  const apptMs = appointmentDt.getTime();
  const ACTIVE_WINDOW_MS = 10 * 60 * 1000; // 10 minutes
  if (now < apptMs) return SLOT_STATE.BEFORE;
  if (now <= apptMs + ACTIVE_WINDOW_MS) return SLOT_STATE.ACTIVE;
  return SLOT_STATE.EXPIRED;
}

// ─── Helpers ──────────────────────────────────────────────────────────────────
function cls(...a) { return a.filter(Boolean).join(' '); }

function formatTime(isoDate) {
  if (!isoDate) return '—';
  const d = new Date(isoDate);
  return d.toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit', hour12: true });
}

function formatDate(iso) {
  if (!iso) return '—';
  return new Date(iso).toLocaleDateString('en-IN', {
    day: 'numeric', month: 'short', year: 'numeric',
  });
}

// ─── Countdown timer hook ─────────────────────────────────────────────────────
function useCountdown(initialSeconds, paused = false) {
  const [secs, setSecs] = useState(initialSeconds);
  useEffect(() => {
    if (paused || secs <= 0) return;
    const t = setInterval(() => setSecs((s) => s - 1), 1000);
    return () => clearInterval(t);
  }, [secs, paused]);

  const mm = String(Math.floor(secs / 60)).padStart(2, '0');
  const ss = String(secs % 60).padStart(2, '0');
  return `${mm}:${ss}`;
}

// ─── Sub-components ───────────────────────────────────────────────────────────

function Card({ children, className = '' }) {
  return (
    <div className={cls('bg-white rounded-2xl border border-[#E2E8F0] shadow-sm', className)}>
      {children}
    </div>
  );
}

/** Hospital info horizontal card */
function HospitalInfoCard({ hospitalName, doctorName, checkInTime, t }) {
  return (
    <Card className="px-4 sm:px-5 py-4 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 sm:gap-4">
      <div className="flex items-center gap-3 sm:gap-4">
        <div className="w-10 h-10 sm:w-11 sm:h-11 rounded-xl bg-blue-600 flex items-center justify-center shrink-0">
          <Building2 className="w-5 h-5 text-white" />
        </div>
        <div className="space-y-1 sm:space-y-2">
          <p className="text-base sm:text-lg font-semibold text-gray-900 leading-tight">{hospitalName}</p>
          <div className="flex items-center gap-1.5">
            <Stethoscope className="w-3.5 h-3.5 text-gray-400" />
            <p className="text-sm text-gray-500 font-medium">{doctorName}</p>
          </div>
        </div>
      </div>
      <div className="text-left sm:text-right space-y-1 sm:space-y-2 pl-[52px] sm:pl-0">
        <p className="text-xs uppercase tracking-wider text-gray-400 font-medium">CHECK-IN TIME</p>
        <p className="text-xl sm:text-2xl font-semibold text-gray-900">{checkInTime}</p>
      </div>
    </Card>
  );
}

/** Main gradient token card */
function ActiveTokenCard({ tokenDisplay, estimatedWaitMins, t }) {
  return (
    <div className="relative rounded-2xl overflow-hidden" style={{
      background: 'linear-gradient(135deg, #2563EB 0%, #1D4ED8 60%, #1E40AF 100%)',
    }}>
      {/* Decorative circles */}
      <div className="absolute -top-12 -right-12 w-48 h-48 rounded-full bg-white/5" />
      <div className="absolute -bottom-10 -left-10 w-40 h-40 rounded-full bg-white/5" />

      <div className="relative px-8 py-10 flex flex-col items-center text-center space-y-4">
        <div className="space-y-2">
          <p className="text-xs uppercase tracking-wider text-white font-medium">
            {t('queue.activeAppointment') || 'ACTIVE APPOINTMENT'}
          </p>
          <p className="text-xs text-white font-medium">{t('queue.yourToken') || 'Your Token'}</p>
        </div>
        <p className="text-[64px] md:text-[72px] font-semibold text-white tracking-tight text-center">
          {tokenDisplay}
        </p>
        <div className="flex items-center gap-2 bg-white/15 border border-white/20 backdrop-blur-sm rounded-full px-5 py-2">
          <span className="w-2 h-2 rounded-full bg-white animate-pulse" />
          <span className="text-xs text-white font-medium">
            {t('dashboard.estimatedWait').replace('{{time}}', estimatedWaitMins)}
          </span>
        </div>
      </div>
    </div>
  );
}

/** Queue status dual cards */
function QueueStatusCards({ nowServing, patientsAhead, t }) {
  return (
    <div className="grid grid-cols-2 gap-4">
      <Card className="flex flex-col items-center justify-center py-6 px-4 bg-blue-50/60 border-blue-100 space-y-2">
        <p className="text-xs uppercase tracking-wider text-gray-400 font-medium">
          {t('queue.nowServing')}
        </p>
        <p className="text-2xl font-semibold text-gray-900">{nowServing}</p>
      </Card>
      <Card className="flex flex-col items-center justify-center py-6 px-4 bg-slate-50/80 border-[#E2E8F0] space-y-2">
        <p className="text-xs uppercase tracking-wider text-gray-400 font-medium">
          {t('queue.patientsAhead')}
        </p>
        <p className="text-2xl font-semibold text-gray-900">{patientsAhead}</p>
      </Card>
    </div>
  );
}

/** Queue progress bar */
function QueueProgressCard({ currentToken, myToken, totalInQueue, patientsAhead, t }) {
  const myPos = totalInQueue - patientsAhead;
  const pct = totalInQueue > 0 ? Math.round((myPos / totalInQueue) * 100) : 0;
  const nextNum = parseInt(currentToken?.split('-')[1] || 0) + 1;
  const nextToken = currentToken
    ? `${currentToken.split('-')[0]}-${String(nextNum).padStart(2, '0')}`
    : '—';

  return (
    <Card className="px-5 py-4 space-y-4">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2.5">
          <p className="text-sm font-semibold text-gray-900">{t('queue.queueProgress')}</p>
          <span className="bg-blue-100 text-blue-700 text-xs font-medium px-2.5 py-0.5 rounded-full">
            {pct}% Complete
          </span>
        </div>
        <p className="text-xs text-gray-500 font-medium">{t('queue.nextUp')} {nextToken}</p>
      </div>

      {/* Progress track */}
      <div className="relative h-2.5 bg-slate-100 rounded-full overflow-hidden">
        <div
          className="absolute left-0 top-0 h-full rounded-full transition-all duration-700"
          style={{
            width: `${pct}%`,
            background: 'linear-gradient(90deg, #3B82F6, #2563EB)',
          }}
        />
      </div>

      <div className="flex items-center justify-between">
        <p className="text-xs uppercase tracking-wider text-gray-400 font-medium">
          {currentToken} <span className="text-gray-400">(Current)</span>
        </p>
        <p className="text-xs uppercase tracking-wider text-gray-400 font-medium">
          {myToken} <span className="text-gray-400">(You)</span>
        </p>
      </div>
    </Card>
  );
}

/** Arrival reminder card with countdown */
function ArrivalReminderCard({ checkInTime, t, isBefore = false }) {
  // Calculate seconds until check-in from now
  const initSecs = (() => {
    if (!checkInTime) return 10 * 60; // 10 mins default
    const now = new Date();
    const [time, period] = checkInTime.split(' ');
    const [hh, mm] = time.split(':').map(Number);
    const hours = period === 'PM' && hh !== 12 ? hh + 12 : (period === 'AM' && hh === 12 ? 0 : hh);
    const target = new Date();
    target.setHours(hours, mm, 0, 0);
    const diff = Math.max(0, Math.floor((target - now) / 1000));
    return diff > 0 ? diff : 10 * 60;
  })();

  const display = useCountdown(initSecs, isBefore);

  return (
    <div className="rounded-2xl border border-orange-200 bg-orange-50 p-4 shadow-sm space-y-4">
      <div className="flex items-start gap-2.5">
        <div className="w-8 h-8 rounded-xl bg-orange-100 flex items-center justify-center shrink-0">
          <Bell className="w-4 h-4 text-orange-500" />
        </div>
        <div className="space-y-2">
          <p className="text-sm font-semibold text-gray-900">{t('queue.arrivalReminder')}</p>
          <p className="text-xs text-gray-600 mt-1 leading-relaxed">
            {t('queue.arrivalReminderText')}
          </p>
        </div>
      </div>
      <div className="bg-orange-100 border border-orange-200 rounded-xl py-2.5 text-center">
        {isBefore ? (
          <p className="text-sm font-bold text-orange-600 uppercase tracking-widest px-2">NOT STARTED YET</p>
        ) : (
          <p className="text-xl font-semibold text-gray-900 tracking-widest">{display}</p>
        )}
      </div>
    </div>
  );
}

/** Map Direction action card */
function MapDirectionCard({ hospitalName, hospitalCity, t }) {
  const handleClick = () => {
    const query = encodeURIComponent(`${hospitalName}, ${hospitalCity}`);
    window.open(`https://www.google.com/maps/search/${query}`, '_blank');
  };

  return (
    <Card className="hover:border-blue-200 transition-colors cursor-pointer group" onClick={handleClick}>
      <div className="px-4 py-3.5 flex items-center justify-between">
        <div className="flex items-center gap-3">
          <div className="w-8 h-8 rounded-full bg-gray-50 flex items-center justify-center group-hover:bg-blue-50 transition-colors">
            <MapPin className="w-4 h-4 text-gray-500 group-hover:text-blue-600" />
          </div>
          <span className="text-sm font-medium text-gray-700 group-hover:text-gray-900">{t('queue.mapDirection')}</span>
        </div>
        <ChevronRight className="w-4 h-4 text-gray-400 group-hover:text-blue-500 transition-transform group-hover:translate-x-1" />
      </div>
    </Card>
  );
}

/** Call Hospital action card */
function CallHospitalCard({ phone, t }) {
  const handleClick = () => {
    alert('not yet');
  };

  return (
    <Card className="hover:border-blue-200 transition-colors cursor-pointer group" onClick={handleClick}>
      <div className="px-4 py-3.5 flex items-center justify-between">
        <div className="flex items-center gap-3">
          <div className="w-8 h-8 rounded-full bg-gray-50 flex items-center justify-center group-hover:bg-blue-50 transition-colors">
            <Phone className="w-4 h-4 text-gray-500 group-hover:text-blue-600" />
          </div>
          <span className="text-sm font-medium text-gray-700 group-hover:text-gray-900">{t('queue.callHospital')}</span>
        </div>
        <ChevronRight className="w-4 h-4 text-gray-400 group-hover:text-blue-500 transition-transform group-hover:translate-x-1" />
      </div>
    </Card>
  );
}

// ─── Loading Skeleton ─────────────────────────────────────────────────────────
function Skeleton({ className = '' }) {
  return <div className={cls('animate-pulse rounded-xl bg-slate-100', className)} />;
}

function TokenQueueSkeleton() {
  return (
    <div className="space-y-4">
      <Skeleton className="h-[76px] w-full" />
      <Skeleton className="h-[240px] w-full" />
      <div className="grid grid-cols-2 gap-4">
        <Skeleton className="h-[96px]" />
        <Skeleton className="h-[96px]" />
      </div>
      <Skeleton className="h-[90px] w-full" />
    </div>
  );
}

// ─── UI: Before Slot State ────────────────────────────────────────────────────
function BeforeSlotState({ tokenDisplay, hospitalName, timeSlot, t }) {
  return (
    <div className="flex flex-col gap-4">
      <Card className="px-5 py-4 flex items-center gap-4">
        <div className="w-10 h-10 rounded-xl bg-blue-600 flex items-center justify-center shrink-0">
          <Building2 className="w-5 h-5 text-white" />
        </div>
        <div>
          <p className="text-base font-semibold text-gray-900">{hospitalName}</p>
          <p className="text-sm text-gray-500 font-medium">Scheduled: {timeSlot}</p>
        </div>
      </Card>

      <div className="relative rounded-2xl overflow-hidden" style={{
        background: 'linear-gradient(135deg, #64748B 0%, #475569 100%)',
      }}>
        <div className="absolute -top-12 -right-12 w-48 h-48 rounded-full bg-white/5" />
        <div className="relative px-8 py-10 flex flex-col items-center text-center space-y-4">
          <p className="text-xs uppercase tracking-wider text-white/70 font-medium">Your Token</p>
          <p className="text-[64px] font-semibold text-white tracking-tight">{tokenDisplay}</p>
          <div className="flex items-center gap-2 bg-white/15 border border-white/20 rounded-full px-5 py-2">
            <Clock className="w-3.5 h-3.5 text-white" />
            <span className="text-xs text-white font-medium">
              Queue not started yet. It will begin at your scheduled time.
            </span>
          </div>
        </div>
      </div>
    </div>
  );
}

// ─── Empty State ──────────────────────────────────────────────────────────────
function NoTokenState({ t }) {
  return (
    <div className="text-center space-y-4 max-w-sm mx-auto">
      <div className="w-16 h-16 bg-gray-100 rounded-full flex items-center justify-center mx-auto mb-6">
        <AlertCircle className="w-8 h-8 text-gray-400" />
      </div>
      <h2 className="text-xl font-semibold text-gray-900">{t('queue.noActiveTokenTitle')}</h2>
      <p className="text-gray-500">
        {t('queue.noActiveTokenDesc')}
      </p>
    </div>
  );
}

// ─── Main Page ────────────────────────────────────────────────────────────────
export default function TokenQueue() {
  const { user } = useAuth();
  const { t } = useTranslation();
  const [tokenData, setTokenData]     = useState(null);
  const [slotState, setSlotState]     = useState(null); // BEFORE | ACTIVE | EXPIRED | null
  const [queueStats, setQueueStats]   = useState(null);
  const [loading, setLoading]         = useState(true);
  const [lastUpdated, setLastUpdated] = useState(null);

  const fetchData = useCallback(async () => {
    if (!user?.id) return;
    setLoading(true);
    try {
      const now = new Date();
      const y = now.getFullYear();
      const m = String(now.getMonth() + 1).padStart(2, '0');
      const d = String(now.getDate()).padStart(2, '0');
      const todayStr = `${y}-${m}-${d}`;

      // 1. Fetch appointments (today + future)
      const { data: appts, error: apptErr } = await supabase
        .from('appointments')
        .select('*')
        .eq('user_id', user.id)
        .gte('appointment_date', todayStr)
        .in('status', ['booked', 'Booked', 'active', 'Active', 'confirmed', 'Confirmed'])
        .order('appointment_date', { ascending: true });

      if (apptErr) throw apptErr;
      if (!appts || appts.length === 0) {
        setTokenData(null);
        setSlotState(null);
        setQueueStats(null);
        return;
      }

      // 2. Build full datetime per appointment and pick the soonest that hasn't expired
      const withDt = appts
        .map(apt => ({ apt, dt: parseAppointmentDatetime(apt.appointment_date, apt.time_slot) }))
        .filter(({ dt }) => dt !== null)
        .sort((a, b) => a.dt - b.dt);

      const ACTIVE_WINDOW_MS = 10 * 60 * 1000;
      const nowMs = now.getTime();

      let chosen = null;
      for (const item of withDt) {
        const expired = nowMs > item.dt.getTime() + ACTIVE_WINDOW_MS;
        if (!expired) {
          chosen = item;
          break;
        }
      }

      if (!chosen) {
        setTokenData(null);
        setSlotState(SLOT_STATE.EXPIRED);
        setQueueStats(null);
        return;
      }

      const { apt: activeAppt, dt: apptDt } = chosen;

      // 3. Fetch hospital and doctor separately to avoid join ambiguity
      const [hospRes, docRes] = await Promise.all([
        supabase.from('hospitals').select('name, city, phone').eq('hospital_id', activeAppt.hospital_id).single(),
        supabase.from('doctors').select('name, specialization').eq('doctor_id', activeAppt.doctor_id).single()
      ]);

      const hospital = hospRes.data || {};
      const doctor   = docRes.data || {};

      // 4. Determine state
      const isBefore = nowMs < apptDt.getTime();
      const isActive = !isBefore && nowMs <= apptDt.getTime() + ACTIVE_WINDOW_MS;
      const currentSlotState = isBefore ? SLOT_STATE.BEFORE : isActive ? SLOT_STATE.ACTIVE : SLOT_STATE.EXPIRED;

      setSlotState(currentSlotState);
      setTokenData({
        appointmentId:   activeAppt.appointment_id,
        appointmentDate: activeAppt.appointment_date,
        appointmentDt:   apptDt,
        timeSlot:        activeAppt.time_slot,
        hospitalId:      activeAppt.hospital_id,
        hospitalName:    hospital.name  || 'Hospital not available',
        hospitalCity:    hospital.city  || '',
        hospitalPhone:   hospital.phone || '',
        doctorName:      doctor.name    || 'Doctor not assigned',
        doctorId:        activeAppt.doctor_id,
        tokenNumber:     activeAppt.token_number,
        tokenDisplay:    activeAppt.token_label
          || (activeAppt.token_number ? `T-${String(activeAppt.token_number).padStart(2, '0')}` : '—'),
      });

      // 5. Live queue stats — ONLY when ACTIVE
      if (currentSlotState === SLOT_STATE.ACTIVE && activeAppt.token_number) {
        const stats = await getQueuePosition(
          activeAppt.doctor_id,
          activeAppt.appointment_date,
          activeAppt.token_number
        );
        setQueueStats(stats);
      } else {
        setQueueStats(null);
      }

      setLastUpdated(now);
    } catch (err) {
      console.error('[TokenQueue] Error:', err);
      setTokenData(null);
      setSlotState(null);
    } finally {
      setLoading(false);
    }
  }, [user?.id]);

  // ── Initial load ─────────────────────────────────────────────────────────
  useEffect(() => {
    fetchData();
  }, [fetchData]);

  // ── Subscriptions: only poll/realtime when ACTIVE ───────────────────────
  useEffect(() => {
    if (slotState !== SLOT_STATE.ACTIVE) return;
    const channel = subscribeToAppointments(() => fetchData());
    const poll = setInterval(fetchData, POLL_INTERVAL_MS);
    return () => {
      supabase.removeChannel(channel);
      clearInterval(poll);
    };
  }, [slotState, fetchData]);

  // ── Derived queue stats ──────────────────────────────────────────────────
  const patientsAhead = queueStats?.patientsAhead ?? 0;
  const totalInQueue  = queueStats?.totalInQueue  ?? 0;

  // ── Render ────────────────────────────────────────────────────────────────
  return (
    <div className="min-h-screen bg-[#f8fafc] pb-16">
      <div className="w-full px-4 sm:px-6 lg:px-8 pt-6 sm:pt-8">

        {/* ── Header ── */}
        <div className="flex items-start justify-between mb-5 sm:mb-7">
          <div className="space-y-1 sm:space-y-2">
            <h1 className="text-xl sm:text-2xl font-bold text-gray-900">{t('queue.title')}</h1>
            <p className="text-xs sm:text-sm text-gray-500 mt-1">{t('queue.subtitle')}</p>
          </div>
          <button
            id="refresh-queue-btn"
            onClick={fetchData}
            disabled={loading}
            className="flex items-center gap-1.5 sm:gap-2 text-[11px] sm:text-[12px] font-semibold text-slate-400 hover:text-blue-600 transition-colors mt-1 disabled:opacity-50 shrink-0"
          >
            <RefreshCw className={cls('w-3.5 h-3.5 sm:w-4 sm:h-4', loading && 'animate-spin')} />
            <span className="hidden sm:inline">{lastUpdated
              ? `Updated ${lastUpdated.toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit' })}`
              : 'Refresh'}</span>
            <span className="sm:hidden">Refresh</span>
          </button>
        </div>

        {/* ── Loading ── */}
        {loading && !tokenData ? (
          <div className="grid grid-cols-1 lg:grid-cols-[1fr_320px] gap-5">
            <TokenQueueSkeleton />
            <div className="hidden lg:flex space-y-4 flex-col">
              <Skeleton className="h-[160px]" />
              <Skeleton className="h-[64px]" />
              <Skeleton className="h-[64px]" />
            </div>
          </div>

        ) : !tokenData || slotState === SLOT_STATE.EXPIRED ? (
          /* ── NO BOOKING / EXPIRED ── */
          <div className="text-center space-y-4 max-w-sm mx-auto py-16">
            <div className={cls(
              'w-16 h-16 rounded-full flex items-center justify-center mx-auto mb-6',
              slotState === SLOT_STATE.EXPIRED ? 'bg-red-100' : 'bg-gray-100'
            )}>
              <AlertCircle className={cls(
                'w-8 h-8',
                slotState === SLOT_STATE.EXPIRED ? 'text-red-400' : 'text-gray-400'
              )} />
            </div>
            <h2 className="text-xl font-semibold text-gray-900">
              {slotState === SLOT_STATE.EXPIRED ? 'Slot Ended' : t('queue.noActiveTokenTitle')}
            </h2>
            <p className="text-gray-500 text-sm">
              {slotState === SLOT_STATE.EXPIRED
                ? 'No active token. Your slot has ended.'
                : 'No active token found. Book an appointment to get your token.'}
            </p>
          </div>

        ) : slotState === SLOT_STATE.BEFORE ? (
          /* ── BEFORE SLOT: queue not yet started ── */
          <div className="grid grid-cols-1 lg:grid-cols-[1fr_320px] gap-5">
            <div className="flex flex-col gap-4">
              <BeforeSlotState
                t={t}
                tokenDisplay={tokenData.tokenDisplay}
                hospitalName={tokenData.hospitalName}
                timeSlot={tokenData.timeSlot}
              />
            </div>
            <div className="flex flex-col gap-4">
              <ArrivalReminderCard t={t} checkInTime={tokenData.timeSlot} isBefore={true} />
              <MapDirectionCard t={t} hospitalName={tokenData.hospitalName} hospitalCity={tokenData.hospitalCity} />
              <CallHospitalCard t={t} phone={tokenData.hospitalPhone} />
            </div>
          </div>

        ) : (
          /* ── ACTIVE SLOT: full queue UI ── */
          <div className="grid grid-cols-1 lg:grid-cols-[1fr_320px] gap-5">

            {/* LEFT COLUMN */}
            <div className="flex flex-col gap-4">
              <HospitalInfoCard
                t={t}
                hospitalName={tokenData.hospitalName}
                doctorName={(tokenData.doctorName || '').startsWith('Dr.') ? tokenData.doctorName : `Dr. ${tokenData.doctorName || 'Unknown'}`}
                checkInTime={tokenData.timeSlot}
              />
              <ActiveTokenCard
                t={t}
                tokenDisplay={tokenData.tokenDisplay}
                estimatedWaitMins={queueStats?.estimatedWaitMins || 0}
              />
              <QueueStatusCards
                t={t}
                nowServing={queueStats?.nowServing || '—'}
                patientsAhead={patientsAhead}
              />
              <QueueProgressCard
                t={t}
                currentToken={queueStats?.nowServing}
                myToken={tokenData.tokenDisplay}
                totalInQueue={totalInQueue}
                patientsAhead={patientsAhead}
              />
            </div>

            {/* RIGHT COLUMN */}
            <div className="flex flex-col gap-4">
              <MapDirectionCard t={t} hospitalName={tokenData.hospitalName} hospitalCity={tokenData.hospitalCity} />
              <CallHospitalCard t={t} phone={tokenData.hospitalPhone} />
            </div>

          </div>
        )}
      </div>
    </div>
  );
}
