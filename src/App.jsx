import React from "react";
import { BrowserRouter, Routes, Route, Navigate, useLocation } from "react-router-dom";
import { Toaster } from "sonner";
import { AuthProvider, useAuth } from "@/contexts/AuthContext";
import { ThemeProvider, useThemeMode } from "@/contexts/ThemeContext";
import { ConsentProvider } from "@/contexts/ConsentContext";
import CookieConsent from "@/components/CookieConsent";
import Layout from "@/components/Layout";
import Landing from "@/pages/Landing";
import Login from "@/pages/Login";
import Register from "@/pages/Register";
import Dashboard from "@/pages/Dashboard";
import Customers from "@/pages/Customers";
import Leads from "@/pages/Leads";
import FunnelBuilder from "@/pages/FunnelBuilder";
import Payments from "@/pages/Payments";
import Bookings from "@/pages/Bookings";
import PublicBooking from "@/pages/PublicBooking";
import AuthCallback from "@/pages/AuthCallback";
import PaymentResult from "@/pages/PaymentResult";
import BookingPay from "@/pages/BookingPay";
import Reels from "@/pages/Reels";
import EmailMarketing from "@/pages/EmailMarketing";
import GoogleAccountChooser from "@/pages/GoogleAccountChooser";
import ShortcutsGuide from "@/pages/ShortcutsGuide";
import BookLinks from "@/pages/BookLinks";
import PrivacyPolicy from "@/pages/PrivacyPolicy";
import CookiePolicy from "@/pages/CookiePolicy";

const LIGHT_TOASTER_OPTIONS = {
  style: {
    background: "#FFFFFF",
    color: "#000000",
    border: "1px solid #C8B080",
  },
};

const DARK_TOASTER_OPTIONS = {
  style: {
    background: "#0B1827",
    color: "#FFFFFF",
    border: "1px solid rgba(229, 204, 155, 0.35)",
  },
};

function Protected({ children }) {
  const { user } = useAuth();
  const location = useLocation();
  if (location.state?.user) return children;
  if (user === null)
    return (
      <div
        data-testid="auth-loading"
        className="min-h-screen flex items-center justify-center text-foreground"
      >
        Verifica sessione…
      </div>
    );
  if (!user) return <Navigate to="/login" replace />;
  return children;
}

function GuestOnly({ children }) {
  const { user } = useAuth();
  if (user === null) return null;
  if (user) return <Navigate to="/dashboard" replace />;
  return children;
}

function AppRouter() {
  const location = useLocation();
  const { refresh } = useAuth();
  if (location.hash?.includes("session_id=")) {
    return <AuthCallback onDone={() => refresh()} />;
  }
  return (
    <Routes>
      <Route path="/" element={<Landing />} />
      <Route path="/acquista" element={<BookLinks />} />
      <Route path="/links" element={<BookLinks />} />
      <Route path="/ordina" element={<BookLinks />} />
      <Route path="/privacy" element={<PrivacyPolicy />} />
      <Route path="/cookie-policy" element={<CookiePolicy />} />
      <Route path="/login" element={<Login />} />
      <Route path="/login/google" element={<GoogleAccountChooser />} />
      <Route path="/auth/google" element={<GoogleAccountChooser />} />
      <Route path="/register" element={<Register />} />
      <Route path="/prenota" element={<PublicBooking />} />
      <Route path="/prenota/paga/:id" element={<BookingPay />} />
      <Route path="/payment/success" element={<PaymentResult />} />
      <Route path="/payment/cancel" element={<PaymentResult cancelled />} />
      <Route
        element={
          <Protected>
            <Layout />
          </Protected>
        }
      >
        <Route path="/dashboard" element={<Dashboard />} />
        <Route path="/clienti" element={<Customers />} />
        <Route path="/lead" element={<Leads />} />
        <Route path="/email-marketing" element={<EmailMarketing />} />
        <Route path="/funnel" element={<FunnelBuilder />} />
        <Route path="/pagamenti" element={<Payments />} />
        <Route path="/prenotazioni" element={<Bookings />} />
        <Route path="/reel" element={<Reels />} />
        <Route path="/scorciatoie" element={<ShortcutsGuide />} />
      </Route>
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
}

function AppShell() {
  const { isNightMode } = useThemeMode();
  return (
    <BrowserRouter>
      <a href="#main" className="skip-link">
        Salta al contenuto principale
      </a>
      <Toaster
        position="top-right"
        theme={isNightMode ? "dark" : "light"}
        toastOptions={isNightMode ? DARK_TOASTER_OPTIONS : LIGHT_TOASTER_OPTIONS}
      />
      <AppRouter />
      <CookieConsent />
    </BrowserRouter>
  );
}

export default function App() {
  return (
    <ConsentProvider>
      <ThemeProvider>
        <AuthProvider>
          <AppShell />
        </AuthProvider>
      </ThemeProvider>
    </ConsentProvider>
  );
}
