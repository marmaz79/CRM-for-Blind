import React, { useState, useEffect } from "react";
import { Link } from "react-router-dom";
import { ShieldCheck, SlidersHorizontal, X, Check, Lock } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useConsent } from "@/contexts/ConsentContext";

const CONSENT_CATEGORIES = [
  {
    key: "necessary",
    title: "Cookie tecnici e strettamente necessari",
    description:
      "Indispensabili per il corretto funzionamento del sito, la sicurezza della navigazione, l'autenticazione nell'area riservata e la memorizzazione delle tue scelte sul consenso. Non richiedono il consenso ai sensi dell'art. 122 del Codice Privacy.",
    required: true,
  },
  {
    key: "preferences",
    title: "Preferenze di interfaccia e accessibilità",
    description:
      "Consentono di ricordare le impostazioni scelte per migliorare l'esperienza di lettura, come la modalità notte e l'alto contrasto (WCAG AAA).",
    required: false,
  },
  {
    key: "externalMedia",
    title: "Risorse e collegamenti di terze parti",
    description:
      "Gestisce l'interazione con font tipografici esterni e piattaforme collegate (Amazon, Bookness, Stripe) che applicano le proprie informative sulla privacy.",
    required: false,
  },
  {
    key: "analytics",
    title: "Statistiche aggregate anonime",
    description:
      "Aiutano a comprendere in forma aggregata e anonimizzata quali sezioni del libro sono più visitate, senza profilazione individuale né tracciamento pubblicitario.",
    required: false,
  },
];

export default function CookieConsent() {
  const {
    consent,
    hasDecided,
    isPreferencesOpen,
    openPreferences,
    closePreferences,
    acceptAll,
    rejectNonEssential,
    savePreferences,
  } = useConsent();

  const [draft, setDraft] = useState({
    preferences: consent.preferences,
    externalMedia: consent.externalMedia,
    analytics: consent.analytics,
  });

  useEffect(() => {
    if (isPreferencesOpen) {
      setDraft({
        preferences: consent.preferences,
        externalMedia: consent.externalMedia,
        analytics: consent.analytics,
      });
    }
  }, [isPreferencesOpen, consent]);

  const toggleCategory = (key) => {
    setDraft((prev) => ({ ...prev, [key]: !prev[key] }));
  };

  const formattedDate = consent.decidedAt
    ? new Date(consent.decidedAt).toLocaleString("it-IT", {
        day: "2-digit",
        month: "2-digit",
        year: "numeric",
        hour: "2-digit",
        minute: "2-digit",
      })
    : null;

  return (
    <>
      {/* First-visit GDPR Cookie Banner (Garante Privacy compliant) */}
      {!hasDecided && !isPreferencesOpen && (
        <div
          role="region"
          aria-label="Informativa sui cookie e gestione del consenso GDPR"
          data-testid="gdpr-cookie-banner"
          className="fixed bottom-0 inset-x-0 z-50 p-3 sm:p-5 pointer-events-none"
        >
          <div className="pointer-events-auto max-w-4xl mx-auto rounded-2xl rc-surface border-2 rc-border-strong shadow-2xl p-5 sm:p-6 relative">
            {/* Mandatory X button (Garante Privacy 10 giugno 2021): closes banner keeping only technical cookies */}
            <button
              type="button"
              onClick={rejectNonEssential}
              data-testid="gdpr-banner-close"
              aria-label="Chiudi e continua solo con i cookie tecnici necessari"
              title="Chiudi e continua solo con i cookie tecnici necessari"
              className="absolute top-3.5 right-3.5 p-2 rounded-lg text-foreground hover:bg-[#e5cc9b]/25 dark:hover:bg-slate-800 transition-colors focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-amber-400"
            >
              <X size={18} aria-hidden="true" />
            </button>

            <div className="flex items-start gap-3.5 pr-8">
              <span className="rc-icon-tile w-10 h-10 rounded-xl flex items-center justify-center shrink-0 mt-0.5">
                <ShieldCheck size={20} aria-hidden="true" />
              </span>
              <div className="space-y-2 text-left">
                <h2 className="font-display font-bold text-base sm:text-lg hero-ivory leading-snug">
                  La tua privacy è importante (Informativa GDPR)
                </h2>
                <p className="text-xs sm:text-sm hero-body leading-relaxed">
                  Questo sito utilizza cookie tecnici strettamente necessari al
                  funzionamento e, solo previo tuo consenso esplicito, strumenti
                  opzionali per preferenze di accessibilità e statistiche
                  anonime. Puoi accettare tutto, rifiutare i cookie non
                  necessari (anche chiudendo con la <strong>×</strong>) o
                  scegliere in modo granulare. Consulta la{" "}
                  <Link
                    to="/privacy"
                    className="hero-gold underline underline-offset-4 font-semibold"
                  >
                    Privacy Policy
                  </Link>{" "}
                  e la{" "}
                  <Link
                    to="/cookie-policy"
                    className="hero-gold underline underline-offset-4 font-semibold"
                  >
                    Cookie Policy
                  </Link>
                  .
                </p>
              </div>
            </div>

            <div className="mt-4 pt-4 border-t rc-border flex flex-col sm:flex-row items-stretch sm:items-center justify-end gap-2.5">
              <Button
                type="button"
                variant="outline"
                onClick={openPreferences}
                data-testid="gdpr-banner-customize"
                className="hero-cta-secondary border h-10 px-4 text-xs sm:text-sm font-semibold gap-2"
              >
                <SlidersHorizontal size={15} aria-hidden="true" />
                Personalizza
              </Button>

              <Button
                type="button"
                variant="outline"
                onClick={rejectNonEssential}
                data-testid="gdpr-banner-reject"
                className="hero-cta-secondary border-2 h-10 px-5 text-xs sm:text-sm font-bold"
              >
                Rifiuta non necessari
              </Button>

              <Button
                type="button"
                variant="outline"
                onClick={acceptAll}
                data-testid="gdpr-banner-accept"
                className="hero-cta-primary border-2 h-10 px-5 text-xs sm:text-sm font-bold gap-1.5"
              >
                <Check size={15} aria-hidden="true" />
                Accetta tutti
              </Button>
            </div>
          </div>
        </div>
      )}

      {/* Granular Preferences Modal */}
      {isPreferencesOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/65 backdrop-blur-xs"
          onClick={closePreferences}
        >
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="gdpr-modal-title"
            data-testid="gdpr-preferences-modal"
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-2xl max-h-[90vh] overflow-y-auto rounded-2xl rc-surface border-2 rc-border-strong shadow-2xl p-6 sm:p-7 text-left"
          >
            <div className="flex items-start justify-between gap-4 pb-4 border-b rc-border">
              <div className="flex items-center gap-3">
                <span className="rc-icon-tile w-10 h-10 rounded-xl flex items-center justify-center shrink-0">
                  <ShieldCheck size={20} aria-hidden="true" />
                </span>
                <div>
                  <h2
                    id="gdpr-modal-title"
                    className="font-serif-cover text-xl sm:text-2xl font-normal hero-ivory"
                  >
                    Preferenze privacy e cookie
                  </h2>
                  <p className="text-xs hero-muted mt-0.5">
                    Regolamento UE 2016/679 (GDPR) · Gestione granulare del consenso
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={closePreferences}
                aria-label="Chiudi finestra preferenze cookie"
                className="p-2 rounded-lg text-foreground hover:bg-[#e5cc9b]/25 dark:hover:bg-slate-800 transition-colors focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-amber-400"
              >
                <X size={18} aria-hidden="true" />
              </button>
            </div>

            <p className="mt-4 text-xs sm:text-sm hero-body leading-relaxed">
              Scegli liberamente quali categorie di cookie e archiviazione locale
              autorizzare. Puoi modificare o revocare il tuo consenso in qualsiasi
              momento dal link <strong>Gestisci cookie</strong> presente nel piè di
              pagina. Leggi l&apos;informativa completa nella{" "}
              <Link
                to="/privacy"
                onClick={closePreferences}
                className="hero-gold underline underline-offset-4 font-semibold"
              >
                Privacy Policy
              </Link>{" "}
              e nella{" "}
              <Link
                to="/cookie-policy"
                onClick={closePreferences}
                className="hero-gold underline underline-offset-4 font-semibold"
              >
                Cookie Policy
              </Link>
              .
            </p>

            {formattedDate && (
              <p className="mt-2.5 text-[11px] font-mono hero-muted">
                Ultimo consenso registrato: {formattedDate} (versione{" "}
                {consent.version})
              </p>
            )}

            <div className="mt-5 space-y-3">
              {CONSENT_CATEGORIES.map((cat) => {
                const isEnabled = cat.required ? true : Boolean(draft[cat.key]);
                return (
                  <div
                    key={cat.key}
                    className="rounded-xl rc-surface-card border rc-border p-4 flex items-start justify-between gap-4"
                  >
                    <div className="space-y-1">
                      <div className="flex items-center gap-2 flex-wrap">
                        <span className="font-display font-bold text-sm hero-ivory">
                          {cat.title}
                        </span>
                        {cat.required && (
                          <span className="inline-flex items-center gap-1 text-[10px] font-mono uppercase tracking-wider px-2 py-0.5 rounded rc-icon-tile">
                            <Lock size={10} aria-hidden="true" />
                            Sempre attivi
                          </span>
                        )}
                      </div>
                      <p className="text-xs hero-body leading-relaxed">
                        {cat.description}
                      </p>
                    </div>

                    <div className="shrink-0 pt-0.5">
                      {cat.required ? (
                        <span
                          aria-label="Sempre attivo"
                          className="inline-flex items-center justify-center w-11 h-6 rounded-full bg-amber-500/80 text-slate-950 text-[10px] font-bold"
                        >
                          ON
                        </span>
                      ) : (
                        <button
                          type="button"
                          role="switch"
                          aria-checked={isEnabled}
                          aria-label={`Attiva o disattiva ${cat.title}`}
                          data-testid={`gdpr-toggle-${cat.key}`}
                          onClick={() => toggleCategory(cat.key)}
                          className={`relative inline-flex h-6 w-11 items-center rounded-full border transition-colors focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-amber-400 ${
                            isEnabled
                              ? "bg-amber-500 border-amber-500"
                              : "bg-slate-300 dark:bg-slate-700 border-slate-400 dark:border-slate-600"
                          }`}
                        >
                          <span
                            className={`inline-block h-4 w-4 transform rounded-full bg-white shadow transition-transform ${
                              isEnabled ? "translate-x-6" : "translate-x-1"
                            }`}
                          />
                        </button>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>

            <div className="mt-6 pt-4 border-t rc-border flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-2.5">
              <Button
                type="button"
                variant="outline"
                onClick={rejectNonEssential}
                data-testid="gdpr-modal-reject"
                className="hero-cta-secondary border h-10 px-4 text-xs sm:text-sm font-semibold"
              >
                Solo necessari
              </Button>

              <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2.5">
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => savePreferences(draft)}
                  data-testid="gdpr-modal-save"
                  className="hero-cta-secondary border-2 h-10 px-5 text-xs sm:text-sm font-bold"
                >
                  Salva preferenze
                </Button>
                <Button
                  type="button"
                  variant="outline"
                  onClick={acceptAll}
                  data-testid="gdpr-modal-accept"
                  className="hero-cta-primary border-2 h-10 px-5 text-xs sm:text-sm font-bold"
                >
                  Accetta tutti
                </Button>
              </div>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
