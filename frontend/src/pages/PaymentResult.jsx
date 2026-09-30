import React, { useEffect, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { api } from "@/lib/api";
import { Button } from "@/components/ui/button";
import { CheckCircle2, Clock, XCircle, ArrowRight, LayoutDashboard } from "lucide-react";

const VIEW = {
  checking: { icon: Clock, color: "#F59E0B", title: "Verifica pagamento…", text: "Stiamo confermando la transazione con Stripe." },
  paid:     { icon: CheckCircle2, color: "#10B981", title: "Pagamento riuscito!", text: "Grazie. Il pagamento è stato registrato correttamente." },
  expired:  { icon: XCircle, color: "#F43F5E", title: "Sessione scaduta", text: "La sessione di pagamento è scaduta. Riprova dal CRM." },
  timeout:  { icon: Clock, color: "#F59E0B", title: "Conferma in corso", text: "Il pagamento è in elaborazione. Controlla lo stato tra qualche istante." },
  error:    { icon: XCircle, color: "#F43F5E", title: "Errore di verifica", text: "Non è stato possibile verificare il pagamento." },
  cancel:   { icon: XCircle, color: "#F43F5E", title: "Pagamento annullato", text: "Nessun addebito effettuato. Puoi riprovare quando vuoi." },
};

export default function PaymentResult({ cancelled = false }) {
  const [params] = useSearchParams();
  const sessionId = params.get("session_id");
  const isBooking = params.get("kind") === "booking";
  const [state, setState] = useState(cancelled ? "cancel" : "checking");

  useEffect(() => {
    if (cancelled || !sessionId) return;
    let attempts = 0, timer;
    const poll = async () => {
      attempts += 1;
      try {
        const r = await api.get(`/payments/status/${sessionId}`);
        if (r.data.payment_status === "paid") return setState("paid");
        if (r.data.status === "expired") return setState("expired");
      } catch { return setState("error"); }
      if (attempts >= 6) return setState("timeout");
      timer = setTimeout(poll, 2000);
    };
    poll();
    return () => clearTimeout(timer);
  }, [sessionId, cancelled]);

  const v = VIEW[state];
  const Icon = v.icon;
  return (
    <main className="min-h-screen bg-slate-950 flex items-center justify-center px-4" data-testid="payment-result-page">
      <div className="max-w-md w-full rounded-2xl border-2 border-slate-800 bg-slate-900/70 p-10 text-center" data-reveal="scale">
        <div className="mx-auto w-16 h-16 rounded-full flex items-center justify-center border-2" style={{ borderColor: v.color, background: `${v.color}18` }}>
          <Icon size={30} style={{ color: v.color }} aria-hidden="true" />
        </div>
        <h1 data-testid="payment-result-title" className="font-display text-3xl font-extrabold text-slate-50 mt-6">{v.title}</h1>
        <p data-testid="payment-result-text" className="text-slate-300 mt-3">
          {isBooking && state === "paid" ? "La tua consulenza è confermata: ti abbiamo inviato una mail con tutti i dettagli." : v.text}
        </p>
        {state === "checking" && <p className="sr-only" aria-live="polite">Verifica in corso</p>}
        <div className="mt-8 flex flex-wrap justify-center gap-3">
          {isBooking ? (
            <>
              <Link to="/"><Button data-testid="payment-result-home" className="bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold gap-2">Torna alla home <ArrowRight size={16} /></Button></Link>
              {state === "cancel" && <Link to="/prenota"><Button data-testid="payment-result-retry" variant="outline" className="border-slate-700 bg-slate-950 text-slate-100">Riprova la prenotazione</Button></Link>}
            </>
          ) : (
            <>
              <Link to="/pagamenti"><Button data-testid="payment-result-back" className="bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold gap-2">Pagamenti <ArrowRight size={16} /></Button></Link>
              <Link to="/dashboard"><Button data-testid="payment-result-dashboard" variant="outline" className="border-slate-700 bg-slate-950 text-slate-100 gap-2"><LayoutDashboard size={16} /> Dashboard</Button></Link>
            </>
          )}
        </div>
      </div>
    </main>
  );
}
