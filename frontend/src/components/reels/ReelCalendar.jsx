import React, { useMemo, useState } from "react";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { REEL_STATUS } from "@/lib/reels";

const DAYS = ["L", "M", "M", "G", "V", "S", "D"];
const key = (d) => `${d.getFullYear()}-${d.getMonth()}-${d.getDate()}`;

export const ReelCalendar = ({ reels }) => {
  const [cursor, setCursor] = useState(() => { const d = new Date(); d.setDate(1); return d; });

  const byDay = useMemo(() => {
    const m = {};
    reels.forEach((r) => {
      const iso = r.status === "pubblicato" ? r.published_at : r.scheduled_at;
      if (!iso) return;
      const k = key(new Date(iso));
      (m[k] = m[k] || []).push(r);
    });
    return m;
  }, [reels]);

  const cells = useMemo(() => {
    const first = new Date(cursor);
    const offset = (first.getDay() + 6) % 7;
    const start = new Date(first); start.setDate(1 - offset);
    return Array.from({ length: 42 }, (_, i) => { const d = new Date(start); d.setDate(start.getDate() + i); return d; });
  }, [cursor]);

  const today = key(new Date());
  const move = (n) => setCursor((c) => { const d = new Date(c); d.setMonth(d.getMonth() + n); return d; });

  return (
    <section aria-label="Calendario pubblicazioni" data-testid="reel-calendar" className="surface rounded-xl border-2 border-slate-800 bg-slate-900/60 p-5">
      <div className="flex items-center justify-between mb-4">
        <button data-testid="reel-cal-prev" onClick={() => move(-1)} aria-label="Mese precedente" className="p-1.5 rounded-md border border-slate-700 hover:bg-slate-800"><ChevronLeft size={16} /></button>
        <h2 className="font-display font-bold text-slate-50 capitalize" data-testid="reel-cal-month">{cursor.toLocaleDateString("it-IT", { month: "long", year: "numeric" })}</h2>
        <button data-testid="reel-cal-next" onClick={() => move(1)} aria-label="Mese successivo" className="p-1.5 rounded-md border border-slate-700 hover:bg-slate-800"><ChevronRight size={16} /></button>
      </div>
      <div className="grid grid-cols-7 gap-1 text-center text-[10px] uppercase tracking-widest text-slate-500 mb-1">
        {DAYS.map((d, i) => <span key={`${d}-${i}`}>{d}</span>)}
      </div>
      <div className="grid grid-cols-7 gap-1">
        {cells.map((d) => {
          const k = key(d);
          const items = byDay[k] || [];
          const inMonth = d.getMonth() === cursor.getMonth();
          return (
            <div key={k} data-testid={items.length ? `reel-cal-day-${k}` : undefined} title={items.map((r) => r.title).join("\n")}
              className={`aspect-square rounded-md border p-1 flex flex-col text-xs ${inMonth ? "border-slate-800 bg-slate-950/60" : "border-transparent opacity-40"} ${k === today ? "ring-2 ring-amber-500/70" : ""}`}>
              <span className="font-mono text-[11px] text-slate-400">{d.getDate()}</span>
              <div className="mt-auto flex flex-wrap gap-0.5">
                {items.slice(0, 4).map((r) => <span key={r.id} className="w-1.5 h-1.5 rounded-full" style={{ background: (REEL_STATUS[r.status] || REEL_STATUS.bozza).color }} />)}
                {items.length > 4 && <span className="text-[9px] text-slate-400">+{items.length - 4}</span>}
              </div>
            </div>
          );
        })}
      </div>
      <ul className="mt-4 flex flex-wrap gap-3 text-[11px] text-slate-400">
        {["in_coda", "pubblicato", "fallito"].map((s) => <li key={s} className="flex items-center gap-1"><span className="w-2 h-2 rounded-full" style={{ background: REEL_STATUS[s].color }} /> {REEL_STATUS[s].label}</li>)}
      </ul>
    </section>
  );
};
