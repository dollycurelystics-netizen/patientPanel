import React, { useState, useEffect, useRef } from 'react';
import { useNavigate, useLocation, Link } from 'react-router-dom';
import { Mail, Clock, Inbox, ArrowRight, CheckCircle2 } from 'lucide-react';
import toast from 'react-hot-toast';
import { supabase } from '../lib/supabaseClient';
import { useAuth } from '../context/AuthContext';
import AuthLayout from '../layouts/AuthLayout';

export default function VerifyEmail() {
  const navigate = useNavigate();
  const location = useLocation();
  const email = location.state?.email || '';
  const { session } = useAuth();

  const [timer, setTimer] = useState(60);
  const [isResending, setIsResending] = useState(false);
  const [verified, setVerified] = useState(false);

  // Guard: if no email in state, send back to signup
  useEffect(() => {
    if (!email) navigate('/signup', { replace: true });
  }, [email, navigate]);

  // Listen to session from context to detect when a user clicks the email link.
  // The email link opens in the same browser, creates a session in AuthContext.
  useEffect(() => {
    if (session) {
      setVerified(true);
      toast.success('Email verified! Redirecting to dashboard...');
      // Small delay so user sees the success state
      setTimeout(() => navigate('/dashboard', { replace: true }), 1500);
    }
  }, [session, navigate]);

  // Countdown timer for resend cooldown
  useEffect(() => {
    if (timer <= 0) return;
    const interval = setInterval(() => setTimer((prev) => prev - 1), 1000);
    return () => clearInterval(interval);
  }, [timer]);

  const handleResend = async () => {
    if (timer > 0 || isResending) return;
    setIsResending(true);
    const { error } = await supabase.auth.resend({
      type: 'signup',
      email: email,
    });
    setIsResending(false);

    if (error) {
      toast.error(error.message);
    } else {
      toast.success('Verification email resent!');
      setTimer(60);
    }
  };

  const timerDisplay = `${Math.floor(timer / 60).toString().padStart(2, '0')}:${(timer % 60).toString().padStart(2, '0')}`;

  return (
    <AuthLayout>
      <div className="min-h-screen flex items-center justify-center bg-white/65 backdrop-blur-md px-6 py-12">
        <div className="w-full max-w-[440px] flex flex-col items-center">
          <div className="bg-white rounded-[24px] shadow-[0_8px_40px_rgb(0,0,0,0.05)] px-8 py-10 md:p-12 w-full max-w-[440px] flex flex-col items-center border border-gray-50/50">

        {/* Icon */}
        <div className={`w-16 h-16 rounded-full flex items-center justify-center mb-6 transition-colors duration-500 ${verified ? 'bg-green-50' : 'bg-blue-50'}`}>
          {verified
            ? <CheckCircle2 className="w-8 h-8 text-green-500" strokeWidth={2} />
            : <Mail className="w-7 h-7 text-blue-600" strokeWidth={2} />
          }
        </div>

        {/* Heading */}
        <h1 className="text-2xl md:text-[28px] font-bold text-gray-900 text-center mb-3 tracking-tight">
          {verified ? 'Email Verified!' : 'Check your email'}
        </h1>
        <p className="text-[14px] font-medium text-gray-500 text-center mb-8 max-w-[320px] leading-relaxed">
          {verified
            ? 'You\'re all set. Redirecting to your dashboard...'
            : <>We sent a verification link to <br /><span className="text-gray-800 font-semibold">{email}</span></>
          }
        </p>

        {!verified && (
          <>
            {/* Info Box */}
            <div className="w-full bg-slate-50 border border-slate-100 rounded-xl p-5 mb-8 flex items-start gap-4">
              <Inbox className="w-5 h-5 text-blue-500 mt-0.5 shrink-0" />
              <p className="text-[13px] text-slate-600 leading-relaxed font-medium">
                Click the link in the email to verify your account. This page will automatically update once verified.
              </p>
            </div>

            {/* Open Email Button */}
            <a
              href={`https://mail.google.com/mail/u/0/#search/from:noreply+supabase+to:${encodeURIComponent(email)}`}
              target="_blank"
              rel="noopener noreferrer"
              className="w-full h-12 rounded-xl bg-blue-600 text-white font-semibold text-[14.5px] flex items-center justify-center gap-2 hover:bg-blue-700 hover:shadow-lg hover:shadow-blue-500/25 transition-all duration-200 active:scale-[0.98] mb-6"
            >
              Open Gmail <ArrowRight className="w-[18px] h-[18px]" strokeWidth={2.5} />
            </a>

            {/* Resend Section */}
            <div className="flex flex-col items-center gap-3 w-full">
              {timer > 0 ? (
                <div className="flex items-center justify-center gap-2 px-4 py-2 rounded-full bg-slate-50 border border-slate-100">
                  <Clock className="w-3.5 h-3.5 text-slate-400" strokeWidth={2.5} />
                  <span className="text-[12px] font-medium text-slate-500 tracking-wide">
                    Resend available in{' '}
                    <span className="text-blue-600 font-semibold">{timerDisplay}</span>
                  </span>
                </div>
              ) : (
                <button
                  onClick={handleResend}
                  disabled={isResending}
                  className="text-[13.5px] font-semibold text-gray-500 hover:text-blue-600 underline underline-offset-2 transition-colors cursor-pointer disabled:opacity-50"
                >
                  {isResending ? 'Sending...' : 'Resend verification email'}
                </button>
              )}
            </div>

            {/* Footer Help */}
            <p className="text-[12px] text-slate-400 text-center mt-8 leading-relaxed">
              Wrong email?{' '}
              <Link to="/signup" className="text-blue-500 hover:underline font-semibold">
                Go back and sign up again
              </Link>
            </p>
          </>
        )}
      </div>
        </div>
      </div>
    </AuthLayout>
  );
}
