import React, { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { toast } from "sonner";
import { api, formatApiError } from "@/lib/api";
import { Button } from "@/components/ui/button";
import useReveal from "@/hooks/useReveal";
import { HeroMock } from "@/components/HeroMock";
import {
  ArrowRight, KanbanSquare, GitBranch, CreditCard, CalendarClock,
  ShieldCheck, Sparkles, Users, TrendingUp, LogIn, PhoneCall,
  CheckCircle2, Contrast, KeyRound, Accessibility, Loader2,
} from "lucide-react";

const HERO_WORDS = ["Il", "CRM", "italiano", "per", "team", "che"];
const STATS = [
  { value: "+2.400", label: "lead gestiti al mese" },
  { value: "24%", label: "conversione media" },
  { value: "< 30s", label: "per creare l'account" },
  { value: "AAA", label: "contrasto WCAG" },
];

const FEATURES = [
  { icon: KanbanSquare, title: "Lead Kanban", desc: "Trascina i lead tra fasi con drag-and-drop o frecce tastiera. Nessun lead perso, mai.", color: "#38BDF8" },
  { icon: GitBranch,    title: "Funnel Builder", desc: "Costruisci tunnel di vendita stile ClickFunnels con anteprima integrata e template pronti.", color: "#F59E0B" },
  { icon: CreditCard,   title: "Pagamenti",     desc: "Traccia pagamenti, fatture e stato incassi collegati a lead e clienti.", color: "#10B981" },
  { icon: CalendarClock,title: "Prenotazioni",  desc: "Modulo pubblico di prenotazione consulenze con selezione data e orario.", color: "#C084FC" },
  { icon: Users,        title: "Rubrica Clienti",desc: "CRUD completo con note attività per cliente e ricerca istantanea.", color: "#22D3EE" },
  { icon: TrendingUp,   title: "Dashboard KPI", desc: "Visite, conversioni, valore pipeline e fatturato in tempo reale.", color: "#FB923C" },
];

const A11Y = [
  { icon: Contrast,      label: "Modalità Alto Contrasto WCAG AAA" },
  { icon: KeyRound,      label: "Scorciatoie da tastiera (g d / g l / g f)" },
  { icon: Accessibility, label: "aria-live, aria-current, focus ring 4px" },
  { icon: ShieldCheck,   label: "Ottimizzato per screen reader" },
];

const PLANS = [
  { name: "Starter",     price: "€0",    period: "/mese", features: ["Fino a 50 lead", "1 utente", "Funnel base", "Community support"], cta: "Inizia gratis" },
  { name: "Pro",         price: "€39",   period: "/mese", features: ["Lead illimitati", "Fino a 5 utenti", "Funnel + template", "Prenotazioni & pagamenti"], highlight: true, cta: "Abbonati con Stripe", lookup_key: "pro_monthly" },
  { name: "Agenzia",     price: "€99",   period: "/mese", features: ["Multi-workspace", "Utenti illimitati", "Branding custom", "Priorità supporto"], cta: "Abbonati con Stripe", lookup_key: "agenzia_monthly" },
];

export default function Landing() {
  const [paying, setPaying] = useState(null);
  useReveal();
  useEffect(() => {
    document.title = "Nexus CRM — Il CRM italiano per team che chiudono";
  }, []);

  const subscribe = async (plan) => {
    setPaying(plan.lookup_key);
    try {
      const r = await api.post("/payments/checkout", { lookup_key: plan.lookup_key, origin_url: window.location.origin });
      window.location.href = r.data.checkout_url;
    } catch (e) {
      toast.error(formatApiError(e.response?.data?.detail));
      setPaying(null);
    }
  };

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100 grain overflow-x-hidden">
      <div className="relative z-10">
        {/* Nav */}
        <header
          role="banner"
          className="sticky top-0 z-40 backdrop-blur bg-slate-950/80 border-b border-slate-800"
        >
          <div className="max-w-7xl mx-auto px-4 md:px-8 py-4 flex items-center justify-between">
            <Link to="/" data-testid="landing-logo" className="flex items-baseline gap-2" aria-label="Nexus CRM home">
              <span className="font-display text-xs uppercase tracking-[0.4em] text-amber-500">Nexus</span>
              <span className="font-display text-2xl font-extrabold text-slate-50">CRM.</span>
            </Link>
            <nav aria-label="Navigazione principale" className="hidden md:flex items-center gap-6 text-sm">
              <a href="#features" data-testid="nav-features" className="text-slate-300 hover:text-amber-400 transition-colors focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-amber-400 rounded px-1">Funzionalità</a>
              <a href="#a11y" data-testid="nav-a11y" className="text-slate-300 hover:text-amber-400 transition-colors focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-amber-400 rounded px-1">Accessibilità</a>
              <a href="#pricing" data-testid="nav-pricing" className="text-slate-300 hover:text-amber-400 transition-colors focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-amber-400 rounded px-1">Prezzi</a>
              <Link to="/prenota" data-testid="nav-book" className="text-slate-300 hover:text-amber-400 transition-colors focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-amber-400 rounded px-1">Consulenza</Link>
            </nav>
            <div className="flex items-center gap-2">
              <Link to="/login">
                <Button
                  data-testid="landing-login-btn"
                  variant="outline"
                  className="bg-transparent border-2 border-white hover:bg-white/10 text-white gap-2"
                >
                  <LogIn size={16} /> Accedi
                </Button>
              </Link>
              <Link to="/register" className="hidden sm:inline-block">
                <Button
                  data-testid="landing-signup-btn"
                  variant="outline"
                  className="bg-transparent border-2 border-white hover:bg-white/10 text-white font-bold gap-2"
                >
                  Prova gratis <ArrowRight size={16} />
                </Button>
              </Link>
            </div>
          </div>
        </header>

        {/* Hero */}
        <section aria-label="Presentazione" className="relative overflow-hidden">
          <div className="absolute inset-0 hero-grid pointer-events-none" aria-hidden="true" />
          <div className="aurora absolute -top-40 -left-32 w-[42rem] h-[42rem] rounded-full bg-amber-500/20 blur-[120px] pointer-events-none" aria-hidden="true" />
          <div className="aurora-2 absolute top-20 -right-40 w-[38rem] h-[38rem] rounded-full bg-sky-500/15 blur-[120px] pointer-events-none" aria-hidden="true" />
          <div className="absolute bottom-0 left-1/2 -translate-x-1/2 w-[60rem] h-40 bg-fuchsia-500/10 blur-[100px] pointer-events-none" aria-hidden="true" />

          <div className="relative max-w-7xl mx-auto px-4 md:px-8 pt-16 lg:pt-24 pb-20 grid lg:grid-cols-2 gap-12 items-center">
            <div>
              <span className="hero-fade inline-flex items-center gap-2 px-3 py-1 rounded-full border-2 border-amber-500/40 bg-amber-500/10 text-amber-400 text-xs font-bold uppercase tracking-widest" style={{ "--d": "0ms" }}>
                <span className="pulse-dot relative w-1.5 h-1.5 rounded-full bg-amber-400 text-amber-400" />
                <Sparkles size={12} /> Nuovo · Funnel Builder 2.0 + Stripe
              </span>
              <h1
                data-testid="hero-title"
                className="font-display text-4xl sm:text-5xl lg:text-7xl font-extrabold text-slate-50 mt-6 leading-[1.02] tracking-tight"
              >
                {HERO_WORDS.map((w, i) => (
                  <React.Fragment key={w}>
                    <span className="hero-word" style={{ "--d": `${120 + i * 70}ms` }}>{w}</span>
                    {i === 2 ? <br /> : " "}
                  </React.Fragment>
                ))}
                <span className="hero-word relative text-amber-400" style={{ "--d": "560ms" }}>
                  chiudono
                  <svg className="absolute -bottom-2 left-0 w-full h-3" viewBox="0 0 200 12" preserveAspectRatio="none" aria-hidden="true">
                    <path d="M2 9 Q 50 2 100 8 T 198 6" fill="none" strokeWidth="4" strokeLinecap="round" style={{ stroke: "#F59E0B", opacity: 0.6 }} />
                  </svg>
                </span>{" "}
                <span className="hero-word" style={{ "--d": "640ms" }}>davvero.</span>
              </h1>
              <p className="hero-fade mt-7 text-slate-300 text-lg max-w-xl leading-relaxed" style={{ "--d": "750ms" }}>
                Gestisci clienti, pipeline lead, funnel drag-and-drop, pagamenti Stripe e prenotazioni
                consulenze in un'unica dashboard accessibile — anche per operatori non vedenti.
              </p>
              <div className="hero-fade mt-9 flex flex-wrap gap-3" style={{ "--d": "900ms" }}>
                <Link to="/register">
                  <Button
                    data-testid="hero-cta"
                    variant="outline"
                    className="h-13 px-7 py-3.5 bg-transparent border-2 border-white hover:bg-white/10 text-white font-bold text-base gap-2 hover:-translate-y-0.5 transition-[transform,background-color]"
                  >
                    Inizia gratis <ArrowRight size={18} />
                  </Button>
                </Link>
                <Link to="/prenota">
                  <Button
                    data-testid="hero-book"
                    variant="outline"
                    className="h-13 px-7 py-3.5 bg-transparent border-2 border-white hover:bg-white/10 text-white gap-2 hover:-translate-y-0.5 transition-[transform,background-color]"
                  >
                    <PhoneCall size={16} /> Parla con noi
                  </Button>
                </Link>
              </div>
              <ul className="hero-fade mt-9 flex flex-wrap gap-x-6 gap-y-2 text-sm text-slate-400" style={{ "--d": "1050ms" }}>
                <li className="flex items-center gap-2"><CheckCircle2 size={16} className="text-emerald-400" /> Nessuna carta richiesta</li>
                <li className="flex items-center gap-2"><CheckCircle2 size={16} className="text-emerald-400" /> Dati in EU</li>
                <li className="flex items-center gap-2"><CheckCircle2 size={16} className="text-emerald-400" /> WCAG AAA</li>
              </ul>
            </div>

            <HeroMock />
          </div>

          <div className="relative max-w-7xl mx-auto px-4 md:px-8 pb-16">
            <dl className="grid grid-cols-2 md:grid-cols-4 gap-px rounded-2xl overflow-hidden border-2 border-slate-800 bg-slate-800" data-testid="hero-stats">
              {STATS.map((s, i) => (
                <div key={s.label} className="bg-slate-950/90 p-5 md:p-6" data-reveal style={{ "--d": `${i * 100}ms` }}>
                  <dt className="text-xs uppercase tracking-widest text-slate-400 order-2">{s.label}</dt>
                  <dd className="font-display text-3xl md:text-4xl font-extrabold text-amber-400">{s.value}</dd>
                </div>
              ))}
            </dl>
          </div>
        </section>

        {/* Features */}
        <section id="features" aria-label="Funzionalità" className="max-w-7xl mx-auto px-4 md:px-8 py-16">
          <div className="max-w-2xl" data-reveal>
            <p className="text-xs uppercase tracking-[0.3em] text-amber-500 font-bold">Funzionalità</p>
            <h2 className="font-display text-3xl sm:text-4xl font-extrabold text-slate-50 mt-2">
              Tutto quello che serve al tuo team commerciale.
            </h2>
            <p className="text-slate-400 mt-3">
              Nessun tool sparso. Un unico posto per gestire l'intero ciclo lead → cliente → pagato.
            </p>
          </div>
          <div className="mt-10 grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {FEATURES.map((f, i) => (
              <article
                key={f.title}
                data-testid={`feature-${i}`}
                data-reveal
                style={{ "--d": `${(i % 3) * 120}ms` }}
                className="card-lift group rounded-xl border-2 border-slate-800 bg-slate-900/60 p-6 hover:border-amber-500/60 hover:bg-slate-900"
              >
                <div
                  className="w-11 h-11 rounded-lg flex items-center justify-center border-2 transition-transform duration-300 group-hover:scale-110 group-hover:-rotate-6"
                  style={{ borderColor: f.color, background: `${f.color}18` }}
                >
                  <f.icon size={20} style={{ color: f.color }} aria-hidden="true" />
                </div>
                <h3 className="font-display text-lg font-bold text-slate-100 mt-4">{f.title}</h3>
                <p className="text-slate-400 mt-1 text-sm leading-relaxed">{f.desc}</p>
              </article>
            ))}
          </div>
        </section>

        {/* Accessibility */}
        <section id="a11y" aria-label="Accessibilità" className="max-w-7xl mx-auto px-4 md:px-8 py-16">
          <div className="rounded-2xl border-2 border-amber-500/40 bg-gradient-to-br from-slate-900 via-slate-950 to-slate-900 p-8 lg:p-12 grid lg:grid-cols-2 gap-8 items-center" data-reveal="scale">
            <div data-reveal="left" style={{ "--d": "150ms" }}>
              <p className="text-xs uppercase tracking-[0.3em] text-amber-500 font-bold">Accessibilità</p>
              <h2 className="font-display text-3xl sm:text-4xl font-extrabold text-slate-50 mt-2">
                Pensato per <span className="text-amber-400">tutti.</span>
              </h2>
              <p className="text-slate-300 mt-3 leading-relaxed">
                Ogni interazione è raggiungibile da tastiera, ogni stato ha icona + testo,
                e la modalità Alto Contrasto porta il contrasto oltre 7:1 WCAG AAA.
              </p>
              <p className="mt-3 text-slate-400 text-sm">
                Scorciatoie: <kbd className="font-mono bg-slate-800 border border-slate-700 rounded px-1.5 py-0.5">g</kbd>
                <span className="mx-1">poi</span>
                <kbd className="font-mono bg-slate-800 border border-slate-700 rounded px-1.5 py-0.5">d</kbd>
                per Dashboard,
                <kbd className="mx-1 font-mono bg-slate-800 border border-slate-700 rounded px-1.5 py-0.5">g</kbd>
                <kbd className="font-mono bg-slate-800 border border-slate-700 rounded px-1.5 py-0.5">l</kbd>
                per Lead,
                <kbd className="mx-1 font-mono bg-slate-800 border border-slate-700 rounded px-1.5 py-0.5">?</kbd>
                per aiuto.
              </p>
            </div>
            <ul className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {A11Y.map((a, i) => (
                <li key={a.label} data-reveal="right" style={{ "--d": `${250 + i * 100}ms` }} className="card-lift flex items-start gap-3 p-4 rounded-lg bg-slate-950/60 border border-slate-800 hover:border-amber-500/50">
                  <a.icon size={18} className="text-amber-400 shrink-0 mt-0.5" aria-hidden="true" />
                  <span className="text-slate-200 text-sm">{a.label}</span>
                </li>
              ))}
            </ul>
          </div>
        </section>

        {/* Pricing */}
        <section id="pricing" aria-label="Prezzi" className="max-w-7xl mx-auto px-4 md:px-8 py-16">
          <div className="max-w-2xl" data-reveal>
            <p className="text-xs uppercase tracking-[0.3em] text-amber-500 font-bold">Prezzi</p>
            <h2 className="font-display text-3xl sm:text-4xl font-extrabold text-slate-50 mt-2">
              Un piano per ogni team.
            </h2>
            <p className="text-slate-400 mt-3">Pagamenti sicuri gestiti da Stripe. Disdici quando vuoi.</p>
          </div>
          <div className="mt-10 grid grid-cols-1 md:grid-cols-3 gap-4">
            {PLANS.map((p, i) => (
              <article
                key={p.name}
                data-testid={`plan-${i}`}
                data-reveal="scale"
                style={{ "--d": `${i * 140}ms` }}
                className={`card-lift rounded-xl border-2 p-6 flex flex-col ${p.highlight ? "border-amber-500 bg-amber-500/5 shadow-[0_0_0_4px_rgba(245,158,11,0.10)] md:-translate-y-2" : "border-slate-800 bg-slate-900/60"}`}
              >
                {p.highlight && (
                  <span className="inline-block text-[10px] font-bold uppercase tracking-widest text-slate-950 bg-amber-400 px-2 py-0.5 rounded self-start mb-3">
                    Più popolare
                  </span>
                )}
                <h3 className="font-display text-2xl font-extrabold text-slate-50">{p.name}</h3>
                <p className="mt-2 flex items-baseline gap-1">
                  <span className="font-display text-4xl font-extrabold text-slate-50">{p.price}</span>
                  <span className="text-slate-400 text-sm">{p.period}</span>
                </p>
                <ul className="mt-4 space-y-2 flex-1">
                  {p.features.map((f) => (
                    <li key={f} className="flex items-start gap-2 text-slate-300 text-sm">
                      <CheckCircle2 size={16} className="text-emerald-400 shrink-0 mt-0.5" aria-hidden="true" />
                      {f}
                    </li>
                  ))}
                </ul>
                {p.lookup_key ? (
                  <Button
                    data-testid={`plan-cta-${i}`}
                    onClick={() => subscribe(p)}
                    disabled={paying === p.lookup_key}
                    className={`mt-6 w-full h-11 font-bold gap-2 ${p.highlight ? "bg-amber-500 hover:bg-amber-400 text-slate-950" : "bg-slate-800 hover:bg-slate-700 text-slate-100"}`}
                  >
                    {paying === p.lookup_key ? <Loader2 size={16} className="animate-spin" /> : <CreditCard size={16} />} {p.cta}
                  </Button>
                ) : (
                  <Link to="/register" className="mt-6">
                    <Button
                      data-testid={`plan-cta-${i}`}
                      className="w-full h-11 font-bold bg-slate-800 hover:bg-slate-700 text-slate-100"
                    >
                      {p.cta}
                    </Button>
                  </Link>
                )}
              </article>
            ))}
          </div>
        </section>

        {/* CTA */}
        <section aria-label="Call to action" className="relative max-w-4xl mx-auto px-4 md:px-8 py-20 text-center" data-reveal="scale">
          <div className="absolute inset-x-0 top-1/2 -translate-y-1/2 h-64 bg-amber-500/10 blur-[100px] pointer-events-none" aria-hidden="true" />
          <h2 className="relative font-display text-3xl sm:text-4xl font-extrabold text-slate-50">
            Pronto a chiudere più deal?
          </h2>
          <p className="relative mt-3 text-slate-300">
            Crea l'account in 30 secondi. Nessuna carta, nessun impegno.
          </p>
          <div className="relative mt-6 flex flex-wrap justify-center gap-3">
            <Link to="/register">
              <Button data-testid="cta-signup" variant="outline" className="h-12 px-6 bg-transparent border-2 border-white hover:bg-white/10 text-white font-bold text-base gap-2">
                Inizia gratis <ArrowRight size={18} />
              </Button>
            </Link>
            <Link to="/login">
              <Button data-testid="cta-login" variant="outline" className="h-12 px-6 bg-transparent border-2 border-white hover:bg-white/10 text-white gap-2">
                <LogIn size={16} /> Ho già un account
              </Button>
            </Link>
          </div>
        </section>

        <footer role="contentinfo" className="border-t border-slate-800 mt-8">
          <div className="max-w-7xl mx-auto px-4 md:px-8 py-8 flex flex-wrap justify-between gap-4 text-sm text-slate-500">
            <p className="font-mono">© 2026 Nexus CRM · Costruito per l'accessibilità</p>
            <div className="flex gap-4">
              <Link to="/prenota" className="hover:text-slate-200">Prenota consulenza</Link>
              <Link to="/login" className="hover:text-slate-200">Accedi</Link>
            </div>
          </div>
        </footer>
      </div>
    </div>
  );
}
