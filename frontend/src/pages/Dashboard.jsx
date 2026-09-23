import React, { useEffect, useState } from "react";
import { api } from "@/lib/api";
import { Users, TrendingUp, Wallet, Target, Trophy, CalendarClock, Gauge, BadgeCheck, CreditCard, Activity } from "lucide-react";
import { ProgressRing } from "@/components/ProgressRing";
import {
  BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, CartesianGrid,
  PieChart, Pie, Cell, Legend,
} from "recharts";

const STAGES = {
  nuovo: { label: "Nuovo", color: "#38BDF8" },
  qualificato: { label: "Qualificato", color: "#F59E0B" },
  in_trattativa: { label: "In Trattativa", color: "#C084FC" },
  vinto: { label: "Vinto", color: "#10B981" },
  perso: { label: "Perso", color: "#F43F5E" },
};

// Stable style objects (module-scope) to avoid re-creating on every render.
const CHART_WRAPPER_STYLE = { width: "100%", height: 300, minHeight: 240 };
const CHART_WRAPPER_STYLE_SM = { width: "100%", height: 280, minHeight: 220 };
const CHART_MARGIN = { left: -10 };
const BAR_RADIUS = [8, 8, 0, 0];
const BAR_RADIUS_SM = [6, 6, 0, 0];
const TOOLTIP_STYLE = {
  background: "#0f172a",
  border: "1px solid #334155",
  borderRadius: 8,
  color: "#f8fafc",
};

function Kpi({ icon: Icon, label, value, sub, testid, accent }) {
  return (
    <div
      data-testid={testid}
      className="surface rounded-xl border-2 border-slate-800 bg-slate-900/60 p-5 hover:border-slate-700 transition-colors"
    >
      <div className="flex items-start justify-between">
        <div>
          <p className="text-xs uppercase tracking-widest text-slate-400 font-semibold">
            {label}
          </p>
          <p className="font-display text-3xl font-extrabold text-slate-50 mt-2">
            {value}
          </p>
          {sub && <p className="text-xs text-slate-400 mt-1">{sub}</p>}
        </div>
        <div
          className="p-2.5 rounded-lg border-2"
          style={{ borderColor: accent, background: `${accent}18` }}
        >
          <Icon size={20} style={{ color: accent }} aria-hidden="true" />
        </div>
      </div>
    </div>
  );
}

export default function Dashboard() {
  const [data, setData] = useState(null);

  useEffect(() => {
    api.get("/stats/dashboard").then((r) => setData(r.data)).catch(() => {});
  }, []);

  if (!data)
    return <p className="text-slate-400" data-testid="dashboard-loading">Caricamento…</p>;

  const stageData = Object.entries(data.stage_counts).map(([k, v]) => ({
    name: STAGES[k]?.label || k,
    value: v,
    color: STAGES[k]?.color || "#94A3B8",
  }));

  const fmt = (n) =>
    new Intl.NumberFormat("it-IT", {
      style: "currency",
      currency: "EUR",
      maximumFractionDigits: 0,
    }).format(n || 0);

  const pctOf = (a, b) => (b > 0 ? Math.round((a / b) * 100) : 0);
  const sc = data.stage_counts;
  const active = sc.nuovo + sc.qualificato + sc.in_trattativa;
  const rings = [
    { label: "Conversione", value: Math.round(data.conversion_rate), sub: `${sc.vinto} vinti su ${data.total_leads}`, color: "#10B981", icon: TrendingUp, testid: "ring-conversion" },
    { label: "Lead qualificati", value: pctOf(sc.qualificato + sc.in_trattativa, active), sub: `${sc.qualificato + sc.in_trattativa} su ${active} attivi`, color: "#38BDF8", icon: BadgeCheck, testid: "ring-qualified" },
    { label: "Pipeline chiusa", value: pctOf(data.won_value, data.won_value + data.pipeline_value), sub: `${fmt(data.won_value)} incassati`, color: "#F59E0B", icon: Gauge, testid: "ring-pipeline" },
    { label: "Pagamenti riscossi", value: pctOf(data.total_paid, data.total_paid + data.total_pending), sub: `${fmt(data.total_pending)} in attesa`, color: "#C084FC", icon: CreditCard, testid: "ring-payments" },
  ];

  return (
    <div data-testid="dashboard-page" className="space-y-8">
      <header>
        <p className="text-xs uppercase tracking-[0.3em] text-amber-500 font-semibold">
          Panoramica
        </p>
        <h1 className="font-display text-4xl sm:text-5xl font-extrabold text-slate-50 mt-1">
          Dashboard.
        </h1>
        <p className="text-slate-400 mt-2 max-w-2xl">
          Le tue metriche chiave in tempo reale. Ogni indicatore include icona,
          etichetta testuale e stato colore per la piena accessibilità.
        </p>
      </header>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <Kpi icon={Target} label="Totale Lead" value={data.total_leads} accent="#38BDF8" testid="kpi-total-leads" />
        <Kpi icon={Users} label="Clienti" value={data.customers_count} accent="#F59E0B" testid="kpi-customers" />
        <Kpi icon={TrendingUp} label="Tasso Conversione" value={`${data.conversion_rate}%`} accent="#10B981" testid="kpi-conversion" />
        <Kpi icon={Wallet} label="Valore Pipeline" value={fmt(data.pipeline_value)} sub={`Vinto: ${fmt(data.won_value)}`} accent="#C084FC" testid="kpi-pipeline" />
      </div>

      <section aria-label="Indicatori di avanzamento" data-testid="progress-rings">
        <div className="flex items-center gap-2 mb-4">
          <Activity size={18} className="text-amber-400" aria-hidden="true" />
          <h2 className="font-display text-xl font-bold text-slate-100">Avanzamento</h2>
        </div>
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          {rings.map((r) => <ProgressRing key={r.testid} {...r} />)}
        </div>
      </section>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <section
          aria-label="Distribuzione lead per fase"
          className="lg:col-span-2 surface rounded-xl border-2 border-slate-800 bg-slate-900/60 p-6"
        >
          <div className="flex items-center justify-between mb-4">
            <h2 className="font-display text-xl font-bold text-slate-100">
              Distribuzione Pipeline
            </h2>
            <Trophy className="text-amber-400" size={18} />
          </div>
          <div style={CHART_WRAPPER_STYLE}>
            <ResponsiveContainer>
              <BarChart data={stageData} margin={CHART_MARGIN}>
                <CartesianGrid stroke="#1e293b" strokeDasharray="3 3" />
                <XAxis dataKey="name" stroke="#94a3b8" fontSize={12} />
                <YAxis stroke="#94a3b8" fontSize={12} allowDecimals={false} />
                <Tooltip contentStyle={TOOLTIP_STYLE} />
                <Bar dataKey="value" radius={BAR_RADIUS}>
                  {stageData.map((d) => (
                    <Cell key={d.name} fill={d.color} />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
        </section>

        <section
          aria-label="Riepilogo fasi"
          className="surface rounded-xl border-2 border-slate-800 bg-slate-900/60 p-6"
        >
          <h2 className="font-display text-xl font-bold text-slate-100 mb-4">
            Fasi
          </h2>
          <ul className="space-y-3">
            {stageData.map((s) => (
              <li key={s.name} className="flex items-center justify-between">
                <span className="flex items-center gap-3">
                  <span
                    aria-hidden="true"
                    className="w-3 h-3 rounded-sm"
                    style={{ background: s.color }}
                  />
                  <span className="text-slate-200">{s.name}</span>
                </span>
                <span className="font-mono font-bold text-slate-100">
                  {s.value}
                </span>
              </li>
            ))}
          </ul>
          <div className="mt-6 pt-4 border-t border-slate-800 flex items-center justify-between">
            <span className="flex items-center gap-2 text-slate-300 text-sm">
              <CalendarClock size={16} className="text-sky-400" /> Consulenze in attesa
            </span>
            <span data-testid="pending-bookings-count" className="font-display font-bold text-slate-50">
              {data.bookings_pending}
            </span>
          </div>
        </section>
      </div>

      {data.monthly_revenue?.length > 0 && (
        <section
          aria-label="Fatturato per mese"
          className="surface rounded-xl border-2 border-slate-800 bg-slate-900/60 p-6"
        >
          <h2 className="font-display text-xl font-bold text-slate-100 mb-4">
            Fatturato Mensile (Vinto)
          </h2>
          <div style={CHART_WRAPPER_STYLE_SM}>
            <ResponsiveContainer>
              <BarChart data={data.monthly_revenue}>
                <CartesianGrid stroke="#1e293b" strokeDasharray="3 3" />
                <XAxis dataKey="month" stroke="#94a3b8" fontSize={12} />
                <YAxis stroke="#94a3b8" fontSize={12} />
                <Tooltip
                  contentStyle={TOOLTIP_STYLE}
                  formatter={(v) => fmt(v)}
                />
                <Bar dataKey="revenue" fill="#F59E0B" radius={BAR_RADIUS_SM} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </section>
      )}
    </div>
  );
}
