import React, { useState } from "react";
import { Link } from "react-router-dom";
import { toast } from "sonner";
import {
  ArrowLeft,
  BookOpen,
  BookMarked,
  Library,
  Tablet,
  ExternalLink,
  Share2,
  Check,
  Sun,
  Moon,
  Instagram,
  Facebook,
  ShieldCheck,
  Truck,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import BookMockup3D from "@/components/BookMockup3D";
import { useThemeMode } from "@/contexts/ThemeContext";
import { useConsent } from "@/contexts/ConsentContext";
import {
  COVER_IMAGE_URL,
  AMAZON_LINKS,
  IBS_URL,
  FELTRINELLI_URL,
  STREETLIB_URL,
  AUTHOR_CONTACTS,
} from "@/data/rinascitaBook";

function AmazonIcon({ className = "w-5 h-5" }) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="currentColor"
      className={className}
      aria-hidden="true"
    >
      <path d="M13.92 15.65c-2.08 1.54-5.11 2.37-7.72 2.37-3.67 0-6.97-1.39-9.48-3.71-.2-.19-.04-.44.2-.3 2.7 1.58 6.02 2.53 9.46 2.53 2.32 0 4.87-.51 7.15-1.58.35-.16.63.24.39.69zm1.09-1.28c-.26-.34-1.74-.16-2.4-.08-.2.03-.23-.14-.05-.27 1.18-.84 3.12-.6 3.35-.31.23.29-.06 2.27-1.18 3.18-.18.14-.35.07-.27-.12.27-.64.81-2.06.55-2.4zM22.09 18.3c-.15.22-.38.11-.53-.05-1.07-1.17-2.61-1.89-4.14-2.52-2.18-.9-4.57-1.32-6.95-1.32-2.82 0-5.69.6-8.23 1.83-.24.12-.42.01-.28-.21 1.74-2.66 4.79-4.42 8.24-4.42 1.95 0 3.86.54 5.51 1.55 1.51.92 2.87 2.15 3.99 3.65.19.25.54.3.39.49z" />
    </svg>
  );
}

export default function BookLinks() {
  const { isNightMode, toggleNightMode } = useThemeMode();
  const { openPreferences } = useConsent();
  const [copied, setCopied] = useState(false);

  const handleShare = async () => {
    const shareData = {
      title: "Rinascita Cieca — Gian Luca Mazoni",
      text: "Acquista il libro 'Rinascita Cieca' di Gian Luca Mazoni su Amazon.",
      url: window.location.href,
    };

    if (navigator.share) {
      try {
        await navigator.share(shareData);
        return;
      } catch (err) {
        if (err.name !== "AbortError") {
          // Fall back to clipboard
        }
      }
    }

    try {
      await navigator.clipboard.writeText(window.location.href);
      setCopied(true);
      toast.success("Link copiato negli appunti!");
      setTimeout(() => setCopied(false), 2500);
    } catch {
      toast.info("Copia il link dalla barra degli indirizzi");
    }
  };

  return (
    <div className="rinascita-page min-h-screen grain overflow-x-hidden pb-16">
      {/* Top minimal navigation bar */}
      <header className="rc-header sticky top-0 z-30 backdrop-blur border-b">
        <div className="max-w-xl mx-auto px-4 py-3 flex items-center justify-between">
          <Link
            to="/"
            data-testid="linkfree-back-home"
            className="inline-flex items-center gap-2 text-sm font-medium hero-muted hover:hero-gold transition-colors"
          >
            <ArrowLeft size={18} aria-hidden="true" />
            <span>Torna al sito</span>
          </Link>

          <div className="flex items-center gap-1">
            <Button
              type="button"
              variant="ghost"
              size="sm"
              onClick={handleShare}
              data-testid="linkfree-share-btn"
              title="Condividi questa pagina"
              aria-label="Condividi questa pagina"
              className="border-0 shadow-none bg-transparent hover:bg-[#e5cc9b]/20 dark:hover:bg-slate-800/60 text-foreground h-9 px-2.5 rounded-lg"
            >
              {copied ? (
                <Check size={16} className="text-emerald-500" aria-hidden="true" />
              ) : (
                <Share2 size={16} aria-hidden="true" />
              )}
            </Button>

            <Button
              type="button"
              variant="ghost"
              size="sm"
              onClick={toggleNightMode}
              data-testid="linkfree-night-mode-toggle"
              aria-pressed={isNightMode}
              aria-label={
                isNightMode
                  ? "Disattiva modalità notte e torna alla modalità giorno"
                  : "Attiva modalità notte"
              }
              title={
                isNightMode ? "Passa alla modalità giorno" : "Attiva modalità notte"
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

      {/* Main Linkfree bio container */}
      <main id="main" className="max-w-xl mx-auto px-4 pt-8 sm:pt-10 flex flex-col items-center">
        {/* Book title & subtitle */}
        <div className="flex flex-col items-center text-center mb-2">
          <h1 className="font-serif-cover text-4xl sm:text-5xl font-normal hero-ivory tracking-tight leading-tight">
            Rinascita{" "}
            <span className="font-serif-editorial italic hero-gold">
              Cieca
            </span>
          </h1>

          <p className="mt-2 font-serif-cover font-semibold hero-gold text-base sm:text-lg max-w-md leading-snug">
            Abbracciare il buio con resilienza e successo
          </p>
        </div>

        {/* 3D BOOK MOCKUP IN CENTER */}
        <section
          aria-label="Anteprima 3D del libro Rinascita Cieca"
          className="w-full my-2 flex flex-col items-center"
        >
          <BookMockup3D
            coverUrl={COVER_IMAGE_URL}
            alt="Mockup 3D interattivo del libro Rinascita Cieca di Gian Luca Mazoni"
          />
          <p className="text-[11px] font-serif-editorial italic hero-muted -mt-2 mb-4 text-center">
            Tocca o ruota il libro per visualizzare la quarta di copertina
          </p>
        </section>

        {/* LINK PER L'ACQUISTO ONLINE (AMAZON, LIBRERIA IBS & LAFELTRINELLI) */}
        <section
          aria-label="Link per l'acquisto online"
          className="w-full space-y-3.5"
        >
          {/* Amazon */}
          <a
            href={AMAZON_LINKS.url || "https://www.amazon.it/dp/B0HWGSQ7B7"}
            target="_blank"
            rel="noopener noreferrer"
            data-testid="link-amazon"
            className="group block w-full p-4 sm:p-5 rounded-2xl rc-surface-card border-2 border-amber-500/70 hover:border-amber-400 bg-gradient-to-r from-amber-500/15 via-amber-500/5 to-transparent hover:from-amber-500/25 shadow-lg hover:shadow-xl transition-all duration-200 hover:-translate-y-0.5 text-left"
          >
            <div className="flex items-center gap-3.5 sm:gap-4">
              <div className="w-12 h-12 sm:w-14 sm:h-14 rounded-xl bg-[#ff9900]/20 dark:bg-[#ff9900]/30 text-[#d97706] dark:text-[#fbbf24] flex items-center justify-center shrink-0 border border-[#ff9900]/50 group-hover:scale-105 transition-transform">
                <AmazonIcon className="w-6 h-6 sm:w-7 sm:h-7" />
              </div>

              <div className="flex-1 min-w-0">
                <span className="font-display font-bold text-base sm:text-lg lg:text-xl hero-ivory group-hover:hero-gold transition-colors block">
                  Acquista su Amazon
                </span>
                <p className="text-xs sm:text-sm hero-body mt-0.5 line-clamp-1">
                  Disponibile su Amazon.it · Spedizione rapida Prime
                </p>
              </div>

              <ExternalLink
                size={20}
                className="hero-muted group-hover:hero-gold shrink-0 transition-colors"
                aria-hidden="true"
              />
            </div>
          </a>

          {/* Libreria IBS */}
          <a
            href={IBS_URL || AMAZON_LINKS.ibs}
            target="_blank"
            rel="noopener noreferrer"
            data-testid="link-ibs"
            className="group block w-full p-4 sm:p-5 rounded-2xl rc-surface-card border-2 border-rose-500/60 hover:border-rose-400 bg-gradient-to-r from-rose-500/15 via-rose-500/5 to-transparent hover:from-rose-500/25 shadow-lg hover:shadow-xl transition-all duration-200 hover:-translate-y-0.5 text-left"
          >
            <div className="flex items-center gap-3.5 sm:gap-4">
              <div className="w-12 h-12 sm:w-14 sm:h-14 rounded-xl bg-rose-500/20 dark:bg-rose-500/30 text-rose-500 dark:text-rose-400 flex items-center justify-center shrink-0 border border-rose-500/40 group-hover:scale-105 transition-transform">
                <BookMarked className="w-6 h-6 sm:w-7 sm:h-7" aria-hidden="true" />
              </div>

              <div className="flex-1 min-w-0">
                <span className="font-display font-bold text-base sm:text-lg lg:text-xl hero-ivory group-hover:text-rose-400 dark:group-hover:text-rose-300 transition-colors block">
                  Acquista su Libreria IBS
                </span>
                <p className="text-xs sm:text-sm hero-body mt-0.5 line-clamp-1">
                  Disponibile su IBS.it · Spedizione rapida a domicilio o ritiro nei punti vendita
                </p>
              </div>

              <ExternalLink
                size={20}
                className="hero-muted group-hover:text-rose-400 shrink-0 transition-colors"
                aria-hidden="true"
              />
            </div>
          </a>

          {/* laFeltrinelli */}
          <a
            href={FELTRINELLI_URL || AMAZON_LINKS.feltrinelli}
            target="_blank"
            rel="noopener noreferrer"
            data-testid="link-feltrinelli"
            className="group block w-full p-4 sm:p-5 rounded-2xl rc-surface-card border-2 border-red-600/60 hover:border-red-500 bg-gradient-to-r from-red-600/15 via-red-600/5 to-transparent hover:from-red-600/25 shadow-lg hover:shadow-xl transition-all duration-200 hover:-translate-y-0.5 text-left"
          >
            <div className="flex items-center gap-3.5 sm:gap-4">
              <div className="w-12 h-12 sm:w-14 sm:h-14 rounded-xl bg-red-600/20 dark:bg-red-600/30 text-red-600 dark:text-red-400 flex items-center justify-center shrink-0 border border-red-600/40 group-hover:scale-105 transition-transform">
                <Library className="w-6 h-6 sm:w-7 sm:h-7" aria-hidden="true" />
              </div>

              <div className="flex-1 min-w-0">
                <span className="font-display font-bold text-base sm:text-lg lg:text-xl hero-ivory group-hover:text-red-400 dark:group-hover:text-red-300 transition-colors block">
                  Acquista su laFeltrinelli
                </span>
                <p className="text-xs sm:text-sm hero-body mt-0.5 line-clamp-1">
                  Disponibile su laFeltrinelli.it · Consegna a domicilio o ritiro gratuito in negozio
                </p>
              </div>

              <ExternalLink
                size={20}
                className="hero-muted group-hover:text-red-400 shrink-0 transition-colors"
                aria-hidden="true"
              />
            </div>
          </a>

          {/* StreetLib (Totembooks) */}
          <a
            href={STREETLIB_URL || AMAZON_LINKS.streetlib}
            target="_blank"
            rel="noopener noreferrer"
            data-testid="link-streetlib"
            className="group block w-full p-4 sm:p-5 rounded-2xl rc-surface-card border-2 border-sky-500/60 hover:border-sky-400 bg-gradient-to-r from-sky-500/15 via-sky-500/5 to-transparent hover:from-sky-500/25 shadow-lg hover:shadow-xl transition-all duration-200 hover:-translate-y-0.5 text-left"
          >
            <div className="flex items-center gap-3.5 sm:gap-4">
              <div className="w-12 h-12 sm:w-14 sm:h-14 rounded-xl bg-sky-500/20 dark:bg-sky-500/30 text-sky-500 dark:text-sky-400 flex items-center justify-center shrink-0 border border-sky-500/40 group-hover:scale-105 transition-transform">
                <Tablet className="w-6 h-6 sm:w-7 sm:h-7" aria-hidden="true" />
              </div>

              <div className="flex-1 min-w-0">
                <span className="font-display font-bold text-base sm:text-lg lg:text-xl hero-ivory group-hover:text-sky-400 dark:group-hover:text-sky-300 transition-colors block">
                  Acquista su StreetLib
                </span>
                <p className="text-xs sm:text-sm hero-body mt-0.5 line-clamp-1">
                  Disponibile su Totembooks / StreetLib Store · Formato digitale &amp; eBook
                </p>
              </div>

              <ExternalLink
                size={20}
                className="hero-muted group-hover:text-sky-400 shrink-0 transition-colors"
                aria-hidden="true"
              />
            </div>
          </a>
        </section>

        {/* Guarantees / Badges */}
        <div className="w-full mt-6 pt-5 border-t rc-border flex flex-wrap items-center justify-center gap-4 text-xs hero-muted">
          <span className="inline-flex items-center gap-1.5">
            <Truck size={14} className="hero-gold" aria-hidden="true" />
            Spedizione rapida Prime
          </span>
          <span aria-hidden="true">·</span>
          <span className="inline-flex items-center gap-1.5">
            <ShieldCheck size={14} className="hero-gold" aria-hidden="true" />
            Edizione Ufficiale Bookness
          </span>
          <span aria-hidden="true">·</span>
          <span className="inline-flex items-center gap-1.5">
            <BookOpen size={14} className="hero-gold" aria-hidden="true" />
            170 Pagine
          </span>
        </div>

        {/* Social connections bar */}
        <div className="mt-6 flex items-center justify-center gap-4">
          <a
            href={AUTHOR_CONTACTS.instagramUrl}
            target="_blank"
            rel="noopener noreferrer"
            aria-label="Instagram di Gian Luca Mazoni"
            className="w-10 h-10 rounded-full rc-surface-card border rc-border hover:rc-border-strong flex items-center justify-center text-foreground hover:text-amber-500 transition-colors"
          >
            <Instagram size={18} aria-hidden="true" />
          </a>
          <a
            href={AUTHOR_CONTACTS.facebookUrl}
            target="_blank"
            rel="noopener noreferrer"
            aria-label="Facebook di Gian Luca Mazoni"
            className="w-10 h-10 rounded-full rc-surface-card border rc-border hover:rc-border-strong flex items-center justify-center text-foreground hover:text-amber-500 transition-colors"
          >
            <Facebook size={18} aria-hidden="true" />
          </a>
          <Link
            to="/"
            aria-label="Torna alla presentazione completa"
            className="w-10 h-10 rounded-full rc-surface-card border rc-border hover:rc-border-strong flex items-center justify-center text-foreground hover:text-amber-500 transition-colors"
            title="Sito ufficiale Rinascita Cieca"
          >
            <BookOpen size={18} aria-hidden="true" />
          </Link>
        </div>

        {/* Author quote & signature */}
        <footer className="mt-8 text-center text-xs hero-muted space-y-2">
          <p className="font-serif-editorial italic text-sm hero-gold">
            «Non possiamo dirigere il vento, ma possiamo orientare le vele.»
          </p>
          <p>© {new Date().getFullYear()} Gian Luca Mazoni · Rinascita Cieca</p>
          <nav
            aria-label="Informative legali e GDPR"
            className="flex flex-wrap items-center justify-center gap-x-3 gap-y-1 pt-1"
          >
            <Link
              to="/privacy"
              className="hover:hero-gold underline-offset-4 hover:underline transition-colors"
            >
              Privacy Policy
            </Link>
            <span aria-hidden="true">·</span>
            <Link
              to="/cookie-policy"
              className="hover:hero-gold underline-offset-4 hover:underline transition-colors"
            >
              Cookie Policy
            </Link>
            <span aria-hidden="true">·</span>
            <button
              type="button"
              onClick={openPreferences}
              className="hover:hero-gold underline-offset-4 hover:underline transition-colors bg-transparent border-0 p-0 cursor-pointer text-inherit font-inherit"
            >
              Gestisci cookie
            </button>
          </nav>
        </footer>
      </main>
    </div>
  );
}
