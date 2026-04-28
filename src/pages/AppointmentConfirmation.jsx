import { Check, Clock, Info, Download, ExternalLink, ArrowLeft } from 'lucide-react';

// ─── Helpers ──────────────────────────────────────────────────────────────────

/** Format "YYYY-MM-DD" → "Thursday, Oct 24" */
function formatConfirmDate(dateStr) {
  if (!dateStr) return '—';
  // Use local time so the date doesn't shift because of timezone offset
  const [year, month, day] = dateStr.split('-').map(Number);
  const d = new Date(year, month - 1, day);
  return d.toLocaleDateString('en-US', {
    weekday: 'long',
    month: 'short',
    day: 'numeric',
  });
}

/** "10:30 AM" → "10:30AM" as displayed in design */
function formatDisplayTime(timeStr) {
  if (!timeStr) return '—';
  return timeStr.replace(' ', '');
}

/** Rough estimate: 15 min per prior patient */
function estimateWait(tokenNumber) {
  return Math.max(5, (Number(tokenNumber) - 1) * 15);
}

// ─── Sub-components ───────────────────────────────────────────────────────────

function OTPBox({ digit }) {
  return (
    <div className="w-12 h-12 rounded-xl bg-blue-50 border-2 border-blue-100 flex items-center justify-center text-[22px] font-semibold text-blue-600 select-none">
      {digit}
    </div>
  );
}

// ─── Main Component ───────────────────────────────────────────────────────────

export default function AppointmentConfirmation({
  confirmationData,
  onGoHome,
  onBack,
}) {
  const {
    patientName  = 'Not specified',
    hospitalName = 'Not specified',
    doctorName   = 'Not specified',
    date         = '',
    time         = '',
    tokenDisplay = 'A-1',
    otp          = '0000',
    appointmentId = null,
    tokenNumber  = 1,
  } = confirmationData || {};

  const otpDigits = otp.toString().padStart(4, '0').split('');
  const formattedDate = formatConfirmDate(date);
  const displayTime   = formatDisplayTime(time);
  const waitMins      = estimateWait(tokenNumber);

  // ── Receipt download ──────────────────────────────────────────────────────
  const handleDownloadReceipt = () => {
    const lines = [
      '╔══════════════════════════════════════════╗',
      '║        CURELYSTICS TECHNOLOGIES          ║',
      '║          APPOINTMENT RECEIPT             ║',
      '╚══════════════════════════════════════════╝',
      '',
      `Appointment ID  : #${appointmentId || 'N/A'}`,
      `Digital Token   : ${tokenDisplay}`,
      `Check-in OTP    : ${otp}`,
      '',
      '──────────────────────────────────────────',
      `Patient Name    : ${patientName}`,
      `Doctor          : ${doctorName}`,
      `Hospital        : ${hospitalName}`,
      `Date            : ${formattedDate}`,
      `Time            : ${displayTime}`,
      `Est. Wait       : ${waitMins} minutes`,
      '──────────────────────────────────────────',
      '',
      'PRE-VISIT INSTRUCTIONS:',
      '• Please arrive 15 minutes before your slot',
      '• Carry your previous medical history if available',
      '',
      `Generated on    : ${new Date().toLocaleString()}`,
      '',
      '==========================================',
      '   Thank you for choosing Curelystics!   ',
      '==========================================',
    ].join('\n');

    const blob = new Blob([lines], { type: 'text/plain' });
    const url  = URL.createObjectURL(blob);
    const a    = document.createElement('a');
    a.href     = url;
    a.download = `appointment-receipt-${appointmentId || Date.now()}.txt`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 via-white to-blue-50 font-sans pb-16">
      <div className="w-full px-4 sm:px-6 py-6 sm:py-10">

        {/* Top bar: back button + logo */}
        <div className="flex items-center gap-3 sm:gap-4 mb-7 sm:mb-10">
          <button
            id="confirmation-back-btn"
            onClick={onGoHome}
            className="flex items-center gap-2 px-3 py-2 rounded-xl bg-white border border-gray-100 shadow-sm text-slate-500 hover:text-blue-600 hover:border-blue-200 transition-all text-sm font-semibold shrink-0"
          >
            <ArrowLeft className="w-4 h-4" />
            Back
          </button>

          {/* Logo */}
          <div className="flex items-center gap-2 sm:gap-3">
            <div className="w-9 h-9 sm:w-10 sm:h-10 bg-blue-600 rounded-full flex items-center justify-center shrink-0">
              <span className="text-white font-semibold text-sm sm:text-base">C</span>
            </div>
            <div>
              <p className="font-semibold text-gray-900 text-sm sm:text-base leading-tight">Curelystics</p>
              <p className="text-[10px] text-slate-400 font-semibold tracking-wide">Technologies</p>
            </div>
          </div>
        </div>

        {/* Two-column layout → stacks on mobile */}
        <div className="flex flex-col lg:flex-row gap-5 lg:gap-6 items-start">

          {/* ── LEFT PANEL ── */}
          <div className="flex-1 w-full bg-white rounded-3xl shadow-sm border border-gray-100 p-5 sm:p-8">

            {/* Confirmed heading */}
            <div className="flex items-start gap-3 sm:gap-4 mb-6 sm:mb-8">
              <div className="w-9 h-9 sm:w-10 sm:h-10 bg-blue-600 rounded-full flex items-center justify-center shrink-0 mt-1">
                <Check className="w-4 h-4 sm:w-5 sm:h-5 text-white" strokeWidth={3} />
              </div>
              <h1 className="text-[24px] sm:text-[32px] font-semibold text-gray-900 leading-tight">
                Appointment<br />Confirmed
              </h1>
            </div>

            {/* Patient + Facility */}
            <div className="flex flex-wrap gap-6 sm:gap-10 mb-7">
              <div>
                <p className="text-xs text-slate-400 font-semibold mb-1">Patient Name</p>
                <p className="font-semibold text-gray-900 text-[14px] sm:text-[15px] break-words">{patientName}</p>
              </div>
              <div>
                <p className="text-xs text-slate-400 font-semibold mb-1">Facility</p>
                <p className="font-semibold text-gray-900 text-[14px] sm:text-[15px] break-words">{hospitalName}</p>
              </div>
            </div>

            {/* Date & Time card */}
            <div className="bg-[#f8fafc] rounded-2xl border border-gray-100 px-4 sm:px-5 py-4 mb-6">
              <p className="text-xs text-slate-400 font-semibold mb-2">Date & Time</p>
              <p className="font-semibold text-gray-900 text-[16px] sm:text-[17px] mb-0.5">{formattedDate}</p>
              <p className="text-blue-600 font-semibold text-[17px] sm:text-[18px] mb-3">{displayTime}</p>
              <div className="flex items-center gap-1.5 text-slate-400">
                <Clock className="w-3.5 h-3.5" />
                <span className="text-xs font-semibold">Est. Wait: {waitMins}  minutes</span>
              </div>
            </div>

            {/* Pre-visit instructions */}
            <div className="border border-gray-100 rounded-2xl px-4 sm:px-5 py-4 mb-8">
              <div className="flex items-center gap-2 mb-3">
                <Info className="w-4 h-4 text-blue-500 shrink-0" />
                <span className="text-blue-600 font-semibold text-sm">Pre-Visit instructions</span>
              </div>
              <p className="text-sm text-slate-600 mb-1.5">
                Please arrive at the Hospital 15 minutes before your slot
              </p>
              <p className="text-sm text-slate-600">
                Carry your Previous medical history if available.
              </p>
            </div>

            {/* Download Receipt */}
            <button
              id="download-receipt-btn"
              onClick={handleDownloadReceipt}
              className="w-full py-3 rounded-xl bg-blue-600 text-white font-medium text-sm flex items-center justify-center gap-2 hover:bg-blue-700 active:scale-95 transition-all shadow-sm min-h-[48px]"
            >
              <Download className="w-4 h-4" />
              Download Receipt
            </button>
          </div>

          {/* ── RIGHT PANEL ── */}
          <div className="w-full lg:w-[290px] shrink-0 flex flex-col gap-4">

            {/* Digital Token */}
            <div className="bg-[#eef2f7] rounded-3xl p-5">
              <div className="bg-[#dde5f0] rounded-2xl px-5 py-6 text-center">
                <p className="text-[10px] font-semibold uppercase tracking-wider text-gray-400 mb-3">
                  Digital Token
                </p>
                <p className="text-5xl font-semibold text-blue-600 tracking-tight leading-none">
                  {tokenDisplay}
                </p>
                <p className="text-xs text-slate-400 font-semibold mt-3">Priority Care Lane</p>
              </div>
              <div className="h-1 bg-blue-500 rounded-full mt-4" />
            </div>

            {/* OTP */}
            <div className="bg-white rounded-3xl border border-gray-100 shadow-sm px-5 sm:px-6 py-5">
              <p className="text-sm font-semibold text-gray-700 text-center mb-5">Quick Check-in OTP</p>
              <div className="flex justify-center gap-2 sm:gap-3 mb-4">
                {otpDigits.map((digit, i) => (
                  <OTPBox key={i} digit={digit} />
                ))}
              </div>
              <p className="text-[11px] text-slate-400 text-center leading-relaxed">
                Show this code at the hospital's reception kiosk to automatically signal your arrival.
              </p>
            </div>

            {/* Reschedule */}
            <div className="bg-white rounded-3xl border border-gray-100 shadow-sm px-5 sm:px-6 py-5">
              <p className="font-semibold text-gray-800 mb-1.5">Need to reschedule?</p>
              <p className="text-xs text-slate-500 mb-4 leading-relaxed">
                Life happens. You can modify or cancel this booking up to 2 hours before the slot.
              </p>
              <button
                id="manage-booking-btn"
                onClick={onBack}
                className="flex items-center gap-1.5 text-blue-600 font-semibold text-sm hover:underline"
              >
                Manage Booking <ExternalLink className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>
        </div>

        {/* Bottom: Go home */}
        <div className="mt-8 text-center">
          <button
            id="go-home-btn"
            onClick={onGoHome}
            className="text-slate-400 font-semibold text-sm hover:text-blue-600 transition-colors"
          >
            ← Back to Dashboard
          </button>
        </div>

      </div>
    </div>
  );
}
