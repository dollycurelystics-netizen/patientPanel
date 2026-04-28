import { useTranslation } from 'react-i18next';
import { useState } from 'react';
import {
  ArrowLeft,
  Smartphone,
  CreditCard,
  Building2,
  Wallet,
  Tag,
  Shield,
  Eye,
  EyeOff,
  User,
  Activity,
  Stethoscope,
  Calendar,
  ChevronRight,
  AlertCircle,
  Loader2,
} from 'lucide-react';

// ─── Asset Imports ────────────────────────────────────────────────────────────
import googlePayLogo from '../assets/GooglePay.png';
import phonepeLogo from '../assets/Phonepe.png';
import paytmLogo from '../assets/Paytm_App.png';
import amazonPayLogo from '../assets/Amazonpay.png';
import sbiLogo from '../assets/SBI.png';
import hdfcLogo from '../assets/HDFC_Bank.png';
import iciciLogo from '../assets/ICICI_Bank.png';
import axisLogo from '../assets/Axis_Bank.png';
import kotakLogo from '../assets/Kotak_Mahindra.png';

// ─── Constants ────────────────────────────────────────────────────────────────

const PAYMENT_METHODS = [
  { id: 'WALLET', label: 'UPI / Mobile Wallets', Icon: Wallet },
  { id: 'CARD', label: 'Debit/Credit Card', Icon: CreditCard },
  { id: 'NETBANK', label: 'Net Banking', Icon: Building2 },
];

const BANKS = [
  { id: 'sbi',   name: 'SBI',           logo: sbiLogo   },
  { id: 'hdfc',  name: 'HDFC Bank',     logo: hdfcLogo  },
  { id: 'icici', name: 'ICICI Bank',    logo: iciciLogo },
  { id: 'axis',  name: 'Axis Bank',     logo: axisLogo  },
  { id: 'kotak', name: 'Kotak Mahindra',logo: kotakLogo },
];

const WALLETS = [
  { id: 'gpay',    name: 'Google Pay',  logo: googlePayLogo  },
  { id: 'phonepe', name: 'PhonePe',     logo: phonepeLogo    },
  { id: 'paytm',   name: 'Paytm',       logo: paytmLogo      },
  { id: 'amazon',  name: 'Amazon Pay',  logo: amazonPayLogo  },
];

const CONVENIENCE_FEE = 15;

// ─── Left Panel: Payment Method List ─────────────────────────────────────────

function PaymentMethodItem({ method, selected, onSelect }) {
  const { label, Icon } = method;
  return (
    <button
      id={`payment-method-${method.id.toLowerCase()}`}
      onClick={onSelect}
      className={`w-full px-4 py-3 rounded-lg flex items-center justify-between transition-all duration-200 ${selected
          ? 'bg-blue-600 text-white font-semibold'
          : 'bg-gray-100 text-gray-700 font-medium hover:bg-gray-200'
        }`}
    >
      <div className="flex items-center gap-3">
        <Icon className="w-5 h-5 shrink-0" />
        <span className="text-sm">{label}</span>
      </div>
    </button>
  );
}

// ─── Center Panel: UPI ────────────────────────────────────────────────────────

function UPIPanel({ onPayNow, amount }) {
  const { t } = useTranslation();
  return (
    <div className="flex flex-col items-center py-6 px-4">
      <h2 className="text-xl font-semibold text-blue-600 mb-2">Scan & Pay</h2>
      <p className="text-sm text-slate-500 text-center mb-6 max-w-xs">
        Scan the QR code using any UPI App (GPay, PhonePe, Paytm, etc.)
      </p>

      {/* QR Code Box */}
      <div className="w-44 h-44 rounded-2xl border-2 border-gray-200 bg-gray-50 flex items-center justify-center mb-6 shadow-inner">
        <svg width="110" height="110" viewBox="0 0 110 110" fill="none" xmlns="http://www.w3.org/2000/svg">
          {/* Top-left finder */}
          <rect x="5" y="5" width="30" height="30" rx="3" fill="#94a3b8" />
          <rect x="10" y="10" width="20" height="20" rx="2" fill="#f8fafc" />
          <rect x="14" y="14" width="12" height="12" rx="1" fill="#94a3b8" />
          {/* Top-right finder */}
          <rect x="75" y="5" width="30" height="30" rx="3" fill="#94a3b8" />
          <rect x="80" y="10" width="20" height="20" rx="2" fill="#f8fafc" />
          <rect x="84" y="14" width="12" height="12" rx="1" fill="#94a3b8" />
          {/* Bottom-left finder */}
          <rect x="5" y="75" width="30" height="30" rx="3" fill="#94a3b8" />
          <rect x="10" y="80" width="20" height="20" rx="2" fill="#f8fafc" />
          <rect x="14" y="84" width="12" height="12" rx="1" fill="#94a3b8" />
          {/* Data dots */}
          {[40, 44, 48, 52, 56, 60, 64, 68].map((x, i) =>
            [40, 44, 48, 52, 56, 60, 64, 68].map((y, j) =>
              (i + j) % 3 !== 0 ? (
                <rect key={`${i}-${j}`} x={x} y={y} width="3" height="3" rx="0.5" fill="#94a3b8" />
              ) : null
            )
          )}
        </svg>
      </div>

      {/* Secure badge */}
      <div className="flex items-center gap-1.5 bg-teal-50 text-teal-600 text-xs font-semibold px-4 py-2 rounded-full border border-teal-100 mb-6">
        <Shield className="w-3.5 h-3.5" />
        100% Secure Payments via Curelystics
      </div>

      {/* UPI App logos */}
      <div className="grid grid-cols-4 gap-3 mb-6 w-full">
        {[
          { name: 'Google Pay', logo: googlePayLogo },
          { name: 'PhonePe',   logo: phonepeLogo   },
          { name: 'Paytm',     logo: paytmLogo     },
          { name: 'Amazon Pay',logo: amazonPayLogo  },
        ].map((item) => (
          <div
            key={item.name}
            className="flex flex-col items-center justify-center gap-2 p-3 border border-gray-100 rounded-xl bg-white hover:shadow-md hover:border-blue-200 cursor-pointer transition-all"
          >
            <img src={item.logo} alt={item.name} className="h-8 w-auto object-contain" />
            <span className="text-[10px] font-medium text-gray-600 text-center leading-tight">{item.name}</span>
          </div>
        ))}
      </div>

      {/* Pay Now */}
      <div className="w-full px-2">
        <button
          id="pay-now-upi-btn"
          onClick={onPayNow}
          className="w-full py-3 rounded-xl font-medium text-sm bg-gray-200 text-gray-400 cursor-not-allowed transition-all"
          disabled
        >
          Pay Now ₹{amount}.00
        </button>
      </div>
    </div>
  );
}

// ─── Center Panel: Card ───────────────────────────────────────────────────────

function CardPanel({ amount, onPayNow }) {
  const { t } = useTranslation();
  const [cardNumber, setCardNumber] = useState('');
  const [expiry, setExpiry] = useState('');
  const [cvv, setCvv] = useState('');
  const [holderName, setHolderName] = useState('');
  const [showCvv, setShowCvv] = useState(false);

  const formatCardNumber = (val) => {
    const digits = val.replace(/\D/g, '').slice(0, 16);
    return digits.replace(/(.{4})/g, '$1 ').trim();
  };

  const formatExpiry = (val) => {
    const digits = val.replace(/\D/g, '').slice(0, 4);
    if (digits.length >= 3) return `${digits.slice(0, 2)} / ${digits.slice(2)}`;
    return digits;
  };

  return (
    <div className="p-6">
      <h2 className="text-base font-semibold text-gray-900 mb-4">Card Details</h2>

      {/* Info banner */}
      <div className="flex items-start gap-2.5 bg-orange-50 border border-orange-100 rounded-xl px-4 py-3 mb-5">
        <AlertCircle className="w-4 h-4 text-orange-400 mt-0.5 shrink-0" />
        <p className="text-xs text-orange-700 leading-relaxed">
          International transactions are supported. Please ensure your card is enabled for
          international online payments through your banking app.
        </p>
      </div>

      {/* Card Number */}
      <div className="mb-4">
        <label className="block text-[11px] font-semibold text-gray-500 uppercase tracking-wider mb-1.5">
          Card Number
        </label>
        <div className="relative">
          <input
            id="card-number-input"
            type="text"
            inputMode="numeric"
            placeholder="0000 0000 0000 0000"
            value={cardNumber}
            onChange={(e) => setCardNumber(formatCardNumber(e.target.value))}
            className="w-full border border-gray-200 rounded-xl px-4 py-3 text-sm font-medium text-slate-700 placeholder-slate-300 focus:outline-none focus:ring-2 focus:ring-blue-300 focus:border-blue-400 transition-all pr-20"
          />
          {/* Visa / MC logos */}
          <div className="absolute right-3 top-1/2 -translate-y-1/2 flex items-center gap-1.5">
            <div className="w-8 h-5 bg-blue-600 rounded text-white text-[8px] font-semibold flex items-center justify-center tracking-tighter">VISA</div>
            <div className="w-8 h-5 bg-red-500 rounded text-white text-[7px] font-semibold flex items-center justify-center">MC</div>
          </div>
        </div>
      </div>

      {/* Expiry + CVV row */}
      <div className="flex gap-4 mb-4">
        <div className="flex-1">
          <label className="block text-[11px] font-semibold text-gray-500 uppercase tracking-wider mb-1.5">
            Expiry (MM/YY)
          </label>
          <input
            id="expiry-input"
            type="text"
            inputMode="numeric"
            placeholder="MM / YY"
            value={expiry}
            onChange={(e) => setExpiry(formatExpiry(e.target.value))}
            className="w-full border border-gray-200 rounded-xl px-4 py-3 text-sm font-medium text-slate-700 placeholder-slate-300 focus:outline-none focus:ring-2 focus:ring-blue-300 focus:border-blue-400 transition-all text-center"
          />
        </div>
        <div className="flex-1">
          <label className="block text-[11px] font-semibold text-gray-500 uppercase tracking-wider mb-1.5">
            CVV
          </label>
          <div className="relative">
            <input
              id="cvv-input"
              type={showCvv ? 'text' : 'password'}
              inputMode="numeric"
              placeholder="***"
              value={cvv}
              onChange={(e) => setCvv(e.target.value.replace(/\D/g, '').slice(0, 4))}
              className="w-full border border-gray-200 rounded-xl px-4 py-3 text-sm font-medium text-slate-700 placeholder-slate-300 focus:outline-none focus:ring-2 focus:ring-blue-300 focus:border-blue-400 transition-all text-center pr-10"
            />
            <button
              type="button"
              onClick={() => setShowCvv(!showCvv)}
              className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 transition-colors"
            >
              {showCvv ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
            </button>
          </div>
        </div>
      </div>

      {/* Cardholder Name */}
      <div className="mb-5">
        <label className="block text-[11px] font-semibold text-gray-500 uppercase tracking-wider mb-1.5">
          Card Holder Name
        </label>
        <input
          id="cardholder-name-input"
          type="text"
          placeholder="e.g. John Doe"
          value={holderName}
          onChange={(e) => setHolderName(e.target.value)}
          className="w-full border border-gray-200 rounded-xl px-4 py-3 text-sm font-medium text-slate-700 placeholder-slate-300 focus:outline-none focus:ring-2 focus:ring-blue-300 focus:border-blue-400 transition-all"
        />
      </div>

      {/* Pay button */}
      <button
        id="pay-now-card-btn"
        onClick={onPayNow}
        className="w-full py-3 rounded-xl font-medium text-sm bg-gray-200 text-gray-400 cursor-not-allowed transition-all"
        disabled
      >
        Pay Now ₹{amount}.00
      </button>
    </div>
  );
}

// ─── Center Panel: Net Banking ────────────────────────────────────────────────

function NetBankingPanel({ onPayNow, amount, paying }) {
  const { t } = useTranslation();
  const [selectedBank, setSelectedBank] = useState(null);

  return (
    <div className="p-6">
      <h2 className="text-base font-semibold text-gray-900 mb-1">Net Banking</h2>
      <p className="text-xs text-slate-500 mb-5">Select your bank to proceed with net banking</p>

      <div className="grid grid-cols-3 gap-6 mt-6">
        {BANKS.map((bank) => (
          <div
            key={bank.name}
            onClick={() => setSelectedBank(bank.id)}
            className={`flex flex-col items-center justify-center p-4 border rounded-xl bg-white hover:shadow-md cursor-pointer transition h-[110px] ${
              selectedBank === bank.id
                ? 'border-blue-500 shadow-sm ring-1 ring-blue-500'
                : 'border-gray-100'
            }`}
          >
            <img src={bank.logo} alt={bank.name} className="h-8 object-contain mb-2 shrink-0" />
            <p className="text-sm font-medium text-gray-700 text-center">{bank.name}</p>
          </div>
        ))}
      </div>

      <div className="mt-4">
        <label className="block text-[11px] font-semibold text-gray-500 uppercase tracking-wider mb-1.5">
          Other Banks
        </label>
        <select
          id="other-bank-select"
          className="w-full border border-gray-200 rounded-xl px-4 py-3 text-sm font-medium text-slate-700 focus:outline-none focus:ring-2 focus:ring-blue-300 focus:border-blue-400 transition-all bg-white"
        >
          <option value="">Select your bank</option>
          <option value="bob">Bank of Baroda</option>
          <option value="canara">Canara Bank</option>
          <option value="union">Union Bank of India</option>
          <option value="indian">Indian Bank</option>
        </select>
      </div>

      {/* Pay Now — ACTIVE in test mode */}
      <div className="mt-5">
        <button
          id="pay-now-netbank-btn"
          onClick={onPayNow}
          disabled={paying}
          className={`w-full py-3 rounded-xl font-medium text-sm flex items-center justify-center gap-2 transition-all ${paying
            ? 'bg-blue-400 text-white cursor-not-allowed'
            : 'bg-blue-600 text-white hover:bg-blue-700 active:scale-95 shadow-sm shadow-blue-200'
            }`}
        >
          {paying ? (
            <><Loader2 className="w-4 h-4 animate-spin" /> Processing…</>
          ) : (
            <>Pay Now ₹{amount}.00</>
          )}
        </button>
        <p className="text-center text-[10px] text-slate-400 mt-2 font-semibold">🔒 Secure · Test Mode</p>
      </div>
    </div>
  );
}

// ─── Center Panel: Mobile Wallets ─────────────────────────────────────────────

function WalletsPanel({ onPayNow, amount, paying }) {
  const { t } = useTranslation();
  const [selectedWallet, setSelectedWallet] = useState(null);
  const [upiId, setUpiId] = useState('');

  return (
    <div className="p-6">
      <h2 className="text-base font-semibold text-gray-900 mb-1">UPI / Mobile Wallets</h2>
      <p className="text-xs text-slate-500 mb-5">Pay using any UPI app</p>

      <div className="grid grid-cols-4 gap-6 mt-6">
        {WALLETS.map((wallet) => (
          <div
            key={wallet.name}
            onClick={() => setSelectedWallet(wallet.id)}
            className={`flex flex-col items-center justify-center p-4 border rounded-xl bg-white hover:shadow-md cursor-pointer transition h-[100px] ${
              selectedWallet === wallet.id
                ? 'border-blue-500 shadow-sm ring-1 ring-blue-500'
                : 'border-gray-100'
            }`}
          >
            <img src={wallet.logo} alt={wallet.name} className="h-8 object-contain mb-2 shrink-0" />
            <p className="text-sm font-medium text-gray-700">{wallet.name}</p>
          </div>
        ))}
      </div>

      <div className="mt-8 mb-4">
        <input
          type="text"
          placeholder={t("payment.enterUpi")}
          value={upiId}
          onChange={(e) => setUpiId(e.target.value)}
          className="w-full border border-gray-200 rounded-xl px-4 py-3 text-sm font-medium text-slate-700 placeholder-slate-300 focus:outline-none focus:ring-2 focus:ring-blue-300 focus:border-blue-400 transition-all"
        />
        <div className="text-[10px] text-slate-400 font-semibold px-2 mt-1 mb-6">example@upi</div>
        
        <div className="space-y-3 mb-8 px-2">
          <div className="flex items-center gap-3">
            <div className="w-5 h-5 rounded-full bg-blue-100 flex items-center justify-center">
              <svg className="w-3 h-3 text-blue-600" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={3} d="M5 13l4 4L19 7" />
              </svg>
            </div>
            <span className="text-xs font-semibold text-gray-600">Works with all UPI apps</span>
          </div>
          <div className="flex items-center gap-3">
            <div className="w-5 h-5 rounded-full bg-blue-100 flex items-center justify-center">
              <svg className="w-3 h-3 text-blue-600" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={3} d="M5 13l4 4L19 7" />
              </svg>
            </div>
            <span className="text-xs font-semibold text-gray-600">Instant payment confirmation</span>
          </div>
        </div>
      </div>

      {/* Pay Now */}
      <div className="w-full">
        <button
          id="pay-now-wallet-btn"
          disabled={paying}
          onClick={onPayNow}
          className={`w-full py-3.5 rounded-xl font-medium text-sm flex items-center justify-center gap-2 transition-all ${
            paying
              ? 'bg-blue-400 text-white cursor-not-allowed'
              : 'bg-blue-600 text-white hover:bg-blue-700 active:scale-95 shadow-sm shadow-blue-200'
          }`}
        >
          {paying ? (
            <><Loader2 className="w-4 h-4 animate-spin" /> Processing…</>
          ) : (
            <>Pay ₹{amount} &rarr;</>
          )}
        </button>
      </div>
    </div>
  );
}

// ─── Center Panel: Discount Voucher ──────────────────────────────────────────

function VoucherPanel() {
  const [code, setCode] = useState('');
  const [applied, setApplied] = useState(false);

  const handleApply = () => {
    if (code.trim()) setApplied(true);
  };

  return (
    <div className="p-6">
      <h2 className="text-base font-semibold text-gray-900 mb-1">Discount Voucher</h2>
      <p className="text-xs text-slate-500 mb-5">Enter your voucher code to avail discount</p>

      <label className="block text-[11px] font-semibold text-gray-500 uppercase tracking-wider mb-1.5">
        Voucher Code
      </label>
      <div className="flex gap-2 mb-4">
        <input
          id="voucher-code-input"
          type="text"
          placeholder="e.g. CURE25OFF"
          value={code}
          onChange={(e) => { setCode(e.target.value.toUpperCase()); setApplied(false); }}
          className="flex-1 border border-gray-200 rounded-xl px-4 py-3 text-sm font-medium text-slate-700 placeholder-slate-300 focus:outline-none focus:ring-2 focus:ring-blue-300 focus:border-blue-400 transition-all uppercase tracking-widest"
        />
        <button
          id="apply-voucher-btn"
          onClick={handleApply}
          className="px-5 py-3 bg-blue-600 text-white text-sm font-medium rounded-xl hover:bg-blue-700 transition-colors shadow-sm active:scale-95"
        >
          Apply
        </button>
      </div>

      {applied && (
        <div className="flex items-center gap-2 bg-green-50 text-green-700 border border-green-200 rounded-xl px-4 py-3 text-sm font-semibold">
          <Shield className="w-4 h-4" />
          Voucher applied successfully!
        </div>
      )}

      <div className="mt-5 border-t border-gray-100 pt-4">
        <p className="text-xs text-slate-500 font-semibold mb-3">Available Offers</p>
        {['CURE25OFF – 25% off on first booking', 'HEAL10 – ₹10 off on consultations', 'NEWUSER – ₹5 off for new users'].map((offer, i) => (
          <div
            key={i}
            className="flex items-center justify-between py-2 px-3 bg-blue-50/50 rounded-lg mb-2 cursor-pointer hover:bg-blue-50 transition-colors"
            onClick={() => { setCode(offer.split(' – ')[0]); setApplied(false); }}
          >
            <span className="text-xs font-semibold text-blue-700 tracking-wider">{offer.split(' – ')[0]}</span>
            <span className="text-[10px] text-slate-500">{offer.split(' – ')[1]}</span>
          </div>
        ))}
      </div>
    </div>
  );
}

// ─── Right Panel: Booking Summary ────────────────────────────────────────────

function BookingSummaryPanel({ bookingData }) {
  const {
    patientName = 'Not selected',
    hospitalName = 'Not selected',
    doctorName = 'Not selected',
    date = '—',
    time = '—',
  } = bookingData || {};

  return (
    <div className="bg-white rounded-2xl border border-gray-100 shadow-sm overflow-hidden sticky top-6">
      {/* Header */}
      <div className="bg-blue-600 px-5 py-4 flex items-center justify-between">
        <div>
          <p className="text-blue-200 text-[10px] font-semibold uppercase tracking-widest mb-0.5">
            Appointment Pass
          </p>
          <h3 className="text-white font-semibold text-[17px]">Booking Summary</h3>
        </div>
        <div className="w-9 h-9 bg-white/20 rounded-xl flex items-center justify-center">
          <Calendar className="w-4.5 h-4.5 text-white" />
        </div>
      </div>

      {/* Info rows */}
      <div className="px-5 py-4 flex flex-col divide-y divide-gray-50">
        <SummaryRow
          icon={<User className="w-4 h-4 text-slate-400" />}
          label="Patient"
          value={patientName}
        />
        <SummaryRow
          icon={<Activity className="w-4 h-4 text-slate-400" />}
          label="Hospital"
          value={hospitalName}
        />
        <SummaryRow
          icon={<Stethoscope className="w-4 h-4 text-slate-400" />}
          label="Doctor"
          value={doctorName}
        />
        <SummaryRow
          icon={<Calendar className="w-4 h-4 text-slate-400" />}
          label="Schedule"
          value={
            <span className="text-right">
              <span className="block font-semibold text-gray-700 text-xs">{date}</span>
              <span className="block text-[10px] text-slate-400 font-medium">{time}</span>
            </span>
          }
        />
      </div>

      {/* Fee breakdown */}
      <div className="mx-4 mb-4 bg-blue-50 rounded-xl px-4 py-3">
        <div className="flex justify-between items-center mb-2">
          <span className="text-xs font-semibold text-slate-500">Convenience Fee</span>
          <span className="text-xs font-semibold text-gray-700">₹{CONVENIENCE_FEE}.00</span>
        </div>
        <div className="flex justify-between items-center">
          <span className="text-sm font-semibold text-gray-700">Total Amount</span>
          <span className="text-lg font-semibold text-blue-600">₹{CONVENIENCE_FEE}.00</span>
        </div>
      </div>
    </div>
  );
}

function SummaryRow({ icon, label, value }) {
  return (
    <div className="flex items-center justify-between py-3 gap-3">
      <div className="flex items-center gap-2.5 min-w-0">
        <div className="w-7 h-7 rounded-lg bg-slate-50 border border-gray-100 flex items-center justify-center shrink-0">
          {icon}
        </div>
        <span className="text-xs font-semibold text-slate-500">{label}</span>
      </div>
      <div className="text-right shrink-0 max-w-[55%]">
        {typeof value === 'string' ? (
          <span className="text-xs font-semibold text-gray-700 text-right block truncate">{value}</span>
        ) : (
          value
        )}
      </div>
    </div>
  );
}

// ─── Center Panel Switcher ────────────────────────────────────────────────────

function CenterPanel({ method, amount, onPayNow, paying }) {
  switch (method) {
    case 'UPI': return <UPIPanel onPayNow={onPayNow} amount={amount} />;
    case 'CARD': return <CardPanel onPayNow={onPayNow} amount={amount} />;
    case 'NETBANK': return <NetBankingPanel onPayNow={onPayNow} amount={amount} paying={paying} />;
    case 'WALLET': return <WalletsPanel onPayNow={onPayNow} amount={amount} paying={paying} />;
    case 'VOUCHER': return <VoucherPanel />;
    default: return <UPIPanel onPayNow={onPayNow} amount={amount} />;
  }
}

// ─── Main: PaymentPage ────────────────────────────────────────────────────────

export default function PaymentPage({ bookingData, onBack, onPaymentSuccess }) {
  const { t } = useTranslation();
  const [selectedMethod, setSelectedMethod] = useState('NETBANK'); // Default to Net Banking (active)
  const [paying, setPaying] = useState(false);
  const [payError, setPayError] = useState(null);

  /**
   * Simulate successful Net Banking payment, then:
   * 1. Generate unique digital token (DB stored)
   * 2. Generate 4-digit OTP
   * 3. Navigate to AppointmentConfirmation
   */
  const handlePayment = async () => {
    if (paying) return;
    setPayError(null);
    setPaying(true);

    try {
      console.log('[PaymentPage] Processing payment via:', selectedMethod);

      const {
        appointmentId,
        tokenNumber,
        tokenLabel,
        patientName = 'Patient',
        hospitalName = 'Hospital',
        doctorName = 'Doctor',
        date = new Date().toISOString().split('T')[0],
        time = '10:00 AM',
      } = bookingData || {};

      // Token was already generated by the atomic RPC during booking
      // No need to call tokenService — just pass the data through
      const safeToken = tokenLabel || `T-${String(tokenNumber || 1).padStart(2, '0')}`;

      // Generate simple OTP for verification
      const otp = String(Math.floor(1000 + Math.random() * 9000));

      // Simulate brief payment processing delay
      await new Promise(r => setTimeout(r, 1200));

      if (onPaymentSuccess) {
        onPaymentSuccess({
          ...bookingData,
          patientName,
          hospitalName,
          doctorName,
          date,
          time,
          tokenDisplay: safeToken,
          tokenNumber: tokenNumber || 1,
          otp,
          appointmentId,
        });
      }
    } catch (err) {
      console.error('[PaymentPage] Payment flow error:', err);
      setPayError('Payment processing failed. Please try again.');
    } finally {
      setPaying(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#f8fafc] font-sans pb-16">
      <div className="w-full px-4 sm:px-6 lg:px-8">

        {/* Top nav */}
        <div className="pt-6 sm:pt-8 pb-4 sm:pb-6 flex items-center gap-3">
          <button
            id="payment-back-btn"
            onClick={onBack}
            disabled={paying}
            className="p-2 rounded-xl bg-white border border-gray-100 shadow-sm text-slate-500 hover:text-blue-600 hover:border-blue-200 transition-all disabled:opacity-50 shrink-0"
          >
            <ArrowLeft className="w-5 h-5" />
          </button>
          <h1 className="text-lg sm:text-xl font-semibold text-blue-600">Booking Summary</h1>
        </div>

        {/* Error banner */}
        {payError && (
          <div className="mb-4 px-5 py-3.5 bg-red-50 border border-red-200 text-red-700 rounded-2xl text-sm font-semibold flex items-center gap-2">
            <AlertCircle className="w-4 h-4 shrink-0" />
            {payError}
          </div>
        )}

        {/* Booking Summary - show on mobile ABOVE payment (desktop right sidebar) */}
        <div className="lg:hidden mb-4">
          <BookingSummaryPanel bookingData={bookingData} />
        </div>

        {/* 3-column layout */}
        <div className="flex flex-col lg:flex-row gap-4 lg:gap-5 items-start">

          {/* ── LEFT: Payment Methods ── */}
          <div className="w-full lg:w-[260px] xl:w-[300px] shrink-0">
            <h2 className="text-base sm:text-lg font-semibold text-gray-900 mb-3 sm:mb-4">Payment Methods</h2>
            <div className="flex flex-row lg:flex-col gap-2 overflow-x-auto pb-1">
              {PAYMENT_METHODS.map((method) => (
                <PaymentMethodItem
                  key={method.id}
                  method={method}
                  selected={selectedMethod === method.id}
                  onSelect={() => !paying && setSelectedMethod(method.id)}
                />
              ))}
            </div>
          </div>

          {/* ── CENTER: Dynamic Content ── */}
          <div className="flex-1 bg-white rounded-2xl border border-gray-100 shadow-sm min-h-[320px] sm:min-h-[420px] w-full">
            <CenterPanel
              method={selectedMethod}
              amount={CONVENIENCE_FEE}
              onPayNow={handlePayment}
              paying={paying}
            />
          </div>

          {/* ── RIGHT: Booking Summary (desktop only) ── */}
          <div className="w-[300px] shrink-0 hidden lg:block">
            <BookingSummaryPanel bookingData={bookingData} />
          </div>

        </div>
      </div>
    </div>
  );
}
