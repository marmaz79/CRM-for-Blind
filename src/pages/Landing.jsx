import React, { useState, useEffect } from "react";
import { Link } from "react-router-dom";
import { Button } from "@/components/ui/button";
import useReveal from "@/hooks/useReveal";
import { useThemeMode } from "@/contexts/ThemeContext";
import { useConsent } from "@/contexts/ConsentContext";
import BookMockup3D from "@/components/BookMockup3D";
import BookOrderDialog from "@/components/BookOrderDialog";
import {
  BOOK_PDF_URL,
  COVER_IMAGE_URL,
  BOOK_STATS,
  EDITORIAL_MEDIA,
  INTRO_PILLARS,
  STORY_CHAPTERS,
  TOOL_CHAPTERS,
  EXERCISES,
  REFLECTION_PROMPTS,
  AUTHOR_CONTACTS,
} from "@/data/rinascitaBook";
import introLighthouseImg from "@/assets/images/intro_lighthouse_dawn_1796682869460.jpg";
import storyBrailleImg from "@/assets/images/story_braille_journey_1796682871064.jpg";
import toolNumerologyImg from "@/assets/images/tool_numerology_geometry_1796682871565.jpg";
import toolMindfulnessImg from "@/assets/images/tool_mindfulness_breath_1796682872810.jpg";
import toolEssentialOilsImg from "@/assets/images/tool_essential_oils_1796682872879.jpg";
import toolCoachingImg from "@/assets/images/tool_coaching_compass_1796682873092.jpg";
import {
  ArrowRight,
  ArrowLeft,
  LogIn,
  PhoneCall,
  BookOpen,
  BookMarked,
  Compass,
  Brain,
  Droplets,
  Hash,
  FileText,
  Mail,
  ChevronRight,
  ExternalLink,
  Layers,
  ListChecks,
  MessageSquareQuote,
  Anchor,
  Wrench,
  Sun,
  Moon,
  CloudRain,
  Wind,
  Headphones,
  Hourglass,
  GraduationCap,
  Presentation,
  Map,
  Flag,
  Sunrise,
  Quote,
  Lightbulb,
  CheckCircle2,
  Bell,
  Coffee,
  Ear,
  NotebookPen,
  Flame,
  Target,
  Scale,
  RefreshCw,
  Feather,
  Keyboard,
  Instagram,
  Facebook,
  ShoppingBag,
  Menu,
  X,
} from "lucide-react";

const STAT_ICONS = [BookOpen, Layers, ListChecks, FileText];
const PILLAR_ICONS = [MessageSquareQuote, Anchor, Wrench];
const STORY_ICONS = [
  Sun,
  CloudRain,
  Wind,
  Headphones,
  Hourglass,
  GraduationCap,
  Presentation,
  Map,
  Flag,
  Sunrise,
];
const TOOL_ICONS = [Hash, Brain, Droplets, Compass];
const TOOL_IMAGES = [
  toolNumerologyImg,
  toolMindfulnessImg,
  toolEssentialOilsImg,
  toolCoachingImg,
];
const EXERCISE_ICONS = {
  mindfulness: [Bell, Coffee, Ear, NotebookPen],
  coaching: [Flame, Target, Scale, RefreshCw],
};

function EditorialFigure({
  src,
  alt,
  caption,
  aspectClass = "aspect-[16/9]",
  fallbackTitle = "Rinascita Cieca",
  FallbackIcon = BookOpen,
  className = "",
}) {
  const [failed, setFailed] = useState(false);

  return (
    <figure className={`m-0 ${className}`}>
      <div
        className={`relative overflow-hidden rounded-xl border rc-border rc-surface-elevated ${aspectClass}`}
      >
        {!failed ? (
          <img
            src={src}
            alt={alt}
            loading="lazy"
            referrerPolicy="no-referrer"
            onError={() => setFailed(true)}
            className="w-full h-full object-cover transition-transform duration-500 ease-out hover:scale-[1.03]"
          />
        ) : (
          <div className="w-full h-full flex flex-col items-center justify-center gap-3 p-6 rc-surface-elevated text-center">
            <span className="rc-icon-tile w-11 h-11 rounded-lg flex items-center justify-center">
              <FallbackIcon size={20} aria-hidden="true" />
            </span>
            <span className="font-serif-editorial italic text-lg hero-gold">
              {fallbackTitle}
            </span>
          </div>
        )}
      </div>
      {caption && (
        <figcaption className="mt-2.5 text-xs font-serif-editorial italic hero-muted leading-snug">
          {caption}
        </figcaption>
      )}
    </figure>
  );
}

export default function Landing() {
  useReveal();
  const { isNightMode, toggleNightMode } = useThemeMode();
  const { openPreferences } = useConsent();
  const [isOrderOpen, setIsOrderOpen] = useState(false);
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);
  const [coverImgFailed, setCoverImgFailed] = useState(false);
  const [activeChapterIdx, setActiveChapterIdx] = useState(0);
  const [exerciseTrack, setExerciseTrack] = useState("mindfulness");
  const [reflectionIdx, setReflectionIdx] = useState(0);

  const activeChapter = STORY_CHAPTERS[activeChapterIdx];
  const ActiveChapterIcon = STORY_ICONS[activeChapterIdx] || BookOpen;
  const activeExercises = EXERCISES[exerciseTrack];
  const activeExerciseIcons =
    EXERCISE_ICONS[exerciseTrack] || EXERCISE_ICONS.mindfulness;
  const activeReflection = REFLECTION_PROMPTS[reflectionIdx];

  const handlePrevChapter = () => {
    setActiveChapterIdx((prev) =>
      prev === 0 ? STORY_CHAPTERS.length - 1 : prev - 1
    );
  };

  const handleNextChapter = () => {
    setActiveChapterIdx((prev) =>
      prev === STORY_CHAPTERS.length - 1 ? 0 : prev + 1
    );
  };

  const handlePrevReflection = () => {
    setReflectionIdx((prev) =>
      prev === 0 ? REFLECTION_PROMPTS.length - 1 : prev - 1
    );
  };

  const handleNextReflection = () => {
    setReflectionIdx((prev) =>
      prev === REFLECTION_PROMPTS.length - 1 ? 0 : prev + 1
    );
  };

  // Close mobile off-canvas drawer on Escape key
  useEffect(() => {
    const handleKeyDown = (e) => {
      if (e.key === "Escape" && isMobileMenuOpen) {
        setIsMobileMenuOpen(false);
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [isMobileMenuOpen]);

  // Lock body scroll when mobile off-canvas drawer is open
  useEffect(() => {
    if (isMobileMenuOpen) {
      document.body.style.overflow = "hidden";
    } else {
      document.body.style.overflow = "";
    }
    return () => {
      document.body.style.overflow = "";
    };
  }, [isMobileMenuOpen]);

  return (
    <div className="rinascita-page min-h-screen grain overflow-x-clip">
      <div className="relative z-10">
        {/* Nav */}
        <header
          role="banner"
          className="rc-header sticky top-0 z-40 backdrop-blur border-b"
        >
          <div className="max-w-7xl mx-auto px-4 md:px-8 py-4 flex items-center justify-between gap-4 lg:grid lg:grid-cols-12 lg:items-center lg:gap-12">
            <div className="lg:col-span-7 flex items-center justify-between gap-4 min-w-0">
              <Link
                to="/"
                data-testid="landing-logo"
                className="flex items-baseline gap-2 whitespace-nowrap shrink-0"
                aria-label="Rinascita Cieca — Home"
              >
                <span className="font-serif-cover text-xl sm:text-2xl lg:text-xl xl:text-2xl font-normal hero-ivory">
                  Rinascita
                </span>
                <span className="font-serif-editorial italic text-xl sm:text-2xl lg:text-xl xl:text-2xl font-normal hero-gold">
                  Cieca
                </span>
              </Link>

              <nav
                aria-label="Navigazione principale"
                className="hidden lg:flex items-center gap-3.5 xl:gap-6 text-sm"
              >
                <a
                  href="#storia"
                  data-testid="nav-story"
                  className="hero-muted hover:hero-gold transition-colors whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-amber-400 rounded px-1"
                >
                  La Storia
                </a>
                <a
                  href="#strumenti"
                  data-testid="nav-tools"
                  className="hero-muted hover:hero-gold transition-colors whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-amber-400 rounded px-1"
                >
                  Gli Strumenti
                </a>
                <a
                  href="#esercizi"
                  data-testid="nav-exercises"
                  className="hero-muted hover:hero-gold transition-colors whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-amber-400 rounded px-1"
                >
                  Esercizi
                </a>
                <a
                  href="#contatti"
                  data-testid="nav-contacts"
                  className="hero-muted hover:hero-gold transition-colors whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-amber-400 rounded px-1"
                >
                  Contatti
                </a>
                <Link
                  to="/prenota"
                  data-testid="nav-book"
                  className="hero-muted hover:hero-gold transition-colors whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-amber-400 rounded px-1"
                >
                  Consulenza
                </Link>
              </nav>
            </div>

            <div className="lg:col-span-5 flex items-center justify-end gap-1.5 xl:gap-2 shrink-0 lg:-mr-2.5 xl:-mr-3">
              {/* Pulsante modalità notte: senza bordi, icona pulita direttamente nella header */}
              <Button
                type="button"
                variant="ghost"
                onClick={toggleNightMode}
                aria-pressed={isNightMode}
                aria-label={
                  isNightMode
                    ? "Disattiva modalità notte e torna alla modalità giorno"
                    : "Attiva modalità notte"
                }
                title={
                  isNightMode ? "Passa alla modalità giorno" : "Attiva modalità notte"
                }
                data-testid="night-mode-toggle"
                className="border-0 shadow-none bg-transparent hover:bg-[#e5cc9b]/20 dark:hover:bg-slate-800/60 text-foreground gap-1.5 xl:gap-2 whitespace-nowrap shrink-0 px-2 sm:px-2.5 xl:px-3 h-10 rounded-lg text-sm lg:text-xs xl:text-sm"
              >
                {isNightMode ? (
                  <>
                    <Sun size={18} aria-hidden="true" />
                    <span className="hidden sm:inline">Modalità giorno</span>
                  </>
                ) : (
                  <>
                    <Moon size={18} aria-hidden="true" />
                    <span className="hidden sm:inline">Modalità notte</span>
                  </>
                )}
              </Button>

              {/* Pulsante Acquista libro (tablet e desktop) senza bordi che apre la pagina Linkfree */}
              <Link to="/acquista" className="hidden sm:inline-flex">
                <Button
                  data-testid="header-buy-btn"
                  variant="outline"
                  className="hero-cta-primary border-0 shadow-none font-bold gap-1.5 xl:gap-2 whitespace-nowrap h-10 px-3 xl:px-4 rounded-lg text-sm lg:text-xs xl:text-sm"
                >
                  <ShoppingBag size={16} aria-hidden="true" /> Acquista libro
                </Button>
              </Link>

              {/* Pulsante Accedi (tablet e desktop) senza bordi */}
              <Link to="/login" className="hidden sm:inline-flex">
                <Button
                  data-testid="landing-login-btn"
                  variant="ghost"
                  className="border-0 shadow-none bg-transparent hover:bg-[#e5cc9b]/20 dark:hover:bg-slate-800/60 text-foreground gap-1.5 xl:gap-2 whitespace-nowrap h-10 px-2.5 xl:px-3 rounded-lg text-sm lg:text-xs xl:text-sm"
                >
                  <LogIn size={16} aria-hidden="true" /> Accedi
                </Button>
              </Link>

              {/* Pulsante Off-Canvas Mobile Menu (mobile < lg) senza bordi */}
              <Button
                type="button"
                variant="ghost"
                onClick={() => setIsMobileMenuOpen(true)}
                data-testid="mobile-menu-toggle"
                aria-label="Apri menu di navigazione"
                aria-expanded={isMobileMenuOpen}
                aria-controls="mobile-offcanvas-menu"
                className="lg:hidden border-0 shadow-none bg-transparent hover:bg-[#e5cc9b]/20 dark:hover:bg-slate-800/60 text-foreground p-2 h-10 w-10 flex items-center justify-center rounded-lg shrink-0"
              >
                <Menu size={22} aria-hidden="true" />
              </Button>
            </div>
          </div>
        </header>

        {/* Backdrop overlay per menu off-canvas mobile */}
        {isMobileMenuOpen && (
          <div
            className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs transition-opacity lg:hidden"
            onClick={() => setIsMobileMenuOpen(false)}
            aria-hidden="true"
          />
        )}

        {/* Drawer off-canvas per menu mobile */}
        <aside
          id="mobile-offcanvas-menu"
          role="dialog"
          aria-modal="true"
          aria-label="Menu di navigazione mobile"
          className={`fixed top-0 right-0 z-50 h-full w-full max-w-[320px] rc-surface border-l rc-border shadow-2xl flex flex-col justify-between transition-transform duration-300 ease-out lg:hidden ${
            isMobileMenuOpen ? "translate-x-0" : "translate-x-full"
          }`}
        >
          {/* Drawer Header */}
          <div className="p-5 border-b rc-border flex items-center justify-between">
            <Link
              to="/"
              onClick={() => setIsMobileMenuOpen(false)}
              className="flex items-baseline gap-1.5"
            >
              <span className="font-serif-cover text-xl font-normal hero-ivory">
                Rinascita
              </span>
              <span className="font-serif-editorial italic text-xl font-normal hero-gold">
                Cieca
              </span>
            </Link>
            <button
              type="button"
              data-testid="close-mobile-menu-btn"
              onClick={() => setIsMobileMenuOpen(false)}
              className="p-2 rounded-lg rc-surface-card border rc-border text-foreground hover:rc-border-strong focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-amber-400"
              aria-label="Chiudi menu"
            >
              <X size={20} aria-hidden="true" />
            </button>
          </div>

          {/* Drawer Links */}
          <nav className="flex-1 overflow-y-auto p-5 space-y-1.5" aria-label="Menu mobile">
            <p className="text-[11px] uppercase font-mono tracking-widest hero-gold px-3 mb-2 font-semibold">
              Esplora il libro
            </p>
            <a
              href="#storia"
              onClick={() => setIsMobileMenuOpen(false)}
              className="flex items-center gap-3 px-3 py-3 rounded-lg text-base font-medium hero-ivory hover:rc-surface-card hover:hero-gold transition-colors"
            >
              <BookOpen size={18} className="hero-gold shrink-0" aria-hidden="true" />
              <span>La Storia (10 Capitoli)</span>
            </a>
            <a
              href="#strumenti"
              onClick={() => setIsMobileMenuOpen(false)}
              className="flex items-center gap-3 px-3 py-3 rounded-lg text-base font-medium hero-ivory hover:rc-surface-card hover:hero-gold transition-colors"
            >
              <Compass size={18} className="hero-gold shrink-0" aria-hidden="true" />
              <span>Gli Strumenti (Parte 2)</span>
            </a>
            <a
              href="#esercizi"
              onClick={() => setIsMobileMenuOpen(false)}
              className="flex items-center gap-3 px-3 py-3 rounded-lg text-base font-medium hero-ivory hover:rc-surface-card hover:hero-gold transition-colors"
            >
              <ListChecks size={18} className="hero-gold shrink-0" aria-hidden="true" />
              <span>Gli 8 Esercizi Pratici</span>
            </a>
            <a
              href="#contatti"
              onClick={() => setIsMobileMenuOpen(false)}
              className="flex items-center gap-3 px-3 py-3 rounded-lg text-base font-medium hero-ivory hover:rc-surface-card hover:hero-gold transition-colors"
            >
              <Mail size={18} className="hero-gold shrink-0" aria-hidden="true" />
              <span>Contatti dell&apos;Autore</span>
            </a>
            <Link
              to="/prenota"
              onClick={() => setIsMobileMenuOpen(false)}
              className="flex items-center gap-3 px-3 py-3 rounded-lg text-base font-medium hero-ivory hover:rc-surface-card hover:hero-gold transition-colors"
            >
              <PhoneCall size={18} className="hero-gold shrink-0" aria-hidden="true" />
              <span>Prenota Consulenza</span>
            </Link>

            <div className="pt-3 border-t rc-border mt-3 space-y-1.5">
              <p className="text-[11px] uppercase font-mono tracking-widest hero-gold px-3 mb-2 font-semibold">
                Area Riservata & Accessibilità
              </p>
              <Link
                to="/login"
                onClick={() => setIsMobileMenuOpen(false)}
                className="flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm hero-muted hover:hero-ivory"
              >
                <LogIn size={16} aria-hidden="true" />
                <span>Accedi all&apos;account</span>
              </Link>
              <Link
                to="/scorciatoie"
                onClick={() => setIsMobileMenuOpen(false)}
                className="flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm hero-muted hover:hero-ivory"
              >
                <Keyboard size={16} aria-hidden="true" />
                <span>Guida scorciatoie da tastiera</span>
              </Link>
            </div>
          </nav>

          {/* Drawer Footer with Purchase CTA */}
          <div className="p-5 border-t rc-border rc-surface-card space-y-3">
            <Link
              to="/acquista"
              onClick={() => setIsMobileMenuOpen(false)}
              className="block"
            >
              <Button
                type="button"
                className="w-full hero-cta-primary h-12 font-bold text-base gap-2"
              >
                <ShoppingBag size={18} aria-hidden="true" /> Ordina la tua copia
              </Button>
            </Link>
            <a
              href={BOOK_PDF_URL}
              target="_blank"
              rel="noopener noreferrer"
              onClick={() => setIsMobileMenuOpen(false)}
              className="block"
            >
              <Button
                type="button"
                variant="outline"
                className="w-full hero-cta-secondary h-11 text-sm font-semibold gap-2"
              >
                <FileText size={16} aria-hidden="true" /> Anteprima PDF (170 pp.)
              </Button>
            </a>
          </div>
        </aside>

        <main id="main">
          {/* Hero — Invito ad acquistare il libro Rinascita Cieca */}
          <section
            aria-label="Invito all'acquisto — Rinascita Cieca di Gian Luca Mazoni"
            className="hero-rinascita relative overflow-hidden border-b"
          >
            {/* Decorative sweeping double golden arcs (bottom-left cover motif) */}
            <svg
              aria-hidden="true"
              viewBox="0 0 420 220"
              className="hero-arcs-svg pointer-events-none absolute -bottom-8 -left-16 w-[300px] sm:w-[390px] lg:w-[460px] h-auto opacity-80"
            >
              <path d="M -20 185 Q 170 40 340 215" strokeWidth="1.2" />
              <path d="M -35 210 Q 165 72 315 225" strokeWidth="1" />
            </svg>

            <div className="relative max-w-7xl mx-auto px-4 md:px-8 pt-[10px] pb-12 lg:pb-16">
              {/* Subtle vertical spine hairline aligned to the desktop 7/5 column gutter */}
              <div
                aria-hidden="true"
                className="hidden lg:block pointer-events-none absolute top-[10px] bottom-12 left-[58.333%] w-px bg-gradient-to-b from-transparent via-[#e5cc9b]/35 to-transparent"
              />
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-center lg:items-start">
                {/* Left Column: Purchase invitation, pitch, highlights & actions */}
                <div className="lg:col-span-7 text-center lg:text-left">
                  <p
                    className="hero-fade font-display text-xs sm:text-sm uppercase tracking-[0.32em] hero-gold font-semibold"
                    style={{ "--d": "80ms" }}
                  >
                    Gian Luca Mazoni
                  </p>

                  <h1
                    data-testid="hero-title"
                    className="mt-2 leading-[0.94] tracking-tight"
                  >
                    <span
                      className="hero-word font-serif-cover font-normal hero-ivory block text-5xl sm:text-6xl lg:text-[4.5rem]"
                      style={{ "--d": "140ms" }}
                    >
                      Rinascita
                    </span>
                    <span
                      className="hero-word font-serif-editorial italic font-normal hero-gold block text-5xl sm:text-6xl lg:text-[4.75rem] -mt-1"
                      style={{ "--d": "220ms" }}
                    >
                      Cieca
                    </span>
                  </h1>

                  <p
                    className="hero-fade font-serif-cover font-bold hero-gold text-xl sm:text-2xl lg:text-[1.55rem] leading-snug mt-3 max-w-xl mx-auto lg:mx-0"
                    style={{ "--d": "300ms", textWrap: "balance" }}
                  >
                    Abbracciare il buio con resilienza e successo
                  </p>

                  {/* Visualizzazione libro su versione mobile: posizionata subito dopo il titolo */}
                  <div
                    className="lg:hidden my-6 flex flex-col items-center"
                    data-reveal
                    style={{ "--d": "320ms" }}
                  >
                    <BookMockup3D
                      coverUrl={COVER_IMAGE_URL}
                      alt="Mockup 3D del libro Rinascita Cieca di Gian Luca Mazoni"
                    />
                    <div className="mt-3 p-3 rounded-xl rc-surface border rc-border max-w-xs text-center">
                      <p className="font-serif-editorial italic hero-gold text-sm leading-snug">
                        «Non possiamo dirigere il vento, ma possiamo orientare le vele.»
                      </p>
                      <p className="text-[10px] uppercase tracking-widest hero-muted mt-1 font-mono">
                        170 Pagine · Edizione Ufficiale Bookness
                      </p>
                    </div>
                  </div>

                  <p
                    className="hero-fade hero-body text-base sm:text-[1.0625rem] leading-relaxed mt-4 max-w-2xl mx-auto lg:mx-0"
                    style={{ "--d": "360ms" }}
                  >
                    «Cosa posso fare adesso?» — La storia vera di una rinascita dopo
                    la perdita improvvisa della vista e la guida pratica in 8 esercizi
                    per riscoprire le tue risorse interiori, superare l&apos;incertezza e
                    costruire la tua autonomia.
                  </p>

                  {/* CTA buttons */}
                  <div
                    className="hero-fade mt-7"
                    style={{ "--d": "440ms" }}
                  >
                    <div className="flex flex-wrap items-center justify-center lg:justify-start gap-3">
                      <Link to="/acquista" className="inline-block">
                        <Button
                          data-testid="hero-buy-book-btn"
                          variant="outline"
                          className="hero-cta-primary h-14 px-8 border-2 font-bold text-base sm:text-lg gap-2.5 whitespace-nowrap shadow-lg hover:-translate-y-0.5 transition-[transform,background-color]"
                        >
                          <ShoppingBag size={20} aria-hidden="true" /> Ordina la tua copia
                        </Button>
                      </Link>

                      <a href="#social" className="inline-block">
                        <Button
                          data-testid="hero-social-btn"
                          variant="outline"
                          className="hero-cta-secondary h-14 px-6 border-2 font-semibold text-base gap-2.5 whitespace-nowrap hover:-translate-y-0.5 transition-[transform,background-color]"
                        >
                          <Instagram size={18} aria-hidden="true" /> Seguimi sui social
                        </Button>
                      </a>
                    </div>
                  </div>
                </div>

                {/* Right Column (desktop): Interactive 3D Book Mockup & Book edition showcase */}
                <div
                  className="hidden lg:flex lg:col-span-5 flex-col items-center justify-start text-center"
                  data-reveal
                  style={{ "--d": "200ms" }}
                >
                  <BookMockup3D
                    coverUrl={COVER_IMAGE_URL}
                    alt="Mockup 3D interattivo del libro Rinascita Cieca di Gian Luca Mazoni"
                    className="[&_.book3d-stage]:lg:pt-2"
                  />

                  {/* Reader quotation & specifications card */}
                  <div className="mt-4 p-4 rounded-xl rc-surface border rc-border max-w-sm text-center">
                    <p className="font-serif-editorial italic hero-gold text-base leading-snug">
                      «Non possiamo dirigere il vento, ma possiamo orientare le vele.»
                    </p>
                    <p className="text-[11px] uppercase tracking-widest hero-muted mt-2 font-mono">
                      Formato 15×21 cm · 170 Pagine · Bookness
                    </p>
                  </div>
                </div>
              </div>
            </div>

            {/* Book key metrics strip */}
            <div className="relative max-w-7xl mx-auto px-4 md:px-8 pb-14">
              <p className="font-display text-xs sm:text-sm uppercase tracking-[0.28em] hero-gold font-semibold text-center mb-5">
                Cosa troverai all&apos;interno del libro
              </p>
              <dl
                className="grid grid-cols-2 md:grid-cols-4 gap-px rounded-2xl overflow-hidden border rc-border bg-[#e5cc9b]/25"
                data-testid="hero-stats"
              >
                {BOOK_STATS.map((s, i) => {
                  const StatIcon = STAT_ICONS[i] || BookOpen;
                  return (
                    <div
                      key={s.label}
                      className="rc-surface p-5 md:p-6 text-center md:text-left flex flex-col md:flex-row items-center md:items-start gap-3.5"
                      data-reveal
                      style={{ "--d": `${i * 100}ms` }}
                    >
                      <span className="rc-icon-tile w-10 h-10 rounded-lg flex items-center justify-center shrink-0">
                        <StatIcon size={18} aria-hidden="true" />
                      </span>
                      <div>
                        <dd className="font-serif-cover text-3xl md:text-4xl font-bold hero-gold leading-none tabular-nums">
                          {s.value}
                        </dd>
                        <dt className="text-xs uppercase tracking-widest hero-muted mt-1.5">
                          {s.label}
                        </dt>
                      </div>
                    </div>
                  );
                })}
              </dl>
            </div>
          </section>

          {/* Sezione 1 — Introduzione */}
          <section
            id="introduzione"
            aria-label="Introduzione del libro"
            className="relative max-w-7xl mx-auto px-4 md:px-8 py-16 lg:py-24"
          >
            {/* Introduzione */}
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-14 items-start">
              <div className="lg:col-span-6 text-center lg:text-left" data-reveal>
                <p className="font-display text-xs uppercase tracking-[0.32em] hero-gold font-semibold">
                  Introduzione · pp. 9–15
                </p>
                <h2
                  className="font-serif-cover text-3xl sm:text-4xl lg:text-[2.75rem] font-normal hero-ivory mt-3 leading-tight"
                  style={{ textWrap: "balance" }}
                >
                  Accettare non significa{" "}
                  <span className="font-serif-editorial italic hero-gold">
                    arrendersi.
                  </span>
                </h2>
                <p className="hero-body mt-5 text-base sm:text-lg leading-relaxed">
                  La perdita della vista è stata un taglio netto in un tessuto
                  prezioso: lascia una cicatrice visibile, ma non decide chi sei.
                  Questo libro non nasconde la fatica dietro frasi fatte, ma
                  mostra come la perdita di alcune possibilità non significhi la
                  perdita di <em>tutte</em> le possibilità.
                </p>

                <blockquote className="mt-6 py-4 border-y rc-border text-left font-serif-editorial italic hero-gold text-xl sm:text-2xl leading-relaxed">
                  «Qualche volta è necessario attraversare il buio e scoprire
                  che, invece di adattarci ad esso, possiamo diventare noi
                  stessi una luce.»
                </blockquote>

                {/* Bespoke Editorial Photograph — Lighthouse at Twilight */}
                <EditorialFigure
                  src={introLighthouseImg}
                  alt={EDITORIAL_MEDIA.introLighthouse.alt}
                  caption={EDITORIAL_MEDIA.introLighthouse.caption}
                  aspectClass="aspect-[16/9]"
                  fallbackTitle="Il faro nel buio"
                  FallbackIcon={Sunrise}
                  className="mt-8 text-left"
                />
              </div>

              <div className="lg:col-span-6 space-y-5">
                {INTRO_PILLARS.map((item, idx) => {
                  const PillarIcon = PILLAR_ICONS[idx] || BookOpen;
                  return (
                    <article
                      key={item.num}
                      data-reveal
                      style={{ "--d": `${idx * 100}ms` }}
                      className="rc-surface-card rounded-xl border p-6 text-left"
                    >
                      <div className="flex items-start gap-4">
                        <span className="rc-icon-tile w-11 h-11 rounded-lg flex items-center justify-center shrink-0 mt-0.5">
                          <PillarIcon size={20} aria-hidden="true" />
                        </span>
                        <div className="min-w-0">
                          <div className="flex items-baseline gap-2.5">
                            <span className="font-serif-cover text-lg font-bold hero-gold tabular-nums">
                              {item.num}.
                            </span>
                            <h3 className="font-serif-cover text-xl font-semibold hero-ivory">
                              {item.title}
                            </h3>
                          </div>
                          <p className="hero-muted mt-2 text-sm sm:text-base leading-relaxed">
                            {item.desc}
                          </p>
                        </div>
                      </div>
                    </article>
                  );
                })}
              </div>
            </div>
          </section>

          {/* Sezione 2 — Parte 1: La Mia Storia (Sommario Interattivo) */}
          <section
            id="storia"
            aria-label="Parte 1 — La mia storia: i dieci capitoli"
            className="rc-section-alt border-y py-16 lg:py-24"
          >
            <div className="max-w-7xl mx-auto px-4 md:px-8">
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-center">
                <div className="lg:col-span-6 text-center lg:text-left" data-reveal>
                  <p className="font-display text-xs uppercase tracking-[0.32em] hero-gold font-semibold">
                    Parte 1 · pp. 17–98
                  </p>
                  <h2
                    className="font-serif-cover text-3xl sm:text-4xl lg:text-5xl font-normal hero-ivory mt-3"
                    style={{ textWrap: "balance" }}
                  >
                    La mia storia,{" "}
                    <span className="font-serif-editorial italic hero-gold">
                      capitolo per capitolo
                    </span>
                  </h2>
                  <p className="hero-muted mt-4 text-base sm:text-lg leading-relaxed">
                    Esplora i dieci capitoli autobiografici dal Ferragosto del
                    1996 in Sardegna fino al diploma, alla cattedra, al rally in
                    Braille e alla sfida della Maratona di New York.
                  </p>
                </div>

                {/* Bespoke Editorial Photograph — Hands reading Braille */}
                <div className="lg:col-span-6" data-reveal style={{ "--d": "120ms" }}>
                  <EditorialFigure
                    src={storyBrailleImg}
                    alt={EDITORIAL_MEDIA.storyBraille.alt}
                    caption={EDITORIAL_MEDIA.storyBraille.caption}
                    aspectClass="aspect-[16/9]"
                    fallbackTitle="I puntini magici del Braille"
                    FallbackIcon={BookOpen}
                  />
                </div>
              </div>

              <div className="mt-12 grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
                {/* Chapter selector list with chapter-specific icons */}
                <div
                  role="tablist"
                  aria-label="Capitoli della Parte 1"
                  className="lg:col-span-5 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-1 gap-2.5"
                >
                  {STORY_CHAPTERS.map((ch, idx) => {
                    const isActive = idx === activeChapterIdx;
                    const ChapterIcon = STORY_ICONS[idx] || BookOpen;
                    return (
                      <button
                        key={ch.number}
                        type="button"
                        role="tab"
                        aria-selected={isActive}
                        aria-controls="chapter-reader-panel"
                        data-testid={`chapter-tab-${ch.number}`}
                        onClick={() => setActiveChapterIdx(idx)}
                        className={`w-full text-left rounded-lg border px-4 py-3 transition-colors flex items-center justify-between gap-3 ${
                          isActive
                            ? "chapter-tab-active"
                            : "rc-surface hover:rc-border-strong"
                        }`}
                      >
                        <div className="flex items-center gap-3 min-w-0">
                          <span className="rc-icon-tile w-9 h-9 rounded-md flex items-center justify-center shrink-0">
                            <ChapterIcon size={16} aria-hidden="true" />
                          </span>
                          <div className="min-w-0">
                            <span className="chapter-num font-mono text-xs uppercase tracking-wider hero-gold tabular-nums">
                              Cap. {String(ch.number).padStart(2, "0")} · p.{" "}
                              {ch.page}
                            </span>
                            <p className="font-serif-cover text-base font-semibold hero-ivory truncate mt-0.5">
                              {ch.title}
                            </p>
                          </div>
                        </div>
                        <ChevronRight
                          size={16}
                          aria-hidden="true"
                          className={`shrink-0 transition-transform ${
                            isActive ? "hero-gold translate-x-0.5" : "hero-muted"
                          }`}
                        />
                      </button>
                    );
                  })}
                </div>

                {/* Active Chapter Editorial Detail Panel */}
                <article
                  id="chapter-reader-panel"
                  role="tabpanel"
                  aria-live="polite"
                  className="lg:col-span-7 rc-surface rounded-2xl border p-7 sm:p-10 text-left flex flex-col justify-between min-h-[440px]"
                >
                  <div>
                    <div className="flex flex-wrap items-center justify-between gap-3 pb-4 border-b rc-border">
                      <div className="flex items-center gap-3">
                        <span className="rc-icon-tile w-10 h-10 rounded-lg flex items-center justify-center shrink-0">
                          <ActiveChapterIcon size={19} aria-hidden="true" />
                        </span>
                        <span className="font-display text-xs uppercase tracking-[0.26em] hero-gold font-semibold">
                          Capitolo {activeChapter.number} · {activeChapter.period}
                        </span>
                      </div>
                      <span className="font-mono text-xs hero-muted tabular-nums">
                        Pagina {activeChapter.page}
                      </span>
                    </div>

                    <h3 className="font-serif-cover text-3xl sm:text-4xl font-normal hero-ivory mt-6">
                      {activeChapter.title}
                    </h3>

                    <p className="hero-body mt-5 text-base sm:text-lg leading-relaxed">
                      {activeChapter.summary}
                    </p>

                    <blockquote className="mt-7 py-4 border-y rc-border font-serif-editorial italic hero-gold text-2xl leading-snug flex items-start gap-3">
                      <span className="rc-icon-tile w-8 h-8 rounded-md flex items-center justify-center shrink-0 mt-0.5">
                        <Quote size={15} aria-hidden="true" />
                      </span>
                      <span>{activeChapter.quote}</span>
                    </blockquote>

                    {/* End-of-chapter Fermati e rifletti prompt */}
                    <div className="mt-7 rc-surface-elevated rounded-xl border p-5">
                      <div className="flex items-center gap-2.5">
                        <span className="rc-icon-tile w-7 h-7 rounded-md flex items-center justify-center shrink-0">
                          <Lightbulb size={15} aria-hidden="true" />
                        </span>
                        <p className="font-display text-xs uppercase tracking-[0.26em] hero-gold font-semibold">
                          Fermati e rifletti · Dal capitolo {activeChapter.number}
                        </p>
                      </div>
                      <p className="hero-ivory mt-3 text-sm sm:text-base leading-relaxed">
                        {activeChapter.reflection}
                      </p>
                    </div>
                  </div>

                  <div className="mt-8 pt-5 border-t rc-border flex items-center justify-between gap-3">
                    <Button
                      type="button"
                      variant="outline"
                      onClick={handlePrevChapter}
                      className="hero-cta-secondary border gap-2 whitespace-nowrap"
                    >
                      <ArrowLeft size={16} aria-hidden="true" /> Capitolo precedente
                    </Button>
                    <span className="font-mono text-xs hero-muted hidden sm:inline tabular-nums">
                      {activeChapter.number} / {STORY_CHAPTERS.length}
                    </span>
                    <Button
                      type="button"
                      variant="outline"
                      onClick={handleNextChapter}
                      className="hero-cta-secondary border gap-2 whitespace-nowrap"
                    >
                      Capitolo successivo <ArrowRight size={16} aria-hidden="true" />
                    </Button>
                  </div>
                </article>
              </div>
            </div>
          </section>

          {/* Sezione 3 — Parte 2: Gli Strumenti della Mia Rinascita */}
          <section
            id="strumenti"
            aria-label="Parte 2 — Gli strumenti della mia rinascita"
            className="max-w-7xl mx-auto px-4 md:px-8 py-16 lg:py-24"
          >
            <div className="max-w-3xl mx-auto text-center" data-reveal>
              <p className="font-display text-xs uppercase tracking-[0.32em] hero-gold font-semibold">
                Parte 2 · pp. 99–163
              </p>
              <h2
                className="font-serif-cover text-3xl sm:text-4xl lg:text-5xl font-normal hero-ivory mt-3"
                style={{ textWrap: "balance" }}
              >
                Gli strumenti della{" "}
                <span className="font-serif-editorial italic hero-gold">
                  mia rinascita
                </span>
              </h2>
              <p className="hero-muted mt-4 text-base sm:text-lg leading-relaxed">
                Non una ricetta universale, ma quattro porte aperte lungo il
                cammino per osservarsi da angolazioni diverse e scegliere ciò
                che risuona con il proprio percorso.
              </p>
            </div>

            <div className="mt-12 grid grid-cols-1 md:grid-cols-2 gap-6">
              {TOOL_CHAPTERS.map((tool, idx) => {
                const Icon = TOOL_ICONS[idx] || BookOpen;
                const toolImg = TOOL_IMAGES[idx];
                const mediaMeta = EDITORIAL_MEDIA.tools[idx];
                return (
                  <article
                    key={tool.chapter}
                    data-testid={`tool-chapter-${idx}`}
                    data-reveal
                    style={{ "--d": `${idx * 100}ms` }}
                    className="rc-surface-card rounded-2xl border p-6 sm:p-7 text-left flex flex-col justify-between"
                  >
                    <div>
                      {/* Bespoke 4:3 Editorial Still-Life Image per Tool */}
                      <EditorialFigure
                        src={toolImg}
                        alt={mediaMeta.alt}
                        caption={mediaMeta.caption}
                        aspectClass="aspect-[4/3]"
                        fallbackTitle={tool.title}
                        FallbackIcon={Icon}
                        className="mb-5"
                      />

                      <div className="flex items-center gap-3.5">
                        <span className="rc-icon-tile w-11 h-11 rounded-lg flex items-center justify-center shrink-0">
                          <Icon size={20} aria-hidden="true" />
                        </span>
                        <div>
                          <p className="font-mono text-xs uppercase tracking-widest hero-gold tabular-nums">
                            {tool.chapter} · {tool.page}
                          </p>
                          <h3 className="font-serif-cover text-2xl font-semibold hero-ivory">
                            {tool.title}
                          </h3>
                        </div>
                      </div>

                      <p className="font-serif-editorial italic hero-gold text-lg mt-3">
                        {tool.subtitle}
                      </p>

                      <p className="hero-body mt-3 text-sm sm:text-base leading-relaxed">
                        {tool.desc}
                      </p>

                      <blockquote className="mt-5 py-3.5 border-y rc-border font-serif-editorial italic hero-ivory text-lg leading-snug">
                        {tool.quote}
                      </blockquote>

                      <ul className="mt-5 space-y-2.5">
                        {tool.highlights.map((point) => (
                          <li
                            key={point}
                            className="hero-muted text-sm flex items-start gap-2.5"
                          >
                            <span className="rc-icon-tile w-5 h-5 rounded-full flex items-center justify-center shrink-0 mt-0.5">
                              <CheckCircle2 size={13} aria-hidden="true" />
                            </span>
                            <span>{point}</span>
                          </li>
                        ))}
                      </ul>
                    </div>

                    <p className="mt-5 pt-4 border-t rc-border text-xs hero-muted leading-relaxed">
                      {tool.note}
                    </p>
                  </article>
                );
              })}
            </div>
          </section>

          {/* Sezione 4 — Dalla Consapevolezza alla Pratica (8 Esercizi) */}
          <section
            id="esercizi"
            aria-label="Dalla consapevolezza alla pratica — Gli otto esercizi del libro"
            className="rc-section-alt border-y py-16 lg:py-24"
          >
            <div className="max-w-7xl mx-auto px-4 md:px-8">
              <div className="max-w-3xl mx-auto text-center" data-reveal>
                <p className="font-display text-xs uppercase tracking-[0.32em] hero-gold font-semibold">
                  Dalla consapevolezza alla pratica · pp. 124–163
                </p>
                <h2
                  className="font-serif-cover text-3xl sm:text-4xl lg:text-5xl font-normal hero-ivory mt-3"
                  style={{ textWrap: "balance" }}
                >
                  Otto esercizi per{" "}
                  <span className="font-serif-editorial italic hero-gold">
                    sperimentare sulla propria pelle
                  </span>
                </h2>
                <p className="hero-muted mt-4 text-base sm:text-lg leading-relaxed">
                  Conoscere la teoria non basta: il libro propone due percorsi
                  pratici da vivere senza giudizio, come occasioni quotidiane di
                  presenza, chiarezza e scelta.
                </p>

                {/* Track selector */}
                <div
                  role="tablist"
                  aria-label="Percorsi di esercizi del libro"
                  className="mt-8 inline-flex flex-wrap justify-center gap-3"
                >
                  <Button
                    type="button"
                    role="tab"
                    aria-selected={exerciseTrack === "mindfulness"}
                    data-testid="track-mindfulness"
                    variant="outline"
                    onClick={() => setExerciseTrack("mindfulness")}
                    className={`border-2 px-6 h-11 font-semibold whitespace-nowrap gap-2 ${
                      exerciseTrack === "mindfulness"
                        ? "hero-cta-primary"
                        : "hero-cta-secondary"
                    }`}
                  >
                    <Brain size={16} aria-hidden="true" /> Mindfulness · Cap. 12 (4 esercizi)
                  </Button>
                  <Button
                    type="button"
                    role="tab"
                    aria-selected={exerciseTrack === "coaching"}
                    data-testid="track-coaching"
                    variant="outline"
                    onClick={() => setExerciseTrack("coaching")}
                    className={`border-2 px-6 h-11 font-semibold whitespace-nowrap gap-2 ${
                      exerciseTrack === "coaching"
                        ? "hero-cta-primary"
                        : "hero-cta-secondary"
                    }`}
                  >
                    <Compass size={16} aria-hidden="true" /> Coaching &amp; PNL · Cap. 14 (4 esercizi)
                  </Button>
                </div>
              </div>

              <div
                role="tabpanel"
                aria-live="polite"
                className="mt-10 grid grid-cols-1 md:grid-cols-2 gap-6"
              >
                {activeExercises.map((ex, idx) => {
                  const ExIcon = activeExerciseIcons[idx] || ListChecks;
                  return (
                    <article
                      key={`${exerciseTrack}-${ex.num}`}
                      className="rc-surface rounded-2xl border p-6 sm:p-7 text-left"
                    >
                      <div className="flex items-center justify-between gap-4 pb-4 border-b rc-border">
                        <div className="flex items-center gap-3">
                          <span className="rc-icon-tile w-10 h-10 rounded-lg flex items-center justify-center shrink-0">
                            <ExIcon size={18} aria-hidden="true" />
                          </span>
                          <span className="font-serif-cover text-2xl font-bold hero-gold tabular-nums">
                            Esercizio {ex.num}
                          </span>
                        </div>
                        <span className="font-mono text-xs hero-muted tabular-nums">
                          {ex.page}
                        </span>
                      </div>

                      <h3 className="font-serif-cover text-xl sm:text-2xl font-semibold hero-ivory mt-4">
                        {ex.title}
                      </h3>
                      <p className="hero-gold text-sm mt-2 leading-relaxed">
                        {ex.goal}
                      </p>

                      <ol className="mt-5 space-y-3">
                        {ex.steps.map((step, sIdx) => (
                          <li
                            key={step}
                            className="flex items-start gap-3 text-sm hero-body leading-relaxed"
                          >
                            <span className="font-mono text-xs hero-gold mt-0.5 shrink-0 tabular-nums">
                              {sIdx + 1}.
                            </span>
                            <span>{step}</span>
                          </li>
                        ))}
                      </ol>
                    </article>
                  );
                })}
              </div>
            </div>
          </section>

          {/* Sezione 5 — Fermati e Rifletti */}
          <section
            id="riflessioni"
            aria-label="Domande di riflessione"
            className="max-w-4xl mx-auto px-4 md:px-8 py-16 lg:py-24"
          >
            {/* Fermati e rifletti interactive card */}
            <div
              className="rc-surface-card rounded-2xl border p-7 sm:p-10 flex flex-col justify-between text-left"
              data-reveal
            >
              <div>
                <div className="flex items-center justify-between gap-3">
                  <div className="flex items-center gap-3">
                    <span className="rc-icon-tile w-10 h-10 rounded-lg flex items-center justify-center shrink-0">
                      <Feather size={18} aria-hidden="true" />
                    </span>
                    <p className="font-display text-xs uppercase tracking-[0.3em] hero-gold font-semibold">
                      Fermati e rifletti
                    </p>
                  </div>
                  <span className="font-mono text-xs hero-muted tabular-nums">
                    {reflectionIdx + 1} / {REFLECTION_PROMPTS.length}
                  </span>
                </div>
                <p className="hero-muted text-sm mt-3">
                  Al termine dei capitoli autobiografici il libro lascia uno
                  spazio silenzioso per ascoltare la propria storia.
                </p>

                <div
                  aria-live="polite"
                  className="mt-7 py-6 border-y rc-border"
                >
                  <p className="font-mono text-xs uppercase tracking-wider hero-gold flex items-center gap-2">
                    <span className="rc-icon-tile w-6 h-6 rounded inline-flex items-center justify-center shrink-0">
                      <BookMarked size={13} aria-hidden="true" />
                    </span>
                    <span>{activeReflection.source}</span>
                  </p>
                  <p className="mt-4 font-serif-editorial italic hero-ivory text-2xl sm:text-[1.75rem] leading-snug">
                    «{activeReflection.question}»
                  </p>
                </div>
              </div>

              <div className="mt-6 flex items-center justify-between gap-3">
                <Button
                  type="button"
                  variant="outline"
                  onClick={handlePrevReflection}
                  className="hero-cta-secondary border gap-2 whitespace-nowrap"
                >
                  <ArrowLeft size={16} aria-hidden="true" /> Precedente
                </Button>
                <Button
                  type="button"
                  variant="outline"
                  onClick={handleNextReflection}
                  className="hero-cta-secondary border gap-2 whitespace-nowrap"
                >
                  Prossima domanda <ArrowRight size={16} aria-hidden="true" />
                </Button>
              </div>
            </div>
          </section>

          {/* Sezione 6 — Conclusioni, Copertina & PDF del Libro, Contatti */}
          <section
            id="contatti"
            aria-label="Conclusioni e contatti dell'autore"
            className="rc-conclusions relative overflow-hidden border-t py-16 lg:py-24"
          >
            <svg
              aria-hidden="true"
              viewBox="0 0 420 220"
              className="hero-arcs-svg pointer-events-none absolute -top-10 -right-20 w-[340px] sm:w-[440px] h-auto opacity-70 rotate-180"
            >
              <path d="M -20 185 Q 170 40 340 215" strokeWidth="1.2" />
              <path d="M -35 210 Q 165 72 315 225" strokeWidth="1" />
            </svg>

            <div className="relative max-w-6xl mx-auto px-4 md:px-8">
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-center">
                {/* Interactive 3D book mockup built from the authentic wraparound cover */}
                <div className="lg:col-span-5" data-reveal>
                  <BookMockup3D
                    coverUrl={COVER_IMAGE_URL}
                    alt={EDITORIAL_MEDIA.coverShowcase.alt}
                  />
                </div>

                {/* Conclusions & Actions */}
                <div className="lg:col-span-7 text-center lg:text-left" data-reveal>
                  <p className="font-display text-xs uppercase tracking-[0.34em] hero-gold font-semibold">
                    Conclusioni · pp. 165–169
                  </p>
                  <h2
                    className="font-serif-cover text-3xl sm:text-4xl lg:text-[2.8rem] font-normal hero-ivory mt-4 leading-tight"
                    style={{ textWrap: "balance" }}
                  >
                    «Che cosa puoi fare tu, da oggi,{" "}
                    <span className="font-serif-editorial italic hero-gold">
                      con quello che hai?»
                    </span>
                  </h2>
                  <p className="mt-5 font-serif-editorial italic hero-body text-xl sm:text-2xl leading-relaxed">
                    Io ci ho messo sette anni per fare amicizia con il mio buio.
                    Tu, magari, puoi farlo prima.
                  </p>

                  {/* Primary conversion action */}
                  <div className="mt-8 flex flex-wrap items-center justify-center lg:justify-start gap-3">
                    <Link to="/acquista" className="inline-block">
                      <Button
                        variant="outline"
                        data-testid="bottom-order-btn"
                        className="hero-cta-primary h-14 px-8 border-2 font-bold text-base gap-2.5 whitespace-nowrap shadow-md hover:-translate-y-0.5 transition-transform"
                      >
                        <ShoppingBag size={18} aria-hidden="true" /> Ordina la tua copia
                      </Button>
                    </Link>
                  </div>
                </div>
              </div>

              {/* Authentic contact & social details from pages 2 & 167 */}
              <div
                id="social"
                className="mt-14 pt-10 border-t rc-border scroll-mt-24"
              >
                <div className="mb-6 text-center">
                  <p className="font-display text-xs uppercase tracking-[0.32em] hero-gold font-semibold">
                    Canali ufficiali
                  </p>
                  <h3 className="font-serif-cover text-2xl font-normal hero-ivory mt-1">
                    Segui Gian Luca Mazoni sui social
                  </h3>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-5 text-left">
                <a
                  href={`mailto:${AUTHOR_CONTACTS.email}`}
                  className="rc-surface rounded-xl border p-5 hover:rc-border-strong transition-colors flex items-start gap-4"
                >
                  <span className="rc-icon-tile w-10 h-10 rounded-lg flex items-center justify-center shrink-0">
                    <Mail size={18} aria-hidden="true" />
                  </span>
                  <div className="min-w-0">
                    <p className="font-display text-xs uppercase tracking-[0.26em] hero-gold font-semibold">
                      Email
                    </p>
                    <p className="hero-ivory font-medium mt-1.5 text-sm sm:text-base break-all">
                      {AUTHOR_CONTACTS.email}
                    </p>
                  </div>
                </a>

                <a
                  href={AUTHOR_CONTACTS.instagramUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="rc-surface rounded-xl border p-5 hover:rc-border-strong transition-colors flex items-start gap-4"
                >
                  <span className="rc-icon-tile w-10 h-10 rounded-lg flex items-center justify-center shrink-0">
                    <Instagram size={18} aria-hidden="true" />
                  </span>
                  <div className="min-w-0 flex-1">
                    <p className="font-display text-xs uppercase tracking-[0.26em] hero-gold font-semibold flex items-center justify-between gap-2">
                      <span>Instagram</span>
                      <ExternalLink size={13} aria-hidden="true" />
                    </p>
                    <p className="hero-ivory font-medium mt-1.5 text-sm sm:text-base">
                      {AUTHOR_CONTACTS.instagramLabel}
                    </p>
                  </div>
                </a>

                <a
                  href={AUTHOR_CONTACTS.facebookUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="rc-surface rounded-xl border p-5 hover:rc-border-strong transition-colors flex items-start gap-4"
                >
                  <span className="rc-icon-tile w-10 h-10 rounded-lg flex items-center justify-center shrink-0">
                    <Facebook size={18} aria-hidden="true" />
                  </span>
                  <div className="min-w-0 flex-1">
                    <p className="font-display text-xs uppercase tracking-[0.26em] hero-gold font-semibold flex items-center justify-between gap-2">
                      <span>Facebook</span>
                      <ExternalLink size={13} aria-hidden="true" />
                    </p>
                    <p className="hero-ivory font-medium mt-1.5 text-sm sm:text-base">
                      {AUTHOR_CONTACTS.facebookLabel}
                    </p>
                  </div>
                </a>
              </div>
            </div>
          </div>
        </section>
        </main>

        <footer role="contentinfo" className="rc-footer border-t">
          <div className="max-w-7xl mx-auto px-4 md:px-8 py-8 flex flex-col items-center justify-center text-center gap-3 text-sm">
            <p className="hero-muted">
              Copyright © Gian Luca Mazoni ·{" "}
              <span className="hero-ivory">Rinascita Cieca</span> · Pubblicato
              con{" "}
              <a
                href={AUTHOR_CONTACTS.publisherUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="hero-gold hover:underline"
              >
                {AUTHOR_CONTACTS.publisherName}
              </a>
            </p>
            <nav
              aria-label="Informative legali e GDPR"
              className="flex flex-wrap items-center justify-center gap-x-4 gap-y-1 text-xs hero-muted"
            >
              <Link
                to="/privacy"
                data-testid="footer-privacy-link"
                className="hover:hero-gold underline-offset-4 hover:underline transition-colors"
              >
                Privacy Policy
              </Link>
              <span aria-hidden="true">·</span>
              <Link
                to="/cookie-policy"
                data-testid="footer-cookie-link"
                className="hover:hero-gold underline-offset-4 hover:underline transition-colors"
              >
                Cookie Policy
              </Link>
              <span aria-hidden="true">·</span>
              <button
                type="button"
                onClick={openPreferences}
                data-testid="footer-manage-cookies-btn"
                className="hover:hero-gold underline-offset-4 hover:underline transition-colors bg-transparent border-0 p-0 cursor-pointer text-inherit font-inherit"
              >
                Gestisci cookie
              </button>
            </nav>
          </div>
        </footer>
      </div>

      {/* Book purchase direct order dialog */}
      <BookOrderDialog open={isOrderOpen} onOpenChange={setIsOrderOpen} />
    </div>
  );
}
