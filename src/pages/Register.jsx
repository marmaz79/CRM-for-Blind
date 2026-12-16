import React, { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { toast } from "sonner";
import { useAuth } from "@/contexts/AuthContext";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { UserPlus } from "lucide-react";

export default function Register() {
  const navigate = useNavigate();
  const { register, loginWithGoogle, error: apiError } = useAuth();
  const [nome, setNome] = useState("");
  const [cognome, setCognome] = useState("");
  const [email, setEmail] = useState("");
  const [confirmEmail, setConfirmEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [localError, setLocalError] = useState("");
  const [loading, setLoading] = useState(false);
  const [googleLoading, setGoogleLoading] = useState(false);
  const [gdprConsent, setGdprConsent] = useState(false);

  const handleGoogleRegister = async () => {
    setGoogleLoading(true);
    const res = await loginWithGoogle();
    setGoogleLoading(false);
    if (res?.ok) {
      toast.success("Accesso ed iscrizione effettuati con Google!");
      navigate("/dashboard", { replace: true });
    } else if (res?.error) {
      toast.error(res.error, { duration: 6000 });
    }
  };

  const submit = async (e) => {
    e.preventDefault();
    setLocalError("");

    if (!nome.trim()) {
      setLocalError("Inserisci il nome.");
      return;
    }
    if (!cognome.trim()) {
      setLocalError("Inserisci il cognome.");
      return;
    }
    if (!email.trim()) {
      setLocalError("Inserisci l'indirizzo email.");
      return;
    }
    if (email.trim().toLowerCase() !== confirmEmail.trim().toLowerCase()) {
      setLocalError("Le email inserite non coincidono.");
      return;
    }
    if (password.length < 6) {
      setLocalError("La password deve contenere almeno 6 caratteri.");
      return;
    }
    if (password !== confirmPassword) {
      setLocalError("Le password inserite non coincidono.");
      return;
    }
    if (!gdprConsent) {
      setLocalError(
        "Devi accettare l'Informativa sulla Privacy (GDPR) per creare un account."
      );
      return;
    }

    setLoading(true);
    const fullName = `${nome.trim()} ${cognome.trim()}`;
    const ok = await register(fullName, email.trim(), password, {
      nome: nome.trim(),
      cognome: cognome.trim(),
      confirmEmail: confirmEmail.trim(),
      confirmPassword,
      gdprConsent: true,
      gdprConsentAt: new Date().toISOString(),
      gdprPolicyVersion: "2026-01",
    });
    setLoading(false);
    if (ok) {
      toast.success("Account creato. Benvenuto in Rinascita CRM!");
      navigate("/dashboard", { replace: true });
    }
  };

  const currentError = localError || apiError;

  return (
    <div className="min-h-screen bg-slate-950 grain flex items-center justify-center p-6 py-12 relative">
      <Link
        to="/"
        data-testid="register-home-link"
        className="absolute top-6 left-6 z-20 text-slate-400 hover:text-amber-400 text-sm font-semibold underline underline-offset-4"
      >
        ← Torna alla home
      </Link>
      <div className="relative z-10 w-full max-w-md">
        <div className="text-center mb-8">
          <p className="font-display text-xs uppercase tracking-[0.4em] text-amber-500">
            Rinascita
          </p>
          <h1 className="font-display text-4xl font-extrabold text-slate-50">
            CRM.
          </h1>
        </div>
        <div className="rounded-2xl border-2 border-slate-800 bg-slate-900/70 p-8 shadow-xl">
          <h2 className="font-display text-3xl font-bold text-slate-50">
            Crea il tuo account.
          </h2>
          <p className="text-slate-400 mt-1 text-sm">
            Inserisci i tuoi dati per registrarti.
          </p>
          <form onSubmit={submit} className="mt-6 space-y-4" noValidate>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <Label htmlFor="nome" className="text-slate-300">Nome</Label>
                <Input
                  id="nome"
                  data-testid="register-nome-input"
                  required
                  value={nome}
                  onChange={(e) => setNome(e.target.value)}
                  placeholder="Es. Mario"
                  className="mt-1.5 bg-slate-950 border border-white text-slate-100 placeholder:text-white placeholder:text-opacity-90 focus-visible:ring-white focus-visible:border-white"
                />
              </div>
              <div>
                <Label htmlFor="cognome" className="text-slate-300">Cognome</Label>
                <Input
                  id="cognome"
                  data-testid="register-cognome-input"
                  required
                  value={cognome}
                  onChange={(e) => setCognome(e.target.value)}
                  placeholder="Es. Rossi"
                  className="mt-1.5 bg-slate-950 border border-white text-slate-100 placeholder:text-white placeholder:text-opacity-90 focus-visible:ring-white focus-visible:border-white"
                />
              </div>
            </div>

            <div>
              <Label htmlFor="email" className="text-slate-300">Email</Label>
              <Input
                id="email"
                type="email"
                required
                data-testid="register-email-input"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="tu@azienda.it"
                className="mt-1.5 bg-slate-950 border border-white text-slate-100 placeholder:text-white placeholder:text-opacity-90 focus-visible:ring-white focus-visible:border-white"
              />
            </div>

            <div>
              <Label htmlFor="confirmEmail" className="text-slate-300">Conferma Email</Label>
              <Input
                id="confirmEmail"
                type="email"
                required
                data-testid="register-confirm-email-input"
                value={confirmEmail}
                onChange={(e) => setConfirmEmail(e.target.value)}
                placeholder="Conferma la tua email"
                className="mt-1.5 bg-slate-950 border border-white text-slate-100 placeholder:text-white placeholder:text-opacity-90 focus-visible:ring-white focus-visible:border-white"
              />
            </div>

            <div>
              <Label htmlFor="password" className="text-slate-300">Password (min 6)</Label>
              <Input
                id="password"
                type="password"
                required
                minLength={6}
                data-testid="register-password-input"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Crea una password"
                className="mt-1.5 bg-slate-950 border border-white text-slate-100 placeholder:text-white placeholder:text-opacity-90 focus-visible:ring-white focus-visible:border-white"
              />
            </div>

            <div>
              <Label htmlFor="confirmPassword" className="text-slate-300">Conferma Password</Label>
              <Input
                id="confirmPassword"
                type="password"
                required
                minLength={6}
                data-testid="register-confirm-password-input"
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                placeholder="Ripeti la tua password"
                className="mt-1.5 bg-slate-950 border border-white text-slate-100 placeholder:text-white placeholder:text-opacity-90 focus-visible:ring-white focus-visible:border-white"
              />
            </div>

            <label
              htmlFor="register-gdpr"
              className="flex items-start gap-2.5 text-xs text-slate-300 leading-relaxed cursor-pointer pt-1"
            >
              <input
                id="register-gdpr"
                type="checkbox"
                required
                checked={gdprConsent}
                onChange={(e) => setGdprConsent(e.target.checked)}
                data-testid="register-gdpr-checkbox"
                className="mt-0.5 h-4 w-4 rounded border-slate-500 accent-amber-500 shrink-0"
              />
              <span>
                Ho letto l&apos;
                <Link
                  to="/privacy"
                  className="text-amber-400 underline underline-offset-2 font-semibold"
                >
                  Informativa sulla Privacy (GDPR)
                </Link>{" "}
                e acconsento al trattamento dei miei dati personali per la creazione e gestione dell&apos;account. *
              </span>
            </label>

            {currentError && (
              <div role="alert" data-testid="register-error" className="text-sm text-rose-300 bg-rose-950/40 border border-rose-900/60 rounded-lg px-3 py-2">
                {currentError}
              </div>
            )}

            <Button
              type="submit"
              disabled={loading}
              data-testid="register-submit-btn"
              className="w-full bg-transparent border-2 border-white text-white hover:bg-white/10 font-bold h-11 gap-2 transition-colors mt-2"
            >
              <UserPlus size={18} />
              {loading ? "Creazione…" : "Crea account"}
            </Button>

            <div className="relative my-3">
              <div className="absolute inset-0 flex items-center">
                <div className="w-full border-t border-slate-800" />
              </div>
              <div className="relative flex justify-center text-xs uppercase">
                <span className="bg-slate-900 px-2 text-slate-400">oppure</span>
              </div>
            </div>

            <div className="block">
              <Button
                type="button"
                variant="outline"
                disabled={loading || googleLoading}
                data-testid="register-google-btn"
                onClick={handleGoogleRegister}
                className="w-full h-11 bg-transparent border-2 border-white text-white hover:bg-white/10 font-bold gap-2 transition-colors"
              >
                <svg width="16" height="16" viewBox="0 0 24 24" aria-hidden="true">
                  <path fill="#EA4335" d="M12 10.2v3.9h5.5c-.2 1.3-1.6 3.8-5.5 3.8-3.3 0-6-2.7-6-6s2.7-6 6-6c1.9 0 3.1.8 3.8 1.4l2.6-2.5C16.9 3.5 14.7 2.5 12 2.5 6.8 2.5 2.5 6.8 2.5 12S6.8 21.5 12 21.5c6.9 0 9.6-4.8 9.6-8.6 0-.6-.1-1-.1-1.5H12z"/>
                </svg>
                {googleLoading ? "Connessione a Google…" : "Registrati con Google"}
              </Button>
            </div>
          </form>

          <p className="text-sm text-slate-400 mt-6 text-center">
            Hai già un account?{" "}
            <Link
              to="/login"
              data-testid="go-login-link"
              className="text-white hover:underline font-semibold"
            >
              Accedi
            </Link>
          </p>
        </div>
      </div>
    </div>
  );
}
