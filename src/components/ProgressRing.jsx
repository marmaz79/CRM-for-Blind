import React, { useEffect, useState } from "react";

export const ProgressRing = ({ value = 0, label, sub, color = "#F59E0B", icon: Icon, testid, size = 132, stroke = 11 }) => {
  const pct = Math.max(0, Math.min(100, Number(value) || 0));
  const [drawn, setDrawn] = useState(0);
  useEffect(() => {
    const id = requestAnimationFrame(() => setDrawn(pct));
    return () => cancelAnimationFrame(id);
  }, [pct]);
  const r = (size - stroke) / 2;
  const c = 2 * Math.PI * r;
  const offset = c - (drawn / 100) * c;

  return (
    <div
      data-testid={testid}
      role="meter"
      aria-valuemin={0}
      aria-valuemax={100}
      aria-valuenow={pct}
      aria-valuetext={`${label}: ${pct}%${sub ? `, ${sub}` : ""}`}
      aria-label={`${label}: ${pct}%`}
      className="surface rounded-xl border-2 border-slate-800 bg-slate-900/60 p-5 flex flex-col items-center text-center card-lift"
    >
      <div className="relative" style={{ width: size, height: size }}>
        <svg width={size} height={size} className="-rotate-90" aria-hidden="true" role="presentation">
          <circle cx={size / 2} cy={size / 2} r={r} fill="none" strokeWidth={stroke} style={{ stroke: "rgba(255,255,255,0.08)" }} />
          <circle
            className="ring-fg"
            cx={size / 2} cy={size / 2} r={r} fill="none" strokeWidth={stroke} strokeLinecap="round"
            strokeDasharray={c} strokeDashoffset={offset}
            style={{ stroke: color, filter: `drop-shadow(0 0 8px ${color}66)` }}
          />
        </svg>
        <div className="absolute inset-0 flex flex-col items-center justify-center" aria-hidden="true">
          {Icon && <Icon size={16} style={{ color }} />}
          <span data-testid={`${testid}-value`} className="font-display text-2xl font-extrabold text-slate-50 leading-none mt-1">{pct}%</span>
        </div>
      </div>
      <p className="text-xs uppercase tracking-widest text-slate-400 font-semibold mt-3" aria-hidden="true">{label}</p>
      {sub && <p className="text-xs text-slate-400 mt-1" aria-hidden="true">{sub}</p>}
      <span className="sr-only">
        {label}: avanzamento al {pct} percento. {sub || ""}
      </span>
    </div>
  );
};
