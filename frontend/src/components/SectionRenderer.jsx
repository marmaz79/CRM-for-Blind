import React from "react";
import {
  Quote, Zap, Type, Image as ImageIcon, Video, Grid3x3, FormInput,
  MousePointerClick, DollarSign, HelpCircle, Minus, AlignEndHorizontal,
} from "lucide-react";

// Registry of section types + defaults used by PageBuilder & FunnelPreview
export const SECTION_TYPES = [
  {
    key: "hero", label: "Hero", icon: Zap,
    defaults: () => ({
      headline: "Trasforma i tuoi visitatori in clienti.",
      subheadline: "Sottotitolo persuasivo che spiega il valore in una riga.",
      cta: "Inizia ora",
      align: "left",
    }),
  },
  {
    key: "features", label: "Features", icon: Grid3x3,
    defaults: () => ({
      title: "Perché sceglierci",
      items: [
        { title: "Veloce",    desc: "Setup in 30 secondi." },
        { title: "Sicuro",    desc: "Dati crittografati end-to-end." },
        { title: "Scalabile", desc: "Cresce con il tuo team." },
      ],
    }),
  },
  {
    key: "text", label: "Testo", icon: Type,
    defaults: () => ({
      title: "Titolo sezione",
      body: "Scrivi qui il contenuto della sezione. Puoi descrivere il prodotto, la storia dell'azienda o dettagli tecnici.",
    }),
  },
  {
    key: "image", label: "Immagine", icon: ImageIcon,
    defaults: () => ({
      url: "https://images.unsplash.com/photo-1758518731296-20e24e58846f?w=1200&q=80",
      alt: "Immagine sezione",
      caption: "",
    }),
  },
  {
    key: "video", label: "Video", icon: Video,
    defaults: () => ({ url: "", caption: "" }),
  },
  {
    key: "form", label: "Form Opt-in", icon: FormInput,
    defaults: () => ({
      title: "Registrati per la demo",
      fields: ["Nome", "Email", "Telefono"],
      cta: "Invia richiesta",
    }),
  },
  {
    key: "cta", label: "Call to Action", icon: MousePointerClick,
    defaults: () => ({
      headline: "Pronto a iniziare?",
      subtext: "Nessuna carta richiesta.",
      cta: "Prova gratis",
    }),
  },
  {
    key: "testimonial", label: "Testimonianza", icon: Quote,
    defaults: () => ({
      quote: "Il miglior CRM che abbia mai usato. Ha triplicato i nostri lead.",
      author: "Mario Rossi",
      role: "CEO · Acme S.r.l.",
    }),
  },
  {
    key: "pricing", label: "Prezzi", icon: DollarSign,
    defaults: () => ({
      title: "Scegli il tuo piano",
      plans: [
        { name: "Base", price: "€9",  features: ["Fino a 50 lead", "1 utente"] },
        { name: "Pro",  price: "€29", features: ["Lead illimitati", "5 utenti", "Funnel builder"], highlight: true },
        { name: "Team", price: "€79", features: ["Utenti illimitati", "Priorità supporto"] },
      ],
    }),
  },
  {
    key: "faq", label: "FAQ", icon: HelpCircle,
    defaults: () => ({
      title: "Domande frequenti",
      items: [
        { q: "Posso cancellare quando voglio?", a: "Sì, nessun vincolo di durata." },
        { q: "I miei dati sono al sicuro?",     a: "Server EU, crittografia AES-256." },
      ],
    }),
  },
  {
    key: "spacer", label: "Spazio", icon: Minus,
    defaults: () => ({ height: 40 }),
  },
  {
    key: "footer", label: "Footer", icon: AlignEndHorizontal,
    defaults: () => ({ text: "© 2026 La tua azienda · Tutti i diritti riservati" }),
  },
];

export const getSectionType = (k) =>
  SECTION_TYPES.find((t) => t.key === k) || SECTION_TYPES[0];

/**
 * Read-only renderer used by canvas preview + FunnelPreview modal.
 * `variant`: "canvas" (compact) | "preview" (larger).
 */
export function SectionRenderer({ section, variant = "canvas" }) {
  const s = section || {};
  const isPreview = variant === "preview";
  const pad = isPreview ? "px-10 py-12" : "px-6 py-8";

  switch (s.type) {
    case "hero":
      return (
        <div className={`${pad} bg-gradient-to-br from-slate-800/60 to-slate-950 border-b`} style={{ textAlign: s.align || "left" }}>
          <h1 className={`font-display font-extrabold ${isPreview ? "text-4xl md:text-5xl" : "text-2xl md:text-3xl"} leading-tight`}>
            {s.headline || "Titolo Hero"}
          </h1>
          {s.subheadline && (
            <p className={`mt-4 ${isPreview ? "text-lg" : "text-sm"} opacity-80 max-w-2xl`}>
              {s.subheadline}
            </p>
          )}
          {s.cta && (
            <button className="mt-6 h-11 px-6 rounded-lg bg-amber-500 font-bold" style={{ color: "#0b1220" }}>
              {s.cta} →
            </button>
          )}
        </div>
      );

    case "features": {
      const items = Array.isArray(s.items) ? s.items : [];
      return (
        <div className={pad}>
          {s.title && <h2 className={`font-display font-bold ${isPreview ? "text-3xl" : "text-xl"} mb-6`}>{s.title}</h2>}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            {items.map((f, i) => (
              <div key={`${f.title || "feat"}-${i}`} className="rounded-lg border-2 p-4">
                <p className="font-display font-bold">{f.title}</p>
                <p className="text-sm opacity-75 mt-1">{f.desc}</p>
              </div>
            ))}
          </div>
        </div>
      );
    }

    case "text":
      return (
        <div className={pad}>
          {s.title && <h2 className={`font-display font-bold ${isPreview ? "text-3xl" : "text-xl"} mb-3`}>{s.title}</h2>}
          <p className={`${isPreview ? "text-base" : "text-sm"} opacity-85 whitespace-pre-line max-w-3xl leading-relaxed`}>
            {s.body}
          </p>
        </div>
      );

    case "image":
      return (
        <div className={pad}>
          {s.url ? (
            <img src={s.url} alt={s.alt || ""} className="w-full rounded-lg border-2 max-h-96 object-cover" loading="lazy" />
          ) : (
            <div className="w-full h-40 border-2 border-dashed rounded-lg flex items-center justify-center opacity-60">Nessuna immagine</div>
          )}
          {s.caption && <p className="text-center text-xs opacity-70 mt-2">{s.caption}</p>}
        </div>
      );

    case "video":
      return (
        <div className={pad}>
          {s.url ? (
            <div className="aspect-video rounded-lg overflow-hidden border-2 bg-black">
              <iframe title="Video" src={s.url.replace("watch?v=", "embed/")} className="w-full h-full" allow="autoplay; encrypted-media" allowFullScreen />
            </div>
          ) : (
            <div className="aspect-video border-2 border-dashed rounded-lg flex items-center justify-center opacity-60">Incolla l'URL del video</div>
          )}
          {s.caption && <p className="text-center text-xs opacity-70 mt-2">{s.caption}</p>}
        </div>
      );

    case "form": {
      const fields = Array.isArray(s.fields) ? s.fields : [];
      return (
        <div className={pad}>
          <div className="max-w-md mx-auto rounded-xl border-2 p-6">
            {s.title && <p className="font-display font-bold text-xl mb-4">{s.title}</p>}
            <div className="space-y-2">
              {fields.map((f, i) => (
                <input key={`${f}-${i}`} placeholder={f} className="w-full h-10 rounded-lg border-2 bg-transparent px-3 text-sm" readOnly />
              ))}
            </div>
            <button className="mt-4 w-full h-11 rounded-lg bg-amber-500 font-bold" style={{ color: "#0b1220" }}>
              {s.cta || "Invia"}
            </button>
          </div>
        </div>
      );
    }

    case "cta":
      return (
        <div className={`${pad} text-center`}>
          <h2 className={`font-display font-extrabold ${isPreview ? "text-3xl md:text-4xl" : "text-2xl"}`}>{s.headline}</h2>
          {s.subtext && <p className="opacity-75 mt-2">{s.subtext}</p>}
          {s.cta && (
            <button className="mt-6 h-12 px-8 rounded-lg bg-amber-500 font-bold text-base" style={{ color: "#0b1220" }}>
              {s.cta} →
            </button>
          )}
        </div>
      );

    case "testimonial":
      return (
        <div className={`${pad} text-center`}>
          <Quote className="mx-auto opacity-60" aria-hidden="true" />
          <p className={`${isPreview ? "text-xl" : "text-base"} italic max-w-2xl mx-auto mt-3`}>"{s.quote}"</p>
          <p className="mt-4 font-display font-bold">{s.author}</p>
          {s.role && <p className="text-xs opacity-70">{s.role}</p>}
        </div>
      );

    case "pricing": {
      const plans = Array.isArray(s.plans) ? s.plans : [];
      return (
        <div className={pad}>
          {s.title && <h2 className={`font-display font-bold ${isPreview ? "text-3xl" : "text-xl"} text-center mb-6`}>{s.title}</h2>}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            {plans.map((p, i) => (
              <div key={`${p.name || "plan"}-${i}`} className={`rounded-xl border-2 p-5 ${p.highlight ? "shadow-[0_0_0_3px_rgba(245,158,11,0.4)]" : ""}`}>
                <p className="font-display font-bold text-lg">{p.name}</p>
                <p className="font-display text-3xl font-extrabold mt-1">{p.price}</p>
                <ul className="mt-3 space-y-1 text-sm opacity-85">
                  {(p.features || []).map((f, j) => <li key={`${p.name}-${j}`}>• {f}</li>)}
                </ul>
              </div>
            ))}
          </div>
        </div>
      );
    }

    case "faq": {
      const items = Array.isArray(s.items) ? s.items : [];
      return (
        <div className={pad}>
          {s.title && <h2 className={`font-display font-bold ${isPreview ? "text-3xl" : "text-xl"} mb-4`}>{s.title}</h2>}
          <ul className="space-y-2 max-w-3xl">
            {items.map((it, i) => (
              <li key={`${it.q || "faq"}-${i}`} className="rounded-lg border-2 p-4">
                <p className="font-display font-bold">{it.q}</p>
                <p className="text-sm opacity-80 mt-1">{it.a}</p>
              </li>
            ))}
          </ul>
        </div>
      );
    }

    case "spacer":
      return <div style={{ height: Number(s.height) || 40 }} aria-hidden="true" />;

    case "footer":
      return (
        <div className={`${pad} text-center text-xs opacity-60 border-t`}>
          {s.text || "© Footer"}
        </div>
      );

    default:
      return <div className={`${pad} text-sm opacity-60`}>Sezione sconosciuta</div>;
  }
}
