import React from "react";
import { Link, useNavigate } from "react-router-dom";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { KEYBOARD_SHORTCUTS_MAP, GLOBAL_ACTIONS } from "@/hooks/useKeyboardShortcuts";
import { Keyboard, ArrowRight, ExternalLink, Sparkles, Eye, ShieldCheck } from "lucide-react";

export default function KeyboardShortcutsModal({ open, onOpenChange }) {
  const navigate = useNavigate();

  const handleGoToFullGuide = () => {
    onOpenChange(false);
    navigate("/scorciatoie");
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-2xl bg-slate-900 border-2 border-slate-700 text-slate-100 p-0 overflow-hidden shadow-2xl rounded-2xl">
        <DialogHeader className="p-6 pb-4 border-b border-slate-800 text-left">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-amber-500/10 border border-amber-500/30 flex items-center justify-center text-amber-400">
              <Keyboard size={22} aria-hidden="true" />
            </div>
            <div>
              <DialogTitle className="text-xl font-bold text-white tracking-tight">
                Scorciatoie da Tastiera
              </DialogTitle>
              <DialogDescription className="text-xs text-slate-400 mt-0.5">
                Premi <kbd className="px-1.5 py-0.5 rounded bg-slate-800 border border-slate-700 font-mono text-amber-400">g</kbd> seguito dalla lettera di destinazione per muoverti all'istante.
              </DialogDescription>
            </div>
          </div>
        </DialogHeader>

        <div className="p-6 max-h-[60vh] overflow-y-auto space-y-6">
          {/* Navigation group */}
          <div>
            <h3 className="text-xs uppercase tracking-wider text-amber-400 font-bold mb-3 flex items-center gap-2">
              <span>Navigazione Pagine (Leader Key: g)</span>
            </h3>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              {Object.entries(KEYBOARD_SHORTCUTS_MAP).map(([key, item]) => (
                <div
                  key={key}
                  className="flex items-center justify-between p-2.5 rounded-lg border border-slate-800 bg-slate-950/60 text-xs hover:border-slate-700 transition-colors"
                >
                  <span className="text-slate-300 font-medium">{item.label}</span>
                  <div className="flex items-center gap-1 font-mono">
                    <kbd className="px-2 py-0.5 rounded bg-slate-800 border border-slate-700 text-amber-400 font-bold">g</kbd>
                    <span className="text-slate-500">+</span>
                    <kbd className="px-2 py-0.5 rounded bg-slate-800 border border-slate-700 text-white font-bold">{key}</kbd>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Global actions group */}
          <div>
            <h3 className="text-xs uppercase tracking-wider text-sky-400 font-bold mb-3">
              Azioni Globali & Accessibilità
            </h3>
            <div className="space-y-2">
              {GLOBAL_ACTIONS.map((action, i) => (
                <div
                  key={i}
                  className="flex items-center justify-between p-2.5 rounded-lg border border-slate-800 bg-slate-950/60 text-xs"
                >
                  <div>
                    <p className="text-slate-200 font-medium">{action.label}</p>
                    <p className="text-[11px] text-slate-400">{action.desc}</p>
                  </div>
                  <kbd className="px-2.5 py-1 rounded bg-slate-800 border border-slate-700 text-sky-300 font-mono font-bold shrink-0 ml-3">
                    {action.key}
                  </kbd>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* Modal Footer */}
        <div className="p-4 bg-slate-950 border-t border-slate-800 flex flex-col sm:flex-row items-center justify-between gap-3">
          <p className="text-xs text-slate-400 text-center sm:text-left">
            Premi <kbd className="px-1 py-0.5 rounded bg-slate-800 border border-slate-700 font-mono text-slate-200">Esc</kbd> per chiudere questa finestra.
          </p>
          <Button
            type="button"
            onClick={handleGoToFullGuide}
            data-testid="go-to-full-shortcuts-page-btn"
            className="w-full sm:w-auto bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold text-xs h-9 gap-1.5"
          >
            Apri Sezione Completa Scorciatoie <ArrowRight size={14} />
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}
