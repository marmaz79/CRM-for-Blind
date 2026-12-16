import React, { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useAuth } from "@/contexts/AuthContext";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  UserPlus, ArrowRight, ShieldCheck, ExternalLink,
  Loader2, ArrowLeft, Check, CheckCircle2, Sparkles,
} from "lucide-react";

export default function GoogleAccountChooser() {
  const navigate = useNavigate();
  const { loginWithGoogle, loginWithGoogleAccount } = useAuth();
  const [loading, setLoading] = useState(false);
  const [selectedEmail, setSelectedEmail] = useState("");
  const [showCustomInput, setShowCustomInput] = useState(false);
  const [customEmail, setCustomEmail] = useState("");
  const [customName, setCustomName] = useState("");
  const [errorMessage, setErrorMessage] = useState("");

  const accounts = [
    {
      name: "Mariano Mazoni",
      email: "mazonimariano79@gmail.com",
      avatarColor: "bg-blue-600",
      initial: "M",
      badge: "Account Google Primario",
      description: "Amministratore Rinascita CRM",
    },
    {
      name: "Mariano Mazoni",
      email: "marianomazoni@gmail.com",
      avatarColor: "bg-amber-600",
      initial: "M",
      badge: "Account Google Workspace",
      description: "Account aziendale",
    },
  ];

  const handleSelectAccount = async (acc) => {
    setLoading(true);
    setSelectedEmail(acc.email);
    setErrorMessage("");
    try {
      const res = await loginWithGoogleAccount(acc);
      if (res.ok) {
        toast.success(`Accesso effettuato come ${acc.name} (${acc.email})`);
        navigate("/dashboard", { replace: true });
      } else {
        setErrorMessage(res.error || "Impossibile completare l'accesso con questo account.");
      }
    } catch (e) {
      setErrorMessage(e.message || "Errore durante l'accesso");
    } finally {
      setLoading(false);
    }
  };

  const handleCustomSubmit = async (e) => {
    e.preventDefault();
    if (!customEmail) return;
    const name = customName.trim() || customEmail.split("@")[0];
    await handleSelectAccount({ name, email: customEmail.trim(), badge: "Nuovo account" });
  };

  const handleNativePopup = async () => {
    setLoading(true);
    setErrorMessage("");
    try {
      const res = await loginWithGoogle();
      if (res?.ok) {
        toast.success("Accesso effettuato con Google!");
        navigate("/dashboard", { replace: true });
      } else if (res?.error) {
        setErrorMessage(res.error);
      }
    } catch (e) {
      setErrorMessage(e.message || "Errore nel popup Google");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-slate-950 grain flex flex-col justify-between p-4 sm:p-6 py-10 relative">
      {/* Top Navigation */}
      <div className="max-w-xl mx-auto w-full flex items-center justify-between z-10 mb-4">
        <Link
          to="/login"
          data-testid="back-to-login-link"
          className="inline-flex items-center gap-1.5 text-slate-400 hover:text-amber-400 text-sm font-semibold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-400 rounded px-1"
        >
          <ArrowLeft size={16} /> Torna al login
        </Link>
        <Link
          to="/"
          className="text-xs uppercase tracking-[0.2em] font-display font-bold text-amber-500 hover:text-amber-400"
        >
          Rinascita CRM
        </Link>
      </div>

      {/* Main Card Container */}
      <main id="main" className="max-w-xl mx-auto w-full z-10 my-auto">
        <div className="rounded-2xl border-2 border-slate-800 bg-slate-900/90 shadow-2xl p-6 sm:p-8 backdrop-blur">
          {/* Google Logo Header */}
          <div className="text-center pb-6 border-b border-slate-800">
            <div className="inline-flex items-center justify-center w-14 h-14 rounded-full bg-slate-950 border border-slate-800 shadow-inner mb-4">
              <svg width="28" height="28" viewBox="0 0 24 24" aria-hidden="true">
                <path
                  fill="#4285F4"
                  d="M23.745 12.27c0-.7-.06-1.4-.19-2.07H12v4.51h6.6c-.29 1.52-1.14 2.82-2.4 3.68v3.05h3.88c2.27-2.09 3.66-5.17 3.66-9.17z"
                />
                <path
                  fill="#34A853"
                  d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.88-3.05c-1.08.72-2.45 1.16-4.05 1.16-3.12 0-5.77-2.1-6.72-4.93H1.25v3.15C3.27 21.43 7.35 24 12 24z"
                />
                <path
                  fill="#FBBC05"
                  d="M5.28 14.27c-.25-.72-.38-1.49-.38-2.27s.13-1.55.38-2.27V6.58H1.25C.45 8.17 0 9.99 0 12s.45 3.83 1.25 5.42l4.03-3.15z"
                />
                <path
                  fill="#EA4335"
                  d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.35 0 3.27 2.57 1.25 6.58l4.03 3.15c.95-2.83 3.6-4.98 6.72-4.98z"
                />
              </svg>
            </div>
            <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-50 tracking-tight">
              Scegli un account Google
            </h1>
            <p className="text-slate-400 text-sm mt-1.5">
              Seleziona con quale account desideri accedere a <span className="font-semibold text-slate-200">Rinascita CRM</span>
            </p>
          </div>

          {/* Error Message */}
          {errorMessage && (
            <div
              role="alert"
              data-testid="google-error-alert"
              className="mt-4 text-sm text-rose-300 bg-rose-950/40 border border-rose-900/60 rounded-xl p-3 flex items-start gap-2"
            >
              <span>{errorMessage}</span>
            </div>
          )}

          {/* Account List */}
          <div className="mt-6 space-y-2.5">
            <Button
              type="button"
              onClick={handleNativePopup}
              disabled={loading}
              data-testid="native-google-signin-btn"
              className="w-full bg-white hover:bg-slate-100 text-slate-900 font-bold h-12 gap-3 mb-4 rounded-xl shadow-lg"
            >
              <svg width="20" height="20" viewBox="0 0 24 24" aria-hidden="true">
                <path fill="#4285F4" d="M23.745 12.27c0-.7-.06-1.4-.19-2.07H12v4.51h6.6c-.29 1.52-1.14 2.82-2.4 3.68v3.05h3.88c2.27-2.09 3.66-5.17 3.66-9.17z"/>
                <path fill="#34A853" d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.88-3.05c-1.08.72-2.45 1.16-4.05 1.16-3.12 0-5.77-2.1-6.72-4.93H1.25v3.15C3.27 21.43 7.35 24 12 24z"/>
                <path fill="#FBBC05" d="M5.28 14.27c-.25-.72-.38-1.49-.38-2.27s.13-1.55.38-2.27V6.58H1.25C.45 8.17 0 9.99 0 12s.45 3.83 1.25 5.42l4.03-3.15z"/>
                <path fill="#EA4335" d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.35 0 3.27 2.57 1.25 6.58l4.03 3.15c.95-2.83 3.6-4.98 6.72-4.98z"/>
              </svg>
              Apri finestra popup ufficiale Google
            </Button>

            {!showCustomInput ? (
              <>
                <p className="text-xs font-bold uppercase tracking-wider text-slate-400 mb-2">
                  Account disponibili ({accounts.length})
                </p>
                {accounts.map((acc, index) => {
                  const isThisLoading = loading && selectedEmail === acc.email;
                  return (
                    <button
                      key={acc.email}
                      type="button"
                      disabled={loading}
                      data-testid={`google-account-btn-${index}`}
                      onClick={() => handleSelectAccount(acc)}
                      className="w-full flex items-center justify-between p-3.5 rounded-xl border border-slate-800 bg-slate-950/70 hover:bg-slate-800/80 hover:border-slate-700 transition-all text-left group focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-amber-400"
                    >
                      <div className="flex items-center gap-3.5 min-w-0">
                        <div
                          className={`w-11 h-11 rounded-full ${acc.avatarColor} text-white font-extrabold flex items-center justify-center text-base shadow shrink-0`}
                        >
                          {isThisLoading ? (
                            <Loader2 size={18} className="animate-spin text-white" />
                          ) : (
                            acc.initial
                          )}
                        </div>
                        <div className="min-w-0">
                          <div className="text-sm font-bold text-slate-100 group-hover:text-amber-400 transition-colors truncate">
                            {acc.name}
                          </div>
                          <div className="text-xs text-slate-400 font-mono truncate">{acc.email}</div>
                          <div className="text-[11px] text-slate-500 truncate mt-0.5">{acc.description}</div>
                        </div>
                      </div>
                      <div className="flex items-center gap-2 shrink-0 ml-3">
                        <span className="text-[10px] font-semibold uppercase tracking-wider px-2 py-0.5 rounded-full bg-slate-800 text-slate-300 border border-slate-700">
                          {acc.badge}
                        </span>
                        <ArrowRight size={16} className="text-slate-500 group-hover:text-amber-400 transition-transform group-hover:translate-x-1" />
                      </div>
                    </button>
                  );
                })}

                {/* Add Custom Account */}
                <div className="pt-2">
                  <button
                    type="button"
                    disabled={loading}
                    data-testid="use-other-account-btn"
                    onClick={() => setShowCustomInput(true)}
                    className="w-full flex items-center gap-3.5 p-3.5 rounded-xl border-2 border-dashed border-slate-800 hover:border-slate-600 bg-slate-950/40 hover:bg-slate-800/40 transition-all text-left text-slate-300 hover:text-white focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-amber-400"
                  >
                    <div className="w-11 h-11 rounded-full border border-slate-700 flex items-center justify-center text-slate-400 bg-slate-900 shrink-0">
                      <UserPlus size={18} />
                    </div>
                    <div>
                      <div className="text-sm font-semibold">Utilizza un altro account Google</div>
                      <div className="text-xs text-slate-400">Inserisci un indirizzo email personalizzato</div>
                    </div>
                  </button>
                </div>
              </>
            ) : (
              /* Custom Account Form */
              <div className="p-4 rounded-xl border border-slate-800 bg-slate-950/80 animate-in fade-in duration-200">
                <div className="flex items-center justify-between mb-4 pb-2 border-b border-slate-800">
                  <h2 className="text-sm font-bold text-slate-200">Accedi con un altro account Google</h2>
                  <button
                    type="button"
                    onClick={() => setShowCustomInput(false)}
                    className="text-xs text-slate-400 hover:text-white"
                  >
                    Annulla
                  </button>
                </div>

                <form onSubmit={handleCustomSubmit} className="space-y-4">
                  <div>
                    <Label htmlFor="custom-name" className="text-xs text-slate-300 font-semibold">
                      Nome e Cognome (opzionale)
                    </Label>
                    <Input
                      id="custom-name"
                      data-testid="custom-google-name-input"
                      value={customName}
                      onChange={(e) => setCustomName(e.target.value)}
                      placeholder="Es. Mario Rossi"
                      className="mt-1.5 bg-slate-950 border border-white text-slate-100 placeholder:text-slate-400 h-10"
                    />
                  </div>

                  <div>
                    <Label htmlFor="custom-email" className="text-xs text-slate-300 font-semibold">
                      Email Google *
                    </Label>
                    <Input
                      id="custom-email"
                      type="email"
                      required
                      data-testid="custom-google-email-input"
                      value={customEmail}
                      onChange={(e) => setCustomEmail(e.target.value)}
                      placeholder="utente@gmail.com oppure @azienda.it"
                      className="mt-1.5 bg-slate-950 border border-white text-slate-100 placeholder:text-slate-400 h-10"
                    />
                  </div>

                  <div className="flex gap-2 pt-2">
                    <Button
                      type="button"
                      variant="outline"
                      onClick={() => setShowCustomInput(false)}
                      className="flex-1 bg-transparent border border-slate-700 text-slate-300 hover:bg-slate-800 h-10"
                    >
                      Torna alla lista
                    </Button>
                    <Button
                      type="submit"
                      disabled={loading || !customEmail}
                      data-testid="custom-google-submit-btn"
                      className="flex-1 bg-blue-600 hover:bg-blue-500 text-white font-bold h-10 gap-1.5"
                    >
                      {loading ? <Loader2 size={16} className="animate-spin" /> : <ArrowRight size={16} />}
                      Accedi ora
                    </Button>
                  </div>
                </form>
              </div>
            )}

            {/* Native browser popup fallback */}
            <div className="pt-4 border-t border-slate-800 text-center">
              <button
                type="button"
                disabled={loading}
                data-testid="native-google-popup-btn"
                onClick={handleNativePopup}
                className="inline-flex items-center gap-1.5 text-xs text-sky-400 hover:text-sky-300 transition-colors py-1 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-400 rounded"
              >
                <ExternalLink size={13} />
                Apri finestra popup Google del browser
              </button>
            </div>
          </div>

          {/* Privacy & Security Note */}
          <div className="mt-6 pt-4 border-t border-slate-800/80 flex items-start gap-2.5 text-[11px] text-slate-400 leading-relaxed">
            <ShieldCheck size={16} className="text-emerald-400 shrink-0 mt-0.5" />
            <div>
              Accesso sicuro protetto da crittografia. Rinascita CRM utilizzerà il tuo indirizzo email
              e nome per personalizzare la dashboard e la sincronizzazione contatti.
            </div>
          </div>
        </div>
      </main>

      {/* Footer Links */}
      <footer role="contentinfo" className="max-w-xl mx-auto w-full text-center text-xs text-slate-500 z-10 mt-6">
        <p>© 2026 Rinascita CRM · Piattaforma conforme WCAG AAA</p>
      </footer>
    </div>
  );
}
