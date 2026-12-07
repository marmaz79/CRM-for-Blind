import React, { useEffect, useMemo, useState } from "react";
import { toast } from "sonner";
import { api, formatApiError } from "@/lib/api";
import { useAuth } from "@/contexts/AuthContext";
import { fetchUserFunnels, saveUserFunnel, deleteUserFunnel } from "@/lib/funnelService";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
import {
  Select, SelectContent, SelectItem, SelectTrigger, SelectValue,
} from "@/components/ui/select";
import {
  Plus, Trash2, ChevronRight, GripVertical, Save, GitBranch,
  Eye, Target, TrendingUp, Copy as CopyIcon, Sparkles,
  MousePointerClick, ShoppingBag, ShoppingCart, Gift, PackageX, PartyPopper,
  Video, Mail as MailIcon, PhoneCall, Layout, ExternalLink, X,
} from "lucide-react";
import FunnelPreview from "@/components/FunnelPreview";
import PageBuilder from "@/components/PageBuilder";

// ClickFunnels-style step type catalogue
const TYPES = [
  { key: "optin",    label: "Opt-in",       short: "Optin",   icon: MousePointerClick, color: "#38BDF8", gradient: "from-sky-500/30 to-sky-500/5" },
  { key: "sales",    label: "Pagina Vendita", short: "Sales", icon: ShoppingBag,       color: "#F59E0B", gradient: "from-amber-500/30 to-amber-500/5" },
  { key: "order",    label: "Ordine",       short: "Order",   icon: ShoppingCart,      color: "#10B981", gradient: "from-emerald-500/30 to-emerald-500/5" },
  { key: "upsell",   label: "Upsell",       short: "Upsell",  icon: Gift,              color: "#C084FC", gradient: "from-purple-500/30 to-purple-500/5" },
  { key: "downsell", label: "Downsell",     short: "Down",    icon: PackageX,          color: "#F43F5E", gradient: "from-rose-500/30 to-rose-500/5" },
  { key: "thankyou", label: "Ringraziamento", short: "Thanks", icon: PartyPopper,      color: "#22D3EE", gradient: "from-cyan-500/30 to-cyan-500/5" },
  { key: "webinar",  label: "Webinar",      short: "Webinar", icon: Video,             color: "#FB923C", gradient: "from-orange-500/30 to-orange-500/5" },
  { key: "email",    label: "Email",        short: "Email",   icon: MailIcon,          color: "#A3E635", gradient: "from-lime-500/30 to-lime-500/5" },
  { key: "call",     label: "Chiamata",     short: "Call",    icon: PhoneCall,         color: "#818CF8", gradient: "from-indigo-500/30 to-indigo-500/5" },
  { key: "custom",   label: "Personalizzato", short: "Custom", icon: Layout,           color: "#94A3B8", gradient: "from-slate-500/30 to-slate-500/5" },
];
const typeInfo = (k) => TYPES.find((t) => t.key === k) || TYPES[TYPES.length - 1];
const uid = () => Math.random().toString(36).slice(2, 10);

const TEMPLATES = [
  {
    name: "Lead Magnet",
    steps: [
      { type: "optin",    title: "Squeeze Page" },
      { type: "thankyou", title: "Grazie & Download" },
      { type: "email",    title: "Sequenza Follow-up" },
    ],
  },
  {
    name: "Vendita Prodotto",
    steps: [
      { type: "sales",    title: "Video Sales Letter" },
      { type: "order",    title: "Checkout" },
      { type: "upsell",   title: "Upsell #1" },
      { type: "thankyou", title: "Grazie & Consegna" },
    ],
  },
  {
    name: "Webinar Automatico",
    steps: [
      { type: "optin",    title: "Registrazione Webinar" },
      { type: "webinar",  title: "Webinar" },
      { type: "sales",    title: "Offerta Post-Webinar" },
      { type: "order",    title: "Checkout" },
    ],
  },
  {
    name: "Consulenza / Servizio",
    steps: [
      { type: "optin",   title: "Application Form" },
      { type: "call",    title: "Discovery Call" },
      { type: "sales",   title: "Proposta" },
      { type: "order",   title: "Pagamento" },
    ],
  },
];

const makeStep = (partial = {}) => ({
  id: uid(),
  type: "optin",
  title: "Nuovo step",
  description: "",
  url: "",
  visits: 0,
  conversions: 0,
  ...partial,
});

const fmtInt = (n) => new Intl.NumberFormat("it-IT").format(Number(n) || 0);
const conversionRate = (s) => {
  const v = Number(s.visits) || 0, c = Number(s.conversions) || 0;
  return v > 0 ? Math.round((c / v) * 1000) / 10 : 0;
};

export default function FunnelBuilder() {
  const { user } = useAuth();
  const [funnels, setFunnels] = useState([]);
  const [selected, setSelected] = useState(null);
  const [name, setName] = useState("");
  const [description, setDescription] = useState("");
  const [steps, setSteps] = useState([]);
  const [activeIdx, setActiveIdx] = useState(0);
  const [dragIdx, setDragIdx] = useState(null);
  const [overIdx, setOverIdx] = useState(null);
  const [live, setLive] = useState("");
  const [showTemplates, setShowTemplates] = useState(false);
  const [previewOpen, setPreviewOpen] = useState(false);
  const [pageBuilderIdx, setPageBuilderIdx] = useState(null);

  const load = async () => {
    try {
      const data = await fetchUserFunnels(user?.id);
      setFunnels(data || []);
      if (data?.length && !selected) pick(data[0]);
      if (!data?.length && steps.length === 0) newBlank();
    } catch (e) {
      console.warn("Could not load funnels:", e);
    }
  };
  useEffect(() => { load(); }, [user?.id]);

  const pick = (f) => {
    setSelected(f);
    setName(f.name);
    setDescription(f.description || "");
    setSteps((f.steps || []).map((s) => ({ ...makeStep(), ...s })));
    setActiveIdx(0);
  };

  const newBlank = () => {
    setSelected(null);
    setName("Nuovo Funnel");
    setDescription("");
    setSteps([
      makeStep({ type: "optin",    title: "Landing Page",    description: "Cattura contatti" }),
      makeStep({ type: "sales",    title: "Pagina Vendita",  description: "Presenta l'offerta" }),
      makeStep({ type: "order",    title: "Checkout",        description: "Pagamento sicuro" }),
      makeStep({ type: "thankyou", title: "Grazie",          description: "Conferma & consegna" }),
    ]);
    setActiveIdx(0);
  };

  const applyTemplate = (tpl) => {
    setSelected(null);
    setName(tpl.name);
    setDescription(`Template ${tpl.name}`);
    setSteps(tpl.steps.map((s) => makeStep(s)));
    setActiveIdx(0);
    setShowTemplates(false);
    toast.success(`Template "${tpl.name}" caricato.`);
  };

  const totals = useMemo(() => {
    const visits = steps.reduce((a, s) => a + (Number(s.visits) || 0), 0);
    const conversions = steps.reduce((a, s) => a + (Number(s.conversions) || 0), 0);
    const first = steps[0], last = steps[steps.length - 1];
    const rate =
      first && last && Number(first.visits) > 0
        ? Math.round((Number(last.conversions) / Number(first.visits)) * 1000) / 10
        : 0;
    return { visits, conversions, rate };
  }, [steps]);

  const addStep = (index) => {
    setSteps((s) => {
      const c = [...s];
      c.splice(index, 0, makeStep({ title: `Step ${c.length + 1}` }));
      return c;
    });
    setActiveIdx(index);
    setLive("Step aggiunto");
  };

  const updateStep = (idx, patch) => {
    setSteps((s) => s.map((x, i) => (i === idx ? { ...x, ...patch } : x)));
  };

  const duplicateStep = (idx) => {
    setSteps((s) => {
      const c = [...s];
      const src = c[idx];
      c.splice(idx + 1, 0, { ...src, id: uid(), title: src.title + " (copia)" });
      return c;
    });
    setLive("Step duplicato");
  };

  const removeStep = (idx) => {
    setSteps((s) => s.filter((_, i) => i !== idx));
    setActiveIdx((cur) => Math.max(0, cur >= steps.length - 1 ? steps.length - 2 : cur));
    setLive("Step eliminato");
  };

  const moveStep = (from, to) => {
    if (to < 0 || to >= steps.length || from === to) return;
    setSteps((s) => {
      const c = [...s];
      const [it] = c.splice(from, 1);
      c.splice(to, 0, it);
      return c;
    });
    setActiveIdx(to);
    setLive(`Step spostato alla posizione ${to + 1}`);
  };

  const save = async () => {
    if (!name.trim()) { toast.error("Inserisci un nome funnel."); return; }
    try {
      const payload = {
        ...(selected ? { id: selected.id } : {}),
        name,
        description,
        steps,
      };
      const saved = await saveUserFunnel(payload, user?.id || "demo-user-001");
      toast.success("Funnel salvato su Cloud Firestore!");
      setSelected(saved);
      load();
    } catch (e) {
      toast.error(formatApiError(e.response?.data?.detail) || e.message || "Errore nel salvataggio");
    }
  };

  const removeFunnel = async () => {
    if (!selected) return;
    if (!confirm("Eliminare questo funnel?")) return;
    await deleteUserFunnel(selected.id);
    toast.success("Funnel eliminato.");
    newBlank();
    load();
  };

  const onDragStart = (e, i) => { setDragIdx(i); e.dataTransfer.effectAllowed = "move"; };
  const onDragOver = (e, i) => { e.preventDefault(); setOverIdx(i); };
  const onDrop = (i) => {
    if (dragIdx === null) return;
    moveStep(dragIdx, i);
    setDragIdx(null); setOverIdx(null);
  };

  const active = steps[activeIdx];

  return (
    <div data-testid="funnel-page" className="space-y-5 w-full max-w-7xl mx-auto">
      <div aria-live="polite" className="sr-only">{live}</div>

      {/* Top toolbar */}
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-xs uppercase tracking-[0.3em] text-amber-500 font-semibold">
            Funnel Builder
          </p>
          <div className="flex items-center gap-3 mt-1 flex-wrap">
            <input
              data-testid="funnel-name-input"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Nome del funnel"
              className="font-display text-4xl font-extrabold text-slate-50 bg-transparent border-none outline-none focus:ring-4 focus:ring-amber-400/40 rounded-lg px-2 -mx-2"
              aria-label="Nome funnel"
            />
            <Badge variant="outline" className="border-emerald-500/40 text-emerald-400 bg-emerald-500/10 text-xs">
              Cloud Firestore
            </Badge>
          </div>
          <p className="text-slate-400 mt-1 text-sm">
            Costruisci il flusso di conversione: trascina, riordina, misura.
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Button
            data-testid="templates-btn"
            onClick={() => setShowTemplates((v) => !v)}
            variant="outline"
            className="border-slate-700 bg-slate-900 text-slate-100 gap-2"
          >
            <Sparkles size={16} className="text-amber-400" /> Template
          </Button>
          <Button
            data-testid="preview-funnel-btn"
            onClick={() => {
              if (steps.length === 0) {
                toast.error("Aggiungi almeno uno step per l'anteprima.");
                return;
              }
              setPreviewOpen(true);
            }}
            disabled={steps.length === 0}
            variant="outline"
            className="border-sky-700 bg-sky-500/10 hover:bg-sky-500/20 text-sky-300 gap-2 disabled:opacity-50"
            aria-label="Apri anteprima funnel"
          >
            <Eye size={16} /> Anteprima
          </Button>
          <Button
            data-testid="new-funnel-btn"
            onClick={newBlank}
            variant="outline"
            className="border-slate-700 bg-slate-900 text-slate-100 gap-2"
          >
            <Plus size={16} /> Nuovo
          </Button>
          {selected && (
            <Button
              data-testid="delete-funnel-btn"
              onClick={removeFunnel}
              variant="outline"
              className="border-rose-900 bg-slate-950 text-rose-400 gap-2"
            >
              <Trash2 size={16} /> Elimina
            </Button>
          )}
          <Button
            data-testid="save-funnel-btn"
            onClick={save}
            className="bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold gap-2"
          >
            <Save size={16} /> Salva
          </Button>
        </div>
      </div>

      {/* KPI strip */}
      <div className="grid grid-cols-3 gap-3">
        <div className="rounded-lg border-2 border-slate-800 bg-slate-900/60 p-4">
          <div className="flex items-center gap-2 text-xs uppercase tracking-widest text-slate-400 font-semibold">
            <Eye size={14} /> Visite totali
          </div>
          <p className="font-display text-2xl font-extrabold text-slate-50 mt-1">
            {fmtInt(totals.visits)}
          </p>
        </div>
        <div className="rounded-lg border-2 border-slate-800 bg-slate-900/60 p-4">
          <div className="flex items-center gap-2 text-xs uppercase tracking-widest text-slate-400 font-semibold">
            <Target size={14} /> Conversioni
          </div>
          <p className="font-display text-2xl font-extrabold text-slate-50 mt-1">
            {fmtInt(totals.conversions)}
          </p>
        </div>
        <div className="rounded-lg border-2 border-amber-500/50 bg-amber-500/5 p-4">
          <div className="flex items-center gap-2 text-xs uppercase tracking-widest text-amber-400 font-semibold">
            <TrendingUp size={14} /> Tasso funnel
          </div>
          <p className="font-display text-2xl font-extrabold text-amber-400 mt-1">
            {totals.rate}%
          </p>
        </div>
      </div>

      {/* Templates panel */}
      {showTemplates && (
        <section
          data-testid="templates-panel"
          className="rounded-xl border-2 border-amber-500/40 bg-slate-900/70 p-5"
          aria-label="Template funnel pronti"
        >
          <div className="flex items-center justify-between mb-3">
            <h2 className="font-display text-lg font-bold text-slate-100 flex items-center gap-2">
              <Sparkles size={16} className="text-amber-400" /> Template pronti
            </h2>
            <button
              onClick={() => setShowTemplates(false)}
              className="text-slate-400 hover:text-slate-100 p-1"
              aria-label="Chiudi template"
            >
              <X size={16} />
            </button>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-3">
            {TEMPLATES.map((t) => (
              <button
                key={t.name}
                data-testid={`template-${t.name.replace(/\s+/g, "-").toLowerCase()}`}
                onClick={() => applyTemplate(t)}
                className="text-left rounded-lg border-2 border-slate-800 bg-slate-950 p-4 hover:border-amber-500 hover:bg-slate-900 transition-colors"
              >
                <p className="font-display font-bold text-slate-100">{t.name}</p>
                <p className="text-xs text-slate-500 mt-1">{t.steps.length} step</p>
                <div className="flex flex-wrap gap-1 mt-3">
                  {t.steps.map((s, i) => {
                    const info = typeInfo(s.type);
                    return (
                      <span
                        key={`${info.key}-${i}`}
                        className="text-[10px] uppercase tracking-wider font-bold px-2 py-0.5 rounded border"
                        style={{ color: info.color, borderColor: `${info.color}55` }}
                      >
                        {info.short}
                      </span>
                    );
                  })}
                </div>
              </button>
            ))}
          </div>
        </section>
      )}

      {/* Main layout: left funnels list | center canvas | right properties */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-5">
        {/* Sidebar: my funnels */}
        <aside
          aria-label="I tuoi funnel"
          className="xl:col-span-2 rounded-xl border-2 border-slate-800 bg-slate-900/60 p-4 h-fit"
        >
          <h2 className="font-display text-xs font-bold text-slate-400 uppercase tracking-widest mb-3 flex items-center gap-2">
            <GitBranch size={14} className="text-amber-400" /> I tuoi funnel
          </h2>
          <ul className="space-y-1">
            {funnels.map((f) => (
              <li key={f.id}>
                <button
                  data-testid={`funnel-item-${f.id}`}
                  onClick={() => pick(f)}
                  className={`w-full text-left px-3 py-2 rounded-lg text-sm border-l-4 transition-colors ${
                    selected?.id === f.id
                      ? "bg-slate-800 border-amber-500 text-amber-400"
                      : "border-transparent text-slate-300 hover:bg-slate-800/50"
                  }`}
                >
                  <p className="font-bold truncate">{f.name}</p>
                  <p className="text-xs text-slate-500">
                    {(f.steps || []).length} step
                  </p>
                </button>
              </li>
            ))}
            {funnels.length === 0 && (
              <p className="text-xs text-slate-500">Nessun funnel salvato.</p>
            )}
          </ul>
        </aside>

        {/* Center: horizontal flow canvas */}
        <section
          aria-label="Canvas funnel"
          className="xl:col-span-7 rounded-xl border-2 border-slate-800 bg-gradient-to-br from-slate-900/80 to-slate-950 p-4"
        >
          <div
            data-testid="funnel-canvas"
            className="flex items-stretch gap-2 overflow-x-auto pb-4 min-h-[440px]"
          >
            {/* Leading + button */}
            <InlineAdd testid="add-step-0" onClick={() => addStep(0)} />

            {steps.map((s, i) => (
              <React.Fragment key={s.id}>
                <StepCard
                  step={s}
                  index={i}
                  active={i === activeIdx}
                  onSelect={() => setActiveIdx(i)}
                  onEditPage={() => setPageBuilderIdx(i)}
                  onDuplicate={() => duplicateStep(i)}
                  onDelete={() => removeStep(i)}
                  onDragStart={(e) => onDragStart(e, i)}
                  onDragOver={(e) => onDragOver(e, i)}
                  onDrop={() => onDrop(i)}
                  overThis={overIdx === i}
                  dragging={dragIdx === i}
                />
                <InlineAdd testid={`add-step-${i + 1}`} onClick={() => addStep(i + 1)} />
              </React.Fragment>
            ))}

            {steps.length === 0 && (
              <div className="flex-1 flex items-center justify-center text-slate-500 border-2 border-dashed border-slate-800 rounded-xl p-8">
                Nessuno step. Usa "+" o carica un template.
              </div>
            )}
          </div>
        </section>

        {/* Right: properties panel */}
        <aside
          data-testid="properties-panel"
          aria-label="Proprietà dello step"
          className="xl:col-span-3 rounded-xl border-2 border-slate-800 bg-slate-900/60 p-5 h-fit"
        >
          {active ? (
            <>
              <div className="flex items-center justify-between mb-3">
                <p className="text-xs uppercase tracking-widest text-amber-500 font-bold">
                  Step {activeIdx + 1} · Proprietà
                </p>
                <Badge
                  className="border-2 font-bold uppercase tracking-wider text-[10px]"
                  style={{
                    color: typeInfo(active.type).color,
                    borderColor: typeInfo(active.type).color,
                    background: `${typeInfo(active.type).color}18`,
                  }}
                >
                  {typeInfo(active.type).label}
                </Badge>
              </div>

              <div className="space-y-3">
                <div>
                  <Label className="text-slate-300 text-xs uppercase tracking-widest">
                    Titolo
                  </Label>
                  <Input
                    data-testid={`step-title-${activeIdx}`}
                    value={active.title}
                    onChange={(e) => updateStep(activeIdx, { title: e.target.value })}
                    className="mt-1 bg-slate-950 border-slate-700 text-slate-100 font-semibold"
                  />
                </div>
                <div>
                  <Label className="text-slate-300 text-xs uppercase tracking-widest">
                    Tipo pagina
                  </Label>
                  <Select
                    value={active.type}
                    onValueChange={(v) => updateStep(activeIdx, { type: v })}
                  >
                    <SelectTrigger
                      data-testid={`step-type-${activeIdx}`}
                      className="mt-1 bg-slate-950 border-slate-700 text-slate-100"
                    >
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent className="bg-slate-900 border-slate-700 text-slate-100">
                      {TYPES.map((t) => (
                        <SelectItem key={t.key} value={t.key}>
                          {t.label}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
                <div>
                  <Label className="text-slate-300 text-xs uppercase tracking-widest">
                    URL pagina
                  </Label>
                  <div className="relative mt-1">
                    <ExternalLink
                      size={14}
                      className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-500"
                      aria-hidden="true"
                    />
                    <Input
                      data-testid={`step-url-${activeIdx}`}
                      value={active.url}
                      onChange={(e) => updateStep(activeIdx, { url: e.target.value })}
                      placeholder="/landing"
                      className="pl-9 bg-slate-950 border-slate-700 text-slate-100 font-mono text-sm"
                    />
                  </div>
                </div>
                <div>
                  <Label className="text-slate-300 text-xs uppercase tracking-widest">
                    Descrizione
                  </Label>
                  <Textarea
                    data-testid={`step-desc-${activeIdx}`}
                    value={active.description}
                    onChange={(e) => updateStep(activeIdx, { description: e.target.value })}
                    rows={3}
                    className="mt-1 bg-slate-950 border-slate-700 text-slate-100"
                  />
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <Label className="text-slate-300 text-xs uppercase tracking-widest">
                      Visite
                    </Label>
                    <Input
                      type="number"
                      data-testid={`step-visits-${activeIdx}`}
                      value={active.visits}
                      onChange={(e) => updateStep(activeIdx, { visits: e.target.value })}
                      className="mt-1 bg-slate-950 border-slate-700 text-slate-100 font-mono"
                    />
                  </div>
                  <div>
                    <Label className="text-slate-300 text-xs uppercase tracking-widest">
                      Conversioni
                    </Label>
                    <Input
                      type="number"
                      data-testid={`step-conversions-${activeIdx}`}
                      value={active.conversions}
                      onChange={(e) => updateStep(activeIdx, { conversions: e.target.value })}
                      className="mt-1 bg-slate-950 border-slate-700 text-slate-100 font-mono"
                    />
                  </div>
                </div>
                <div className="pt-2 border-t border-slate-800 flex items-center justify-between text-sm">
                  <span className="text-slate-400 uppercase text-xs tracking-widest">
                    Conversione step
                  </span>
                  <span
                    data-testid={`step-rate-${activeIdx}`}
                    className="font-display font-extrabold text-lg"
                    style={{ color: typeInfo(active.type).color }}
                  >
                    {conversionRate(active)}%
                  </span>
                </div>
              </div>

              <div className="mt-4 flex gap-2">
                <Button
                  variant="outline"
                  size="sm"
                  data-testid={`step-up-${activeIdx}`}
                  onClick={() => moveStep(activeIdx, activeIdx - 1)}
                  disabled={activeIdx === 0}
                  className="flex-1 border-slate-700 bg-slate-950 text-slate-200"
                  aria-label="Sposta step a sinistra"
                >
                  ← Sposta
                </Button>
                <Button
                  variant="outline"
                  size="sm"
                  data-testid={`step-down-${activeIdx}`}
                  onClick={() => moveStep(activeIdx, activeIdx + 1)}
                  disabled={activeIdx === steps.length - 1}
                  className="flex-1 border-slate-700 bg-slate-950 text-slate-200"
                  aria-label="Sposta step a destra"
                >
                  Sposta →
                </Button>
              </div>
            </>
          ) : (
            <p className="text-slate-500 text-sm">
              Seleziona uno step nel canvas per modificarne le proprietà.
            </p>
          )}

          <div className="mt-6 pt-4 border-t border-slate-800">
            <Label className="text-slate-300 text-xs uppercase tracking-widest">
              Descrizione funnel
            </Label>
            <Textarea
              data-testid="funnel-desc-input"
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              rows={2}
              className="mt-1 bg-slate-950 border-slate-700 text-slate-100 text-sm"
            />
          </div>
        </aside>
      </div>
      <FunnelPreview
        open={previewOpen}
        onClose={() => setPreviewOpen(false)}
        funnelName={name}
        steps={steps}
        typeInfo={typeInfo}
        initialIndex={activeIdx}
      />
      <PageBuilder
        open={pageBuilderIdx !== null}
        onClose={() => setPageBuilderIdx(null)}
        stepTitle={pageBuilderIdx !== null ? steps[pageBuilderIdx]?.title : ""}
        sections={pageBuilderIdx !== null ? (steps[pageBuilderIdx]?.sections || []) : []}
        onSave={(newSections) => {
          if (pageBuilderIdx !== null) updateStep(pageBuilderIdx, { sections: newSections });
        }}
      />
    </div>
  );
}

/* ---------- Step Card (ClickFunnels-style page preview) ---------- */
function StepCard({
  step, index, active, onSelect, onEditPage, onDuplicate, onDelete,
  onDragStart, onDragOver, onDrop, overThis, dragging,
}) {
  const info = typeInfo(step.type);
  const Icon = info.icon;
  const rate = conversionRate(step);

  return (
    <article
      draggable
      onDragStart={onDragStart}
      onDragOver={onDragOver}
      onDrop={onDrop}
      onClick={onSelect}
      data-testid={`step-card-${index}`}
      aria-label={`Step ${index + 1}: ${step.title}`}
      className={`shrink-0 w-64 rounded-xl border-2 bg-slate-950 flex flex-col overflow-hidden cursor-pointer transition-all ${
        active ? "border-amber-500 shadow-[0_0_0_4px_rgba(245,158,11,0.15)]" : "border-slate-800 hover:border-slate-600"
      } ${overThis ? "drag-over" : ""} ${dragging ? "dragging" : ""}`}
    >
      {/* Preview thumbnail area */}
      <div
        className={`relative h-40 bg-gradient-to-br ${info.gradient} border-b-2 border-slate-800 flex items-center justify-center`}
      >
        <div className="absolute top-2 left-2 flex items-center gap-1.5">
          <span className="font-mono text-[10px] font-bold text-slate-950 bg-amber-400 px-1.5 py-0.5 rounded">
            {String(index + 1).padStart(2, "0")}
          </span>
          <GripVertical size={14} className="text-slate-500" aria-hidden="true" />
        </div>
        <div className="flex flex-col items-center gap-2">
          <div
            className="p-3 rounded-full border-2"
            style={{ borderColor: info.color, background: `${info.color}22` }}
          >
            <Icon size={26} style={{ color: info.color }} />
          </div>
          <Badge
            className="border-2 font-bold uppercase tracking-wider text-[10px]"
            style={{
              color: info.color,
              borderColor: info.color,
              background: `${info.color}18`,
            }}
          >
            {info.label}
          </Badge>
        </div>
        {/* Fake browser dots */}
        <div className="absolute top-2 right-2 flex gap-1">
          <span className="w-1.5 h-1.5 rounded-full bg-rose-400" />
          <span className="w-1.5 h-1.5 rounded-full bg-amber-400" />
          <span className="w-1.5 h-1.5 rounded-full bg-emerald-400" />
        </div>
      </div>

      {/* Body */}
      <div className="p-3 flex-1 flex flex-col gap-2">
        <p className="font-display font-bold text-slate-100 text-sm truncate" title={step.title}>
          {step.title}
        </p>
        {step.url && (
          <p className="text-[11px] text-sky-400 font-mono truncate">{step.url}</p>
        )}
        <div className="mt-auto pt-2 border-t border-slate-800 grid grid-cols-3 gap-1 text-center">
          <div>
            <p className="text-[10px] uppercase text-slate-500 tracking-widest">Visite</p>
            <p className="font-mono text-xs font-bold text-slate-200">{fmtInt(step.visits)}</p>
          </div>
          <div>
            <p className="text-[10px] uppercase text-slate-500 tracking-widest">Conv.</p>
            <p className="font-mono text-xs font-bold text-slate-200">{fmtInt(step.conversions)}</p>
          </div>
          <div>
            <p className="text-[10px] uppercase text-slate-500 tracking-widest">Tasso</p>
            <p
              className="font-mono text-xs font-extrabold"
              style={{ color: info.color }}
              data-testid={`card-rate-${index}`}
            >
              {rate}%
            </p>
          </div>
        </div>
        <div className="flex gap-1 pt-1">
          <button
            data-testid={`edit-page-btn-${index}`}
            onClick={(e) => { e.stopPropagation(); onEditPage(); }}
            className="flex-1 py-1.5 rounded border-2 bg-amber-500/10 hover:bg-amber-500/20 text-xs font-bold flex items-center justify-center gap-1"
            style={{ color: info.color }}
            aria-label="Modifica pagina"
          >
            ✎ Modifica
            {(step.sections?.length || 0) > 0 && (
              <span className="ml-1 opacity-70 font-mono">({step.sections.length})</span>
            )}
          </button>
          <button
            data-testid={`step-duplicate-${index}`}
            onClick={(e) => { e.stopPropagation(); onDuplicate(); }}
            className="py-1.5 px-2 rounded border border-slate-700 bg-slate-900 hover:bg-slate-800 text-slate-300 text-xs"
            aria-label="Duplica step"
          >
            <CopyIcon size={12} />
          </button>
          <button
            data-testid={`step-delete-${index}`}
            onClick={(e) => { e.stopPropagation(); onDelete(); }}
            className="py-1.5 px-2 rounded border border-rose-900 bg-slate-950 hover:bg-rose-950/60 text-rose-400 text-xs"
            aria-label="Elimina step"
          >
            <Trash2 size={12} />
          </button>
        </div>
      </div>
    </article>
  );
}

/* ---------- Inline "add step" connector ---------- */
function InlineAdd({ onClick, testid }) {
  return (
    <div className="shrink-0 flex flex-col items-center justify-center px-1 py-2 min-w-[44px]">
      <div className="h-16 w-0.5 bg-slate-800" aria-hidden="true" />
      <button
        data-testid={testid}
        onClick={onClick}
        aria-label="Aggiungi step"
        className="my-1 w-9 h-9 rounded-full bg-slate-900 border-2 border-slate-700 hover:border-amber-500 hover:bg-amber-500 hover:text-slate-950 text-slate-400 flex items-center justify-center transition-colors"
      >
        <Plus size={16} />
      </button>
      <div className="h-16 w-0.5 bg-slate-800" aria-hidden="true" />
      <ChevronRight size={14} className="text-slate-600 -mt-2" aria-hidden="true" />
    </div>
  );
}
