import { useState, useEffect } from 'react';
import { BrowserRouter, Routes, Route, useNavigate, Navigate } from 'react-router-dom';
import { Toaster } from 'react-hot-toast';
import { AuthProvider, useAuth } from './context/AuthContext';
import { ProfileProvider } from './context/ProfileContext';
import Dashboard from './pages/Dashboard';
import BookAppointment from './pages/BookAppointment';
import PaymentPage from './pages/PaymentPage';
import AppointmentConfirmation from './pages/AppointmentConfirmation';
import MyBookings from './pages/MyBookings';
import BookingDetails from './pages/BookingDetails';
import Settings from './pages/Settings';
import TokenQueue from './pages/TokenQueue';
import Profile from './pages/Profile';
import NotificationPreferences from './pages/NotificationPreferences';
import LanguagePage from './pages/LanguagePage';
import Login from './pages/Login';
import Signup from './pages/Signup';
import VerifyOtp from './pages/VerifyOtp';
import AuthCallback from './pages/AuthCallback';
import CompleteProfile from './pages/CompleteProfile';
import AddFamilyMember from './pages/AddFamilyMember';
import Layout from './components/Layout';
import ProtectedRoute from './components/ProtectedRoute';

function RootRoute() {
  const { session, loading } = useAuth();

  if (loading) return null;

  // If there's a hash in the URL it may be a Supabase auth callback —
  // let AuthCallback handle it instead of bouncing the user to /login.
  if (!session && window.location.hash.includes('access_token')) {
    return <Navigate to={`/auth/callback${window.location.hash}`} replace />;
  }

  return session ? <Navigate to="/dashboard" replace /> : <Navigate to="/login" replace />;
}

function AppRoutes() {
  const [bookingData, setBookingData] = useState(null);
  const [confirmationData, setConfirmationData] = useState(null);
  const navigate = useNavigate();
  const { logout } = useAuth();

  const handleNavigate = (route) => {
    if (route === 'dashboard') {
      navigate('/dashboard');
    } else {
      navigate(`/${route}`);
    }
  };

  return (
    <Routes>
      {/* ── Auth Routes (public) ── */}
      <Route path="/login" element={<Login />} />
      <Route path="/signup" element={<Signup />} />
      <Route path="/verify-email" element={<VerifyOtp />} />
      <Route path="/auth/callback" element={<AuthCallback />} />

      <Route
        path="/payment"
        element={
          <PaymentPage
            bookingData={bookingData}
            onBack={() => navigate('/book')}
            onPaymentSuccess={(data) => {
              setConfirmationData(data);
              navigate('/confirmation');
            }}
          />
        }
      />

      {/* ── Dashboard Routes (Wrapped in Protected Route & Sidebar Layout) ── */}
      <Route element={<ProtectedRoute />}>
        <Route element={<Layout />}>
          <Route path="/" element={<RootRoute />} />
          <Route
          path="/dashboard"
          element={
            <Dashboard
              onBookAppointment={() => navigate('/book')}
              onNavigate={handleNavigate}
            />
          }
        />
        <Route
          path="/book"
          element={
            <BookAppointment
              onBack={() => navigate('/')}
              onProceedToPayment={(data) => {
                setBookingData(data);
                navigate('/payment');
              }}
            />
          }
        />
        <Route
          path="/payment"
          element={
            <PaymentPage
              bookingData={bookingData}
              onBack={() => navigate('/book')}
              onPaymentSuccess={(data) => {
                setConfirmationData(data);
                navigate('/confirmation');
              }}
            />
          }
        />
        <Route
          path="/confirmation"
          element={
            <AppointmentConfirmation
              confirmationData={confirmationData}
              onGoHome={() => navigate('/')}
              onBack={() => navigate('/')}
            />
          }
        />
        <Route
          path="/mybookings"
          element={
            <MyBookings
              onBack={() => navigate('/')}
            />
          }
        />
        <Route
          path="/booking-details"
          element={<BookingDetails onNavigate={handleNavigate} />}
        />
        <Route
          path="/booking-details/:id"
          element={<BookingDetails onNavigate={handleNavigate} />}
        />
        <Route
          path="/settings"
          element={
            <Settings
              onBack={() => navigate('/dashboard')}
              onLogout={async () => {
                await logout();
                navigate('/login');
              }}
            />
          }
        />
        <Route
          path="/token-queue"
          element={<TokenQueue />}
        />
        <Route
          path="/profile"
          element={<Profile />}
        />
        <Route
          path="/notification-preferences"
          element={<NotificationPreferences />}
        />
        <Route
          path="/add-family-member"
          element={<AddFamilyMember />}
        />
        <Route
          path="/complete-profile"
          element={<CompleteProfile />}
        />
        <Route
          path="/language"
          element={<LanguagePage />}
        />
      </Route>
    </Route>
  </Routes>
  );
}

function App() {
  return (
    <AuthProvider>
      <ProfileProvider>
        <Toaster position="top-right" />
        <BrowserRouter>
          <AppRoutes />
        </BrowserRouter>
      </ProfileProvider>
    </AuthProvider>
  );
}

export default App;

