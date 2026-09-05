import React, { useEffect, useState } from "react";
import { toast } from "sonner";
import { api, formatApiError } from "@/lib/api";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import {
  Select, SelectContent, SelectItem, SelectTrigger, SelectValue,
} from "@/components/ui/select";
import {
  Plus, Trash2, ChevronUp, ChevronDown, GripVertical, Save, GitBranch,
  Layout, FormInput, PhoneCall, Gift, CreditCard, Mail as MailIcon, Sparkles,
} from "lucide-react";

const TYPES = [
  { key: "page", label: "Landing Page", icon: Layout, color: "#38BDF8" },
  { key: "form", label: "Form", icon: FormInput, color: "#F59E0B" },
  { key: "call", label: "Chiamata", icon: PhoneCall, color: "#C084FC" },
  { key: "offer", label: "Offerta", icon: Gift, color: "#10B981" },
  { key: "payment", label: "Pagamento", icon: CreditCard, color: "#F43F5E" },
  { key: "email", label: "Email", icon: MailIcon, color: "#F59E0B" },
  { key: "custom", label: "Personalizzato", icon: Sparkles, color: "#94A3B8" },
];
const typeInfo = (k) => TYPES.find((t) => t.key === k) || TYPES[TYPES.length - 1];

const uid = () => Math.random().toString(36).slice(2, 10);

export default function FunnelBuilder() {
  const [funnels, setFunnels] = useState([]);
  const [selected, setSelected] = useState(null);
  const [name, setName] = useState("");
  const [description, setDescription] = useState("");
  const [steps, setSteps] = useState([]);
  const [dragIdx, setDragIdx] = useState(null);
  const [overIdx, setOverIdx] = useState(null);
  const [live, setLive] = useState("");

  const load = async () => {
    const { data } = await api.get("/funnels");
    setFunnels(data);
    if (data.length && !selected) pick(data[0]);
    if (!data.length) newFunnel();
  };
  useEffect(() => { load(); }, []); // eslint-disable-line

  const pick = (f) => {
    setSelected(f);
    setName(f.name);
    setDescription(f.description || "");
    setSteps(f.steps || []);
  };

  const newFunnel = () => {
    setSelected(null);
    setName("Nuovo Funnel");
    setDescription("");
    setSteps([
      { id: uid(), title: "Landing Page", type: "page", description: "Pagina di ingresso" },
      { id: uid(), title: "Form Registrazione", type: "form", description: "Cattura contatti" },
      { id: uid(), title: "Chiamata Discovery", type: "call", description: "Qualifica" },
      { id: uid(), title: "Offerta", type: "offer", description: "Proposta commerciale" },
      { id: uid(), title: "Pagamento", type: "payment", description: "Chiusura" },
    ]);
  };

  const addStep = () => {
    setSteps((s) => [...s, { id: uid(), title: "Nuovo step", type: "custom", description: "" }]);
  };

  const updateStep = (idx, patch) => {
    setSteps((s) => s.map((x, i) => (i === idx ? { ...x, ...patch } : x)));
  };

  const removeStep = (idx) => {
    setSteps((s) => s.filter((_, i) => i !== idx));
  };

  const moveStep = (from, to) => {
    if (to < 0 || to >= steps.length || from === to) return;
    setSteps((s) => {
      const c = [...s];
      const [it] = c.splice(from, 1);
      c.splice(to, 0, it);
      return c;
    });
    setLive(`Step spostato in posizione ${to + 1}`);
  };

  const save = async () => {
    try {
      const payload = { name, description, steps };
      if (selected) {
        const { data } = await api.patch(`/funnels/${selected.id}`, payload);
        toast.success("Funnel salvato.");
        setSelected(data);
      } else {
        const { data } = await api.post("/funnels", payload);
        toast.success("Funnel creato.");
        setSelected(data);
      }
      load();
    } catch (e) { toast.error(formatApiError(e.response?.data?.detail)); }
  };

  const remove = async () => {
    if (!selected) return;
    if (!confirm("Eliminare questo funnel?")) return;
    await api.delete(`/funnels/${selected.id}`);
    toast.success("Funnel eliminato.");
    setSelected(null);
    setSteps([]);
    load();
  };

  const onDragStart = (e, i) => { setDragIdx(i); e.dataTransfer.effectAllowed = "move"; };
  const onDragOver = (e, i) => { e.preventDefault(); setOverIdx(i); };
  const onDrop = (i) => {
    if (dragIdx === null) return;
    moveStep(dragIdx, i);
    setDragIdx(null); setOverIdx(null);
  };

  return (
    <div data-testid="funnel-page" className="space-y-6">
      <div aria-live="polite" className="sr-only">{live}</div>
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-xs uppercase tracking-[0.3em] text-amber-500 font-semibold">Funnel</p>
          <h1 className="font-display text-4xl font-extrabold text-slate-50 mt-1">Costruisci il tuo tunnel.</h1>
          <p className="text-slate-400 mt-2 text-sm max-w-2xl">
            Trascina gli step per riordinarli o usa i pulsanti Su/Giù. Ogni step ha
            icona, colore e descrizione per una completa accessibilità.
          </p>
        </div>
        <div className="flex gap-2">
          <Button data-testid="new-funnel-btn" onClick={newFunnel} variant="outline" className="border-slate-700 bg-slate-900 text-slate-100 gap-2">
            <Plus size={16} /> Nuovo
          </Button>
          {selected && (
            <Button data-testid="delete-funnel-btn" onClick={remove} variant="outline" className="border-rose-900 bg-slate-950 text-rose-400 gap-2">
              <Trash2 size={16} /> Elimina
            </Button>
          )}
          <Button data-testid="save-funnel-btn" onClick={save} className="bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold gap-2">
            <Save size={16} /> Salva
          </Button>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-4 gap-6">
        <aside aria-label="Elenco funnel" className="surface rounded-xl border-2 border-slate-800 bg-slate-900/60 p-4 h-fit">
          <h2 className="font-display font-bold text-slate-100 mb-3 flex items-center gap-2">
            <GitBranch size={16} className="text-amber-400" /> I tuoi funnel
          </h2>
          <ul className="space-y-1.5">
            {funnels.map((f) => (
              <li key={f.id}>
                <button
                  data-testid={`funnel-item-${f.id}`}
                  onClick={() => pick(f)}
                  className={`w-full text-left px-3 py-2 rounded-lg text-sm border-l-4 transition-colors ${selected?.id === f.id ? "bg-slate-800 border-amber-500 text-amber-400" : "border-transparent text-slate-300 hover:bg-slate-800/50"}`}
                >
                  <p className="font-bold truncate">{f.name}</p>
                  <p className="text-xs text-slate-500">{(f.steps || []).length} step</p>
                </button>
              </li>
            ))}
            {funnels.length === 0 && <p className="text-xs text-slate-500">Nessun funnel salvato.</p>}
          </ul>
        </aside>

        <section aria-label="Editor funnel" className="lg:col-span-3 space-y-4">
          <div className="surface rounded-xl border-2 border-slate-800 bg-slate-900/60 p-5 space-y-3">
            <div>
              <Label className="text-slate-300">Nome funnel</Label>
              <Input data-testid="funnel-name-input" value={name} onChange={(e) => setName(e.target.value)} className="mt-1 bg-slate-950 border-slate-700 text-slate-100" />
            </div>
            <div>
              <Label className="text-slate-300">Descrizione</Label>
              <Textarea data-testid="funnel-desc-input" value={description} onChange={(e) => setDescription(e.target.value)} rows={2} className="mt-1 bg-slate-950 border-slate-700 text-slate-100" />
            </div>
          </div>

          <ol data-testid="funnel-steps-list" className="space-y-3">
            {steps.map((s, i) => {
              const info = typeInfo(s.type);
              const Icon = info.icon;
              return (
                <li
                  key={s.id}
                  draggable
                  onDragStart={(e) => onDragStart(e, i)}
                  onDragOver={(e) => onDragOver(e, i)}
                  onDrop={() => onDrop(i)}
                  data-testid={`funnel-step-${i}`}
                  className={`surface rounded-xl border-2 bg-slate-900/70 p-4 flex flex-wrap gap-4 items-start ${overIdx === i ? "drag-over" : "border-slate-800"} ${dragIdx === i ? "dragging" : ""}`}
                  style={overIdx !== i ? { borderLeftColor: info.color, borderLeftWidth: "6px" } : undefined}
                >
                  <div className="flex items-center gap-2 shrink-0">
                    <span className="font-mono text-lg font-bold text-slate-500 w-6">{i + 1}</span>
                    <GripVertical className="text-slate-500 cursor-grab active:cursor-grabbing" aria-hidden="true" />
                    <span className="p-2 rounded-lg border-2" style={{ borderColor: info.color, background: `${info.color}18` }}>
                      <Icon size={16} style={{ color: info.color }} />
                    </span>
                  </div>
                  <div className="flex-1 min-w-[220px] space-y-2">
                    <Input
                      data-testid={`step-title-${i}`}
                      value={s.title}
                      onChange={(e) => updateStep(i, { title: e.target.value })}
                      placeholder="Titolo dello step"
                      className="bg-slate-950 border-slate-700 text-slate-100 font-semibold"
                    />
                    <div className="flex gap-2">
                      <Select value={s.type} onValueChange={(v) => updateStep(i, { type: v })}>
                        <SelectTrigger data-testid={`step-type-${i}`} className="bg-slate-950 border-slate-700 text-slate-100 max-w-[200px]">
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent className="bg-slate-900 border-slate-700 text-slate-100">
                          {TYPES.map((t) => (<SelectItem key={t.key} value={t.key}>{t.label}</SelectItem>))}
                        </SelectContent>
                      </Select>
                      <Input
                        data-testid={`step-desc-${i}`}
                        value={s.description}
                        onChange={(e) => updateStep(i, { description: e.target.value })}
                        placeholder="Descrizione breve"
                        className="bg-slate-950 border-slate-700 text-slate-100 flex-1"
                      />
                    </div>
                  </div>
                  <div className="flex flex-col gap-1">
                    <Button size="sm" variant="outline" data-testid={`step-up-${i}`} onClick={() => moveStep(i, i - 1)} disabled={i === 0} className="border-slate-700 bg-slate-950 text-slate-200" aria-label="Sposta step su">
                      <ChevronUp size={14} />
                    </Button>
                    <Button size="sm" variant="outline" data-testid={`step-down-${i}`} onClick={() => moveStep(i, i + 1)} disabled={i === steps.length - 1} className="border-slate-700 bg-slate-950 text-slate-200" aria-label="Sposta step giù">
                      <ChevronDown size={14} />
                    </Button>
                    <Button size="sm" variant="outline" data-testid={`step-delete-${i}`} onClick={() => removeStep(i)} className="border-rose-900 bg-slate-950 text-rose-400" aria-label="Elimina step">
                      <Trash2 size={14} />
                    </Button>
                  </div>
                </li>
              );
            })}
          </ol>
          <Button data-testid="add-step-btn" onClick={addStep} variant="outline" className="w-full border-2 border-dashed border-slate-700 bg-transparent hover:bg-slate-900 text-slate-300 gap-2 h-14">
            <Plus size={18} /> Aggiungi step
          </Button>
        </section>
      </div>
    </div>
  );
}
