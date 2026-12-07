import React, { useEffect, useState } from "react";
import { api } from "@/lib/api";
import { Users, TrendingUp, Wallet, Target, Trophy, CalendarClock, Gauge, BadgeCheck, CreditCard, Activity } from "lucide-react";
import { ProgressRing } from "@/components/ProgressRing";
import {
  BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, CartesianGrid,
  Cell,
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
    <article
      data-testid={testid}
      aria-label={`${label}: ${value}${sub ? `, ${sub}` : ""}`}
      className="rounded-2xl border border-slate-800/90 bg-[#080d21] p-5 sm:p-6 shadow-sm flex items-center justify-between hover:border-slate-700/80 transition-all"
    >
      <div>
        <p className="text-[11px] sm:text-xs uppercase tracking-wider text-slate-400 font-bold" id={`${testid}-lbl`}>
          {label}
        </p>
        <p className="font-display text-4xl sm:text-5xl font-black text-white mt-2.5 tracking-tight" aria-describedby={`${testid}-lbl`}>
          {value}
        </p>
        {sub && <p className="text-xs text-slate-400 mt-2 font-medium">{sub}</p>}
      </div>
      <div
        className="w-14 h-14 rounded-2xl border-2 flex items-center justify-center shrink-0 ml-4"
        style={{ borderColor: accent, background: `${accent}15` }}
        aria-hidden="true"
      >
        <Icon size={26} strokeWidth={2.2} style={{ color: accent }} />
      </div>
      <span className="sr-only">
        Metrica {label}: {value}. {sub || ""}
      </span>
    </article>
  );
}

export default function Dashboard() {
  const [data, setData] = useState(null);

  useEffect(() => {
    api.get("/stats/dashboard").then((r) => setData(r.data)).catch(() => {});
  }, []);

  if (!data)
    return <p className="text-slate-400" data-testid="dashboard-loading" role="status" aria-live="polite">Caricamento metriche dashboard…</p>;

  const stageData = Object.entries(data.stage_counts).map(([k, v]) => ({
    name: STAGES[k]?.label || k,
    value: v,
    color: STAGES[k]?.color || "#94A3B8",
  }));

  const fmtEur = (n) => `${Math.round(n || 0).toLocaleString("it-IT")} €`;

  const pctOf = (a, b) => (b > 0 ? Math.round((a / b) * 100) : 0);
  const sc = data.stage_counts;
  const active = sc.nuovo + sc.qualificato + sc.in_trattativa;
  const rings = [
    { label: "Conversione", value: Math.round(data.conversion_rate), sub: `${sc.vinto} vinti su ${data.total_leads}`, color: "#10B981", icon: TrendingUp, testid: "ring-conversion" },
    { label: "Lead qualificati", value: pctOf(sc.qualificato + sc.in_trattativa, active), sub: `${sc.qualificato + sc.in_trattativa} su ${active} attivi`, color: "#38BDF8", icon: BadgeCheck, testid: "ring-qualified" },
    { label: "Pipeline chiusa", value: pctOf(data.won_value, data.won_value + data.pipeline_value), sub: `${fmtEur(data.won_value)} incassati`, color: "#F59E0B", icon: Gauge, testid: "ring-pipeline" },
    { label: "Pagamenti riscossi", value: pctOf(data.total_paid, data.total_paid + data.total_pending), sub: `${fmtEur(data.total_pending)} in attesa`, color: "#C084FC", icon: CreditCard, testid: "ring-payments" },
  ];

  return (
    <div data-testid="dashboard-page" className="space-y-8 w-full max-w-7xl mx-auto">
      {/* Screen Reader Executive Summary: Read automatically by screen readers on page load */}
      <div className="sr-only" role="region" aria-label="Riepilogo vocale per screen reader" aria-live="polite">
        <h2>Riepilogo accessibile metriche commerciali Nexus CRM</h2>
        <p>
          Panoramica generale: Totale lead gestiti {data.total_leads}.
          Clienti registrati in anagrafica: {data.customers_count}.
          Tasso di conversione medio delle trattative: {data.conversion_rate} percento.
          Valore totale attivo nella pipeline: {fmtEur(data.pipeline_value)}, con un valore vinto e incassato pari a {fmtEur(data.won_value)}.
          Consulenze con clienti attualmente in attesa di conferma: {data.bookings_pending}.
        </p>
      </div>

      <header>
        <p className="text-xs uppercase tracking-[0.25em] text-slate-400 font-semibold mb-1" aria-hidden="true">
          Panoramica
        </p>
        <h1 className="font-display text-4xl sm:text-5xl font-black text-white tracking-tight">
          Dashboard.
        </h1>
        <p className="text-slate-400 text-sm sm:text-base mt-2.5 max-w-2xl leading-relaxed">
          Le tue metriche chiave in tempo reale. Ogni indicatore include icona,
          etichetta testuale e stato colore per la piena accessibilità.
        </p>
      </header>

      {/* Main KPI cards */}
      <section aria-label="Indicatori chiave di prestazione" className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 sm:gap-5">
        <Kpi icon={Target} label="Totale Lead" value={data.total_leads} accent="#38BDF8" testid="kpi-total-leads" />
        <Kpi icon={Users} label="Clienti" value={data.customers_count} accent="#F59E0B" testid="kpi-customers" />
        <Kpi icon={TrendingUp} label="Tasso Conversione" value={`${data.conversion_rate}%`} accent="#10B981" testid="kpi-conversion" />
        <Kpi icon={Wallet} label="Valore Pipeline" value={fmtEur(data.pipeline_value)} sub={`Vinto: ${fmtEur(data.won_value)}`} accent="#C084FC" testid="kpi-pipeline" />
      </section>

      {/* Progress Indicators */}
      <section aria-label="Indicatori di avanzamento e tassi percentuali" data-testid="progress-rings">
        <div className="flex items-center gap-2 text-slate-200 mt-8 mb-4">
          <Activity size={20} className="text-slate-400" aria-hidden="true" />
          <h2 className="font-display text-2xl font-bold text-white tracking-tight">Avanzamento</h2>
        </div>
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          {rings.map((r) => <ProgressRing key={r.testid} {...r} />)}
        </div>
      </section>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Pipeline Distribution Chart + Screen Reader Accessible Table */}
        <section
          aria-label="Distribuzione lead per fase della pipeline"
          className="lg:col-span-2 surface rounded-xl border-2 border-slate-800 bg-slate-900/60 p-6"
        >
          <div className="flex items-center justify-between mb-4">
            <h2 className="font-display text-xl font-bold text-slate-100">
              Distribuzione Pipeline
            </h2>
            <Trophy className="text-amber-400" size={18} aria-hidden="true" />
          </div>

          {/* Accessible Table for Screen Readers */}
          <div className="sr-only">
            <table>
              <caption>Distribuzione numerica dei lead per ciascuna fase della pipeline</caption>
              <thead>
                <tr>
                  <th scope="col">Fase</th>
                  <th scope="col">Numero di lead</th>
                  <th scope="col">Percentuale</th>
                </tr>
              </thead>
              <tbody>
                {stageData.map((d) => (
                  <tr key={d.name}>
                    <th scope="row">{d.name}</th>
                    <td>{d.value} lead</td>
                    <td>{data.total_leads > 0 ? Math.round((d.value / data.total_leads) * 100) : 0}%</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {/* Visual Bar Chart: Hidden from screen reader since table provides the data */}
          <div style={CHART_WRAPPER_STYLE} aria-hidden="true" role="presentation">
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

        {/* Pipeline Stages Breakdown */}
        <section
          aria-label="Riepilogo fasi della pipeline"
          className="surface rounded-xl border-2 border-slate-800 bg-slate-900/60 p-6"
        >
          <h2 className="font-display text-xl font-bold text-slate-100 mb-4">
            Fasi
          </h2>
          <ul className="space-y-3" role="list" aria-label="Elenco conteggio lead per fase">
            {stageData.map((s) => (
              <li
                key={s.name}
                className="flex items-center justify-between"
                aria-label={`Fase ${s.name}: ${s.value} lead`}
              >
                <span className="flex items-center gap-3">
                  <span
                    aria-hidden="true"
                    className="w-3 h-3 rounded-sm"
                    style={{ background: s.color }}
                  />
                  <span className="text-slate-200">{s.name}</span>
                </span>
                <span className="font-mono font-bold text-slate-100" aria-label={`${s.value} lead`}>
                  {s.value}
                </span>
              </li>
            ))}
          </ul>
          <div className="mt-6 pt-4 border-t border-slate-800 flex items-center justify-between" aria-label={`Consulenze in attesa: ${data.bookings_pending}`}>
            <span className="flex items-center gap-2 text-slate-300 text-sm">
              <CalendarClock size={16} className="text-sky-400" aria-hidden="true" /> Consulenze in attesa
            </span>
            <span data-testid="pending-bookings-count" className="font-display font-bold text-slate-50">
              {data.bookings_pending}
            </span>
          </div>
        </section>
      </div>

      {/* Monthly Revenue Chart + Screen Reader Accessible Table */}
      {data.monthly_revenue?.length > 0 && (
        <section
          aria-label="Fatturato per mese"
          className="surface rounded-xl border-2 border-slate-800 bg-slate-900/60 p-6"
        >
          <h2 className="font-display text-xl font-bold text-slate-100 mb-4">
            Fatturato Mensile (Vinto)
          </h2>

          {/* Accessible Table for Screen Readers */}
          <div className="sr-only">
            <table>
              <caption>Storico del fatturato mensile vinto</caption>
              <thead>
                <tr>
                  <th scope="col">Mese</th>
                  <th scope="col">Importo fatturato</th>
                </tr>
              </thead>
              <tbody>
                {data.monthly_revenue.map((m) => (
                  <tr key={m.month}>
                    <th scope="row">{m.month}</th>
                    <td>{fmtEur(m.revenue)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {/* Visual Chart: Hidden from screen readers */}
          <div style={CHART_WRAPPER_STYLE_SM} aria-hidden="true" role="presentation">
            <ResponsiveContainer>
              <BarChart data={data.monthly_revenue}>
                <CartesianGrid stroke="#1e293b" strokeDasharray="3 3" />
                <XAxis dataKey="month" stroke="#94a3b8" fontSize={12} />
                <YAxis stroke="#94a3b8" fontSize={12} />
                <Tooltip
                  contentStyle={TOOLTIP_STYLE}
                  formatter={(v) => fmtEur(v)}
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
