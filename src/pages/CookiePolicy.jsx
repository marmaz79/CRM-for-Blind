import React from "react";
import { Link } from "react-router-dom";
import {
  ArrowLeft,
  Cookie,
  Sun,
  Moon,
  SlidersHorizontal,
  ShieldCheck,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { useThemeMode } from "@/contexts/ThemeContext";
import { useConsent } from "@/contexts/ConsentContext";

const STORAGE_ITEMS = [
  {
    name: "rinascita_gdpr_consent_v1",
    category: "Tecnico / Necessario",
    purpose:
      "Memorizza le scelte effettuate dall'utente sul banner cookie (consenso o rifiuto) e la relativa data, evitando di riproporre il banner a ogni visita.",
    duration: "6 mesi",
  },
  {
    name: "firebase:authUser / session",
    category: "Tecnico / Necessario",
    purpose:
      "Mantiene attiva in sicurezza la sessione di autenticazione solo per gli utenti che accedono all'area riservata.",
    duration: "Sessione / fino al logout",
  },
  {
    name: "rinascita_night_mode",
    category: "Preferenze / Accessibilità",
    purpose:
      "Ricorda la scelta tra modalità giorno e modalità notte impostata dall'utente per facilitare la lettura.",
    duration: "Persistente (revocabile)",
  },
  {
    name: "nexus_hc",
    category: "Preferenze / Accessibilità",
    purpose:
      "Salva l'attivazione della modalità ad alto contrasto WCAG AAA nell'area riservata.",
    duration: "Persistente (revocabile)",
  },
];

export default function CookiePolicy() {
  const { isNightMode, toggleNightMode } = useThemeMode();
  const { consent, openPreferences } = useConsent();

  return (
    <div className="rinascita-page min-h-screen grain overflow-x-hidden pb-16">
      <header className="rc-header sticky top-0 z-30 backdrop-blur border-b">
        <div className="max-w-4xl mx-auto px-4 md:px-8 py-3.5 flex items-center justify-between gap-4">
          <Link
            to="/"
            className="inline-flex items-center gap-2 text-sm font-medium hero-muted hover:hero-gold transition-colors"
          >
            <ArrowLeft size={18} aria-hidden="true" />
            <span>Torna al sito</span>
          </Link>

          <div className="flex items-center gap-2">
            <Link
              to="/privacy"
              className="text-xs sm:text-sm font-medium hero-muted hover:hero-gold transition-colors px-2 py-1"
            >
              Privacy Policy
            </Link>
            <Button
              type="button"
              variant="ghost"
              size="sm"
              onClick={toggleNightMode}
              aria-pressed={isNightMode}
              aria-label={
                isNightMode
                  ? "Disattiva modalità notte"
                  : "Attiva modalità notte"
              }
              className="border-0 shadow-none bg-transparent hover:bg-[#e5cc9b]/20 dark:hover:bg-slate-800/60 text-foreground h-9 px-2.5 rounded-lg"
            >
              {isNightMode ? (
                <Sun size={17} aria-hidden="true" />
              ) : (
                <Moon size={17} aria-hidden="true" />
              )}
            </Button>
          </div>
        </div>
      </header>

      <main id="main" className="max-w-4xl mx-auto px-4 md:px-8 pt-10 sm:pt-12">
        <div className="flex items-center gap-2.5 text-xs font-mono uppercase tracking-[0.28em] hero-gold font-semibold">
          <Cookie size={16} aria-hidden="true" />
          <span>Linee Guida Garante Privacy · GDPR</span>
        </div>

        <h1 className="mt-3 font-serif-cover text-3xl sm:text-5xl font-normal hero-ivory leading-tight">
          Informativa Estesa sui Cookie
        </h1>

        <p className="mt-3 text-sm hero-muted">
          Ultimo aggiornamento: <strong>Dicembre 2026</strong> · Versione 2026-01
        </p>

        {/* Quick consent status & control card */}
        <div className="mt-6 rounded-2xl rc-surface border-2 rc-border-strong p-5 sm:p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="space-y-1">
            <p className="font-display font-bold text-base hero-ivory flex items-center gap-2">
              <ShieldCheck size={18} className="hero-gold" aria-hidden="true" />
              Stato attuale del tuo consenso
            </p>
            <p className="text-xs sm:text-sm hero-body">
              Cookie tecnici: <strong>Attivi</strong> · Preferenze:{" "}
              <strong>{consent.preferences ? "Attivi" : "Disattivi"}</strong> ·
              Risorse terze parti:{" "}
              <strong>{consent.externalMedia ? "Attivi" : "Disattivi"}</strong>{" "}
              · Statistiche anonime:{" "}
              <strong>{consent.analytics ? "Attivi" : "Disattivi"}</strong>
            </p>
          </div>
          <Button
            type="button"
            variant="outline"
            onClick={openPreferences}
            data-testid="cookie-policy-open-prefs"
            className="hero-cta-primary border-2 h-11 px-5 font-bold text-sm gap-2 shrink-0"
          >
            <SlidersHorizontal size={16} aria-hidden="true" />
            Modifica preferenze
          </Button>
        </div>

        <div className="mt-8 space-y-6 text-sm sm:text-base hero-body leading-relaxed">
          <section className="rounded-2xl rc-surface-card border rc-border p-6 space-y-2.5">
            <h2 className="font-serif-cover text-xl sm:text-2xl hero-ivory">
              1. Cosa sono i cookie e l&apos;archiviazione locale
            </h2>
            <p>
              I cookie e gli strumenti analoghi di archiviazione locale
              (<em>localStorage</em> e <em>sessionStorage</em>) sono piccoli file
              di testo salvati sul dispositivo dell&apos;utente durante la
              navigazione. Consentono al sito di funzionare correttamente e, solo
              con consenso esplicito, di ricordare preferenze di lettura o
              raccogliere metriche aggregate anonime.
            </p>
          </section>

          <section className="rounded-2xl rc-surface-card border rc-border p-6 space-y-4">
            <h2 className="font-serif-cover text-xl sm:text-2xl hero-ivory">
              2. Elenco degli strumenti utilizzati da questo sito
            </h2>
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse text-xs sm:text-sm">
                <thead>
                  <tr className="border-b rc-border">
                    <th className="py-2.5 pr-4 font-display font-bold hero-ivory">
                      Nome
                    </th>
                    <th className="py-2.5 pr-4 font-display font-bold hero-ivory">
                      Categoria
                    </th>
                    <th className="py-2.5 pr-4 font-display font-bold hero-ivory">
                      Finalità
                    </th>
                    <th className="py-2.5 font-display font-bold hero-ivory">
                      Durata
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y rc-border">
                  {STORAGE_ITEMS.map((item) => (
                    <tr key={item.name}>
                      <td className="py-3 pr-4 font-mono text-xs hero-gold whitespace-nowrap">
                        {item.name}
                      </td>
                      <td className="py-3 pr-4 font-semibold hero-ivory whitespace-nowrap">
                        {item.category}
                      </td>
                      <td className="py-3 pr-4 hero-body">{item.purpose}</td>
                      <td className="py-3 hero-muted whitespace-nowrap">
                        {item.duration}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <p className="text-xs hero-muted">
              Questo sito <strong>non utilizza cookie di profilazione pubblicitaria</strong> né
              pixel di tracciamento marketing di terze parti.
            </p>
          </section>

          <section className="rounded-2xl rc-surface-card border rc-border p-6 space-y-2.5">
            <h2 className="font-serif-cover text-xl sm:text-2xl hero-ivory">
              3. Come gestire o disabilitare i cookie dal browser
            </h2>
            <p>
              Oltre al pannello di gestione del consenso disponibile su questo
              sito, puoi in ogni momento cancellare o bloccare i cookie tramite
              le impostazioni del tuo browser (Google Chrome, Mozilla Firefox,
              Apple Safari, Microsoft Edge). La disattivazione dei cookie tecnici
              potrebbe compromettere l&apos;accesso all&apos;area riservata.
            </p>
            <p>
              Per maggiori dettagli sul trattamento dei dati personali e sui tuoi
              diritti, consulta la{" "}
              <Link
                to="/privacy"
                className="hero-gold underline underline-offset-4 font-semibold"
              >
                Privacy Policy completa
              </Link>
              .
            </p>
          </section>
        </div>
      </main>
    </div>
  );
}
