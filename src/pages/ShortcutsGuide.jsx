import React, { useState, useEffect } from "react";
import { Link, useNavigate } from "react-router-dom";
import { KEYBOARD_SHORTCUTS_MAP, GLOBAL_ACTIONS } from "@/hooks/useKeyboardShortcuts";
import {
  Keyboard, HelpCircle, Contrast, ArrowRight, ShieldCheck,
  Sparkles, CheckCircle2, Navigation, Volume2, Info, Compass,
  Laptop, CornerDownLeft
} from "lucide-react";
import { Button } from "@/components/ui/button";

export default function ShortcutsGuide() {
  const navigate = useNavigate();
  const [lastKeyPressed, setLastKeyPressed] = useState(null);
  const [activeLeaderTester, setActiveLeaderTester] = useState(false);

  useEffect(() => {
    const handleKeyDown = (e) => {
      // Don't intercept if inside an input
      const tag = (e.target?.tagName || "").toLowerCase();
      if (tag === "input" || tag === "textarea") return;

      const keyName = e.key === " " ? "Barra Spaziatrice (Space)" : e.key;
      setLastKeyPressed({
        key: keyName,
        code: e.code,
        altKey: e.altKey,
        ctrlKey: e.ctrlKey,
        shiftKey: e.shiftKey,
        time: new Date().toLocaleTimeString(),
      });
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, []);

  return (
    <div data-testid="shortcuts-guide-page" className="space-y-10 pb-12 w-full max-w-7xl mx-auto">
      {/* Header */}
      <header className="space-y-3">
        <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-amber-500/10 border border-amber-500/30 text-amber-400 text-xs font-bold uppercase tracking-wider">
          <Keyboard size={14} aria-hidden="true" />
          <span>Accessibilità Tastiera & Screen Reader</span>
        </div>
        <h1 className="font-display text-4xl sm:text-5xl font-black text-white tracking-tight">
          Guida alle Scorciatoie da Tastiera.
        </h1>
        <p className="text-slate-400 text-base sm:text-lg max-w-3xl leading-relaxed">
          In Rinascita CRM ogni singola operazione può essere eseguita tramite tastiera e screen reader.
          Questa sezione illustra come funziona il sistema di navigazione rapida, tutti i comandi disponibili
          e le scorciatoie conformi allo standard internazionale <strong>WCAG 2.1 AAA</strong>.
        </p>
      </header>

      {/* Screen Reader Live Announcement */}
      <div className="sr-only" role="region" aria-label="Riepilogo vocale della guida alle scorciatoie" aria-live="polite">
        <h2>Riepilogo vocale comandi da tastiera Rinascita CRM</h2>
        <p>
          Questa pagina elenca tutte le combinazioni di tasti per navigare rapidamente nel CRM senza l'uso del mouse.
          Utilizza il tasto g seguito dalla lettera di destinazione per muoverti tra le pagine,
          oppure Alt+C per attivare la modalità ad alto contrasto.
        </p>
      </div>

      {/* Section 1: Come funziona il meccanismo Leader Key */}
      <section
        aria-labelledby="how-it-works-heading"
        className="surface rounded-2xl border-2 border-slate-800 bg-slate-900/70 p-6 sm:p-8 space-y-6"
      >
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-amber-500/10 border border-amber-500/30 flex items-center justify-center text-amber-400 shrink-0">
            <Compass size={22} aria-hidden="true" />
          </div>
          <div>
            <h2 id="how-it-works-heading" className="font-display text-2xl font-bold text-white tracking-tight">
              Come funziona la navigazione a due tasti (Sequenza "Vai a")
            </h2>
            <p className="text-sm text-slate-400">
              Un metodo collaudato ispirato a Gmail e GitHub per muoversi velocemente con una sola mano.
            </p>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 pt-2">
          <div className="p-4 rounded-xl border border-slate-800 bg-slate-950/70 space-y-2">
            <div className="flex items-center gap-2 text-amber-400 font-bold text-sm">
              <span className="w-6 h-6 rounded-full bg-amber-500/20 flex items-center justify-center text-xs">1</span>
              <span>Premi il tasto "g"</span>
            </div>
            <p className="text-xs text-slate-300 leading-relaxed">
              Premendo <kbd className="px-2 py-0.5 rounded bg-slate-800 border border-slate-700 font-mono text-amber-400 font-bold">g</kbd> (sta per <em>"Go to"</em>),
              il sistema entra in modalità di ascolto destinazione per circa 1.5 secondi.
            </p>
          </div>

          <div className="p-4 rounded-xl border border-slate-800 bg-slate-950/70 space-y-2">
            <div className="flex items-center gap-2 text-sky-400 font-bold text-sm">
              <span className="w-6 h-6 rounded-full bg-sky-500/20 flex items-center justify-center text-xs">2</span>
              <span>Digita la lettera della pagina</span>
            </div>
            <p className="text-xs text-slate-300 leading-relaxed">
              Digita subito dopo la lettera iniziale della sezione desiderata (es. <kbd className="px-2 py-0.5 rounded bg-slate-800 border border-slate-700 font-mono text-white font-bold">d</kbd> per Dashboard, <kbd className="px-2 py-0.5 rounded bg-slate-800 border border-slate-700 font-mono text-white font-bold">c</kbd> per Contatti).
            </p>
          </div>

          <div className="p-4 rounded-xl border border-slate-800 bg-slate-950/70 space-y-2">
            <div className="flex items-center gap-2 text-emerald-400 font-bold text-sm">
              <span className="w-6 h-6 rounded-full bg-emerald-500/20 flex items-center justify-center text-xs">3</span>
              <span>Nessun conflitto coi campi testo</span>
            </div>
            <p className="text-xs text-slate-300 leading-relaxed">
              Quando stai scrivendo dentro un campo di input o un'area di testo, le scorciatoie sono temporaneamente sospese per garantirti piena libertà di scrittura.
            </p>
          </div>
        </div>
      </section>

      {/* Section 2: Tabella completa di tutte le scorciatoie di navigazione */}
      <section aria-labelledby="nav-shortcuts-heading" className="space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
          <div>
            <h2 id="nav-shortcuts-heading" className="font-display text-2xl font-bold text-white tracking-tight">
              Tutte le Scorciatoie di Navigazione
            </h2>
            <p className="text-sm text-slate-400">
              Premi la sequenza indicata o clicca su "Vai ora" per raggiungere la pagina.
            </p>
          </div>
        </div>

        <div className="overflow-x-auto rounded-2xl border-2 border-slate-800 bg-slate-900/60 shadow-xl">
          <table className="w-full text-left text-sm" aria-label="Tabella completa delle scorciatoie di navigazione">
            <thead className="bg-slate-950/80 border-b border-slate-800 text-slate-400 text-xs uppercase tracking-wider">
              <tr>
                <th scope="col" className="p-4 pl-6">Sezione / Destinazione</th>
                <th scope="col" className="p-4">Combinazione Tasti</th>
                <th scope="col" className="p-4">Descrizione e Contenuto</th>
                <th scope="col" className="p-4 pr-6 text-right">Azione Rapida</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800/80 text-slate-200">
              {Object.entries(KEYBOARD_SHORTCUTS_MAP).map(([key, item]) => (
                <tr
                  key={key}
                  className="hover:bg-slate-800/40 transition-colors group"
                >
                  <th scope="row" className="p-4 pl-6 font-bold text-white">
                    {item.label}
                  </th>
                  <td className="p-4">
                    <div className="inline-flex items-center gap-1 font-mono text-xs">
                      <kbd className="px-2.5 py-1 rounded-md bg-slate-950 border-2 border-amber-500/40 text-amber-400 font-bold shadow-sm">
                        g
                      </kbd>
                      <span className="text-slate-500 font-sans">+</span>
                      <kbd className="px-2.5 py-1 rounded-md bg-slate-950 border-2 border-slate-700 text-white font-bold shadow-sm group-hover:border-amber-400 transition-colors">
                        {key}
                      </kbd>
                    </div>
                  </td>
                  <td className="p-4 text-xs text-slate-400 max-w-md">
                    {item.desc}
                  </td>
                  <td className="p-4 pr-6 text-right">
                    <Button
                      type="button"
                      variant="ghost"
                      size="sm"
                      onClick={() => navigate(item.path)}
                      className="text-xs text-amber-400 hover:text-amber-300 hover:bg-amber-400/10 h-8 gap-1"
                      aria-label={`Raggiungi pagina ${item.label}`}
                    >
                      Vai ora <ArrowRight size={14} />
                    </Button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      {/* Section 3: Azioni Globali & Funzionalità di Sistema */}
      <section aria-labelledby="global-actions-heading" className="space-y-4">
        <h2 id="global-actions-heading" className="font-display text-2xl font-bold text-white tracking-tight">
          Azioni di Sistema & Accessibilità
        </h2>
        <p className="text-sm text-slate-400">
          Comandi universali attivi in qualsiasi momento dell'applicazione.
        </p>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {GLOBAL_ACTIONS.map((action, i) => (
            <div
              key={i}
              className="p-5 rounded-2xl border-2 border-slate-800 bg-slate-900/60 flex items-start justify-between gap-4"
            >
              <div>
                <h3 className="font-bold text-slate-100 text-base">{action.label}</h3>
                <p className="text-xs text-slate-400 mt-1.5 leading-relaxed">{action.desc}</p>
              </div>
              <div className="shrink-0">
                <kbd className="px-3 py-1.5 rounded-lg bg-slate-950 border-2 border-sky-500/40 text-sky-300 font-mono font-bold text-xs shadow-md">
                  {action.key}
                </kbd>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* Section 4: Linee Guida per Screen Reader (NVDA, JAWS, VoiceOver) */}
      <section
        aria-labelledby="screen-reader-heading"
        className="surface rounded-2xl border-2 border-slate-800 bg-slate-900/70 p-6 sm:p-8 space-y-6"
      >
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-emerald-500/10 border border-emerald-500/30 flex items-center justify-center text-emerald-400 shrink-0">
            <Volume2 size={22} aria-hidden="true" />
          </div>
          <div>
            <h2 id="screen-reader-heading" className="font-display text-2xl font-bold text-white tracking-tight">
              Navigazione Avanzata con Screen Reader
            </h2>
            <p className="text-sm text-slate-400">
              Rinascita CRM è sviluppato secondo lo standard WCAG 2.1 AAA con supporto nativo per lettori di schermo.
            </p>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          <div className="p-4 rounded-xl border border-slate-800 bg-slate-950/70 space-y-2">
            <h3 className="text-xs uppercase tracking-wider font-bold text-emerald-400 flex items-center gap-2">
              <span className="w-2 h-2 rounded-full bg-emerald-400" />
              Tasto T (Tabelle Dati)
            </h3>
            <p className="text-xs text-slate-300 leading-relaxed">
              Nei lettori come <strong>NVDA</strong> o <strong>JAWS</strong>, premi <kbd className="px-1.5 py-0.5 bg-slate-800 rounded text-slate-100 font-mono">T</kbd> nella Dashboard per saltare direttamente alle tabelle con i valori numerici dei grafici.
            </p>
          </div>

          <div className="p-4 rounded-xl border border-slate-800 bg-slate-950/70 space-y-2">
            <h3 className="text-xs uppercase tracking-wider font-bold text-amber-400 flex items-center gap-2">
              <span className="w-2 h-2 rounded-full bg-amber-400" />
              Tasto H (Titoli di Sezione)
            </h3>
            <p className="text-xs text-slate-300 leading-relaxed">
              Premi <kbd className="px-1.5 py-0.5 bg-slate-800 rounded text-slate-100 font-mono">H</kbd> per saltare rapidamente da una sezione principale all'altra, oppure i numeri da <kbd className="px-1.5 py-0.5 bg-slate-800 rounded text-slate-100 font-mono">1</kbd> a <kbd className="px-1.5 py-0.5 bg-slate-800 rounded text-slate-100 font-mono">3</kbd> per il livello gerarchico.
            </p>
          </div>

          <div className="p-4 rounded-xl border border-slate-800 bg-slate-950/70 space-y-2">
            <h3 className="text-xs uppercase tracking-wider font-bold text-sky-400 flex items-center gap-2">
              <span className="w-2 h-2 rounded-full bg-sky-400" />
              Skip Link (Salta alla fine)
            </h3>
            <p className="text-xs text-slate-300 leading-relaxed">
              All'inizio di ogni pagina è presente il link invisibile <em>"Salta al contenuto principale"</em> che compare premendo il primo <kbd className="px-1.5 py-0.5 bg-slate-800 rounded text-slate-100 font-mono">Tab</kbd>, oppure premi <kbd className="px-1.5 py-0.5 bg-slate-800 rounded text-slate-100 font-mono">Alt+1</kbd>.
            </p>
          </div>
        </div>
      </section>

      {/* Section 5: Collaudatore Interattivo dei Tasti (Live Key Tester) */}
      <section
        aria-labelledby="tester-heading"
        className="surface rounded-2xl border-2 border-slate-800 bg-slate-900/60 p-6 sm:p-8 space-y-4"
      >
        <div className="flex items-center justify-between flex-wrap gap-3">
          <div>
            <h2 id="tester-heading" className="font-display text-2xl font-bold text-white tracking-tight flex items-center gap-2">
              <Laptop size={22} className="text-amber-400" aria-hidden="true" />
              Collaudatore Tastiera Interattivo in Tempo Reale
            </h2>
            <p className="text-sm text-slate-400 mt-1">
              Premi qualsiasi tasto adesso sulla tua tastiera per verificare il codice intercettato e l'azione associata.
            </p>
          </div>
        </div>

        <div className="p-6 rounded-xl border-2 border-dashed border-slate-700 bg-slate-950/80 text-center space-y-3">
          {lastKeyPressed ? (
            <div className="space-y-3 animate-in fade-in zoom-in-95 duration-150">
              <div className="inline-block px-5 py-3 rounded-2xl bg-amber-500/10 border-2 border-amber-500/40 text-amber-400 font-mono text-2xl font-extrabold shadow-inner">
                {lastKeyPressed.key}
              </div>
              <div className="text-xs text-slate-400 flex items-center justify-center gap-4 flex-wrap">
                <span>Codice: <strong className="text-slate-200 font-mono">{lastKeyPressed.code}</strong></span>
                <span>Rilevato alle: <strong className="text-slate-200">{lastKeyPressed.time}</strong></span>
                {lastKeyPressed.altKey && <span className="text-amber-400 font-bold">+ Alt</span>}
                {lastKeyPressed.ctrlKey && <span className="text-sky-400 font-bold">+ Ctrl</span>}
                {lastKeyPressed.shiftKey && <span className="text-emerald-400 font-bold">+ Shift</span>}
              </div>
              {KEYBOARD_SHORTCUTS_MAP[lastKeyPressed.key?.toLowerCase()] && (
                <p className="text-xs text-emerald-400 font-semibold">
                  ✓ Lettera valida per la navigazione: se preceduta da "g", porta a: <strong>{KEYBOARD_SHORTCUTS_MAP[lastKeyPressed.key?.toLowerCase()].label}</strong>
                </p>
              )}
            </div>
          ) : (
            <div className="text-slate-500 text-sm py-4">
              <p>In attesa della pressione di un tasto...</p>
              <p className="text-xs text-slate-600 mt-1">Prova a premere ad esempio "g", "d", "c", oppure "?"</p>
            </div>
          )}
        </div>
      </section>
    </div>
  );
}
