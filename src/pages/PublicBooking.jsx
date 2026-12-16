import React, { useState } from "react";
import { Link } from "react-router-dom";
import { toast } from "sonner";
import { api, formatApiError } from "@/lib/api";
import { doc, setDoc } from "firebase/firestore";
import { db } from "@/lib/firebase";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Calendar } from "@/components/ui/calendar";
import { CalendarClock, Check, Sparkles, ShieldCheck } from "lucide-react";

const HOURS = ["09:00", "10:00", "11:00", "14:00", "15:00", "16:00", "17:00", "18:00"];

export default function PublicBooking() {
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [topic, setTopic] = useState("");
  const [message, setMessage] = useState("");
  const [date, setDate] = useState(new Date(Date.now() + 24 * 3600 * 1000));
  const [time, setTime] = useState("10:00");
  const [loading, setLoading] = useState(false);
  const [done, setDone] = useState(false);
  const [gdprConsent, setGdprConsent] = useState(false);

  const submit = async (e) => {
    e.preventDefault();
    if (!gdprConsent) {
      toast.error("Per procedere è necessario accettare l'Informativa sulla Privacy (GDPR).");
      return;
    }
    if (!date) { toast.error("Seleziona una data."); return; }
    const dt = new Date(date);
    const [h, m] = time.split(":").map(Number);
    dt.setHours(h, m, 0, 0);
    setLoading(true);

    const bookingId = `book_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;
    const scheduledIso = dt.toISOString();

    // 1. Save to Cloud Firestore
    try {
      await setDoc(doc(db, "bookings", bookingId), {
        id: bookingId,
        name,
        email,
        phone,
        topic,
        message,
        scheduled_at: scheduledIso,
        status: "pending",
        payment_status: "pending",
        price: 99,
        gdpr_consent: true,
        gdpr_consent_at: new Date().toISOString(),
        gdpr_policy_version: "2026-01",
        created_at: new Date().toISOString(),
      });
    } catch (fsErr) {
      console.warn("Firestore booking write fallback:", fsErr);
    }

    // 2. Save to backend API (which saves to server disk storage)
    try {
      const r = await api.post("/bookings", {
        id: bookingId,
        name,
        email,
        phone,
        topic,
        message,
        scheduled_at: scheduledIso,
        origin_url: window.location.origin,
      });
      toast.success("Richiesta salvata! Ti reindirizziamo al pagamento…");
      if (r.data.checkout_url) { window.location.href = r.data.checkout_url; return; }
      setDone(true);
    } catch (e) {
      toast.error(formatApiError(e.response?.data?.detail));
    } finally { setLoading(false); }
  };

  if (done) {
    return (
      <div className="min-h-screen bg-slate-950 grain flex items-center justify-center p-6">
        <div className="relative z-10 max-w-lg w-full text-center rounded-2xl border-2 border-emerald-500/50 bg-slate-900/70 p-10">
          <div className="mx-auto w-14 h-14 rounded-full bg-emerald-500/20 border-2 border-emerald-500 flex items-center justify-center">
            <Check className="text-emerald-400" size={28} />
          </div>
          <h1 className="font-display text-3xl font-extrabold text-slate-50 mt-4">Richiesta ricevuta.</h1>
          <p className="text-slate-300 mt-2">
            Ti contatteremo a breve per confermare la consulenza. Grazie {name}!
          </p>
          <Link to="/prenota" onClick={() => setDone(false)} className="mt-6 inline-block text-amber-400 underline underline-offset-4 font-semibold">
            Prenota un'altra consulenza →
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-slate-950 grain">
      <div className="relative z-10 max-w-4xl mx-auto p-6 lg:p-12">
        <header className="mb-8">
          <p className="font-display text-xs uppercase tracking-[0.4em] text-amber-500">Rinascita CRM</p>
          <h1 className="font-display text-4xl sm:text-5xl font-extrabold text-slate-50 mt-1">
            Prenota una consulenza.
          </h1>
          <p className="text-slate-400 mt-3 max-w-2xl">
            Compila il modulo, completa il pagamento di €99 su Stripe e ricevi subito la conferma via email.
            Modulo interamente accessibile via tastiera e screen reader.
          </p>
        </header>

        <form onSubmit={submit} className="grid grid-cols-1 lg:grid-cols-2 gap-6" noValidate>
          <div className="surface rounded-2xl border-2 border-slate-800 bg-slate-900/60 p-6 space-y-4">
            <h2 className="font-display text-xl font-bold text-slate-100 flex items-center gap-2">
              <Sparkles className="text-amber-400" size={18} /> I tuoi dati
            </h2>
            <div>
              <Label htmlFor="pb-name" className="text-slate-300">Nome completo *</Label>
              <Input id="pb-name" data-testid="pb-name" required value={name} onChange={(e) => setName(e.target.value)} className="mt-1 bg-slate-950 border-slate-700 text-slate-100" />
            </div>
            <div>
              <Label htmlFor="pb-email" className="text-slate-300">Email *</Label>
              <Input id="pb-email" type="email" data-testid="pb-email" required value={email} onChange={(e) => setEmail(e.target.value)} className="mt-1 bg-slate-950 border-slate-700 text-slate-100" />
            </div>
            <div>
              <Label htmlFor="pb-phone" className="text-slate-300">Telefono</Label>
              <Input id="pb-phone" data-testid="pb-phone" value={phone} onChange={(e) => setPhone(e.target.value)} className="mt-1 bg-slate-950 border-slate-700 text-slate-100" />
            </div>
            <div>
              <Label htmlFor="pb-topic" className="text-slate-300">Argomento *</Label>
              <Input id="pb-topic" data-testid="pb-topic" required value={topic} onChange={(e) => setTopic(e.target.value)} placeholder="Di cosa vuoi parlare?" className="mt-1 bg-slate-950 border-slate-700 text-slate-100" />
            </div>
            <div>
              <Label htmlFor="pb-msg" className="text-slate-300">Messaggio</Label>
              <Textarea id="pb-msg" data-testid="pb-msg" value={message} onChange={(e) => setMessage(e.target.value)} rows={4} className="mt-1 bg-slate-950 border-slate-700 text-slate-100" />
            </div>
          </div>

          <div className="surface rounded-2xl border-2 border-slate-800 bg-slate-900/60 p-6 space-y-4">
            <h2 className="font-display text-xl font-bold text-slate-100 flex items-center gap-2">
              <CalendarClock className="text-sky-400" size={18} /> Data e orario
            </h2>
            <div className="rounded-lg bg-slate-950 border-2 border-slate-800 p-2 flex justify-center">
              <Calendar
                mode="single"
                selected={date}
                onSelect={setDate}
                disabled={(d) => d < new Date(Date.now() - 86400000)}
                className="text-slate-100"
                data-testid="pb-calendar"
              />
            </div>
            <div>
              <Label className="text-slate-300">Orario *</Label>
              <div className="mt-2 grid grid-cols-4 gap-2" role="radiogroup" aria-label="Seleziona orario">
                {HOURS.map((h) => (
                  <button
                    key={h}
                    type="button"
                    role="radio"
                    aria-checked={time === h}
                    data-testid={`pb-time-${h}`}
                    onClick={() => setTime(h)}
                    className={`px-3 py-2 rounded-lg border-2 font-mono font-bold text-sm transition-colors ${time === h ? "border-amber-500 bg-amber-500/15 text-amber-400" : "border-slate-800 bg-slate-950 text-slate-300 hover:border-slate-700"}`}
                  >
                    {h}
                  </button>
                ))}
              </div>
            </div>
            <div className="pt-4 border-t border-slate-800 flex items-center justify-between gap-2 text-xs text-slate-400">
              <span className="flex items-center gap-2"><ShieldCheck className="text-emerald-400" size={14} /> Pagamento sicuro con Stripe.</span>
              <span data-testid="pb-price" className="font-display text-lg font-extrabold text-amber-400">€99</span>
            </div>
            <label
              htmlFor="pb-gdpr"
              className="flex items-start gap-2.5 text-xs text-slate-300 leading-relaxed cursor-pointer pt-1"
            >
              <input
                id="pb-gdpr"
                type="checkbox"
                required
                checked={gdprConsent}
                onChange={(e) => setGdprConsent(e.target.checked)}
                data-testid="pb-gdpr-checkbox"
                className="mt-0.5 h-4 w-4 rounded border-slate-600 accent-amber-500 shrink-0"
              />
              <span>
                Dichiaro di aver letto e compreso l&apos;
                <Link
                  to="/privacy"
                  className="text-amber-400 underline underline-offset-2 font-semibold"
                >
                  Informativa sulla Privacy (GDPR)
                </Link>{" "}
                e acconsento al trattamento dei miei dati personali per la gestione della consulenza. *
              </span>
            </label>
            <Button data-testid="pb-submit" type="submit" disabled={loading} className="w-full h-12 bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold text-base gap-2">
              <Check size={18} /> {loading ? "Invio…" : "Invia richiesta e paga"}
            </Button>
            <p className="text-xs text-slate-500 text-center">Riceverai una mail di conferma all'indirizzo indicato.</p>
            <Link to="/login" className="block text-center text-xs text-slate-500 underline underline-offset-4">
              Sei un admin? Accedi
            </Link>
          </div>
        </form>
      </div>
    </div>
  );
}
