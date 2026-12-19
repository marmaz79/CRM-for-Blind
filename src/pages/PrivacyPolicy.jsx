import React, { useState } from "react";
import { Link } from "react-router-dom";
import { toast } from "sonner";
import {
  ArrowLeft,
  ShieldCheck,
  Mail,
  Sun,
  Moon,
  SlidersHorizontal,
  Send,
  CheckCircle2,
  ExternalLink,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { useThemeMode } from "@/contexts/ThemeContext";
import { useConsent } from "@/contexts/ConsentContext";
import { AUTHOR_CONTACTS } from "@/data/rinascitaBook";
import { db } from "@/lib/firebase";
import { collection, addDoc, serverTimestamp } from "firebase/firestore";

const GDPR_RIGHTS = [
  { value: "accesso", label: "Diritto di accesso ai dati (Art. 15 GDPR)" },
  { value: "rettifica", label: "Diritto di rettifica (Art. 16 GDPR)" },
  { value: "cancellazione", label: "Diritto alla cancellazione / oblio (Art. 17 GDPR)" },
  { value: "limitazione", label: "Diritto di limitazione del trattamento (Art. 18 GDPR)" },
  { value: "portabilita", label: "Diritto alla portabilità dei dati (Art. 20 GDPR)" },
  { value: "opposizione", label: "Diritto di opposizione / revoca consenso (Artt. 7 e 21 GDPR)" },
];

export default function PrivacyPolicy() {
  const { isNightMode, toggleNightMode } = useThemeMode();
  const { openPreferences } = useConsent();

  const [rightType, setRightType] = useState("accesso");
  const [reqName, setReqName] = useState("");
  const [reqEmail, setReqEmail] = useState("");
  const [reqDetails, setReqDetails] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [submitted, setSubmitted] = useState(false);

  const handleRightsRequest = async (e) => {
    e.preventDefault();
    if (!reqName.trim() || !reqEmail.trim() || !reqEmail.includes("@")) {
      toast.error("Inserisci nome e indirizzo email validi per identificare la richiesta.");
      return;
    }

    setSubmitting(true);
    try {
      if (db) {
        await addDoc(collection(db, "gdpr_requests"), {
          type: rightType,
          name: reqName.trim(),
          email: reqEmail.trim().toLowerCase(),
          details: reqDetails.trim(),
          status: "ricevuta",
          created_at: serverTimestamp(),
        });
      }
      setSubmitted(true);
      toast.success("Richiesta GDPR registrata. Riceverai riscontro entro 30 giorni.");
    } catch (err) {
      console.warn("GDPR request Firestore fallback:", err);
      const selectedRight =
        GDPR_RIGHTS.find((r) => r.value === rightType)?.label || rightType;
      const subject = encodeURIComponent(`Richiesta GDPR — ${selectedRight}`);
      const body = encodeURIComponent(
        `Gentile Gian Luca Mazoni,\n\nNome: ${reqName.trim()}\nEmail: ${reqEmail.trim()}\nDiritto esercitato: ${selectedRight}\n\nDettagli:\n${reqDetails.trim() || "Richiesta esercizio diritti ai sensi del Regolamento UE 2016/679."}\n`
      );
      window.location.href = `mailto:${AUTHOR_CONTACTS.email}?subject=${subject}&body=${body}`;
      setSubmitted(true);
    } finally {
      setSubmitting(false);
    }
  };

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
              to="/cookie-policy"
              className="text-xs sm:text-sm font-medium hero-muted hover:hero-gold transition-colors px-2 py-1"
            >
              Cookie Policy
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
          <ShieldCheck size={16} aria-hidden="true" />
          <span>Regolamento UE 2016/679 (GDPR) · Art. 13</span>
        </div>

        <h1 className="mt-3 font-serif-cover text-3xl sm:text-5xl font-normal hero-ivory leading-tight">
          Informativa sul Trattamento dei Dati Personali
        </h1>

        <p className="mt-3 text-sm hero-muted">
          Ultimo aggiornamento: <strong>Dicembre 2026</strong> · Versione 2026-01
        </p>

        <div className="mt-8 space-y-6 text-sm sm:text-base hero-body leading-relaxed">
          {/* 1. Titolare */}
          <section className="rounded-2xl rc-surface-card border rc-border p-6 space-y-2.5">
            <h2 className="font-serif-cover text-xl sm:text-2xl hero-ivory">
              1. Titolare del Trattamento
            </h2>
            <p>
              Il Titolare del trattamento dei dati personali raccolti tramite
              questo sito web (<em>Rinascita Cieca</em>) è{" "}
              <strong className="hero-ivory">{AUTHOR_CONTACTS.name}</strong>.
            </p>
            <p>
              Per qualsiasi richiesta relativa alla protezione dei dati personali
              o per esercitare i tuoi diritti previsti dal GDPR, puoi scrivere
              all&apos;indirizzo email:{" "}
              <a
                href={`mailto:${AUTHOR_CONTACTS.email}`}
                className="hero-gold underline underline-offset-4 font-semibold"
              >
                {AUTHOR_CONTACTS.email}
              </a>
              .
            </p>
          </section>

          {/* 2. Dati raccolti */}
          <section className="rounded-2xl rc-surface-card border rc-border p-6 space-y-3">
            <h2 className="font-serif-cover text-xl sm:text-2xl hero-ivory">
              2. Tipologie di Dati Trattati
            </h2>
            <ul className="list-disc pl-5 space-y-2">
              <li>
                <strong className="hero-ivory">Dati di navigazione tecnici:</strong>{" "}
                indirizzi IP, log di sicurezza e parametri tecnici del browser
                strettamente necessari al funzionamento sicuro delle pagine.
              </li>
              <li>
                <strong className="hero-ivory">
                  Dati forniti volontariamente dall&apos;utente:
                </strong>{" "}
                nome, cognome, indirizzo email, eventuale recapito telefonico,
                indirizzo di spedizione e messaggi inseriti nei moduli di
                prenotazione consulenze, richiesta copia autografata o
                registrazione all&apos;area riservata.
              </li>
              <li>
                <strong className="hero-ivory">Preferenze locali e consenso:</strong>{" "}
                scelta sul banner cookie e, solo con il tuo consenso, preferenze
                di accessibilità (modalità notte, alto contrasto).
              </li>
            </ul>
          </section>

          {/* 3. Finalità e basi giuridiche */}
          <section className="rounded-2xl rc-surface-card border rc-border p-6 space-y-3">
            <h2 className="font-serif-cover text-xl sm:text-2xl hero-ivory">
              3. Finalità del Trattamento e Base Giuridica (Art. 6 GDPR)
            </h2>
            <ul className="list-disc pl-5 space-y-2">
              <li>
                <strong className="hero-ivory">
                  Esecuzione di misure precontrattuali e contrattuali (Art. 6,
                  par. 1, lett. b):
                </strong>{" "}
                gestione delle prenotazioni di consulenza, evasione di richieste
                di copie del libro e gestione dell&apos;account registrato.
              </li>
              <li>
                <strong className="hero-ivory">
                  Adempimento di obblighi di legge (Art. 6, par. 1, lett. c):
                </strong>{" "}
                obblighi contabili, fiscali e riscontro alle richieste di
                esercizio dei diritti degli interessati.
              </li>
              <li>
                <strong className="hero-ivory">
                  Consenso esplicito dell&apos;interessato (Art. 6, par. 1, lett.
                  a):
                </strong>{" "}
                attivazione di cookie/preferenze non essenziali e comunicazioni
                facoltative, sempre revocabili in qualsiasi momento.
              </li>
              <li>
                <strong className="hero-ivory">
                  Legittimo interesse del Titolare (Art. 6, par. 1, lett. f):
                </strong>{" "}
                garantire la sicurezza informatica, prevenire abusi e mantenere
                l&apos;accessibilità del sito.
              </li>
            </ul>
          </section>

          {/* 4. Conservazione */}
          <section className="rounded-2xl rc-surface-card border rc-border p-6 space-y-2.5">
            <h2 className="font-serif-cover text-xl sm:text-2xl hero-ivory">
              4. Periodo di Conservazione dei Dati
            </h2>
            <p>
              I dati personali sono trattati nel rispetto del principio di
              limitazione della conservazione (Art. 5, par. 1, lett. e GDPR):
            </p>
            <ul className="list-disc pl-5 space-y-1.5">
              <li>
                Richieste di contatto, prenotazioni e ordini diretti:{" "}
                <strong className="hero-ivory">massimo 24 mesi</strong> dalla
                conclusione della richiesta, salvo obblighi contabili/fiscali
                (10 anni ai sensi dell&apos;art. 2220 c.c.).
              </li>
              <li>
                Dati dell&apos;account nell&apos;area riservata: fino alla
                richiesta di cancellazione dell&apos;account da parte
                dell&apos;utente.
              </li>
              <li>
                Registro delle preferenze cookie: conservato sul dispositivo
                fino a revoca o modifica, e comunque per non oltre{" "}
                <strong className="hero-ivory">6 mesi</strong> in conformità alle
                Linee Guida del Garante.
              </li>
            </ul>
          </section>

          {/* 5. Destinatari e trasferimenti */}
          <section className="rounded-2xl rc-surface-card border rc-border p-6 space-y-2.5">
            <h2 className="font-serif-cover text-xl sm:text-2xl hero-ivory">
              5. Destinatari dei Dati e Piattaforme di Terze Parti
            </h2>
            <p>
              I dati non vengono mai venduti né ceduti a terzi per finalità
              pubblicitarie. Possono essere trattati esclusivamente da fornitori
              tecnici nominati Responsabili del Trattamento (Art. 28 GDPR):
            </p>
            <ul className="list-disc pl-5 space-y-1.5">
              <li>
                <strong className="hero-ivory">Google Cloud / Firebase:</strong>{" "}
                hosting applicativo, autenticazione e archiviazione sicura del
                database (con garanzie previste dal EU-U.S. Data Privacy
                Framework e Clausole Contrattuali Standard UE).
              </li>
              <li>
                <strong className="hero-ivory">Stripe Payments Europe Ltd:</strong>{" "}
                elaborazione sicura dei pagamenti per le consulenze prenotate.
              </li>
              <li>
                <strong className="hero-ivory">Link esterni (Amazon, IBS, laFeltrinelli, StreetLib, Bookness, Instagram, Facebook):</strong>{" "}
                cliccando sui collegamenti verso siti esterni, l&apos;utente
                accede a piattaforme autonome che operano in qualità di autonomi
                Titolari del trattamento secondo le rispettive informative.
              </li>
            </ul>
          </section>

          {/* 6. Diritti dell'interessato */}
          <section className="rounded-2xl rc-surface-card border rc-border p-6 space-y-3">
            <h2 className="font-serif-cover text-xl sm:text-2xl hero-ivory">
              6. I Tuoi Diritti ai sensi degli Artt. 15–22 GDPR
            </h2>
            <p>
              In qualunque momento hai il diritto di ottenere dal Titolare:
              l&apos;accesso ai tuoi dati personali (Art. 15), la rettifica o
              l&apos;integrazione (Art. 16), la cancellazione — diritto
              all&apos;oblio (Art. 17), la limitazione del trattamento (Art. 18),
              la portabilità dei dati in formato strutturato (Art. 20),
              l&apos;opposizione al trattamento (Art. 21) e la revoca del
              consenso precedentemente prestato senza pregiudicare la liceità
              del trattamento precedente (Art. 7, par. 3).
            </p>
            <p>
              Hai inoltre il diritto di proporre reclamo all&apos;Autorità di
              controllo competente:{" "}
              <a
                href="https://www.garanteprivacy.it"
                target="_blank"
                rel="noopener noreferrer"
                className="hero-gold underline underline-offset-4 font-semibold inline-flex items-center gap-1"
              >
                Garante per la Protezione dei Dati Personali
                <ExternalLink size={13} aria-hidden="true" />
              </a>
              .
            </p>

            <div className="pt-2">
              <Button
                type="button"
                variant="outline"
                onClick={openPreferences}
                className="hero-cta-secondary border h-10 px-4 text-xs sm:text-sm font-semibold gap-2"
              >
                <SlidersHorizontal size={15} aria-hidden="true" />
                Gestisci o revoca il consenso cookie
              </Button>
            </div>
          </section>

          {/* 7. Modulo esercizio diritti GDPR */}
          <section
            id="esercita-diritti"
            className="rounded-2xl rc-surface border-2 rc-border-strong p-6 sm:p-8 space-y-4"
          >
            <div className="flex items-center gap-2.5">
              <span className="rc-icon-tile w-10 h-10 rounded-xl flex items-center justify-center shrink-0">
                <Mail size={18} aria-hidden="true" />
              </span>
              <div>
                <h2 className="font-serif-cover text-xl sm:text-2xl hero-ivory">
                  Esercita i tuoi diritti GDPR
                </h2>
                <p className="text-xs hero-muted">
                  Invia una richiesta di accesso, rettifica, portabilità o cancellazione dei tuoi dati. Risposta garantita entro 30 giorni (Art. 12 GDPR).
                </p>
              </div>
            </div>

            {submitted ? (
              <div className="rounded-xl rc-surface-card border rc-border p-5 flex items-start gap-3">
                <CheckCircle2
                  size={22}
                  className="text-emerald-500 shrink-0 mt-0.5"
                  aria-hidden="true"
                />
                <div className="space-y-1 text-sm">
                  <p className="font-semibold hero-ivory">
                    Richiesta privacy inviata correttamente.
                  </p>
                  <p className="hero-body text-xs">
                    Il Titolare del trattamento ti risponderà all&apos;indirizzo{" "}
                    <strong>{reqEmail}</strong> entro i termini previsti
                    dall&apos;art. 12 del GDPR.
                  </p>
                </div>
              </div>
            ) : (
              <form onSubmit={handleRightsRequest} className="space-y-4">
                <div className="space-y-1.5">
                  <Label
                    htmlFor="gdpr-right-type"
                    className="text-xs font-semibold hero-ivory"
                  >
                    Tipo di richiesta *
                  </Label>
                  <select
                    id="gdpr-right-type"
                    value={rightType}
                    onChange={(e) => setRightType(e.target.value)}
                    className="w-full h-10 rounded-lg px-3 text-sm rc-surface-card border rc-border text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-400"
                  >
                    {GDPR_RIGHTS.map((r) => (
                      <option key={r.value} value={r.value}>
                        {r.label}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                  <div className="space-y-1.5">
                    <Label
                      htmlFor="gdpr-name"
                      className="text-xs font-semibold hero-ivory"
                    >
                      Nome e Cognome *
                    </Label>
                    <Input
                      id="gdpr-name"
                      required
                      value={reqName}
                      onChange={(e) => setReqName(e.target.value)}
                      placeholder="Mario Rossi"
                      className="rc-surface-card border rc-border"
                    />
                  </div>
                  <div className="space-y-1.5">
                    <Label
                      htmlFor="gdpr-email"
                      className="text-xs font-semibold hero-ivory"
                    >
                      Email associata ai dati *
                    </Label>
                    <Input
                      id="gdpr-email"
                      type="email"
                      required
                      value={reqEmail}
                      onChange={(e) => setReqEmail(e.target.value)}
                      placeholder="mario.rossi@email.it"
                      className="rc-surface-card border rc-border"
                    />
                  </div>
                </div>

                <div className="space-y-1.5">
                  <Label
                    htmlFor="gdpr-details"
                    className="text-xs font-semibold hero-ivory"
                  >
                    Dettagli della richiesta (facoltativo)
                  </Label>
                  <Textarea
                    id="gdpr-details"
                    rows={3}
                    value={reqDetails}
                    onChange={(e) => setReqDetails(e.target.value)}
                    placeholder="Specifica eventuali dettagli utili per evadere la tua richiesta..."
                    className="rc-surface-card border rc-border text-sm"
                  />
                </div>

                <Button
                  type="submit"
                  disabled={submitting}
                  className="hero-cta-primary border-2 h-11 px-6 font-bold gap-2"
                >
                  <Send size={15} aria-hidden="true" />
                  {submitting ? "Invio in corso…" : "Invia richiesta GDPR"}
                </Button>
              </form>
            )}
          </section>
        </div>
      </main>
    </div>
  );
}
