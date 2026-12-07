import React, { useEffect, useMemo, useState } from "react";
import { toast } from "sonner";
import { api, formatApiError } from "@/lib/api";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import {
  Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter,
} from "@/components/ui/dialog";
import {
  Select, SelectContent, SelectItem, SelectTrigger, SelectValue,
} from "@/components/ui/select";
import {
  Plus, Sparkles, CheckCircle2, Clock, Trophy, XCircle,
  ChevronLeft, ChevronRight, Pencil, Trash2, Euro,
} from "lucide-react";

const STAGES = [
  { key: "nuovo", label: "Nuovo", icon: Sparkles, color: "#38BDF8" },
  { key: "qualificato", label: "Qualificato", icon: CheckCircle2, color: "#F59E0B" },
  { key: "in_trattativa", label: "In Trattativa", icon: Clock, color: "#C084FC" },
  { key: "vinto", label: "Vinto", icon: Trophy, color: "#10B981" },
  { key: "perso", label: "Perso", icon: XCircle, color: "#F43F5E" },
];

const empty = { title: "", customer_name: "", email: "", phone: "", value: 0, stage: "nuovo", source: "", notes: "" };

export default function Leads() {
  const [leads, setLeads] = useState([]);
  const [open, setOpen] = useState(false);
  const [editing, setEditing] = useState(null);
  const [form, setForm] = useState(empty);
  const [live, setLive] = useState("");

  const load = () => api.get("/leads").then((r) => setLeads(r.data));
  // Load-once on mount.
  // eslint-disable-next-line react-hooks/exhaustive-deps
  useEffect(() => { load(); }, []);

  const byStage = useMemo(() => {
    const m = {};
    STAGES.forEach((s) => (m[s.key] = []));
    leads.forEach((l) => (m[l.stage] || m.nuovo).push(l));
    return m;
  }, [leads]);

  const openNew = () => { setEditing(null); setForm(empty); setOpen(true); };
  const openEdit = (l) => { setEditing(l); setForm({ ...empty, ...l }); setOpen(true); };

  const save = async () => {
    try {
      const payload = { ...form, value: Number(form.value) || 0 };
      if (editing) {
        await api.patch(`/leads/${editing.id}`, payload);
        toast.success("Lead aggiornato.");
      } else {
        await api.post("/leads", payload);
        toast.success("Lead creato.");
      }
      setOpen(false); load();
    } catch (e) { toast.error(formatApiError(e.response?.data?.detail)); }
  };

  const remove = async (id) => {
    if (!confirm("Eliminare questo lead?")) return;
    await api.delete(`/leads/${id}`);
    toast.success("Lead eliminato.");
    load();
  };

  const moveTo = async (lead, stage) => {
    if (lead.stage === stage) return;
    const stageLabel = STAGES.find((s) => s.key === stage)?.label;
    setLeads((cur) => cur.map((l) => (l.id === lead.id ? { ...l, stage } : l)));
    setLive(`Lead "${lead.title}" spostato in ${stageLabel}`);
    try {
      await api.patch(`/leads/${lead.id}/stage`, { stage });
      toast.success(`Spostato in ${stageLabel}.`);
    } catch (e) {
      toast.error("Errore spostamento.");
      load();
    }
  };

  const shift = (lead, dir) => {
    const idx = STAGES.findIndex((s) => s.key === lead.stage);
    const nxt = idx + dir;
    if (nxt < 0 || nxt >= STAGES.length) return;
    moveTo(lead, STAGES[nxt].key);
  };

  const [dragId, setDragId] = useState(null);
  const [overStage, setOverStage] = useState(null);

  const onDragStart = (e, lead) => {
    setDragId(lead.id);
    e.dataTransfer.effectAllowed = "move";
    e.dataTransfer.setData("text/plain", lead.id);
  };
  const onDragEnd = () => { setDragId(null); setOverStage(null); };
  const onDrop = (e, stage) => {
    e.preventDefault();
    const id = e.dataTransfer.getData("text/plain") || dragId;
    const lead = leads.find((l) => l.id === id);
    if (lead) moveTo(lead, stage);
    onDragEnd();
  };

  const fmt = (n) => new Intl.NumberFormat("it-IT", { style: "currency", currency: "EUR", maximumFractionDigits: 0 }).format(Number(n) || 0);

  return (
    <div data-testid="leads-page" className="space-y-6 w-full max-w-7xl mx-auto">
      <div aria-live="polite" className="sr-only" data-testid="kanban-live-region">{live}</div>
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-xs uppercase tracking-[0.3em] text-amber-500 font-semibold">Pipeline</p>
          <h1 className="font-display text-4xl font-extrabold text-slate-50 mt-1">Lead Kanban.</h1>
          <p className="text-slate-400 mt-2 text-sm">
            Trascina le schede tra le fasi oppure usa i pulsanti freccia (accessibilità tastiera).
          </p>
        </div>
        <Button data-testid="add-lead-btn" onClick={openNew} className="bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold gap-2">
          <Plus size={18} /> Nuovo Lead
        </Button>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-5 gap-4">
        {STAGES.map((s) => {
          const list = byStage[s.key] || [];
          const total = list.reduce((a, b) => a + (Number(b.value) || 0), 0);
          const Icon = s.icon;
          return (
            <section
              key={s.key}
              aria-label={`Colonna ${s.label}`}
              data-testid={`kanban-col-${s.key}`}
              onDragOver={(e) => { e.preventDefault(); setOverStage(s.key); }}
              onDragLeave={() => setOverStage((cur) => (cur === s.key ? null : cur))}
              onDrop={(e) => onDrop(e, s.key)}
              className={`rounded-xl border-2 bg-slate-900/60 p-3 flex flex-col ${overStage === s.key ? "drag-over" : "border-slate-800"}`}
              style={overStage !== s.key ? { borderColor: `${s.color}44` } : undefined}
            >
              <header className="flex items-center justify-between mb-3 px-1">
                <div className="flex items-center gap-2">
                  <span className="p-1.5 rounded-md border-2" style={{ borderColor: s.color, background: `${s.color}18` }}>
                    <Icon size={14} style={{ color: s.color }} aria-hidden="true" />
                  </span>
                  <h2 className="font-display font-bold text-slate-100 text-sm uppercase tracking-wider">
                    {s.label}
                  </h2>
                </div>
                <span className="text-xs font-mono font-bold text-slate-300 bg-slate-800 px-2 py-0.5 rounded" data-testid={`stage-count-${s.key}`}>
                  {list.length}
                </span>
              </header>
              <p className="text-xs text-slate-400 mb-2 flex items-center gap-1"><Euro size={12} /> {fmt(total)}</p>
              <ul className="space-y-2 min-h-[80px]">
                {list.map((l) => (
                  <li
                    key={l.id}
                    draggable
                    onDragStart={(e) => onDragStart(e, l)}
                    onDragEnd={onDragEnd}
                    data-testid={`lead-card-${l.id}`}
                    className={`rounded-lg bg-slate-950 border-2 border-slate-800 p-3 cursor-grab active:cursor-grabbing hover:border-amber-500/60 transition-colors ${dragId === l.id ? "dragging" : ""}`}
                  >
                    <p className="font-bold text-slate-100 text-sm">{l.title}</p>
                    {l.customer_name && <p className="text-xs text-slate-400 mt-0.5">{l.customer_name}</p>}
                    <div className="flex items-center justify-between mt-2">
                      <span className="text-xs font-mono font-bold" style={{ color: s.color }}>{fmt(l.value)}</span>
                      <div className="flex items-center gap-1">
                        <button
                          data-testid={`lead-prev-${l.id}`}
                          onClick={() => shift(l, -1)}
                          disabled={s.key === STAGES[0].key}
                          className="p-1 rounded text-slate-400 hover:bg-slate-800 disabled:opacity-30"
                          aria-label={`Sposta lead ${l.title} alla fase precedente`}
                        >
                          <ChevronLeft size={14} />
                        </button>
                        <button
                          data-testid={`lead-next-${l.id}`}
                          onClick={() => shift(l, 1)}
                          disabled={s.key === STAGES[STAGES.length - 1].key}
                          className="p-1 rounded text-slate-400 hover:bg-slate-800 disabled:opacity-30"
                          aria-label={`Sposta lead ${l.title} alla fase successiva`}
                        >
                          <ChevronRight size={14} />
                        </button>
                        <button
                          data-testid={`edit-lead-${l.id}`}
                          onClick={() => openEdit(l)}
                          className="p-1 rounded text-slate-400 hover:bg-slate-800"
                          aria-label="Modifica lead"
                        >
                          <Pencil size={13} />
                        </button>
                        <button
                          data-testid={`delete-lead-${l.id}`}
                          onClick={() => remove(l.id)}
                          className="p-1 rounded text-rose-400 hover:bg-rose-950"
                          aria-label="Elimina lead"
                        >
                          <Trash2 size={13} />
                        </button>
                      </div>
                    </div>
                  </li>
                ))}
                {list.length === 0 && (
                  <li className="text-xs text-slate-500 py-4 text-center border-2 border-dashed border-slate-800 rounded-lg">
                    Trascina qui
                  </li>
                )}
              </ul>
            </section>
          );
        })}
      </div>

      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="bg-slate-900 border-2 border-slate-700 text-slate-100 max-w-lg">
          <DialogHeader>
            <DialogTitle className="font-display text-2xl">{editing ? "Modifica lead" : "Nuovo lead"}</DialogTitle>
          </DialogHeader>
          <div className="space-y-3">
            <div>
              <Label className="text-slate-300">Titolo *</Label>
              <Input data-testid="lead-form-title" value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} className="mt-1 bg-slate-950 border-slate-700 text-slate-100" />
            </div>
            <div>
              <Label className="text-slate-300">Cliente / Contatto</Label>
              <Input data-testid="lead-form-customer" value={form.customer_name} onChange={(e) => setForm({ ...form, customer_name: e.target.value })} className="mt-1 bg-slate-950 border-slate-700 text-slate-100" />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <Label className="text-slate-300">Email</Label>
                <Input data-testid="lead-form-email" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} className="mt-1 bg-slate-950 border-slate-700 text-slate-100" />
              </div>
              <div>
                <Label className="text-slate-300">Telefono</Label>
                <Input data-testid="lead-form-phone" value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} className="mt-1 bg-slate-950 border-slate-700 text-slate-100" />
              </div>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <Label className="text-slate-300">Valore (€)</Label>
                <Input data-testid="lead-form-value" type="number" value={form.value} onChange={(e) => setForm({ ...form, value: e.target.value })} className="mt-1 bg-slate-950 border-slate-700 text-slate-100" />
              </div>
              <div>
                <Label className="text-slate-300">Fase</Label>
                <Select value={form.stage} onValueChange={(v) => setForm({ ...form, stage: v })}>
                  <SelectTrigger data-testid="lead-form-stage" className="mt-1 bg-slate-950 border-slate-700 text-slate-100"><SelectValue /></SelectTrigger>
                  <SelectContent className="bg-slate-900 border-slate-700 text-slate-100">
                    {STAGES.map((s) => (<SelectItem key={s.key} value={s.key}>{s.label}</SelectItem>))}
                  </SelectContent>
                </Select>
              </div>
            </div>
            <div>
              <Label className="text-slate-300">Fonte</Label>
              <Input data-testid="lead-form-source" value={form.source} onChange={(e) => setForm({ ...form, source: e.target.value })} placeholder="Sito, referral, ads…" className="mt-1 bg-slate-950 border-slate-700 text-slate-100" />
            </div>
            <div>
              <Label className="text-slate-300">Note</Label>
              <Textarea data-testid="lead-form-notes" value={form.notes} onChange={(e) => setForm({ ...form, notes: e.target.value })} rows={3} className="mt-1 bg-slate-950 border-slate-700 text-slate-100" />
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setOpen(false)} className="border-slate-700 bg-slate-950 text-slate-200">Annulla</Button>
            <Button data-testid="save-lead-btn" onClick={save} className="bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold">Salva</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
