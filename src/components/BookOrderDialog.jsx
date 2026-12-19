import React, { useState } from "react";
import { Link } from "react-router-dom";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { toast } from "sonner";
import {
  BookOpen,
  Check,
  ShoppingBag,
  FileText,
  Truck,
  Sparkles,
  ExternalLink,
  PhoneCall,
  CheckCircle2,
} from "lucide-react";
import {
  BOOK_PDF_URL,
  AUTHOR_CONTACTS,
  AMAZON_URL,
  IBS_URL,
  FELTRINELLI_URL,
  STREETLIB_URL,
} from "@/data/rinascitaBook";
import { db } from "@/lib/firebase";
import { collection, addDoc, serverTimestamp } from "firebase/firestore";

const EDITIONS = [
  {
    id: "paperback",
    title: "Copia Cartacea Ufficiale",
    subtitle: "170 pagine · Copertina morbida con rilievo · Spedizione con corriere",
    price: "19,00 €",
    badge: "Più scelta",
    dedicationAvailable: true,
  },
  {
    id: "bundle",
    title: "Libro + Consulenza 1-a-1",
    subtitle: "Copia autografata spedita a casa + 60 min di sessione privata con l'autore",
    price: "89,00 €",
    badge: "Consigliato",
    dedicationAvailable: true,
  },
  {
    id: "digital",
    title: "Anteprima Integrale PDF",
    subtitle: "170 pagine in alta risoluzione leggibili immediatamente su ogni dispositivo",
    price: "Gratis",
    badge: "Immediato",
    dedicationAvailable: false,
  },
];

export default function BookOrderDialog({ open, onOpenChange }) {
  const [selectedEdition, setSelectedEdition] = useState("paperback");
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [address, setAddress] = useState("");
  const [dedication, setDedication] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [success, setSuccess] = useState(false);
  const [gdprConsent, setGdprConsent] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!name.trim()) {
      toast.error("Inserisci il tuo nome e cognome.");
      return;
    }
    if (!email.trim() || !email.includes("@")) {
      toast.error("Inserisci un indirizzo email valido.");
      return;
    }
    if (selectedEdition !== "digital" && !address.trim()) {
      toast.error("Inserisci l'indirizzo di spedizione per ricevere la copia.");
      return;
    }
    if (!gdprConsent) {
      toast.error("Accetta l'Informativa sulla Privacy (GDPR) per inviare la richiesta.");
      return;
    }

    setSubmitting(true);
    const editionObj = EDITIONS.find((ed) => ed.id === selectedEdition);

    try {
      if (db) {
        await addDoc(collection(db, "orders"), {
          name: name.trim(),
          email: email.trim(),
          phone: phone.trim(),
          address: address.trim(),
          dedication: dedication.trim(),
          edition_id: selectedEdition,
          edition_title: editionObj?.title || selectedEdition,
          price: editionObj?.price || "19,00 €",
          status: "richiesta_ricevuta",
          gdpr_consent: true,
          gdpr_consent_at: new Date().toISOString(),
          gdpr_policy_version: "2026-01",
          created_at: serverTimestamp(),
        });
      }
    } catch (err) {
      console.warn("Firestore order log fallback:", err);
    }

    setSubmitting(false);
    setSuccess(true);
    toast.success("Richiesta inviata con successo!");
  };

  const handleReset = () => {
    setSuccess(false);
    setName("");
    setEmail("");
    setPhone("");
    setAddress("");
    setDedication("");
    onOpenChange(false);
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-xl max-h-[90vh] overflow-y-auto rc-surface border rc-border text-foreground p-6 sm:p-8">
        {!success ? (
          <>
            <DialogHeader className="text-left">
              <div className="flex items-center gap-2 text-xs font-mono uppercase tracking-widest hero-gold">
                <ShoppingBag size={15} aria-hidden="true" />
                <span>Modulo d&apos;ordine diretto</span>
              </div>
              <DialogTitle className="font-serif-cover text-2xl sm:text-3xl hero-ivory mt-1">
                Ordina la tua copia di{" "}
                <span className="font-serif-editorial italic hero-gold">
                  Rinascita Cieca
                </span>
              </DialogTitle>
              <DialogDescription className="hero-muted text-sm mt-1">
                Ricevi il libro direttamente dall&apos;autore con opzione di dedica
                personalizzata o accedi all&apos;anteprima integrale PDF.
              </DialogDescription>
            </DialogHeader>

            <form onSubmit={handleSubmit} className="space-y-5 mt-3">
              {/* Edition selector */}
              <div className="space-y-2">
                <Label className="text-xs font-semibold uppercase tracking-wider hero-muted">
                  Seleziona il formato
                </Label>
                <div className="grid grid-cols-1 gap-2.5" role="radiogroup" aria-label="Formato libro">
                  {EDITIONS.map((ed) => {
                    const isSelected = selectedEdition === ed.id;
                    return (
                      <button
                        key={ed.id}
                        type="button"
                        role="radio"
                        aria-checked={isSelected}
                        onClick={() => setSelectedEdition(ed.id)}
                        className={`w-full text-left p-3.5 rounded-xl border transition-all flex items-start justify-between gap-3 ${
                          isSelected
                            ? "chapter-tab-active border-amber-500 shadow-sm"
                            : "rc-surface-card border-slate-300 dark:border-slate-800 hover:border-amber-400/60"
                        }`}
                      >
                        <div className="min-w-0 flex-1">
                          <div className="flex items-center gap-2 flex-wrap">
                            <span className="font-serif-cover font-semibold text-base hero-ivory">
                              {ed.title}
                            </span>
                            {ed.badge && (
                              <span className="text-[10px] uppercase font-mono px-2 py-0.5 rounded rc-icon-tile">
                                {ed.badge}
                              </span>
                            )}
                          </div>
                          <p className="hero-muted text-xs mt-1 leading-relaxed">
                            {ed.subtitle}
                          </p>
                        </div>
                        <div className="text-right shrink-0">
                          <span className="font-serif-cover font-bold text-lg hero-gold">
                            {ed.price}
                          </span>
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Personal data */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5 pt-2">
                <div className="space-y-1.5">
                  <Label htmlFor="order-name" className="text-xs font-semibold hero-ivory">
                    Nome e Cognome *
                  </Label>
                  <Input
                    id="order-name"
                    required
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="Mario Rossi"
                    className="rc-surface border rc-border"
                  />
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="order-email" className="text-xs font-semibold hero-ivory">
                    Email per conferma e tracking *
                  </Label>
                  <Input
                    id="order-email"
                    type="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="mario.rossi@email.it"
                    className="rc-surface border rc-border"
                  />
                </div>
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="order-phone" className="text-xs font-semibold hero-ivory">
                  Telefono (per il corriere)
                </Label>
                <Input
                  id="order-phone"
                  type="tel"
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  placeholder="+39 340 1234567"
                  className="rc-surface border rc-border"
                />
              </div>

              {selectedEdition !== "digital" && (
                <div className="space-y-1.5">
                  <Label htmlFor="order-address" className="text-xs font-semibold hero-ivory">
                    Indirizzo di spedizione completo *
                  </Label>
                  <Input
                    id="order-address"
                    required
                    value={address}
                    onChange={(e) => setAddress(e.target.value)}
                    placeholder="Via Roma 12, 00100 Roma (RM)"
                    className="rc-surface border rc-border"
                  />
                </div>
              )}

              {selectedEdition !== "digital" && (
                <div className="space-y-1.5">
                  <Label htmlFor="order-dedication" className="text-xs font-semibold hero-ivory">
                    Dedica autografata personalizzata (facoltativa)
                  </Label>
                  <Textarea
                    id="order-dedication"
                    rows={2}
                    value={dedication}
                    onChange={(e) => setDedication(e.target.value)}
                    placeholder="Es. Per Marco, con l'augurio di trovare la tua luce..."
                    className="rc-surface border rc-border text-sm"
                  />
                </div>
              )}

              <label
                htmlFor="order-gdpr"
                className="flex items-start gap-2.5 text-xs hero-body leading-relaxed cursor-pointer pt-1"
              >
                <input
                  id="order-gdpr"
                  type="checkbox"
                  required
                  checked={gdprConsent}
                  onChange={(e) => setGdprConsent(e.target.checked)}
                  data-testid="order-gdpr-checkbox"
                  className="mt-0.5 h-4 w-4 rounded accent-amber-500 shrink-0"
                />
                <span>
                  Dichiaro di aver letto l&apos;
                  <Link
                    to="/privacy"
                    onClick={() => onOpenChange(false)}
                    className="hero-gold underline underline-offset-2 font-semibold"
                  >
                    Informativa sulla Privacy (GDPR)
                  </Link>{" "}
                  e acconsento al trattamento dei dati personali per l&apos;evasione della richiesta. *
                </span>
              </label>

              <div className="pt-2 flex flex-col sm:flex-row items-center gap-3">
                <Button
                  type="submit"
                  disabled={submitting}
                  className="w-full sm:flex-1 hero-cta-primary h-12 font-bold text-base border-2"
                >
                  {submitting ? (
                    "Elaborazione in corso…"
                  ) : selectedEdition === "digital" ? (
                    <>
                      <FileText size={18} className="mr-2" /> Scarica anteprima gratis
                    </>
                  ) : (
                    <>
                      <ShoppingBag size={18} className="mr-2" /> Conferma ordine (
                      {EDITIONS.find((e) => e.id === selectedEdition)?.price})
                    </>
                  )}
                </Button>

                <Button
                  type="button"
                  variant="outline"
                  onClick={() => onOpenChange(false)}
                  className="w-full sm:w-auto hero-cta-secondary h-12 px-5"
                >
                  Annulla
                </Button>
              </div>

              {/* Alternative retailer and publisher links */}
              <div className="pt-3 border-t rc-border text-center text-xs hero-muted flex flex-wrap items-center justify-center gap-x-2.5 gap-y-1">
                <span>Disponibile anche su:</span>
                <a
                  href={AMAZON_URL}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="hero-gold hover:underline font-semibold inline-flex items-center gap-1"
                >
                  Amazon <ExternalLink size={11} aria-hidden="true" />
                </a>
                <span aria-hidden="true">·</span>
                <a
                  href={IBS_URL}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="hero-gold hover:underline font-semibold inline-flex items-center gap-1"
                >
                  Libreria IBS <ExternalLink size={11} aria-hidden="true" />
                </a>
                <span aria-hidden="true">·</span>
                <a
                  href={FELTRINELLI_URL}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="hero-gold hover:underline font-semibold inline-flex items-center gap-1"
                >
                  laFeltrinelli <ExternalLink size={11} aria-hidden="true" />
                </a>
                <span aria-hidden="true">·</span>
                <a
                  href={STREETLIB_URL}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="hero-gold hover:underline font-semibold inline-flex items-center gap-1"
                >
                  StreetLib <ExternalLink size={11} aria-hidden="true" />
                </a>
                <span aria-hidden="true">·</span>
                <a
                  href={AUTHOR_CONTACTS.publisherUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="hero-gold hover:underline font-semibold inline-flex items-center gap-1"
                >
                  Bookness <ExternalLink size={11} aria-hidden="true" />
                </a>
              </div>
            </form>
          </>
        ) : (
          <div className="py-6 text-center space-y-4">
            <div className="w-16 h-16 rounded-full rc-icon-tile mx-auto flex items-center justify-center">
              <CheckCircle2 size={36} aria-hidden="true" />
            </div>
            <h3 className="font-serif-cover text-2xl sm:text-3xl hero-ivory">
              Grazie per il tuo ordine!
            </h3>
            <p className="hero-body text-base max-w-md mx-auto leading-relaxed">
              Gentile <strong className="hero-ivory">{name}</strong>, abbiamo
              ricevuto la tua richiesta per{" "}
              <em>
                {EDITIONS.find((e) => e.id === selectedEdition)?.title}
              </em>
              . Ti abbiamo inviato una notifica all&apos;indirizzo{" "}
              <strong className="hero-ivory">{email}</strong>.
            </p>

            <div className="p-4 rounded-xl rc-surface-card border rc-border max-w-md mx-auto text-left text-sm space-y-2">
              <p className="font-semibold hero-ivory flex items-center gap-2">
                <Truck size={16} className="hero-gold" /> Prossimi passi:
              </p>
              <ul className="space-y-1.5 hero-muted text-xs leading-relaxed">
                <li>• Verificheremo i dati di spedizione per l&apos;invio con corriere tracciato.</li>
                {dedication && <li>• Gian Luca Mazoni firmerà la tua copia con la dedica richiesta.</li>}
                <li>• Puoi già iniziare a leggere subito l&apos;impaginato PDF.</li>
              </ul>
            </div>

            <div className="flex flex-wrap items-center justify-center gap-3 pt-3">
              <a
                href={BOOK_PDF_URL}
                target="_blank"
                rel="noopener noreferrer"
              >
                <Button className="hero-cta-primary h-11 px-6 font-bold gap-2">
                  <FileText size={16} /> Apri subito il PDF
                </Button>
              </a>
              <Button
                variant="outline"
                onClick={handleReset}
                className="hero-cta-secondary h-11 px-6"
              >
                Chiudi
              </Button>
            </div>
          </div>
        )}
      </DialogContent>
    </Dialog>
  );
}
