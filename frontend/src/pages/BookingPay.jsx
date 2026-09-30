import React, { useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { api, formatApiError } from "@/lib/api";
import { Button } from "@/components/ui/button";
import { Loader2, CheckCircle2, XCircle } from "lucide-react";

export default function BookingPay() {
  const { id } = useParams();
  const [state, setState] = useState({ kind: "loading" });

  useEffect(() => {
    api.get(`/bookings/${id}/pay`, { params: { origin_url: window.location.origin } })
      .then((r) => {
        if (r.data.paid) setState({ kind: "paid" });
        else window.location.href = r.data.checkout_url;
      })
      .catch((e) => setState({ kind: "error", msg: formatApiError(e.response?.data?.detail) }));
  }, [id]);

  const Icon = state.kind === "paid" ? CheckCircle2 : state.kind === "error" ? XCircle : Loader2;
  const color = state.kind === "paid" ? "#10B981" : state.kind === "error" ? "#F43F5E" : "#F59E0B";
  return (
    <main className="min-h-screen bg-slate-950 flex items-center justify-center px-4" data-testid="booking-pay-page">
      <div className="max-w-md w-full rounded-2xl border-2 border-slate-800 bg-slate-900/70 p-10 text-center">
        <div className="mx-auto w-16 h-16 rounded-full flex items-center justify-center border-2" style={{ borderColor: color, background: `${color}18` }}>
          <Icon size={30} style={{ color }} className={state.kind === "loading" ? "animate-spin" : ""} />
        </div>
        <h1 data-testid="booking-pay-title" className="font-display text-3xl font-extrabold text-slate-50 mt-6">
          {state.kind === "loading" ? "Apertura pagamento…" : state.kind === "paid" ? "Consulenza già pagata" : "Impossibile aprire il pagamento"}
        </h1>
        <p className="text-slate-300 mt-3">
          {state.kind === "loading" ? "Ti stiamo reindirizzando a Stripe." : state.kind === "paid" ? "Il pagamento è già stato registrato. A presto!" : state.msg}
        </p>
        <Link to="/" className="inline-block mt-8"><Button variant="outline" className="border-slate-700 bg-slate-950 text-slate-100">Torna alla home</Button></Link>
      </div>
    </main>
  );
}
