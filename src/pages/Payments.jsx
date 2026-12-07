import React, { useEffect, useMemo, useState } from "react";
import { toast } from "sonner";
import { api, formatApiError } from "@/lib/api";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
import {
  Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter, DialogDescription,
} from "@/components/ui/dialog";
import {
  Select, SelectContent, SelectItem, SelectTrigger, SelectValue,
} from "@/components/ui/select";
import {
  Plus, Pencil, Trash2, CreditCard, Check, Clock, XCircle, RotateCcw, Wallet, ArrowUpRight, Link2, Zap,
} from "lucide-react";

const STATUS = {
  pending:  { label: "In attesa",  color: "#F59E0B", icon: Clock },
  paid:     { label: "Pagato",     color: "#10B981", icon: Check },
  failed:   { label: "Fallito",    color: "#F43F5E", icon: XCircle },
  refunded: { label: "Rimborsato", color: "#94A3B8", icon: RotateCcw },
};

const empty = {
  customer_name: "", description: "", amount: 0, currency: "EUR",
  status: "pending", method: "", due_at: "",
};

export default function Payments() {
  const [items, setItems] = useState([]);
  const [filter, setFilter] = useState("all");
  const [open, setOpen] = useState(false);
  const [editing, setEditing] = useState(null);
  const [form, setForm] = useState(empty);

  const load = () => api.get("/payments").then((r) => setItems(r.data));
  // Load-once on mount.
  // eslint-disable-next-line react-hooks/exhaustive-deps
  useEffect(() => { load(); }, []);

  const totals = useMemo(() => {
    let paid = 0, pending = 0;
    items.forEach((p) => {
      const a = Number(p.amount) || 0;
      if (p.status === "paid") paid += a;
      if (p.status === "pending") pending += a;
    });
    return { paid, pending, count: items.length };
  }, [items]);

  const openNew = () => { setEditing(null); setForm(empty); setOpen(true); };
  const openEdit = (p) => {
    setEditing(p);
    setForm({ ...empty, ...p, due_at: (p.due_at || "").slice(0, 10) });
    setOpen(true);
  };

  const save = async () => {
    try {
      const payload = { ...form, amount: Number(form.amount) || 0 };
      if (payload.due_at) payload.due_at = new Date(payload.due_at).toISOString();
      else payload.due_at = null;
      if (editing) {
        await api.patch(`/payments/${editing.id}`, payload);
        toast.success("Pagamento aggiornato.");
      } else {
        await api.post("/payments", payload);
        toast.success("Pagamento creato.");
      }
      setOpen(false); load();
    } catch (e) { toast.error(formatApiError(e.response?.data?.detail)); }
  };

  const remove = async (id) => {
    if (!confirm("Eliminare questo pagamento?")) return;
    await api.delete(`/payments/${id}`);
    toast.success("Pagamento eliminato.");
    load();
  };

  const markPaid = async (p) => {
    await api.patch(`/payments/${p.id}`, { ...p, status: "paid", amount: Number(p.amount) || 0 });
    toast.success("Segnato come pagato.");
    load();
  };

  const [busy, setBusy] = useState(null);
  const stripeCheckout = async (p, redirect) => {
    setBusy(p.id);
    try {
      const r = await api.post(`/payments/${p.id}/checkout`, { origin_url: window.location.origin });
      if (redirect) { window.location.href = r.data.checkout_url; return; }
      await navigator.clipboard.writeText(r.data.checkout_url);
      toast.success("Link di pagamento Stripe copiato negli appunti.");
      load();
    } catch (e) { toast.error(formatApiError(e.response?.data?.detail)); }
    finally { setBusy(null); }
  };

  const fmt = (n) =>
    new Intl.NumberFormat("it-IT", { style: "currency", currency: "EUR", maximumFractionDigits: 2 }).format(Number(n) || 0);

  const filtered = filter === "all" ? items : items.filter((p) => p.status === filter);

  return (
    <div data-testid="payments-page" className="space-y-6 w-full max-w-7xl mx-auto">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-xs uppercase tracking-[0.3em] text-amber-500 font-semibold">Fatturazione</p>
          <h1 className="font-display text-4xl font-extrabold text-slate-50 mt-1">Pagamenti.</h1>
          <p className="text-slate-400 mt-2 text-sm max-w-2xl">
            Registra pagamenti, monitora incassi e stato fatture per ogni cliente.
          </p>
        </div>
        <Button data-testid="add-payment-btn" onClick={openNew} className="bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold gap-2">
          <Plus size={18} /> Nuovo pagamento
        </Button>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="rounded-xl border-2 border-emerald-500/40 bg-emerald-500/5 p-5">
          <div className="flex items-center gap-2 text-xs uppercase tracking-widest text-emerald-400 font-bold">
            <Wallet size={14} /> Incassato
          </div>
          <p data-testid="paid-total" className="font-display text-3xl font-extrabold text-emerald-400 mt-2">{fmt(totals.paid)}</p>
        </div>
        <div className="rounded-xl border-2 border-amber-500/40 bg-amber-500/5 p-5">
          <div className="flex items-center gap-2 text-xs uppercase tracking-widest text-amber-400 font-bold">
            <Clock size={14} /> In attesa
          </div>
          <p data-testid="pending-total" className="font-display text-3xl font-extrabold text-amber-400 mt-2">{fmt(totals.pending)}</p>
        </div>
        <div className="rounded-xl border-2 border-slate-800 bg-slate-900/60 p-5">
          <div className="flex items-center gap-2 text-xs uppercase tracking-widest text-slate-400 font-bold">
            <CreditCard size={14} /> Totale movimenti
          </div>
          <p className="font-display text-3xl font-extrabold text-slate-50 mt-2">{totals.count}</p>
        </div>
      </div>

      <div className="flex flex-wrap gap-2" role="tablist" aria-label="Filtra pagamenti">
        {[["all", "Tutti"], ...Object.entries(STATUS).map(([k, v]) => [k, v.label])].map(([k, l]) => (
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
          <p data-testid="payments-empty" className="text-slate-400 border-2 border-dashed border-slate-800 rounded-xl p-8 text-center">
            Nessun pagamento.
          </p>
        )}
        {filtered.map((p) => {
          const st = STATUS[p.status] || STATUS.pending;
          const Icon = st.icon;
          return (
            <article
              key={p.id}
              data-testid={`payment-${p.id}`}
              className="rounded-xl border-2 border-slate-800 bg-slate-900/60 p-5 hover:border-slate-700 transition-colors"
              style={{ borderLeftColor: st.color, borderLeftWidth: 6 }}
            >
              <div className="flex flex-wrap items-start justify-between gap-4">
                <div className="min-w-0">
                  <div className="flex items-center gap-3 flex-wrap">
                    <h2 className="font-display font-bold text-slate-50 text-lg">{p.description}</h2>
                    <Badge className="border-2 font-bold uppercase tracking-wider text-xs gap-1" style={{ borderColor: st.color, color: st.color, background: `${st.color}18` }}>
                      <Icon size={12} /> {st.label}
                    </Badge>
                  </div>
                  <p className="text-slate-300 mt-1">
                    {p.customer_name || "—"}{p.method ? ` · ${p.method}` : ""}
                  </p>
                  {p.due_at && (
                    <p className="text-xs text-slate-500 font-mono mt-1">
                      Scadenza: {new Date(p.due_at).toLocaleDateString("it-IT")}
                    </p>
                  )}
                </div>
                <div className="flex flex-wrap items-center gap-3">
                  <div className="text-right">
                    <p className="font-display text-2xl font-extrabold" style={{ color: st.color }}>
                      {fmt(p.amount)}
                    </p>
                    <p className="text-[10px] uppercase tracking-widest text-slate-500 font-mono">{p.currency || "EUR"}</p>
                  </div>
                  {p.status !== "paid" && (
                    <>
                      <Button size="sm" data-testid={`stripe-pay-${p.id}`} disabled={busy === p.id} onClick={() => stripeCheckout(p, true)} className="bg-[#635BFF] hover:bg-[#7A73FF] text-white font-bold gap-1">
                        <Zap size={14} /> Paga con Stripe
                      </Button>
                      <Button size="sm" variant="outline" data-testid={`stripe-link-${p.id}`} disabled={busy === p.id} onClick={() => stripeCheckout(p, false)} className="border-slate-700 bg-slate-950 text-slate-200 gap-1" aria-label="Copia link di pagamento Stripe">
                        <Link2 size={14} /> Link
                      </Button>
                      <Button size="sm" data-testid={`mark-paid-${p.id}`} onClick={() => markPaid(p)} className="bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-bold gap-1">
                        <ArrowUpRight size={14} /> Incassa
                      </Button>
                    </>
                  )}
                  <Button size="sm" variant="outline" data-testid={`edit-payment-${p.id}`} onClick={() => openEdit(p)} className="border-slate-700 bg-slate-950 text-slate-200" aria-label="Modifica pagamento">
                    <Pencil size={14} />
                  </Button>
                  <Button size="sm" variant="outline" data-testid={`delete-payment-${p.id}`} onClick={() => remove(p.id)} className="border-rose-900 bg-slate-950 text-rose-400" aria-label="Elimina pagamento">
                    <Trash2 size={14} />
                  </Button>
                </div>
              </div>
            </article>
          );
        })}
      </div>

      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="bg-slate-900 border-2 border-slate-700 text-slate-100 max-w-lg">
          <DialogHeader>
            <DialogTitle className="font-display text-2xl">{editing ? "Modifica pagamento" : "Nuovo pagamento"}</DialogTitle>
            <DialogDescription className="text-slate-400 text-sm">
              Traccia un pagamento manualmente. Utile per fatture, bonifici o consulenze.
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-3">
            <div>
              <Label className="text-slate-300">Descrizione *</Label>
              <Input data-testid="payment-form-description" value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} placeholder="Es. Consulenza marketing Q1" className="mt-1 bg-slate-950 border-slate-700 text-slate-100" />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <Label className="text-slate-300">Importo (€) *</Label>
                <Input data-testid="payment-form-amount" type="number" step="0.01" value={form.amount} onChange={(e) => setForm({ ...form, amount: e.target.value })} className="mt-1 bg-slate-950 border-slate-700 text-slate-100 font-mono" />
              </div>
              <div>
                <Label className="text-slate-300">Stato</Label>
                <Select value={form.status} onValueChange={(v) => setForm({ ...form, status: v })}>
                  <SelectTrigger data-testid="payment-form-status" className="mt-1 bg-slate-950 border-slate-700 text-slate-100"><SelectValue /></SelectTrigger>
                  <SelectContent className="bg-slate-900 border-slate-700 text-slate-100">
                    {Object.entries(STATUS).map(([k, v]) => (<SelectItem key={k} value={k}>{v.label}</SelectItem>))}
                  </SelectContent>
                </Select>
              </div>
            </div>
            <div>
              <Label className="text-slate-300">Cliente</Label>
              <Input data-testid="payment-form-customer" value={form.customer_name} onChange={(e) => setForm({ ...form, customer_name: e.target.value })} placeholder="Nome cliente / azienda" className="mt-1 bg-slate-950 border-slate-700 text-slate-100" />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <Label className="text-slate-300">Metodo</Label>
                <Input data-testid="payment-form-method" value={form.method} onChange={(e) => setForm({ ...form, method: e.target.value })} placeholder="Bonifico, carta, contanti…" className="mt-1 bg-slate-950 border-slate-700 text-slate-100" />
              </div>
              <div>
                <Label className="text-slate-300">Scadenza</Label>
                <Input data-testid="payment-form-due" type="date" value={form.due_at || ""} onChange={(e) => setForm({ ...form, due_at: e.target.value })} className="mt-1 bg-slate-950 border-slate-700 text-slate-100" />
              </div>
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setOpen(false)} className="border-slate-700 bg-slate-950 text-slate-200">Annulla</Button>
            <Button data-testid="save-payment-btn" onClick={save} className="bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold">Salva</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
