import React, { useEffect, useState } from "react";
import { toast } from "sonner";
import { api, formatApiError } from "@/lib/api";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { CalendarClock, Check, X, Trash2, Mail, Phone, MessageSquare, Copy } from "lucide-react";

const STATUS = {
  pending: { label: "In attesa", color: "#F59E0B" },
  confirmed: { label: "Confermata", color: "#10B981" },
  declined: { label: "Rifiutata", color: "#F43F5E" },
  completed: { label: "Completata", color: "#38BDF8" },
};

export default function Bookings() {
  const [items, setItems] = useState([]);
  const [filter, setFilter] = useState("all");

  const load = () => api.get("/bookings").then((r) => setItems(r.data));
  // Load-once on mount.
  // eslint-disable-next-line react-hooks/exhaustive-deps
  useEffect(() => { load(); }, []);

  const update = async (id, status) => {
    try {
      await api.patch(`/bookings/${id}`, { status });
      toast.success(`Prenotazione ${STATUS[status].label.toLowerCase()}.`);
      load();
    } catch (e) { toast.error(formatApiError(e.response?.data?.detail)); }
  };

  const remove = async (id) => {
    if (!confirm("Eliminare questa prenotazione?")) return;
    await api.delete(`/bookings/${id}`);
    load();
  };

  const publicUrl = `${window.location.origin}/prenota`;
  const copyUrl = () => {
    navigator.clipboard.writeText(publicUrl);
    toast.success("Link copiato negli appunti.");
  };

  const filtered = filter === "all" ? items : items.filter((b) => b.status === filter);

  return (
    <div data-testid="bookings-page" className="space-y-6">
      <div>
        <p className="text-xs uppercase tracking-[0.3em] text-amber-500 font-semibold">Consulenze</p>
        <h1 className="font-display text-4xl font-extrabold text-slate-50 mt-1">Prenotazioni.</h1>
        <p className="text-slate-400 mt-2 text-sm max-w-2xl">
          Gestisci le richieste di consulenza inviate tramite il modulo pubblico.
        </p>
      </div>

      <div className="surface rounded-xl border-2 border-slate-800 bg-slate-900/60 p-5 flex flex-wrap items-center justify-between gap-4">
        <div>
          <p className="text-xs uppercase tracking-widest text-slate-400 font-semibold">Link modulo pubblico</p>
          <p className="font-mono text-sm text-sky-400 mt-1">{publicUrl}</p>
        </div>
        <Button data-testid="copy-booking-url" onClick={copyUrl} className="bg-sky-500 hover:bg-sky-400 text-slate-950 font-bold gap-2">
          <Copy size={16} /> Copia link
        </Button>
      </div>

      <div className="flex flex-wrap gap-2" role="tablist" aria-label="Filtra prenotazioni">
        {[["all", "Tutte"], ...Object.entries(STATUS).map(([k, v]) => [k, v.label])].map(([k, l]) => (
          <button
            key={k}
            role="tab"
            aria-selected={filter === k}
            data-testid={`filter-${k}`}
            onClick={() => setFilter(k)}
            className={`px-4 py-2 rounded-lg text-sm font-semibold border-2 transition-colors ${filter === k ? "border-amber-500 bg-amber-500/10 text-amber-400" : "border-slate-800 bg-slate-900 text-slate-300 hover:border-slate-700"}`}
          >
            {l}
          </button>
        ))}
      </div>

      <div className="space-y-3">
        {filtered.length === 0 && (
          <p data-testid="bookings-empty" className="text-slate-400 border-2 border-dashed border-slate-800 rounded-xl p-8 text-center">
            Nessuna prenotazione.
          </p>
        )}
        {filtered.map((b) => {
          const st = STATUS[b.status] || STATUS.pending;
          return (
            <article
              key={b.id}
              data-testid={`booking-${b.id}`}
              className="surface rounded-xl border-2 border-slate-800 bg-slate-900/60 p-5 hover:border-slate-700 transition-colors"
              style={{ borderLeftColor: st.color, borderLeftWidth: 6 }}
            >
              <div className="flex flex-wrap items-start justify-between gap-4">
                <div className="min-w-0">
                  <div className="flex items-center gap-3 flex-wrap">
                    <h2 className="font-display font-bold text-slate-50 text-lg">{b.name}</h2>
                    <Badge
                      className="border-2 font-bold uppercase tracking-wider text-xs"
                      style={{ borderColor: st.color, color: st.color, background: `${st.color}18` }}
                    >
                      {st.label}
                    </Badge>
                    {b.payment_status && (
                      <Badge
                        data-testid={`booking-paid-${b.id}`}
                        className="border-2 font-bold uppercase tracking-wider text-xs"
                        style={b.payment_status === "paid"
                          ? { borderColor: "#10B981", color: "#10B981", background: "#10B98118" }
                          : { borderColor: "#94A3B8", color: "#94A3B8", background: "#94A3B818" }}
                      >
                        {b.payment_status === "paid" ? `Pagata €${b.price ?? 99}` : "Pagamento in attesa"}
                      </Badge>
                    )}
                  </div>
                  <p className="text-slate-300 mt-1">{b.topic}</p>
                  <div className="flex flex-wrap gap-x-5 gap-y-1 mt-2 text-sm text-slate-400">
                    <span className="flex items-center gap-1"><CalendarClock size={14} /> {new Date(b.scheduled_at).toLocaleString("it-IT")}</span>
                    <span className="flex items-center gap-1"><Mail size={14} /> {b.email}</span>
                    {b.phone && <span className="flex items-center gap-1"><Phone size={14} /> {b.phone}</span>}
                  </div>
                  {b.message && (
                    <p className="mt-3 text-sm text-slate-300 flex items-start gap-2">
                      <MessageSquare size={14} className="text-slate-500 mt-0.5" />
                      {b.message}
                    </p>
                  )}
                </div>
                <div className="flex flex-wrap gap-2">
                  {b.status !== "confirmed" && (
                    <Button size="sm" data-testid={`confirm-${b.id}`} onClick={() => update(b.id, "confirmed")} className="bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-bold gap-1">
                      <Check size={14} /> Conferma
                    </Button>
                  )}
                  {b.status !== "declined" && (
                    <Button size="sm" variant="outline" data-testid={`decline-${b.id}`} onClick={() => update(b.id, "declined")} className="border-rose-900 bg-slate-950 text-rose-400 gap-1">
                      <X size={14} /> Rifiuta
                    </Button>
                  )}
                  {b.status === "confirmed" && (
                    <Button size="sm" variant="outline" data-testid={`complete-${b.id}`} onClick={() => update(b.id, "completed")} className="border-sky-800 bg-slate-950 text-sky-400 gap-1">
                      <Check size={14} /> Completa
                    </Button>
                  )}
                  <Button size="sm" variant="outline" data-testid={`delete-${b.id}`} onClick={() => remove(b.id)} className="border-slate-700 bg-slate-950 text-slate-300">
                    <Trash2 size={14} />
                  </Button>
                </div>
              </div>
            </article>
          );
        })}
      </div>
    </div>
  );
}
