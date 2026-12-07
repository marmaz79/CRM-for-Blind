import React, { useState } from "react";
import { Link } from "react-router-dom";
import { Button } from "@/components/ui/button";
import useReveal from "@/hooks/useReveal";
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
  Contrast,
  KeyRound,
  Accessibility,
  ShieldCheck,
  ChevronRight,
  ExternalLink,
  Heart,
  Layers,
  ListChecks,
  MessageSquareQuote,
  Anchor,
  Wrench,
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
} from "lucide-react";

const STAT_ICONS = [BookOpen, Layers, ListChecks, Accessibility];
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

const A11Y = [
  {
    icon: Contrast,
    label: "Contrasto > 7:1 (WCAG AAA)",
    desc: "Palette calibrata su blu notte profondo per una lettura riposante e nitida.",
  },
  {
    icon: KeyRound,
    label: "Navigazione 100% da tastiera",
    desc: "Scorciatoie globali, ordine logico del focus e anello ad alta visibilità.",
  },
  {
    icon: Accessibility,
    label: "Compatibile con Screen Reader",
    desc: "Struttura semantica, regioni aria-live e alternative testuali complete.",
  },
  {
    icon: ShieldCheck,
    label: "Zero distrazioni",
    desc: "Tipografia chiara e gerarchia pulita ispirata all'impaginato editoriale.",
  },
];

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
        className={`relative overflow-hidden rounded-xl border border-[#e5cc9b]/25 bg-[#0a1625] ${aspectClass}`}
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
          <div className="w-full h-full flex flex-col items-center justify-center gap-3 p-6 bg-gradient-to-br from-[#0e1f34] via-[#091523] to-[#132842] text-center">
            <span className="w-11 h-11 rounded-lg bg-[#e5cc9b] border border-[#e5cc9b] flex items-center justify-center">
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

  return (
    <div className="rinascita-page min-h-screen text-slate-100 grain overflow-x-hidden">
      <div className="relative z-10">
        {/* Nav */}
        <header
          role="banner"
          className="sticky top-0 z-40 backdrop-blur bg-[#08121e]/88 border-b border-[#e5cc9b]/15"
        >
          <div className="max-w-7xl mx-auto px-4 md:px-8 py-4 flex items-center justify-between gap-4">
            <Link
              to="/"
              data-testid="landing-logo"
              className="flex items-baseline gap-2 whitespace-nowrap shrink-0"
              aria-label="Rinascita Cieca — Home"
            >
              <span className="font-serif-cover text-xl sm:text-2xl font-normal hero-ivory">
                Rinascita
              </span>
              <span className="font-serif-editorial italic text-xl sm:text-2xl font-normal hero-gold">
                Cieca
              </span>
            </Link>

            <nav
              aria-label="Navigazione principale"
              className="hidden md:flex items-center gap-6 text-sm"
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

            <div className="flex items-center gap-2 shrink-0">
              <Link to="/login">
                <Button
                  data-testid="landing-login-btn"
                  variant="outline"
                  className="hero-cta-secondary border-2 gap-2 whitespace-nowrap"
                >
                  <LogIn size={16} aria-hidden="true" /> Accedi
                </Button>
              </Link>
              <Link to="/register" className="hidden sm:inline-block">
                <Button
                  data-testid="landing-signup-btn"
                  variant="outline"
                  className="hero-cta-primary border-2 font-bold gap-2 whitespace-nowrap"
                >
                  Registrati <ArrowRight size={16} aria-hidden="true" />
                </Button>
              </Link>
            </div>
          </div>
        </header>

        <main id="main">
          {/* Hero — Rinascita Cieca */}
          <section
            aria-label="Presentazione — Rinascita Cieca di Gian Luca Mazoni"
            className="hero-rinascita relative overflow-hidden border-b border-[#e5cc9b]/15"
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

            {/* Subtle vertical spine hairline on desktop */}
            <div
              aria-hidden="true"
              className="hidden lg:block pointer-events-none absolute top-12 bottom-32 left-1/2 -translate-x-1/2 w-px bg-gradient-to-b from-transparent via-[#e5cc9b]/20 to-transparent"
            />

            <div className="relative max-w-7xl mx-auto px-4 md:px-8 pt-10 sm:pt-12 lg:pt-16 pb-12 lg:pb-16">
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-14 items-center">
                {/* Front-cover focal column */}
                <div className="lg:col-span-6 lg:col-start-7 lg:row-start-1 flex flex-col items-center text-center">
                  <p
                    className="hero-fade font-display text-xs sm:text-sm uppercase tracking-[0.34em] hero-ivory font-medium"
                    style={{ "--d": "0ms" }}
                  >
                    Gian Luca Mazoni
                  </p>

                  <h1
                    data-testid="hero-title"
                    className="mt-3 sm:mt-4 leading-[0.94] tracking-tight"
                  >
                    <span
                      className="hero-word font-serif-cover font-normal hero-ivory block text-5xl sm:text-6xl lg:text-[4.65rem]"
                      style={{ "--d": "100ms" }}
                    >
                      Rinascita
                    </span>
                    <span
                      className="hero-word font-serif-editorial italic font-normal hero-gold block text-5xl sm:text-6xl lg:text-[4.85rem] -mt-1"
                      style={{ "--d": "220ms" }}
                    >
                      Cieca
                    </span>
                  </h1>

                  {/* Portrait + Lighthouse + Concentric Golden Arcs from attached cover */}
                  <div
                    className="hero-fade relative my-3 sm:my-4 w-full flex items-center justify-center"
                    style={{ "--d": "340ms" }}
                  >
                    <div
                      aria-hidden="true"
                      className="pointer-events-none absolute w-[320px] sm:w-[400px] h-[300px] sm:h-[360px] rounded-full bg-[radial-gradient(circle,rgba(130,170,210,0.22)_0%,rgba(28,52,78,0.08)_48%,transparent_72%)]"
                    />
                    {!coverImgFailed ? (
                      <figure className="hero-cover-portrait-frame m-0">
                        <img
                          src={COVER_IMAGE_URL}
                          alt="Ritratto di Gian Luca Mazoni con occhiali da sole riflettenti davanti a un faro in pietra sul mare, incorniciato da doppi archi dorati"
                          referrerPolicy="no-referrer"
                          onError={() => setCoverImgFailed(true)}
                          className="hero-cover-portrait-img"
                        />
                      </figure>
                    ) : (
                      <div className="hero-cover-portrait-frame flex items-center justify-center rounded-full border border-[#e5cc9b]/30 bg-[#0d1d30]">
                        <span className="font-serif-editorial italic text-2xl hero-gold px-6">
                          Rinascita Cieca
                        </span>
                      </div>
                    )}
                  </div>

                  <p
                    className="hero-fade font-serif-cover font-bold hero-gold text-xl sm:text-2xl lg:text-[1.65rem] leading-snug max-w-md"
                    style={{ "--d": "460ms", textWrap: "balance" }}
                  >
                    Abbracciare il buio
                    <br />
                    con resilienza e successo
                  </p>
                </div>

                {/* Back-cover editorial narrative & CTAs column */}
                <div className="lg:col-span-6 lg:col-start-1 lg:row-start-1 max-w-xl mx-auto lg:mx-0 text-center lg:text-left">
                  <p
                    className="hero-fade hero-body text-base sm:text-[1.0625rem] leading-relaxed"
                    style={{ "--d": "260ms" }}
                  >
                    Ci sono notizie che dividono la vita in un prima e un dopo. A
                    diciannove anni, Gian Luca Mazoni riceve la diagnosi di
                    retinite pigmentosa. Dopo sette anni di rabbia e rifiuto, una
                    domanda cambia la sua prospettiva:
                  </p>

                  <blockquote
                    className="hero-fade my-5 sm:my-6 font-serif-editorial italic hero-gold text-3xl sm:text-[2.15rem] leading-tight"
                    style={{ "--d": "380ms" }}
                  >
                    «Cosa posso fare adesso?»
                  </blockquote>

                  <p
                    className="hero-fade hero-body text-base sm:text-[1.0625rem] leading-relaxed"
                    style={{ "--d": "480ms" }}
                  >
                    Un racconto di rinascita, autonomia e crescita personale,
                    accompagnato da riflessioni ed esercizi di mindfulness,
                    coaching e PNL per riscoprire le proprie risorse.
                  </p>

                  {/* Hairline L'AUTORE divider matching the cover */}
                  <div
                    className="hero-fade flex items-center gap-4 my-6 sm:my-7"
                    style={{ "--d": "580ms" }}
                  >
                    <span className="h-px flex-1 hero-rule" aria-hidden="true" />
                    <span className="font-display text-xs uppercase tracking-[0.32em] hero-gold font-semibold shrink-0">
                      L&apos;Autore
                    </span>
                    <span
                      className="h-px flex-1 hero-rule-right"
                      aria-hidden="true"
                    />
                  </div>

                  <p
                    className="hero-fade hero-muted text-sm sm:text-[0.95rem] leading-relaxed"
                    style={{ "--d": "660ms" }}
                  >
                    <strong className="hero-ivory font-semibold">
                      Gian Luca Mazoni
                    </strong>{" "}
                    ha ricostruito la propria autonomia dopo la perdita della
                    vista. Ha conseguito il diploma di ragioneria, lavorato come
                    centralinista e maturato esperienze come docente. Appassionato
                    di crescita personale, condivide in questo libro gli strumenti
                    che hanno accompagnato il suo percorso.
                  </p>

                  <div
                    className="hero-fade mt-8 flex flex-wrap items-center justify-center lg:justify-start gap-3"
                    style={{ "--d": "760ms" }}
                  >
                    <Link to="/register">
                      <Button
                        data-testid="hero-cta"
                        variant="outline"
                        className="hero-cta-primary h-12 px-7 py-3 border-2 font-bold text-base gap-2 whitespace-nowrap hover:-translate-y-0.5 transition-[transform,background-color]"
                      >
                        Registrati gratis <ArrowRight size={18} aria-hidden="true" />
                      </Button>
                    </Link>
                    <Link to="/prenota">
                      <Button
                        data-testid="hero-book"
                        variant="outline"
                        className="hero-cta-secondary h-12 px-7 py-3 border-2 font-semibold text-base gap-2 whitespace-nowrap hover:-translate-y-0.5 transition-[transform,background-color]"
                      >
                        <PhoneCall size={16} aria-hidden="true" /> Prenota consulenza
                      </Button>
                    </Link>
                  </div>

                  <p
                    className="hero-fade mt-6 text-xs sm:text-sm hero-muted tracking-wide"
                    style={{ "--d": "860ms" }}
                  >
                    Pubblicato con Bookness · 170 pagine · Accessibilità WCAG AAA
                  </p>
                </div>
              </div>
            </div>

            <div className="relative max-w-7xl mx-auto px-4 md:px-8 pb-14">
              <dl
                className="grid grid-cols-2 md:grid-cols-4 gap-px rounded-2xl overflow-hidden border border-[#e5cc9b]/25 bg-[#e5cc9b]/15"
                data-testid="hero-stats"
              >
                {BOOK_STATS.map((s, i) => {
                  const StatIcon = STAT_ICONS[i] || BookOpen;
                  return (
                    <div
                      key={s.label}
                      className="bg-[#091523]/95 p-5 md:p-6 text-center md:text-left flex flex-col md:flex-row items-center md:items-start gap-3.5"
                      data-reveal
                      style={{ "--d": `${i * 100}ms` }}
                    >
                      <span className="w-10 h-10 rounded-lg bg-[#e5cc9b] border border-[#e5cc9b] flex items-center justify-center shrink-0">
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

          {/* Sezione 1 — Dedica & Introduzione */}
          <section
            id="introduzione"
            aria-label="Dedica e introduzione del libro"
            className="relative max-w-7xl mx-auto px-4 md:px-8 py-16 lg:py-24"
          >
            {/* Dedica */}
            <div
              className="max-w-2xl mx-auto text-center pb-14 border-b border-[#e5cc9b]/15"
              data-reveal
            >
              <div className="flex items-center justify-center gap-4">
                <span className="h-px w-14 hero-rule" aria-hidden="true" />
                <span className="w-9 h-9 rounded-full bg-[#e5cc9b] border border-[#e5cc9b] flex items-center justify-center shrink-0">
                  <Heart size={16} aria-hidden="true" />
                </span>
                <span className="h-px w-14 hero-rule-right" aria-hidden="true" />
              </div>
              <p className="mt-4 font-display text-xs uppercase tracking-[0.34em] hero-gold font-semibold">
                Dedica
              </p>
              <p className="mt-3 font-serif-editorial italic hero-ivory text-2xl sm:text-3xl lg:text-[2.1rem] leading-relaxed">
                «Mamma, questo libro è dedicato a te. Grazie di tutto.»
              </p>
            </div>

            {/* Introduzione */}
            <div className="mt-14 grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-14 items-start">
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

                <blockquote className="mt-6 py-4 border-y border-[#e5cc9b]/25 text-left font-serif-editorial italic hero-gold text-xl sm:text-2xl leading-relaxed">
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
                      className="rounded-xl border border-[#e5cc9b]/20 bg-[#0b1827]/85 p-6 text-left"
                    >
                      <div className="flex items-start gap-4">
                        <span className="w-11 h-11 rounded-lg bg-[#e5cc9b] border border-[#e5cc9b] flex items-center justify-center shrink-0 mt-0.5">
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
            className="border-y border-[#e5cc9b]/15 bg-[#0a1625]/70 py-16 lg:py-24"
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
                            : "border-[#e5cc9b]/15 bg-[#091523]/70 hover:border-[#e5cc9b]/45"
                        }`}
                      >
                        <div className="flex items-center gap-3 min-w-0">
                          <span
                            className={`w-9 h-9 rounded-md flex items-center justify-center shrink-0 border transition-colors ${
                              isActive
                                ? "bg-[#e5cc9b] border-[#e5cc9b]"
                                : "bg-[#e5cc9b]/85 border-[#e5cc9b]/60"
                            }`}
                          >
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
                  className="lg:col-span-7 rounded-2xl border border-[#e5cc9b]/30 bg-[#091523] p-7 sm:p-10 text-left flex flex-col justify-between min-h-[440px]"
                >
                  <div>
                    <div className="flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-[#e5cc9b]/15">
                      <div className="flex items-center gap-3">
                        <span className="w-10 h-10 rounded-lg bg-[#e5cc9b] border border-[#e5cc9b] flex items-center justify-center shrink-0">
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

                    <blockquote className="mt-7 py-4 border-y border-[#e5cc9b]/25 font-serif-editorial italic hero-gold text-2xl leading-snug flex items-start gap-3">
                      <span className="w-8 h-8 rounded-md bg-[#e5cc9b] flex items-center justify-center shrink-0 mt-0.5">
                        <Quote size={15} aria-hidden="true" />
                      </span>
                      <span>{activeChapter.quote}</span>
                    </blockquote>

                    {/* End-of-chapter Fermati e rifletti prompt */}
                    <div className="mt-7 rounded-xl border border-[#e5cc9b]/20 bg-[#0c1b2d] p-5">
                      <div className="flex items-center gap-2.5">
                        <span className="w-7 h-7 rounded-md bg-[#e5cc9b] flex items-center justify-center shrink-0">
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

                  <div className="mt-8 pt-5 border-t border-[#e5cc9b]/15 flex items-center justify-between gap-3">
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
                    className="rounded-2xl border border-[#e5cc9b]/22 bg-[#0b1827]/90 p-6 sm:p-7 text-left flex flex-col justify-between"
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
                        <span className="w-11 h-11 rounded-lg bg-[#e5cc9b] border border-[#e5cc9b] flex items-center justify-center shrink-0">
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

                      <blockquote className="mt-5 py-3.5 border-y border-[#e5cc9b]/22 font-serif-editorial italic hero-ivory text-lg leading-snug">
                        {tool.quote}
                      </blockquote>

                      <ul className="mt-5 space-y-2.5">
                        {tool.highlights.map((point) => (
                          <li
                            key={point}
                            className="hero-muted text-sm flex items-start gap-2.5"
                          >
                            <span className="w-5 h-5 rounded-full bg-[#e5cc9b] flex items-center justify-center shrink-0 mt-0.5">
                              <CheckCircle2 size={13} aria-hidden="true" />
                            </span>
                            <span>{point}</span>
                          </li>
                        ))}
                      </ul>
                    </div>

                    <p className="mt-5 pt-4 border-t border-[#e5cc9b]/10 text-xs hero-muted leading-relaxed">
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
            className="border-y border-[#e5cc9b]/15 bg-[#0a1625]/70 py-16 lg:py-24"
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
                      className="rounded-2xl border border-[#e5cc9b]/22 bg-[#091523] p-6 sm:p-7 text-left"
                    >
                      <div className="flex items-center justify-between gap-4 pb-4 border-b border-[#e5cc9b]/15">
                        <div className="flex items-center gap-3">
                          <span className="w-10 h-10 rounded-lg bg-[#e5cc9b] border border-[#e5cc9b] flex items-center justify-center shrink-0">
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

          {/* Sezione 5 — Fermati e Rifletti & Accessibilità */}
          <section
            id="riflessioni"
            aria-label="Domande di riflessione e accessibilità"
            className="max-w-7xl mx-auto px-4 md:px-8 py-16 lg:py-24"
          >
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-stretch">
              {/* Fermati e rifletti interactive card */}
              <div
                className="lg:col-span-6 rounded-2xl border border-[#e5cc9b]/30 bg-[#0b1827] p-7 sm:p-9 flex flex-col justify-between text-left"
                data-reveal
              >
                <div>
                  <div className="flex items-center justify-between gap-3">
                    <div className="flex items-center gap-3">
                      <span className="w-10 h-10 rounded-lg bg-[#e5cc9b] border border-[#e5cc9b] flex items-center justify-center shrink-0">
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
                    className="mt-7 py-6 border-y border-[#e5cc9b]/20"
                  >
                    <p className="font-mono text-xs uppercase tracking-wider hero-gold flex items-center gap-2">
                      <span className="w-6 h-6 rounded bg-[#e5cc9b] inline-flex items-center justify-center shrink-0">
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

              {/* Accessibilità & Autonomia digitale */}
              <div
                id="a11y"
                className="lg:col-span-6 rounded-2xl border border-[#e5cc9b]/25 bg-[#091523] p-7 sm:p-9 text-left flex flex-col justify-between"
                data-reveal
              >
                <div>
                  <div className="flex items-center gap-3">
                    <span className="w-10 h-10 rounded-lg bg-[#e5cc9b] border border-[#e5cc9b] flex items-center justify-center shrink-0">
                      <Accessibility size={18} aria-hidden="true" />
                    </span>
                    <p className="font-display text-xs uppercase tracking-[0.3em] hero-gold font-semibold">
                      Accessibilità e autonomia
                    </p>
                  </div>
                  <h2 className="font-serif-cover text-2xl sm:text-3xl font-normal hero-ivory mt-3">
                    Pensato per{" "}
                    <span className="font-serif-editorial italic hero-gold">
                      essere vissuto da tutti.
                    </span>
                  </h2>
                  <p className="hero-muted text-sm sm:text-base mt-3 leading-relaxed">
                    Come nel percorso raccontato nel libro — dagli screen reader
                    al computer fino all&apos;autonomia digitale — ogni sezione
                    rispetta il contrasto WCAG AAA, la lettura vocale e la
                    navigazione da tastiera.
                  </p>

                  <ul className="mt-6 grid grid-cols-1 sm:grid-cols-2 gap-3">
                    {A11Y.map((a) => (
                      <li
                        key={a.label}
                        className="flex items-start gap-3 p-3.5 rounded-lg bg-[#0c1b2d] border border-[#e5cc9b]/15"
                      >
                        <span className="w-8 h-8 rounded-md bg-[#e5cc9b] border border-[#e5cc9b] flex items-center justify-center shrink-0 mt-0.5">
                          <a.icon size={16} aria-hidden="true" />
                        </span>
                        <span className="hero-body text-sm leading-snug">
                          {a.label}
                        </span>
                      </li>
                    ))}
                  </ul>
                </div>

                <div className="mt-6 pt-5 border-t border-[#e5cc9b]/15 flex flex-wrap items-center justify-between gap-3 text-sm">
                  <span className="hero-muted inline-flex items-center gap-2">
                    <span className="w-6 h-6 rounded bg-[#e5cc9b] inline-flex items-center justify-center shrink-0">
                      <Keyboard size={14} aria-hidden="true" />
                    </span>
                    <span>
                      Premi{" "}
                      <kbd className="font-mono bg-[#e5cc9b] border border-[#e5cc9b] rounded px-1.5 py-0.5">
                        ?
                      </kbd>{" "}
                      per le scorciatoie da tastiera.
                    </span>
                  </span>
                  <Link
                    to="/scorciatoie"
                    className="hero-gold hover:underline font-semibold inline-flex items-center gap-1"
                  >
                    Guida scorciatoie <ArrowRight size={14} aria-hidden="true" />
                  </Link>
                </div>
              </div>
            </div>
          </section>

          {/* Sezione 6 — Conclusioni, Copertina & PDF del Libro, Contatti */}
          <section
            id="contatti"
            aria-label="Conclusioni e contatti dell'autore"
            className="relative overflow-hidden border-t border-[#e5cc9b]/20 bg-gradient-to-b from-[#0b1827] via-[#091523] to-[#08121e] py-16 lg:py-24"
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
                {/* Authentic full book cover edition plate */}
                <div className="lg:col-span-5" data-reveal>
                  <EditorialFigure
                    src={COVER_IMAGE_URL}
                    alt={EDITORIAL_MEDIA.coverShowcase.alt}
                    caption={EDITORIAL_MEDIA.coverShowcase.caption}
                    aspectClass="aspect-[4/3]"
                    fallbackTitle="Rinascita Cieca — Copertina"
                    FallbackIcon={BookOpen}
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

                  {/* Primary conversion & PDF actions */}
                  <div className="mt-8 flex flex-wrap items-center justify-center lg:justify-start gap-3">
                    <a
                      href={BOOK_PDF_URL}
                      target="_blank"
                      rel="noopener noreferrer"
                      data-testid="book-pdf-link"
                    >
                      <Button
                        variant="outline"
                        className="hero-cta-primary h-12 px-7 border-2 font-bold text-base gap-2 whitespace-nowrap"
                      >
                        <FileText size={17} aria-hidden="true" /> Apri l&apos;impaginato PDF
                      </Button>
                    </a>
                    <Link to="/prenota">
                      <Button
                        data-testid="cta-book"
                        variant="outline"
                        className="hero-cta-secondary h-12 px-7 border-2 font-semibold text-base gap-2 whitespace-nowrap"
                      >
                        <PhoneCall size={16} aria-hidden="true" /> Prenota consulenza
                      </Button>
                    </Link>
                    <Link to="/register">
                      <Button
                        data-testid="cta-signup"
                        variant="outline"
                        className="hero-cta-secondary h-12 px-7 border-2 font-semibold text-base gap-2 whitespace-nowrap"
                      >
                        Registrati <ArrowRight size={16} aria-hidden="true" />
                      </Button>
                    </Link>
                  </div>
                </div>
              </div>

              {/* Authentic contact details from pages 2 & 167 */}
              <div className="mt-14 pt-10 border-t border-[#e5cc9b]/15 grid grid-cols-1 sm:grid-cols-3 gap-5 text-left">
                <a
                  href={`mailto:${AUTHOR_CONTACTS.email}`}
                  className="rounded-xl border border-[#e5cc9b]/20 bg-[#091523]/90 p-5 hover:border-[#e5cc9b]/60 transition-colors flex items-start gap-4"
                >
                  <span className="w-10 h-10 rounded-lg bg-[#e5cc9b] border border-[#e5cc9b] flex items-center justify-center shrink-0">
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
                  className="rounded-xl border border-[#e5cc9b]/20 bg-[#091523]/90 p-5 hover:border-[#e5cc9b]/60 transition-colors flex items-start gap-4"
                >
                  <span className="w-10 h-10 rounded-lg bg-[#e5cc9b] border border-[#e5cc9b] flex items-center justify-center shrink-0">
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
                  className="rounded-xl border border-[#e5cc9b]/20 bg-[#091523]/90 p-5 hover:border-[#e5cc9b]/60 transition-colors flex items-start gap-4"
                >
                  <span className="w-10 h-10 rounded-lg bg-[#e5cc9b] border border-[#e5cc9b] flex items-center justify-center shrink-0">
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
          </section>
        </main>

        <footer
          role="contentinfo"
          className="border-t border-[#e5cc9b]/15 bg-[#07101b]"
        >
          <div className="max-w-7xl mx-auto px-4 md:px-8 py-8 flex flex-wrap items-center justify-between gap-4 text-sm">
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
            <div className="flex flex-wrap gap-5">
              <Link to="/prenota" className="hero-muted hover:hero-gold">
                Prenota consulenza
              </Link>
              <Link to="/scorciatoie" className="hero-muted hover:hero-gold">
                Scorciatoie
              </Link>
              <Link to="/login" className="hero-muted hover:hero-gold">
                Accedi
              </Link>
              <Link to="/register" className="hero-muted hover:hero-gold">
                Registrati
              </Link>
            </div>
          </div>
        </footer>
      </div>
    </div>
  );
}
