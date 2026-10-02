import React from "react";
import { TrendingUp, UserPlus, BellRing } from "lucide-react";
import useCountUp from "@/hooks/useCountUp";

const KPIS = [
  { label: "Lead totali", value: 142, suffix: "", color: "#38BDF8" },
  { label: "Conversione", value: 24, suffix: "%", color: "#10B981" },
  { label: "Pipeline", value: 48, prefix: "€", suffix: "k", color: "#F59E0B" },
  { label: "Consulenze", value: 9, suffix: "", color: "#C084FC" },
];
const BARS = [45, 78, 62, 92, 55, 88, 70];

function Kpi({ k, i }) {
  const v = useCountUp(k.value, 1400, 500 + i * 120);
  return (
    <div className="rounded-lg bg-slate-950 border border-slate-800 p-3">
      <p className="text-[10px] uppercase tracking-widest text-slate-400">{k.label}</p>
      <p className="font-display text-2xl font-extrabold mt-1 font-mono" style={{ color: k.color }}>
        {k.prefix}{v}{k.suffix}
      </p>
    </div>
  );
}

export const HeroMock = () => (
  <div className="relative lg:pl-6" aria-hidden="true">
    <div className="absolute -inset-6 bg-gradient-to-br from-amber-500/15 via-transparent to-sky-500/15 blur-3xl" />

    <div className="hero-mock relative rounded-2xl border-2 border-slate-800 bg-slate-900/80 p-4 shadow-[0_40px_80px_-30px_rgba(0,0,0,0.8)] backdrop-blur">
      <div className="flex items-center gap-1.5 mb-3">
        <span className="w-2.5 h-2.5 rounded-full bg-rose-400" />
        <span className="w-2.5 h-2.5 rounded-full bg-amber-400" />
        <span className="w-2.5 h-2.5 rounded-full bg-emerald-400" />
        <span className="ml-3 font-mono text-xs text-slate-500">nexus-crm.app/dashboard</span>
      </div>
      <div className="grid grid-cols-2 gap-3">
        {KPIS.map((k, i) => <Kpi key={k.label} k={k} i={i} />)}
      </div>
      <div className="mt-3 rounded-lg bg-slate-950 border border-slate-800 p-3">
        <div className="flex items-center justify-between mb-2">
          <p className="text-[10px] uppercase tracking-widest text-slate-400">Pipeline settimanale</p>
          <span className="text-[10px] font-mono text-emerald-400 flex items-center gap-1"><TrendingUp size={10} /> +18%</span>
        </div>
        <div className="flex items-end gap-1.5 h-24">
          {BARS.map((h, i) => (
            <div
              key={`bar-${i}`}
              className="hero-bar flex-1 rounded-t bg-gradient-to-t from-amber-500 to-amber-400/50"
              style={{ height: `${h}%`, "--d": `${700 + i * 90}ms` }}
            />
          ))}
        </div>
      </div>
    </div>

    <div className="hero-fade absolute -left-3 top-8 sm:-left-8" style={{ "--d": "900ms" }}>
      <div className="float-slow rounded-xl border-2 border-emerald-500/50 bg-slate-950/90 backdrop-blur px-3 py-2 shadow-xl flex items-center gap-2">
        <span className="relative w-7 h-7 rounded-lg bg-emerald-500/20 flex items-center justify-center"><UserPlus size={14} className="text-emerald-400" /></span>
        <div>
          <p className="text-[10px] uppercase tracking-widest text-slate-400">Nuovo lead</p>
          <p className="text-xs font-bold text-slate-50">Rossi SRL · €4.200</p>
        </div>
      </div>
    </div>

    <div className="hero-fade absolute -right-2 bottom-10 sm:-right-6" style={{ "--d": "1100ms" }}>
      <div className="float-fast rounded-xl border-2 border-amber-500/50 bg-slate-950/90 backdrop-blur px-3 py-2 shadow-xl flex items-center gap-2">
        <span className="w-7 h-7 rounded-lg bg-amber-500/20 flex items-center justify-center"><BellRing size={14} className="text-amber-400" /></span>
        <div>
          <p className="text-[10px] uppercase tracking-widest text-slate-400">Consulenza</p>
          <p className="text-xs font-bold text-slate-50">Domani · 10:30</p>
        </div>
      </div>
    </div>
  </div>
);
