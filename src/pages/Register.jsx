import React, { useState } from "react";
import { Link } from "react-router-dom";
import { toast } from "sonner";
import { useAuth } from "@/contexts/AuthContext";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { UserPlus, LogIn } from "lucide-react";

export default function Register() {
  const { register, error } = useAuth();
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);

  const submit = async (e) => {
    e.preventDefault();
    setLoading(true);
    const ok = await register(name, email, password);
    setLoading(false);
    if (ok) toast.success("Account creato. Benvenuto in Nexus CRM!");
  };

  return (
    <div className="min-h-screen bg-slate-950 grain flex items-center justify-center p-6">
      <div className="relative z-10 w-full max-w-md">
        <div className="text-center mb-8">
          <p className="font-display text-xs uppercase tracking-[0.4em] text-amber-500">
            Nexus
          </p>
          <h1 className="font-display text-4xl font-extrabold text-slate-50">
            CRM.
          </h1>
        </div>
        <div className="rounded-2xl border-2 border-slate-800 bg-slate-900/70 p-8">
          <h2 className="font-display text-3xl font-bold text-slate-50">
            Crea il tuo account.
          </h2>
          <p className="text-slate-400 mt-1 text-sm">
            Bastano pochi secondi per iniziare.
          </p>
          <form onSubmit={submit} className="mt-6 space-y-4" noValidate>
            <div>
              <Label htmlFor="name" className="text-slate-300">Nome completo</Label>
              <Input
                id="name"
                data-testid="register-name-input"
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Es. Mario Rossi"
                className="mt-1.5 bg-slate-950 border-slate-700 text-slate-100"
              />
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
                className="mt-1.5 bg-slate-950 border-slate-700 text-slate-100"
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
                className="mt-1.5 bg-slate-950 border-slate-700 text-slate-100"
              />
            </div>
            {error && (
              <div role="alert" data-testid="register-error" className="text-sm text-rose-300 bg-rose-950/40 border border-rose-900/60 rounded-lg px-3 py-2">
                {error}
              </div>
            )}
            <Button
              type="submit"
              disabled={loading}
              data-testid="register-submit-btn"
              className="w-full bg-transparent border-2 border-white text-white hover:bg-white/10 font-bold h-11 gap-2 transition-colors"
            >
              <UserPlus size={18} />
              {loading ? "Creazione…" : "Crea account"}
            </Button>

            <div className="relative my-4">
              <div className="absolute inset-0 flex items-center">
                <div className="w-full border-t border-slate-800" />
              </div>
              <div className="relative flex justify-center text-xs uppercase">
                <span className="bg-slate-900 px-2 text-slate-400">
                  Hai già un account?
                </span>
              </div>
            </div>

            <Button
              asChild
              type="button"
              variant="outline"
              data-testid="go-login-btn"
              className="w-full bg-transparent border-2 border-white text-white hover:bg-white/10 font-bold h-11 gap-2 transition-colors"
            >
              <Link to="/login">
                <LogIn size={18} />
                Accedi
              </Link>
            </Button>
          </form>
        </div>
      </div>
    </div>
  );
}
