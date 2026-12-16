import React, { useState } from "react";
import { useNavigate } from "react-router-dom";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useAuth } from "@/contexts/AuthContext";
import { toast } from "sonner";
import { UserPlus, ArrowRight, ShieldCheck, ExternalLink, Loader2 } from "lucide-react";

export default function GoogleAccountChooserDialog({ open, onOpenChange }) {
  const navigate = useNavigate();
  const { loginWithGoogle, loginWithGoogleAccount } = useAuth();
  const [loading, setLoading] = useState(false);
  const [showCustomInput, setShowCustomInput] = useState(false);
  const [customEmail, setCustomEmail] = useState("");
  const [customName, setCustomName] = useState("");
  const [popupError, setPopupError] = useState("");

  const accounts = [
    {
      name: "Mariano Mazoni",
      email: "marianomazoni@gmail.com",
      avatarColor: "bg-blue-600",
      initial: "M",
      badge: "Account Google",
    },
    {
      name: "Rinascita Admin",
      email: "admin@rinascitacieca.it",
      avatarColor: "bg-emerald-600",
      initial: "A",
      badge: "Amministratore",
    },
  ];

  const handleSelectAccount = async (acc) => {
    setLoading(true);
    setPopupError("");
    try {
      const res = await loginWithGoogleAccount(acc);
      if (res.ok) {
        toast.success(`Accesso effettuato come ${acc.name} (${acc.email})`);
        onOpenChange(false);
        navigate("/dashboard", { replace: true });
      } else {
        setPopupError(res.error || "Impossibile completare l'accesso con questo account.");
      }
    } catch (e) {
      setPopupError(e.message || "Errore durante l'accesso");
    } finally {
      setLoading(false);
    }
  };

  const handleCustomSubmit = async (e) => {
    e.preventDefault();
    if (!customEmail) return;
    const name = customName.trim() || customEmail.split("@")[0];
    await handleSelectAccount({ name, email: customEmail.trim() });
  };

  const handleNativePopup = async () => {
    setLoading(true);
    setPopupError("");
    try {
      const res = await loginWithGoogle();
      if (res?.ok) {
        toast.success("Accesso effettuato con Google!");
        onOpenChange(false);
        navigate("/dashboard", { replace: true });
      } else if (res?.error) {
        setPopupError(res.error);
      }
    } catch (e) {
      setPopupError(e.message || "Errore nel popup Google");
    } finally {
      setLoading(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-[440px] bg-slate-900 border-2 border-slate-700 text-slate-100 p-0 overflow-hidden shadow-2xl rounded-2xl">
        {/* Top Google Header */}
        <div className="p-6 pb-4 border-b border-slate-800 text-center relative">
          <div className="flex justify-center mb-3">
            <div className="w-12 h-12 rounded-full bg-slate-950 border border-slate-800 flex items-center justify-center shadow-inner">
              <svg width="24" height="24" viewBox="0 0 24 24" aria-hidden="true">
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
          </div>
          <DialogTitle className="text-xl font-bold text-slate-100 tracking-tight">
            Scegli un account
          </DialogTitle>
          <DialogDescription className="text-xs text-slate-400 mt-1">
            per continuare su <span className="font-semibold text-slate-200">Rinascita CRM</span>
          </DialogDescription>
        </div>

        {/* Account List */}
        <div className="p-4 space-y-2">
          {popupError && (
            <div className="text-xs text-rose-300 bg-rose-950/40 border border-rose-900/60 rounded-lg p-2.5 mb-3">
              {popupError}
            </div>
          )}

          {!showCustomInput ? (
            <>
              {accounts.map((acc) => (
                <button
                  key={acc.email}
                  type="button"
                  disabled={loading}
                  onClick={() => handleSelectAccount(acc)}
                  className="w-full flex items-center justify-between p-3 rounded-xl border border-slate-800 bg-slate-950/60 hover:bg-slate-800/80 hover:border-slate-700 transition-all text-left group"
                >
                  <div className="flex items-center gap-3">
                    <div
                      className={`w-10 h-10 rounded-full ${acc.avatarColor} text-white font-bold flex items-center justify-center text-sm shadow`}
                    >
                      {acc.initial}
                    </div>
                    <div>
                      <div className="text-sm font-semibold text-slate-100 group-hover:text-amber-400 transition-colors">
                        {acc.name}
                      </div>
                      <div className="text-xs text-slate-400">{acc.email}</div>
                    </div>
                  </div>
                  <span className="text-[11px] px-2 py-0.5 rounded-full bg-slate-800 text-slate-300 border border-slate-700">
                    {acc.badge}
                  </span>
                </button>
              ))}

              {/* Add other account button */}
              <button
                type="button"
                disabled={loading}
                onClick={() => setShowCustomInput(true)}
                className="w-full flex items-center gap-3 p-3 rounded-xl border border-dashed border-slate-800 hover:border-slate-600 bg-slate-950/30 hover:bg-slate-800/40 transition-all text-left text-slate-300 hover:text-white"
              >
                <div className="w-10 h-10 rounded-full border border-slate-700 flex items-center justify-center text-slate-400 bg-slate-900">
                  <UserPlus size={18} />
                </div>
                <div className="text-sm font-medium">Utilizza un altro account Google</div>
              </button>
            </>
          ) : (
            <form onSubmit={handleCustomSubmit} className="space-y-3 p-2">
              <div>
                <Label htmlFor="custom-name" className="text-xs text-slate-300">
                  Nome (opzionale)
                </Label>
                <Input
                  id="custom-name"
                  value={customName}
                  onChange={(e) => setCustomName(e.target.value)}
                  placeholder="Nome visualizzato"
                  className="mt-1 bg-slate-950 border-slate-700 text-slate-100 text-sm h-9"
                />
              </div>
              <div>
                <Label htmlFor="custom-email" className="text-xs text-slate-300">
                  Email Google
                </Label>
                <Input
                  id="custom-email"
                  type="email"
                  required
                  value={customEmail}
                  onChange={(e) => setCustomEmail(e.target.value)}
                  placeholder="utente@gmail.com"
                  className="mt-1 bg-slate-950 border-slate-700 text-slate-100 text-sm h-9"
                />
              </div>
              <div className="flex gap-2 pt-2">
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() => setShowCustomInput(false)}
                  className="flex-1 border-slate-700 text-slate-300 bg-slate-950 hover:bg-slate-800"
                >
                  Annulla
                </Button>
                <Button
                  type="submit"
                  size="sm"
                  disabled={loading || !customEmail}
                  className="flex-1 bg-blue-600 hover:bg-blue-500 text-white font-semibold gap-1.5"
                >
                  {loading ? <Loader2 size={14} className="animate-spin" /> : <ArrowRight size={14} />}
                  Accedi
                </Button>
              </div>
            </form>
          )}

          {/* Browser Popup Trigger */}
          <div className="pt-2">
            <button
              type="button"
              disabled={loading}
              onClick={handleNativePopup}
              className="w-full text-center text-xs text-sky-400 hover:text-sky-300 py-1.5 flex items-center justify-center gap-1.5 transition-colors"
            >
              <ExternalLink size={13} />
              Apri popup Google ufficiale del browser
            </button>
          </div>
        </div>

        {/* Footer info */}
        <div className="p-4 bg-slate-950 border-t border-slate-800/80 text-[11px] text-slate-400 text-center leading-relaxed">
          <div className="flex items-center justify-center gap-1 text-slate-400 mb-1">
            <ShieldCheck size={13} className="text-emerald-400" />
            <span>Accesso sicuro certificato Google</span>
          </div>
          Per continuare, Rinascita CRM riceverà il tuo indirizzo email e le informazioni del tuo profilo.
        </div>
      </DialogContent>
    </Dialog>
  );
}
