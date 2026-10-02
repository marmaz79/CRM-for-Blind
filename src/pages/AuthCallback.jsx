import React, { useEffect, useRef, useState } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import { toast } from "sonner";
import { api, formatApiError } from "@/lib/api";

// REMINDER: DO NOT HARDCODE THE URL, OR ADD ANY FALLBACKS OR REDIRECT URLS, THIS BREAKS THE AUTH
export default function AuthCallback({ onDone }) {
  const location = useLocation();
  const navigate = useNavigate();
  const hasProcessed = useRef(false);
  const [error, setError] = useState("");

  useEffect(() => {
    if (hasProcessed.current) return;
    hasProcessed.current = true;

    const hash = location.hash || "";
    const params = new URLSearchParams(hash.replace(/^#/, ""));
    const sessionId = params.get("session_id");
    if (!sessionId) {
      navigate("/login", { replace: true });
      return;
    }

    (async () => {
      try {
        const { data } = await api.post("/auth/google/session", { session_id: sessionId });
        // Clean the hash
        window.history.replaceState({}, "", window.location.pathname);
        if (onDone) onDone(data.user);
        toast.success(`Benvenuto, ${data.user.name}!`);
        navigate("/dashboard", { replace: true, state: { user: data.user } });
      } catch (e) {
        const msg = formatApiError(e.response?.data?.detail) || "Errore di autenticazione";
        setError(msg);
        toast.error(msg);
        setTimeout(() => navigate("/login", { replace: true }), 1800);
      }
    })();
  }, [location.hash, navigate, onDone]);

  return (
    <div
      data-testid="auth-callback"
      className="min-h-screen bg-slate-950 grain flex items-center justify-center p-6"
    >
      <div className="relative z-10 text-center">
        <div className="mx-auto w-12 h-12 border-4 border-slate-700 border-t-amber-500 rounded-full animate-spin" />
        <p className="mt-4 font-display text-lg text-slate-200">
          Accesso in corso…
        </p>
        {error && (
          <p className="mt-2 text-sm text-rose-400" role="alert">{error}</p>
        )}
      </div>
    </div>
  );
}
