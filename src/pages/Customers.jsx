import React, { useEffect, useState } from "react";
import { toast } from "sonner";
import { api, formatApiError } from "@/lib/api";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import {
  Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter, DialogTrigger,
} from "@/components/ui/dialog";
import { Plus, Search, Pencil, Trash2, User, Building2, Phone, Mail, StickyNote } from "lucide-react";

const empty = { name: "", email: "", phone: "", company: "", address: "", notes: "" };

export default function Customers() {
  const [items, setItems] = useState([]);
  const [q, setQ] = useState("");
  const [open, setOpen] = useState(false);
  const [editing, setEditing] = useState(null);
  const [form, setForm] = useState(empty);
  const [selected, setSelected] = useState(null);
  const [notes, setNotes] = useState([]);
  const [newNote, setNewNote] = useState("");

  const load = () => api.get("/customers", { params: { q } }).then((r) => setItems(r.data));
  // Refetch when the search query `q` changes, debounced 300ms to reduce backend load.
  // eslint-disable-next-line react-hooks/exhaustive-deps
  useEffect(() => {
    const t = setTimeout(load, 300);
    return () => clearTimeout(t);
  }, [q]);

  const openNew = () => { setEditing(null); setForm(empty); setOpen(true); };
  const openEdit = (c) => { setEditing(c); setForm({ ...empty, ...c }); setOpen(true); };

  const save = async () => {
    try {
      if (editing) {
        await api.patch(`/customers/${editing.id}`, form);
        toast.success("Cliente aggiornato.");
      } else {
        await api.post("/customers", form);
        toast.success("Cliente creato.");
      }
      setOpen(false); load();
    } catch (e) { toast.error(formatApiError(e.response?.data?.detail)); }
  };

  const remove = async (id) => {
    if (!confirm("Eliminare questo cliente e le relative note?")) return;
    await api.delete(`/customers/${id}`);
    toast.success("Cliente eliminato.");
    if (selected?.id === id) setSelected(null);
    load();
  };

  const openDetail = async (c) => {
    setSelected(c);
    const r = await api.get("/notes", { params: { customer_id: c.id } });
    setNotes(r.data);
  };

  const addNote = async () => {
    if (!newNote.trim()) return;
    const { data } = await api.post("/notes", { customer_id: selected.id, kind: "note", content: newNote });
    setNotes([data, ...notes]);
    setNewNote("");
    toast.success("Nota aggiunta.");
  };

  const removeNote = async (nid) => {
    await api.delete(`/notes/${nid}`);
    setNotes(notes.filter((n) => n.id !== nid));
  };

  return (
    <div data-testid="customers-page" className="space-y-6 w-full max-w-7xl mx-auto">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-xs uppercase tracking-[0.3em] text-amber-500 font-semibold">Rubrica</p>
          <h1 className="font-display text-4xl font-extrabold text-slate-50 mt-1">Clienti.</h1>
        </div>
        <div className="flex gap-3 flex-1 max-w-md">
          <div className="relative flex-1">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-500" size={16} aria-hidden="true" />
            <Input
              data-testid="customer-search"
              value={q}
              onChange={(e) => setQ(e.target.value)}
              placeholder="Cerca per nome, email, azienda…"
              className="pl-10 bg-slate-900 border-slate-700 text-slate-100"
            />
          </div>
          <Button data-testid="add-customer-btn" onClick={openNew} className="bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold gap-2">
            <Plus size={18} /> Nuovo
          </Button>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className={`space-y-3 ${selected ? "lg:col-span-2" : "lg:col-span-3"}`}>
          {items.length === 0 && (
            <p className="text-slate-400 border-2 border-dashed border-slate-800 rounded-xl p-8 text-center" data-testid="customers-empty">
              Nessun cliente. Crea il primo!
            </p>
          )}
          {items.map((c) => (
            <div
              key={c.id}
              data-testid={`customer-row-${c.id}`}
              className="surface rounded-xl border-2 border-slate-800 bg-slate-900/60 p-5 flex flex-wrap gap-4 items-center hover:border-slate-700 transition-colors"
            >
              <button
                onClick={() => openDetail(c)}
                className="flex-1 min-w-0 text-left flex items-center gap-3"
                aria-label={`Apri dettaglio ${c.name}`}
              >
                <div className="w-10 h-10 rounded-full bg-amber-500/20 border-2 border-amber-500/50 flex items-center justify-center">
                  <User size={18} className="text-amber-400" />
                </div>
                <div className="min-w-0">
                  <p className="font-bold text-slate-100 truncate">{c.name}</p>
                  <p className="text-sm text-slate-400 truncate">
                    {c.company ? `${c.company} · ` : ""}{c.email || "—"}
                  </p>
                </div>
              </button>
              <div className="flex items-center gap-2">
                <Button variant="outline" size="sm" data-testid={`edit-customer-${c.id}`} onClick={() => openEdit(c)} className="border-slate-700 bg-slate-950 text-slate-200">
                  <Pencil size={14} /> <span className="sr-only">Modifica</span>
                </Button>
                <Button variant="outline" size="sm" data-testid={`delete-customer-${c.id}`} onClick={() => remove(c.id)} className="border-rose-900 bg-slate-950 text-rose-400 hover:bg-rose-950">
                  <Trash2 size={14} /> <span className="sr-only">Elimina</span>
                </Button>
              </div>
            </div>
          ))}
        </div>

        {selected && (
          <aside data-testid="customer-detail" aria-label={`Dettaglio ${selected.name}`} className="surface rounded-xl border-2 border-amber-500/40 bg-slate-900/60 p-6 space-y-4 h-fit sticky top-4">
            <div>
              <p className="text-xs uppercase tracking-widest text-amber-500 font-semibold">Dettaglio Cliente</p>
              <h2 className="font-display text-2xl font-bold text-slate-50 mt-1">{selected.name}</h2>
            </div>
            <dl className="space-y-2 text-sm">
              {selected.company && <div className="flex items-center gap-2 text-slate-300"><Building2 size={14} className="text-slate-500" /> {selected.company}</div>}
              {selected.email && <div className="flex items-center gap-2 text-slate-300"><Mail size={14} className="text-slate-500" /> {selected.email}</div>}
              {selected.phone && <div className="flex items-center gap-2 text-slate-300"><Phone size={14} className="text-slate-500" /> {selected.phone}</div>}
              {selected.address && <div className="text-slate-400">{selected.address}</div>}
              {selected.notes && <p className="text-slate-400 border-t border-slate-800 pt-2">{selected.notes}</p>}
            </dl>
            <div>
              <h3 className="font-display font-bold text-slate-100 flex items-center gap-2"><StickyNote size={16} className="text-amber-400" /> Attività & Note</h3>
              <div className="mt-3 space-y-2">
                <Textarea data-testid="note-input" value={newNote} onChange={(e) => setNewNote(e.target.value)} placeholder="Aggiungi una nota, chiamata o attività…" className="bg-slate-950 border-slate-700 text-slate-100" rows={3} />
                <Button data-testid="add-note-btn" onClick={addNote} size="sm" className="bg-sky-500 hover:bg-sky-400 text-slate-950 font-bold">Aggiungi</Button>
              </div>
              <ul className="mt-4 space-y-2 max-h-80 overflow-y-auto pr-1">
                {notes.map((n) => (
                  <li key={n.id} data-testid={`note-${n.id}`} className="p-3 rounded-lg bg-slate-950 border border-slate-800">
                    <p className="text-slate-200 text-sm">{n.content}</p>
                    <div className="flex items-center justify-between mt-2">
                      <span className="text-xs text-slate-500 font-mono">{new Date(n.created_at).toLocaleString("it-IT")}</span>
                      <button onClick={() => removeNote(n.id)} className="text-rose-400 text-xs hover:underline" aria-label="Elimina nota">Elimina</button>
                    </div>
                  </li>
                ))}
                {notes.length === 0 && <p className="text-xs text-slate-500">Nessuna nota ancora.</p>}
              </ul>
            </div>
            <Button variant="outline" onClick={() => setSelected(null)} className="w-full border-slate-700 bg-slate-950 text-slate-200">Chiudi dettaglio</Button>
          </aside>
        )}
      </div>

      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="bg-slate-900 border-2 border-slate-700 text-slate-100 max-w-lg">
          <DialogHeader>
            <DialogTitle className="font-display text-2xl">{editing ? "Modifica cliente" : "Nuovo cliente"}</DialogTitle>
          </DialogHeader>
          <div className="space-y-3">
            {[
              ["name", "Nome *", "es. Mario Rossi"],
              ["company", "Azienda", "es. Acme S.r.l."],
              ["email", "Email", "email@dominio.it"],
              ["phone", "Telefono", "+39 …"],
              ["address", "Indirizzo", "Via / Città"],
            ].map(([k, l, p]) => (
              <div key={k}>
                <Label className="text-slate-300">{l}</Label>
                <Input
                  data-testid={`customer-form-${k}`}
                  value={form[k] || ""}
                  onChange={(e) => setForm({ ...form, [k]: e.target.value })}
                  placeholder={p}
                  className="mt-1 bg-slate-950 border-slate-700 text-slate-100"
                />
              </div>
            ))}
            <div>
              <Label className="text-slate-300">Note</Label>
              <Textarea
                data-testid="customer-form-notes"
                value={form.notes || ""}
                onChange={(e) => setForm({ ...form, notes: e.target.value })}
                className="mt-1 bg-slate-950 border-slate-700 text-slate-100"
                rows={3}
              />
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setOpen(false)} className="border-slate-700 bg-slate-950 text-slate-200">Annulla</Button>
            <Button data-testid="save-customer-btn" onClick={save} className="bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold">Salva</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
