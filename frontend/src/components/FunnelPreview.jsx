import React, { useEffect, useCallback } from "react";
import { X, ChevronLeft, ChevronRight, ExternalLink, Eye, Target, TrendingUp } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { SectionRenderer } from "@/components/SectionRenderer";

/**
 * Full-screen funnel preview modal (ClickFunnels-style).
 * Keyboard: Arrow Left/Right to navigate, Esc to close.
 */
const CTA_BY_STEP_TYPE = {
  order: "Paga ora →",
  optin: "Voglio saperne di più →",
};
const defaultPreviewCta = (t) => CTA_BY_STEP_TYPE[t] || "Continua →";

export default function FunnelPreview({ open, onClose, funnelName, steps, typeInfo, initialIndex = 0 }) {
  const [idx, setIdx] = React.useState(initialIndex);

  const step = steps[idx];
  const info = step ? typeInfo(step.type) : null;
  const Icon = info?.icon;

  const go = useCallback(
    (dir) => {
      setIdx((i) => Math.max(0, Math.min(steps.length - 1, i + dir)));
    },
    [steps.length]
  );

  useEffect(() => {
    if (!open) return;
    const onKey = (e) => {
      if (e.key === "Escape") onClose();
      else if (e.key === "ArrowRight") go(1);
      else if (e.key === "ArrowLeft") go(-1);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open, onClose, go]);

  useEffect(() => {
    if (open) setIdx(Math.min(initialIndex, steps.length - 1));
  }, [open, initialIndex, steps.length]);

  if (!open || !step || !info) return null;

  const rate =
    Number(step.visits) > 0
      ? Math.round((Number(step.conversions) / Number(step.visits)) * 1000) / 10
      : 0;

  const fmtInt = (n) => new Intl.NumberFormat("it-IT").format(Number(n) || 0);

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="preview-title"
      data-testid="funnel-preview-modal"
      className="fixed inset-0 z-[60] bg-slate-950/95 backdrop-blur-sm flex flex-col"
    >
      {/* Top bar */}
      <header className="flex items-center justify-between gap-4 px-4 md:px-8 py-3 border-b-2 border-slate-800 bg-slate-950">
        <div className="min-w-0 flex items-center gap-3">
          <div className="p-2 rounded-lg border-2" style={{ borderColor: info.color, background: `${info.color}22` }}>
            <Eye size={16} style={{ color: info.color }} aria-hidden="true" />
          </div>
          <div className="min-w-0">
            <p className="text-[10px] uppercase tracking-widest text-slate-400 font-bold truncate">
              Anteprima · {funnelName || "Funnel"}
            </p>
            <p id="preview-title" className="font-display font-bold text-slate-100 text-sm truncate">
              Step {idx + 1} di {steps.length} · {step.title}
            </p>
          </div>
        </div>
        <div className="flex items-center gap-2">
          <span className="hidden md:inline text-xs text-slate-500 font-mono">
            ← → per navigare · Esc per chiudere
          </span>
          <Button
            data-testid="preview-close-btn"
            onClick={onClose}
            variant="outline"
            size="sm"
            className="border-slate-700 bg-slate-900 hover:bg-slate-800 text-slate-100 gap-1"
            aria-label="Chiudi anteprima"
          >
            <X size={14} /> Chiudi
          </Button>
        </div>
      </header>

      {/* Content: browser mockup */}
      <div className="flex-1 overflow-auto p-4 md:p-8 flex items-center justify-center">
        <div className="w-full max-w-4xl">
          {/* Browser chrome */}
          <div className="rounded-t-xl border-2 border-slate-800 bg-slate-900 px-4 py-3 flex items-center gap-3">
            <div className="flex gap-1.5">
              <span className="w-3 h-3 rounded-full bg-rose-400" />
              <span className="w-3 h-3 rounded-full bg-amber-400" />
              <span className="w-3 h-3 rounded-full bg-emerald-400" />
            </div>
            <div className="flex-1 rounded-md bg-slate-950 border border-slate-800 px-3 py-1.5 flex items-center gap-2">
              <ExternalLink size={12} className="text-slate-500" aria-hidden="true" />
              <span data-testid="preview-url" className="font-mono text-xs text-slate-300 truncate">
                nexus-crm.app{step.url || `/step-${idx + 1}`}
              </span>
            </div>
            <Badge
              className="border-2 font-bold uppercase tracking-wider text-[10px]"
              style={{ color: info.color, borderColor: info.color, background: `${info.color}18` }}
            >
              {info.label}
            </Badge>
          </div>

          {/* Page body */}
          <div
            data-testid={`preview-step-${idx}`}
            className="rounded-b-xl border-2 border-t-0 bg-gradient-to-br from-slate-900 to-slate-950 min-h-[440px]"
          >
            {Array.isArray(step.sections) && step.sections.length > 0 ? (
              step.sections.map((sec) => (
                <SectionRenderer key={sec.id} section={sec} variant="preview" />
              ))
            ) : (
              <div className="p-8 md:p-16 flex flex-col items-center justify-center text-center">
                <div
                  className="w-20 h-20 rounded-full flex items-center justify-center border-4 mb-6"
                  style={{ borderColor: info.color, background: `${info.color}22` }}
                >
                  <Icon size={32} style={{ color: info.color }} aria-hidden="true" />
                </div>
                <h2 className="font-display text-3xl sm:text-4xl font-extrabold text-slate-50">
                  {step.title}
                </h2>
                {step.description && (
                  <p className="mt-4 text-slate-300 max-w-xl">{step.description}</p>
                )}
                <div className="mt-8 grid grid-cols-3 gap-3 w-full max-w-md">
                  <div className="rounded-lg border border-slate-800 bg-slate-950 p-3">
                    <p className="text-[10px] uppercase tracking-widest text-slate-500 flex items-center justify-center gap-1">
                      <Eye size={11} /> Visite
                    </p>
                    <p className="font-mono font-bold text-slate-100 mt-1">{fmtInt(step.visits)}</p>
                  </div>
                  <div className="rounded-lg border border-slate-800 bg-slate-950 p-3">
                    <p className="text-[10px] uppercase tracking-widest text-slate-500 flex items-center justify-center gap-1">
                      <Target size={11} /> Conv.
                    </p>
                    <p className="font-mono font-bold text-slate-100 mt-1">{fmtInt(step.conversions)}</p>
                  </div>
                  <div className="rounded-lg border-2 p-3" style={{ borderColor: info.color, background: `${info.color}10` }}>
                    <p className="text-[10px] uppercase tracking-widest font-bold flex items-center justify-center gap-1" style={{ color: info.color }}>
                      <TrendingUp size={11} /> Tasso
                    </p>
                    <p className="font-mono font-extrabold mt-1" style={{ color: info.color }}>{rate}%</p>
                  </div>
                </div>
                <button
                  type="button"
                  className="mt-10 h-12 px-8 rounded-lg font-bold"
                  style={{ backgroundColor: info.color, color: "#0b1220" }}
                  aria-label="CTA di esempio della pagina"
                >
                  {defaultPreviewCta(step.type)}
                </button>
                <p className="mt-6 text-xs opacity-60 max-w-sm">
                  Tip: apri l'editor della pagina dal pulsante <b>Modifica</b> sulla card
                  per costruire il contenuto con drag & drop.
                </p>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Bottom nav */}
      <footer className="flex items-center justify-between gap-3 px-4 md:px-8 py-3 border-t-2 border-slate-800 bg-slate-950">
        <Button
          data-testid="preview-prev-btn"
          onClick={() => go(-1)}
          disabled={idx === 0}
          variant="outline"
          className="border-slate-700 bg-slate-900 hover:bg-slate-800 text-slate-100 gap-1"
        >
          <ChevronLeft size={16} /> Precedente
        </Button>
        <div
          className="flex items-center gap-1.5"
          role="tablist"
          aria-label="Naviga tra gli step"
        >
          {steps.map((s, i) => (
            <button
              key={s.id || `dot-${i}`}
              role="tab"
              aria-selected={i === idx}
              aria-label={`Vai allo step ${i + 1}`}
              data-testid={`preview-dot-${i}`}
              onClick={() => setIdx(i)}
              className={`w-2.5 h-2.5 rounded-full transition-all ${i === idx ? "w-6 bg-amber-500" : "bg-slate-700 hover:bg-slate-600"}`}
            />
          ))}
        </div>
        <Button
          data-testid="preview-next-btn"
          onClick={() => go(1)}
          disabled={idx === steps.length - 1}
          className="bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold gap-1"
        >
          Successivo <ChevronRight size={16} />
        </Button>
      </footer>
    </div>
  );
}
