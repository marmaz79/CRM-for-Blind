import React, { useEffect, useMemo, useRef, useState } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
import {
  X, Save, Trash2, ChevronUp, ChevronDown, Copy as CopyIcon,
  GripVertical, Plus, Sparkles, Eye,
} from "lucide-react";
import { SECTION_TYPES, getSectionType, SectionRenderer } from "@/components/SectionRenderer";

const uid = () => Math.random().toString(36).slice(2, 10);

/**
 * Full-screen page builder modal.
 * Props: open, onClose, stepTitle, sections, onSave(newSections)
 */
export default function PageBuilder({ open, onClose, stepTitle, sections: initialSections, onSave }) {
  const [sections, setSections] = useState(initialSections || []);
  const [activeIdx, setActiveIdx] = useState(0);
  const [dragFrom, setDragFrom] = useState(null); // {kind:"palette"|"section", key/idx}
  const [overIdx, setOverIdx] = useState(null);
  const [live, setLive] = useState("");
  const canvasRef = useRef(null);

  useEffect(() => {
    if (open) {
      setSections(initialSections || []);
      setActiveIdx(0);
    }
  }, [open, initialSections]);

  useEffect(() => {
    if (!open) return;
    const onKey = (e) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open, onClose]);

  const addSectionAt = (typeKey, index) => {
    const t = getSectionType(typeKey);
    const newSec = { id: uid(), type: t.key, ...t.defaults() };
    setSections((s) => {
      const c = [...s];
      c.splice(index, 0, newSec);
      return c;
    });
    setActiveIdx(index);
    setLive(`Sezione "${t.label}" aggiunta.`);
    toast.success(`Sezione "${t.label}" aggiunta.`);
  };

  const updateSection = (idx, patch) => {
    setSections((s) => s.map((x, i) => (i === idx ? { ...x, ...patch } : x)));
  };

  const duplicateSection = (idx) => {
    setSections((s) => {
      const c = [...s];
      c.splice(idx + 1, 0, { ...c[idx], id: uid() });
      return c;
    });
    setLive("Sezione duplicata.");
  };

  const deleteSection = (idx) => {
    setSections((s) => s.filter((_, i) => i !== idx));
    setActiveIdx((cur) => Math.max(0, Math.min(cur, sections.length - 2)));
    setLive("Sezione eliminata.");
  };

  const moveSection = (from, to) => {
    if (to < 0 || to >= sections.length || from === to) return;
    setSections((s) => {
      const c = [...s];
      const [it] = c.splice(from, 1);
      c.splice(to, 0, it);
      return c;
    });
    setActiveIdx(to);
    setLive(`Sezione spostata in posizione ${to + 1}.`);
  };

  // Drag handlers ---------
  const onPaletteDragStart = (e, key) => {
    setDragFrom({ kind: "palette", key });
    e.dataTransfer.effectAllowed = "copy";
    e.dataTransfer.setData("text/plain", `palette:${key}`);
  };
  const onSectionDragStart = (e, idx) => {
    setDragFrom({ kind: "section", idx });
    e.dataTransfer.effectAllowed = "move";
    e.dataTransfer.setData("text/plain", `section:${idx}`);
  };
  const onZoneDragOver = (e, i) => {
    e.preventDefault();
    setOverIdx(i);
  };
  const onZoneDrop = (e, i) => {
    e.preventDefault();
    if (!dragFrom) return;
    if (dragFrom.kind === "palette") {
      addSectionAt(dragFrom.key, i);
    } else if (dragFrom.kind === "section") {
      moveSection(dragFrom.idx, i > dragFrom.idx ? i - 1 : i);
    }
    setDragFrom(null);
    setOverIdx(null);
  };
  const onDragEnd = () => { setDragFrom(null); setOverIdx(null); };

  const active = sections[activeIdx];

  const handleSave = () => {
    onSave?.(sections);
    toast.success("Pagina salvata.");
    onClose();
  };

  const totalSections = sections.length;

  if (!open) return null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="pb-title"
      data-testid="pagebuilder-modal"
      className="fixed inset-0 z-[70] bg-slate-950 flex flex-col"
    >
      <div aria-live="polite" className="sr-only">{live}</div>

      {/* Top bar */}
      <header className="flex items-center justify-between gap-4 px-4 md:px-6 py-3 border-b-2 bg-slate-950">
        <div className="min-w-0 flex items-center gap-3">
          <div className="p-2 rounded-lg border-2 bg-amber-500/10">
            <Sparkles size={16} className="text-amber-400" aria-hidden="true" />
          </div>
          <div className="min-w-0">
            <p className="text-[10px] uppercase tracking-widest font-bold opacity-70">Page Builder</p>
            <p id="pb-title" className="font-display font-bold text-sm truncate">
              {stepTitle} · {totalSections} {totalSections === 1 ? "sezione" : "sezioni"}
            </p>
          </div>
        </div>
        <div className="flex items-center gap-2">
          <span className="hidden md:inline text-xs font-mono opacity-60">
            Trascina dal pannello · Esc per chiudere
          </span>
          <Button
            data-testid="pagebuilder-save-btn"
            onClick={handleSave}
            className="bg-amber-500 hover:bg-amber-400 font-bold gap-2"
            style={{ color: "#0b1220" }}
          >
            <Save size={16} /> Salva pagina
          </Button>
          <Button
            data-testid="pagebuilder-close-btn"
            onClick={onClose}
            variant="outline"
            className="gap-2"
            aria-label="Chiudi editor pagina"
          >
            <X size={16} /> Chiudi
          </Button>
        </div>
      </header>

      {/* 3-column workspace */}
      <div className="flex-1 min-h-0 grid grid-cols-1 md:grid-cols-[220px_1fr_280px]">
        {/* Palette */}
        <aside
          data-testid="section-palette"
          aria-label="Palette sezioni"
          className="border-r-2 bg-slate-900/60 p-3 overflow-y-auto"
        >
          <p className="text-[10px] uppercase tracking-widest font-bold opacity-70 mb-2">
            Trascina una sezione
          </p>
          <ul className="grid grid-cols-2 gap-2">
            {SECTION_TYPES.map((t) => {
              const Icon = t.icon;
              return (
                <li key={t.key}>
                  <button
                    data-testid={`palette-${t.key}`}
                    draggable
                    onDragStart={(e) => onPaletteDragStart(e, t.key)}
                    onDragEnd={onDragEnd}
                    onClick={() => addSectionAt(t.key, sections.length)}
                    className="w-full flex flex-col items-center gap-1 p-2 rounded-lg border-2 bg-slate-950 hover:border-amber-500 hover:bg-slate-900 transition-colors cursor-grab active:cursor-grabbing text-xs"
                    aria-label={`Aggiungi sezione ${t.label}`}
                  >
                    <Icon size={16} aria-hidden="true" />
                    <span className="font-semibold">{t.label}</span>
                  </button>
                </li>
              );
            })}
          </ul>
          <p className="mt-4 text-[10px] opacity-60 leading-relaxed">
            Suggerimento: clicca una sezione della palette per aggiungerla in fondo,
            oppure trascinala tra due sezioni per inserirla dove vuoi.
          </p>
        </aside>

        {/* Canvas */}
        <main
          ref={canvasRef}
          data-testid="pagebuilder-canvas"
          className="overflow-y-auto bg-slate-950 p-4 md:p-6"
          onDragOver={(e) => e.preventDefault()}
        >
          <div className="max-w-3xl mx-auto rounded-xl border-2 overflow-hidden">
            {/* Browser chrome */}
            <div className="px-3 py-2 border-b-2 bg-slate-900 flex items-center gap-2">
              <span className="w-2.5 h-2.5 rounded-full bg-rose-400" />
              <span className="w-2.5 h-2.5 rounded-full bg-amber-400" />
              <span className="w-2.5 h-2.5 rounded-full bg-emerald-400" />
              <span className="font-mono text-[11px] opacity-60 ml-2">
                nexus-crm.app/preview
              </span>
            </div>

            {/* Drop zone list */}
            <DropZone
              index={0}
              overIdx={overIdx}
              onDragOver={onZoneDragOver}
              onDrop={onZoneDrop}
              first
            />
            {sections.map((sec, i) => (
              <React.Fragment key={sec.id}>
                <div
                  data-testid={`section-${i}`}
                  onClick={() => setActiveIdx(i)}
                  draggable
                  onDragStart={(e) => onSectionDragStart(e, i)}
                  onDragEnd={onDragEnd}
                  className={`relative group cursor-pointer border-2 border-transparent ${
                    activeIdx === i ? "ring-4 ring-amber-400/60" : "hover:ring-2 hover:ring-amber-400/30"
                  } ${dragFrom?.kind === "section" && dragFrom.idx === i ? "opacity-50" : ""}`}
                  aria-label={`Sezione ${i + 1}: ${getSectionType(sec.type).label}`}
                >
                  {/* Section toolbar */}
                  <div className="absolute z-10 top-2 right-2 flex items-center gap-1 opacity-0 group-hover:opacity-100 focus-within:opacity-100 transition-opacity">
                    <button
                      data-testid={`section-select-${i}`}
                      className="p-1.5 rounded-md border-2 bg-slate-900"
                      onClick={(e) => { e.stopPropagation(); setActiveIdx(i); }}
                      aria-label="Seleziona sezione"
                    >
                      <GripVertical size={12} />
                    </button>
                    <button
                      data-testid={`section-move-up-${i}`}
                      className="p-1.5 rounded-md border-2 bg-slate-900 disabled:opacity-40"
                      onClick={(e) => { e.stopPropagation(); moveSection(i, i - 1); }}
                      disabled={i === 0}
                      aria-label="Sposta sezione su"
                    >
                      <ChevronUp size={12} />
                    </button>
                    <button
                      data-testid={`section-move-down-${i}`}
                      className="p-1.5 rounded-md border-2 bg-slate-900 disabled:opacity-40"
                      onClick={(e) => { e.stopPropagation(); moveSection(i, i + 1); }}
                      disabled={i === sections.length - 1}
                      aria-label="Sposta sezione giù"
                    >
                      <ChevronDown size={12} />
                    </button>
                    <button
                      data-testid={`section-duplicate-${i}`}
                      className="p-1.5 rounded-md border-2 bg-slate-900"
                      onClick={(e) => { e.stopPropagation(); duplicateSection(i); }}
                      aria-label="Duplica sezione"
                    >
                      <CopyIcon size={12} />
                    </button>
                    <button
                      data-testid={`section-delete-${i}`}
                      className="p-1.5 rounded-md border-2 bg-rose-950/70"
                      onClick={(e) => { e.stopPropagation(); deleteSection(i); }}
                      aria-label="Elimina sezione"
                    >
                      <Trash2 size={12} />
                    </button>
                  </div>
                  {/* Section badge */}
                  <span className="absolute top-2 left-2 z-10 text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded border-2 bg-slate-900 opacity-0 group-hover:opacity-100 transition-opacity">
                    {getSectionType(sec.type).label}
                  </span>
                  <SectionRenderer section={sec} variant="canvas" />
                </div>
                <DropZone
                  index={i + 1}
                  overIdx={overIdx}
                  onDragOver={onZoneDragOver}
                  onDrop={onZoneDrop}
                />
              </React.Fragment>
            ))}
            {sections.length === 0 && (
              <div className="p-12 text-center opacity-60">
                <p className="font-display text-lg font-bold">Pagina vuota</p>
                <p className="text-sm mt-1">Trascina una sezione dal pannello a sinistra per iniziare.</p>
              </div>
            )}
          </div>
        </main>

        {/* Properties */}
        <aside
          data-testid="section-props"
          aria-label="Proprietà sezione"
          className="border-l-2 bg-slate-900/60 p-4 overflow-y-auto"
        >
          {active ? (
            <SectionProps
              key={active.id}
              section={active}
              index={activeIdx}
              onChange={(patch) => updateSection(activeIdx, patch)}
            />
          ) : (
            <p className="opacity-60 text-sm">
              Aggiungi una sezione per iniziare a costruire la pagina.
            </p>
          )}
        </aside>
      </div>
    </div>
  );
}

function dropZoneHeight(active, first) {
  if (active) return "h-10 bg-amber-500/20 border-y-2 border-amber-400";
  return first ? "h-2" : "h-3";
}

/* --- Drop-zone connector between sections --- */
function DropZone({ index, overIdx, onDragOver, onDrop, first }) {
  const active = overIdx === index;
  return (
    <div
      data-testid={`dropzone-${index}`}
      onDragOver={(e) => onDragOver(e, index)}
      onDrop={(e) => onDrop(e, index)}
      className={`transition-all ${dropZoneHeight(active, first)}`}
      aria-hidden={!active}
      role={active ? "presentation" : undefined}
    >
      {active && (
        <p className="text-center text-[10px] font-bold uppercase tracking-widest pt-2 opacity-90">
          Rilascia qui
        </p>
      )}
    </div>
  );
}

/* --- Right-side props panel per section type --- */
function SectionProps({ section, index, onChange }) {
  const t = getSectionType(section.type);
  const Icon = t.icon;

  const setField = (k) => (e) => onChange({ [k]: e.target.value });

  const linesToItems = (str, parser) =>
    str.split("\n").map((l) => l.trim()).filter(Boolean).map(parser);
  const itemsToLines = (items, fmt) => (items || []).map(fmt).join("\n");

  return (
    <>
      <div className="flex items-center gap-2 mb-3">
        <span className="p-2 rounded-lg border-2 bg-amber-500/10">
          <Icon size={14} aria-hidden="true" />
        </span>
        <div>
          <p className="text-[10px] uppercase tracking-widest font-bold opacity-70">
            Sezione {index + 1}
          </p>
          <p className="font-display font-bold">{t.label}</p>
        </div>
      </div>

      <div className="space-y-3">
        {section.type === "hero" && (
          <>
            <Field label="Titolo (headline)" testid="prop-headline">
              <Input value={section.headline || ""} onChange={setField("headline")} />
            </Field>
            <Field label="Sottotitolo" testid="prop-subheadline">
              <Textarea rows={2} value={section.subheadline || ""} onChange={setField("subheadline")} />
            </Field>
            <Field label="Etichetta CTA" testid="prop-cta">
              <Input value={section.cta || ""} onChange={setField("cta")} />
            </Field>
          </>
        )}

        {section.type === "text" && (
          <>
            <Field label="Titolo" testid="prop-title">
              <Input value={section.title || ""} onChange={setField("title")} />
            </Field>
            <Field label="Corpo" testid="prop-body">
              <Textarea rows={6} value={section.body || ""} onChange={setField("body")} />
            </Field>
          </>
        )}

        {section.type === "image" && (
          <>
            <Field label="URL immagine" testid="prop-url">
              <Input value={section.url || ""} onChange={setField("url")} placeholder="https://…" />
            </Field>
            <Field label="Testo alternativo (alt)" testid="prop-alt">
              <Input value={section.alt || ""} onChange={setField("alt")} />
            </Field>
            <Field label="Didascalia" testid="prop-caption">
              <Input value={section.caption || ""} onChange={setField("caption")} />
            </Field>
          </>
        )}

        {section.type === "video" && (
          <>
            <Field label="URL video (YouTube embed)" testid="prop-url">
              <Input value={section.url || ""} onChange={setField("url")} placeholder="https://www.youtube.com/embed/…" />
            </Field>
            <Field label="Didascalia" testid="prop-caption">
              <Input value={section.caption || ""} onChange={setField("caption")} />
            </Field>
          </>
        )}

        {section.type === "form" && (
          <>
            <Field label="Titolo" testid="prop-title">
              <Input value={section.title || ""} onChange={setField("title")} />
            </Field>
            <Field label="Campi (uno per riga)" testid="prop-fields">
              <Textarea
                rows={4}
                value={(section.fields || []).join("\n")}
                onChange={(e) => onChange({ fields: linesToItems(e.target.value, (l) => l) })}
              />
            </Field>
            <Field label="Etichetta CTA" testid="prop-cta">
              <Input value={section.cta || ""} onChange={setField("cta")} />
            </Field>
          </>
        )}

        {section.type === "cta" && (
          <>
            <Field label="Titolo" testid="prop-headline">
              <Input value={section.headline || ""} onChange={setField("headline")} />
            </Field>
            <Field label="Sottotesto" testid="prop-subtext">
              <Input value={section.subtext || ""} onChange={setField("subtext")} />
            </Field>
            <Field label="Etichetta CTA" testid="prop-cta">
              <Input value={section.cta || ""} onChange={setField("cta")} />
            </Field>
          </>
        )}

        {section.type === "testimonial" && (
          <>
            <Field label="Citazione" testid="prop-quote">
              <Textarea rows={3} value={section.quote || ""} onChange={setField("quote")} />
            </Field>
            <Field label="Autore" testid="prop-author">
              <Input value={section.author || ""} onChange={setField("author")} />
            </Field>
            <Field label="Ruolo" testid="prop-role">
              <Input value={section.role || ""} onChange={setField("role")} />
            </Field>
          </>
        )}

        {section.type === "features" && (
          <>
            <Field label="Titolo" testid="prop-title">
              <Input value={section.title || ""} onChange={setField("title")} />
            </Field>
            <Field label="Elementi (una riga: 'Titolo | Descrizione')" testid="prop-items">
              <Textarea
                rows={5}
                value={itemsToLines(section.items, (it) => `${it.title} | ${it.desc}`)}
                onChange={(e) =>
                  onChange({
                    items: linesToItems(e.target.value, (l) => {
                      const [title, ...rest] = l.split("|");
                      return { title: (title || "").trim(), desc: rest.join("|").trim() };
                    }),
                  })
                }
              />
            </Field>
          </>
        )}

        {section.type === "pricing" && (
          <>
            <Field label="Titolo" testid="prop-title">
              <Input value={section.title || ""} onChange={setField("title")} />
            </Field>
            <Field label="Piani (riga: 'Nome | Prezzo | feature1,feature2')" testid="prop-plans">
              <Textarea
                rows={5}
                value={itemsToLines(section.plans, (p) => `${p.name} | ${p.price} | ${(p.features || []).join(",")}`)}
                onChange={(e) =>
                  onChange({
                    plans: linesToItems(e.target.value, (l) => {
                      const [name, price, feats] = l.split("|").map((x) => (x || "").trim());
                      return {
                        name,
                        price,
                        features: (feats || "").split(",").map((f) => f.trim()).filter(Boolean),
                      };
                    }),
                  })
                }
              />
            </Field>
          </>
        )}

        {section.type === "faq" && (
          <>
            <Field label="Titolo" testid="prop-title">
              <Input value={section.title || ""} onChange={setField("title")} />
            </Field>
            <Field label="Domande (riga: 'Domanda? | Risposta')" testid="prop-items">
              <Textarea
                rows={5}
                value={itemsToLines(section.items, (it) => `${it.q} | ${it.a}`)}
                onChange={(e) =>
                  onChange({
                    items: linesToItems(e.target.value, (l) => {
                      const [q, ...rest] = l.split("|");
                      return { q: (q || "").trim(), a: rest.join("|").trim() };
                    }),
                  })
                }
              />
            </Field>
          </>
        )}

        {section.type === "spacer" && (
          <Field label="Altezza (px)" testid="prop-height">
            <Input
              type="number"
              value={section.height || 40}
              onChange={(e) => onChange({ height: Number(e.target.value) || 0 })}
            />
          </Field>
        )}

        {section.type === "footer" && (
          <Field label="Testo" testid="prop-text">
            <Input value={section.text || ""} onChange={setField("text")} />
          </Field>
        )}
      </div>
    </>
  );
}

function Field({ label, testid, children }) {
  return (
    <div>
      <Label className="text-[10px] uppercase tracking-widest font-bold opacity-70">{label}</Label>
      <div className="mt-1" data-testid={testid}>{children}</div>
    </div>
  );
}
