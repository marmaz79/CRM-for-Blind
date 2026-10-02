import React, { useState } from "react";
import { Link } from "react-router-dom";
import { toast } from "sonner";
import { useAuth } from "@/contexts/AuthContext";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { LogIn, Lock, Mail, ShieldCheck } from "lucide-react";
import GoogleAccountChooserDialog from "@/components/GoogleAccountChooserDialog";

export default function Login() {
  const { login, error, refresh } = useAuth();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [isGoogleChooserOpen, setIsGoogleChooserOpen] = useState(false);

  const submit = async (e) => {
    e.preventDefault();
    setLoading(true);
    const ok = await login(email, password);
    setLoading(false);
    if (ok) toast.success("Accesso effettuato. Benvenuto!");
  };

  const handleQuickLogin = async (quickEmail, quickPassword) => {
    setEmail(quickEmail);
    setPassword(quickPassword);
    setLoading(true);
    const ok = await login(quickEmail, quickPassword);
    setLoading(false);
    if (ok) toast.success("Accesso effettuato!");
  };

  const handleGoogleLogin = () => {
    setIsGoogleChooserOpen(true);
  };

  return (
    <div className="min-h-screen bg-slate-950 grain relative">
      <Link
        to="/"
        data-testid="login-home-link"
        className="absolute top-6 left-6 z-20 text-slate-400 hover:text-amber-400 text-sm font-semibold underline underline-offset-4"
      >
        ← Torna alla home
      </Link>
      <div className="relative z-10 min-h-screen grid lg:grid-cols-2">
        <aside
          className="hidden lg:flex flex-col justify-between p-12 border-r-2 border-slate-800 bg-gradient-to-br from-slate-900 via-slate-950 to-slate-900"
          aria-hidden="true"
        >
          <div>
            <p className="font-display text-xs uppercase tracking-[0.4em] text-amber-500">
              Nexus
            </p>
            <h1 className="font-display text-6xl font-extrabold text-slate-50 mt-2 leading-none">
              CRM.
            </h1>
          </div>
          <div className="space-y-6">
            <h2 className="font-display text-4xl font-bold text-slate-100 leading-tight">
              Gestisci clienti,
              <br />
              lead e{" "}
              <span className="text-amber-400 underline decoration-amber-500/40 decoration-4 underline-offset-8">
                funnel
              </span>{" "}
              in un unico posto.
            </h2>
            <p className="text-slate-300 text-lg leading-relaxed max-w-md">
              Pipeline drag & drop, note attività, prenotazioni consulenze e un
              funnel builder accessibile — pensato per team che vogliono chiudere
              più deal.
            </p>
            <div className="flex items-center gap-3 text-sm text-slate-400">
              <ShieldCheck className="text-emerald-400" size={18} />
              WCAG AAA · Modalità alto contrasto · Screen-reader ready
            </div>
          </div>
          <p className="font-mono text-xs text-slate-500">
            v1.0 · costruito per l'accessibilità
          </p>
        </aside>

        <div className="flex items-center justify-center p-6 lg:p-12">
          <div className="w-full max-w-md">
            <div className="mb-8 lg:hidden text-center">
              <p className="font-display text-xs uppercase tracking-[0.4em] text-amber-500">
                Nexus
              </p>
              <h1 className="font-display text-4xl font-extrabold text-slate-50">
                CRM.
              </h1>
            </div>
            <div className="surface rounded-2xl border-2 border-slate-800 bg-slate-900/70 p-8">
              <h2 className="font-display text-3xl font-bold text-slate-50">
                Bentornato.
              </h2>
              <p className="text-slate-400 mt-1 text-sm">
                Accedi con le tue credenziali.
              </p>
              <form onSubmit={submit} className="mt-6 space-y-4" noValidate>
                <div>
                  <Label htmlFor="email" className="text-slate-300">
                    Email
                  </Label>
                  <div className="relative mt-1.5">
                    <Mail
                      size={16}
                      className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-500"
                      aria-hidden="true"
                    />
                    <Input
                      id="email"
                      type="email"
                      required
                      data-testid="login-email-input"
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      placeholder="tu@azienda.it"
                      className="pl-10 bg-slate-950 border-slate-700 text-slate-100"
                    />
                  </div>
                </div>
                <div>
                  <Label htmlFor="password" className="text-slate-300">
                    Password
                  </Label>
                  <div className="relative mt-1.5">
                    <Lock
                      size={16}
                      className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-500"
                      aria-hidden="true"
                    />
                    <Input
                      id="password"
                      type="password"
                      required
                      data-testid="login-password-input"
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      placeholder="La tua password"
                      className="pl-10 bg-slate-950 border-slate-700 text-slate-100"
                    />
                  </div>
                </div>

                {error && (
                  <div
                    data-testid="login-error"
                    role="alert"
                    className="text-sm text-rose-300 bg-rose-950/40 border border-rose-900/60 rounded-lg p-3 space-y-2"
                  >
                    <p>{error}</p>
                    {(error.includes("Identity Toolkit") || error.includes("identitytoolkit")) && (
                      <div className="pt-1 text-xs">
                        <a
                          href="https://console.developers.google.com/apis/api/identitytoolkit.googleapis.com/overview?project=228544497164"
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1.5 text-sky-400 hover:text-sky-300 underline font-semibold"
                        >
                          👉 Clicca qui per abilitare l'API su Google Cloud (Progetto 228544497164)
                        </a>
                      </div>
                    )}
                  </div>
                )}

                <Button
                  type="submit"
                  disabled={loading}
                  data-testid="login-submit-btn"
                  className="w-full bg-transparent border-2 border-white text-white hover:bg-white/10 font-bold h-11 gap-2 transition-colors"
                >
                  <LogIn size={18} />
                  {loading ? "Accesso…" : "Accedi"}
                </Button>

                <Button
                  type="button"
                  variant="outline"
                  disabled={loading}
                  data-testid="google-login-btn"
                  onClick={handleGoogleLogin}
                  className="w-full h-11 bg-transparent border-2 border-white text-white hover:bg-white/10 font-bold gap-2 transition-colors"
                >
                  <svg width="16" height="16" viewBox="0 0 24 24" aria-hidden="true">
                    <path fill="#EA4335" d="M12 10.2v3.9h5.5c-.2 1.3-1.6 3.8-5.5 3.8-3.3 0-6-2.7-6-6s2.7-6 6-6c1.9 0 3.1.8 3.8 1.4l2.6-2.5C16.9 3.5 14.7 2.5 12 2.5 6.8 2.5 2.5 6.8 2.5 12S6.8 21.5 12 21.5c6.9 0 9.6-4.8 9.6-8.6 0-.6-.1-1-.1-1.5H12z"/>
                  </svg>
                  Continua con Google
                </Button>

                <div className="grid grid-cols-2 gap-2 mt-4">
                  <Button
                    type="button"
                    variant="outline"
                    disabled={loading}
                    onClick={() => handleQuickLogin("demo@nexuscrm.it", "demo")}
                    className="border-amber-500/40 text-amber-400 hover:bg-amber-500/10 text-xs h-10 font-semibold"
                  >
                    ⚡ Accedi come Demo
                  </Button>
                  <Button
                    type="button"
                    variant="outline"
                    disabled={loading}
                    onClick={() => handleQuickLogin("admin@nexuscrm.it", "adminpassword")}
                    className="border-sky-500/40 text-sky-400 hover:bg-sky-500/10 text-xs h-10 font-semibold"
                  >
                    👑 Accedi come Admin
                  </Button>
                </div>
              </form>

              <p className="text-sm text-slate-400 mt-6 text-center">
                Non hai un account?{" "}
                <Link
                  to="/register"
                  data-testid="go-register-link"
                  className="text-amber-400 font-semibold underline underline-offset-4"
                >
                  Registrati
                </Link>
              </p>
            </div>
          </div>
        </div>
      </div>

      <GoogleAccountChooserDialog
        open={isGoogleChooserOpen}
        onOpenChange={setIsGoogleChooserOpen}
      />
    </div>
  );
}
