import React, { useEffect, useMemo, useState, useCallback } from "react";
import { toast } from "sonner";
import { doc, setDoc } from "firebase/firestore";
import { api, formatApiError } from "@/lib/api";
import { db } from "@/lib/firebase";
import { useAuth } from "@/contexts/AuthContext";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from "@/components/ui/dialog";
import ImportContactsDialog from "@/components/ImportContactsDialog";
import { exportContactsCsv, exportContactsXlsx } from "@/lib/contactImporter";
import {
  Plus,
  Search,
  Pencil,
  Trash2,
  User,
  Users,
  Building2,
  Phone,
  Mail,
  StickyNote,
  Upload,
  Download,
  RefreshCw,
  CheckCircle2,
  Copy,
  FileSpreadsheet,
} from "lucide-react";

const empty = {
  name: "",
  email: "",
  phone: "",
  company: "",
  address: "",
  tags: "",
  notes: "",
};

export default function Customers() {
  const { user } = useAuth();
  const [activeTab, setActiveTab] = useState("customers"); // "customers" | "contacts"
  const [items, setItems] = useState([]);
  const [subscribers, setSubscribers] = useState([]);
  const [q, setQ] = useState("");
  const [open, setOpen] = useState(false);
  const [importOpen, setImportOpen] = useState(false);
  const [editing, setEditing] = useState(null);
  const [form, setForm] = useState(empty);
  const [selected, setSelected] = useState(null);
  const [notes, setNotes] = useState([]);
  const [newNote, setNewNote] = useState("");
  const [syncing, setSyncing] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(null); // { type: 'customer' | 'subscriber', id, name }

  const loadAll = useCallback(async () => {
    try {
      const [custRes, subRes] = await Promise.all([
        api.get("/customers", { params: q ? { q } : undefined }),
        api.get("/email-marketing/subscribers", { params: q ? { q } : undefined }),
      ]);
      setItems(custRes.data || []);
      setSubscribers(subRes.data || []);
    } catch (e) {
      toast.error(formatApiError(e.response?.data?.detail));
    }
  }, [q]);

  // Refetch when the search query `q` changes, debounced 300ms to reduce backend load.
  useEffect(() => {
    const t = setTimeout(loadAll, 250);
    return () => clearTimeout(t);
  }, [loadAll]);

  // Mirror newly saved customers to Firestore in background (non-blocking)
  const mirrorCustomersToFirestore = async (custList) => {
    if (!Array.isArray(custList) || custList.length === 0) return;
    for (const c of custList.slice(0, 100)) {
      try {
        await setDoc(
          doc(db, "customers", c.id),
          {
            id: c.id,
            owner_id: c.owner_id || user?.id || "",
            name: c.name || "",
            email: c.email || "",
            phone: c.phone || "",
            company: c.company || "",
            tags: Array.isArray(c.tags) ? c.tags : [],
            created_at: c.created_at || new Date().toISOString(),
          },
          { merge: true }
        );
      } catch {
        // Non-blocking fallback when Firestore rules/offline restrict write
      }
    }
  };

  // Unified email contacts view combining Customers with emails + Email Marketing Subscribers
  const emailContacts = useMemo(() => {
    const byEmail = new Map();

    for (const c of items) {
      const email = (c.email || "").trim().toLowerCase();
      if (!email) continue;
      byEmail.set(email, {
        email,
        name: c.name || email,
        company: c.company || "",
        phone: c.phone || "",
        address: c.address || "",
        notes: c.notes || "",
        tags: Array.isArray(c.tags) ? c.tags : [],
        customerId: c.id,
        customerObj: c,
        subscriberId: null,
        source: "Rubrica",
        inCustomers: true,
        inEmailMarketing: false,
        created_at: c.created_at,
      });
    }

    for (const s of subscribers) {
      const email = (s.email || "").trim().toLowerCase();
      if (!email) continue;
      const existing = byEmail.get(email);
      if (existing) {
        existing.inEmailMarketing = true;
        existing.subscriberId = s.id;
        existing.tags = Array.from(new Set([...existing.tags, ...(s.tags || [])]));
        if (!existing.company && s.company) existing.company = s.company;
      } else {
        byEmail.set(email, {
          email,
          name: s.name || email,
          company: s.company || "",
          phone: "",
          address: "",
          notes: "",
          tags: Array.isArray(s.tags) ? s.tags : [],
          customerId: null,
          customerObj: null,
          subscriberId: s.id,
          source:
            s.source === "import"
              ? "Importato"
              : s.source === "lead"
              ? "Lead"
              : s.source === "booking"
              ? "Consulenza"
              : "Contatto Email",
          inCustomers: false,
          inEmailMarketing: true,
          created_at: s.created_at,
        });
      }
    }

    return Array.from(byEmail.values()).sort(
      (a, b) => new Date(b.created_at || 0).getTime() - new Date(a.created_at || 0).getTime()
    );
  }, [items, subscribers]);

  const allExistingEmails = useMemo(() => {
    const set = new Set();
    items.forEach((c) => c.email && set.add(c.email.toLowerCase().trim()));
    subscribers.forEach((s) => s.email && set.add(s.email.toLowerCase().trim()));
    return Array.from(set);
  }, [items, subscribers]);

  const unsyncedCount = useMemo(
    () => emailContacts.filter((c) => !c.inCustomers || !c.inEmailMarketing).length,
    [emailContacts]
  );

  const openNew = () => {
    setEditing(null);
    setForm(empty);
    setOpen(true);
  };

  const openEdit = (c) => {
    setEditing(c);
    setForm({
      ...empty,
      ...c,
      tags: Array.isArray(c.tags) ? c.tags.join(", ") : c.tags || "",
    });
    setOpen(true);
  };

  const save = async () => {
    if (!form.name.trim() && !form.email.trim()) {
      toast.error("Inserisci almeno il nome o un indirizzo email.");
      return;
    }
    try {
      const payload = {
        ...form,
        tags: form.tags
          ? String(form.tags)
              .split(/[;,]/)
              .map((t) => t.trim())
              .filter(Boolean)
          : [],
      };
      if (editing) {
        const { data } = await api.patch(`/customers/${editing.id}`, payload);
        mirrorCustomersToFirestore([data]);
        toast.success("Contatto aggiornato.");
      } else {
        const { data } = await api.post("/customers", payload);
        mirrorCustomersToFirestore([data]);
        toast.success("Contatto creato e sincronizzato con Email Marketing.");
      }
      setOpen(false);
      loadAll();
    } catch (e) {
      toast.error(formatApiError(e.response?.data?.detail));
    }
  };

  const handleConfirmDelete = async () => {
    if (!confirmDelete) return;
    try {
      if (confirmDelete.type === "customer") {
        await api.delete(`/customers/${confirmDelete.id}`);
        if (selected?.id === confirmDelete.id) setSelected(null);
        toast.success("Contatto eliminato.");
      } else if (confirmDelete.type === "subscriber") {
        await api.delete(`/email-marketing/subscribers/${confirmDelete.id}`);
        toast.success("Contatto rimosso dalla lista Email Marketing.");
      }
      setConfirmDelete(null);
      loadAll();
    } catch (e) {
      toast.error(formatApiError(e.response?.data?.detail));
    }
  };

  const openDetail = async (c) => {
    setSelected(c);
    try {
      const r = await api.get("/notes", { params: { customer_id: c.id } });
      setNotes(r.data);
    } catch {
      setNotes([]);
    }
  };

  const addNote = async () => {
    if (!newNote.trim() || !selected) return;
    try {
      const { data } = await api.post("/notes", {
        customer_id: selected.id,
        kind: "note",
        content: newNote,
      });
      setNotes([data, ...notes]);
      setNewNote("");
      toast.success("Nota aggiunta.");
    } catch (e) {
      toast.error(formatApiError(e.response?.data?.detail));
    }
  };

  const removeNote = async (nid) => {
    await api.delete(`/notes/${nid}`);
    setNotes(notes.filter((n) => n.id !== nid));
  };

  const handleBulkImport = async ({
    contacts,
    skipDuplicates,
    syncOtherSection,
    defaultTags,
  }) => {
    const endpoint =
      activeTab === "contacts" ? "/email-marketing/subscribers/import" : "/customers/import";
    const payload =
      activeTab === "contacts"
        ? {
            contacts,
            skipDuplicates,
            syncToCustomers: syncOtherSection,
            defaultTags,
          }
        : {
            contacts,
            skipDuplicates,
            syncToEmailMarketing: syncOtherSection,
            defaultTags,
          };

    const { data } = await api.post(endpoint, payload);
    if (Array.isArray(data?.customers) && data.customers.length > 0) {
      mirrorCustomersToFirestore(data.customers);
    }

    const parts = [];
    if (data.imported > 0) parts.push(`${data.imported} importati`);
    if (data.synced_subscribers > 0) parts.push(`${data.synced_subscribers} aggiunti a Email Marketing`);
    if (data.synced_customers > 0) parts.push(`${data.synced_customers} aggiunti ai Contatti`);
    if (data.skipped > 0) parts.push(`${data.skipped} duplicati saltati`);

    toast.success(
      parts.length > 0
        ? `Importazione completata: ${parts.join(", ")}.`
        : "Nessun nuovo contatto aggiunto (tutti già presenti)."
    );
    await loadAll();
  };

  const handleBidirectionalSync = async () => {
    setSyncing(true);
    try {
      const { data } = await api.post("/email-marketing/subscribers/sync", {
        bidirectional: true,
      });
      const addedSubs = data.added || 0;
      const addedCusts = data.added_customers || 0;
      if (addedSubs === 0 && addedCusts === 0) {
        toast.success("Rubrica Contatti ed Email Marketing sono già perfettamente sincronizzati.");
      } else {
        toast.success(
          `Sincronizzazione completata: ${addedSubs} email aggiunte a Email Marketing e ${addedCusts} aggiunti alla rubrica Contatti.`
        );
      }
      await loadAll();
    } catch (e) {
      toast.error(formatApiError(e.response?.data?.detail));
    } finally {
      setSyncing(false);
    }
  };

  const handleCopyEmail = async (email) => {
    try {
      await navigator.clipboard.writeText(email);
      toast.success(`Email copiata: ${email}`);
    } catch {
      toast.info(email);
    }
  };

  const handleExport = (format) => {
    const dataset = activeTab === "contacts" ? emailContacts : items;
    if (!dataset.length) {
      toast.error("Nessun contatto disponibile da esportare.");
      return;
    }
    const baseName = activeTab === "contacts" ? "contatti-email-crm" : "contatti-crm";
    if (format === "xlsx") {
      exportContactsXlsx(dataset, `${baseName}.xlsx`);
      toast.success(`Esportati ${dataset.length} contatti in formato Excel (.xlsx).`);
    } else {
      exportContactsCsv(dataset, `${baseName}.csv`);
      toast.success(`Esportati ${dataset.length} contatti in formato CSV.`);
    }
  };

  return (
    <div data-testid="customers-page" className="space-y-6 w-full max-w-7xl mx-auto">
      {/* Header */}
      <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4">
        <div>
          <p className="text-xs uppercase tracking-[0.3em] text-amber-500 font-semibold">
            Rubrica CRM
          </p>
          <h1 className="font-display text-4xl font-extrabold text-slate-50 mt-1">
            Contatti.
          </h1>
          <p className="text-sm text-slate-400 mt-1.5 max-w-2xl">
            Gestisci la tua rubrica contatti e le liste email, importa contatti da file CSV o Excel
            (.xlsx, .xls) e sincronizza automaticamente con Email Marketing.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <Button
            type="button"
            variant="outline"
            data-testid="import-customers-btn"
            onClick={() => setImportOpen(true)}
            className="border border-white bg-transparent text-white hover:bg-white/10 font-semibold gap-2"
          >
            <Upload size={16} aria-hidden="true" /> Importa CSV / Excel
          </Button>
          <Button
            type="button"
            variant="outline"
            data-testid="export-customers-xlsx-btn"
            onClick={() => handleExport("xlsx")}
            className="border border-white bg-transparent text-white hover:bg-white/10 gap-2"
          >
            <FileSpreadsheet size={16} aria-hidden="true" /> Esporta Excel
          </Button>
          <Button
            type="button"
            data-testid="add-customer-btn"
            onClick={openNew}
            className="border-2 border-white bg-transparent hover:bg-white/10 text-white font-bold gap-2"
          >
            <Plus size={18} aria-hidden="true" /> Nuovo Contatto
          </Button>
        </div>
      </div>

      {/* Quick KPI cards */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4" aria-label="Riepilogo contatti">
        <div className="rounded-xl border border-white bg-transparent p-4 flex items-center justify-between">
          <div>
            <p className="text-xs uppercase tracking-wider text-slate-300 font-semibold">
              Contatti in Rubrica
            </p>
            <p className="font-display text-3xl font-extrabold text-white mt-1">
              {items.length}
            </p>
          </div>
          <div className="w-11 h-11 rounded-xl bg-transparent border border-white flex items-center justify-center">
            <Users size={20} className="text-white" aria-hidden="true" />
          </div>
        </div>

        <div className="rounded-xl border border-white bg-transparent p-4 flex items-center justify-between">
          <div>
            <p className="text-xs uppercase tracking-wider text-slate-300 font-semibold">
              Contatti con Email
            </p>
            <p className="font-display text-3xl font-extrabold text-white mt-1">
              {emailContacts.length}
            </p>
          </div>
          <div className="w-11 h-11 rounded-xl bg-transparent border border-white flex items-center justify-center">
            <Mail size={20} className="text-white" aria-hidden="true" />
          </div>
        </div>

        <div className="rounded-xl border border-white bg-transparent p-4 flex items-center justify-between">
          <div>
            <p className="text-xs uppercase tracking-wider text-slate-300 font-semibold">
              Audience Email Marketing
            </p>
            <p className="font-display text-3xl font-extrabold text-white mt-1">
              {subscribers.length}
            </p>
          </div>
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={handleBidirectionalSync}
            disabled={syncing}
            data-testid="sync-customers-contacts-btn"
            className="border border-white bg-transparent text-white hover:bg-white/10 gap-1.5 text-xs"
          >
            <RefreshCw size={13} className={syncing ? "animate-spin" : ""} aria-hidden="true" />
            {unsyncedCount > 0 ? `Sincronizza (${unsyncedCount})` : "Sincronizza"}
          </Button>
        </div>
      </div>

      {/* Tabs + Search bar */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 border-b border-white pb-3">
        <div role="tablist" aria-label="Viste rubrica contatti" className="flex items-center gap-2">
          <button
            type="button"
            role="tab"
            id="tab-customers"
            data-testid="tab-customers"
            aria-selected={activeTab === "customers"}
            aria-controls="panel-customers"
            onClick={() => setActiveTab("customers")}
            className={`flex items-center gap-2 px-4 py-2.5 rounded-lg text-sm font-semibold transition-colors border ${
              activeTab === "customers"
                ? "bg-white/15 border-2 border-white text-white font-bold"
                : "bg-transparent text-slate-200 border-white/60 hover:border-white hover:bg-white/10 hover:text-white"
            }`}
          >
            <Users size={15} aria-hidden="true" />
            Rubrica Contatti ({items.length})
          </button>

          <button
            type="button"
            role="tab"
            id="tab-email-contacts"
            data-testid="tab-email-contacts"
            aria-selected={activeTab === "contacts"}
            aria-controls="panel-email-contacts"
            onClick={() => setActiveTab("contacts")}
            className={`flex items-center gap-2 px-4 py-2.5 rounded-lg text-sm font-semibold transition-colors border ${
              activeTab === "contacts"
                ? "bg-white/15 border-2 border-white text-white font-bold"
                : "bg-transparent text-slate-200 border-white/60 hover:border-white hover:bg-white/10 hover:text-white"
            }`}
          >
            <Mail size={15} aria-hidden="true" />
            Contatti Email ({emailContacts.length})
          </button>
        </div>

        <div className="relative w-full md:w-80">
          <Search
            className="absolute left-3 top-1/2 -translate-y-1/2 text-white"
            size={16}
            aria-hidden="true"
          />
          <Input
            data-testid="customer-search"
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder="Cerca per nome, email, azienda…"
            className="pl-10 bg-transparent border border-white text-white placeholder:text-slate-300"
          />
        </div>
      </div>

      {/* TAB 1: RUBRICA CONTATTI */}
      {activeTab === "customers" && (
        <div
          id="panel-customers"
          role="tabpanel"
          aria-labelledby="tab-customers"
          className="grid grid-cols-1 lg:grid-cols-3 gap-6"
        >
          <div className={`space-y-3 ${selected ? "lg:col-span-2" : "lg:col-span-3"}`}>
            {items.length === 0 && (
              <div
                className="text-slate-200 bg-transparent border-2 border-dashed border-white rounded-xl p-8 text-center space-y-3"
                data-testid="customers-empty"
              >
                <p>Nessun contatto presente. Crea un nuovo contatto o importa un file CSV / Excel.</p>
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => setImportOpen(true)}
                  className="border border-white bg-transparent text-white hover:bg-white/10 gap-2"
                >
                  <Upload size={15} aria-hidden="true" /> Importa da CSV o Excel
                </Button>
              </div>
            )}
            {items.map((c) => (
              <div
                key={c.id}
                data-testid={`customer-row-${c.id}`}
                className="surface rounded-xl border border-white bg-transparent p-5 flex flex-wrap gap-4 items-center hover:bg-white/5 transition-colors"
              >
                <button
                  type="button"
                  onClick={() => openDetail(c)}
                  className="flex-1 min-w-0 text-left flex items-center gap-3 bg-transparent border-0"
                  aria-label={`Apri dettaglio ${c.name}`}
                >
                  <div className="w-10 h-10 rounded-full bg-transparent border border-white flex items-center justify-center shrink-0">
                    <User size={18} className="text-white" aria-hidden="true" />
                  </div>
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <p className="font-bold text-white truncate">{c.name}</p>
                      {(c.tags || []).slice(0, 3).map((tag, i) => (
                        <span
                          key={i}
                          className="text-[10px] px-2 py-0.5 rounded bg-transparent border border-white text-white"
                        >
                          {tag}
                        </span>
                      ))}
                    </div>
                    <p className="text-sm text-slate-300 truncate mt-0.5">
                      {c.company ? `${c.company} · ` : ""}
                      {c.email || "Nessuna email"}
                      {c.phone ? ` · ${c.phone}` : ""}
                    </p>
                  </div>
                </button>
                <div className="flex items-center gap-2">
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    data-testid={`edit-customer-${c.id}`}
                    onClick={() => openEdit(c)}
                    className="border border-white bg-transparent text-white hover:bg-white/10"
                  >
                    <Pencil size={14} aria-hidden="true" /> <span className="sr-only">Modifica</span>
                  </Button>
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    data-testid={`delete-customer-${c.id}`}
                    onClick={() =>
                      setConfirmDelete({ type: "customer", id: c.id, name: c.name })
                    }
                    className="border border-white bg-transparent text-rose-300 hover:bg-white/10"
                  >
                    <Trash2 size={14} aria-hidden="true" /> <span className="sr-only">Elimina</span>
                  </Button>
                </div>
              </div>
            ))}
          </div>

          {selected && (
            <aside
              data-testid="customer-detail"
              aria-label={`Dettaglio ${selected.name}`}
              className="surface rounded-xl border-2 border-white bg-transparent p-6 space-y-4 h-fit sticky top-4"
            >
              <div>
                <p className="text-xs uppercase tracking-widest text-amber-500 font-semibold">
                  Dettaglio Contatto
                </p>
                <h2 className="font-display text-2xl font-bold text-slate-50 mt-1">
                  {selected.name}
                </h2>
              </div>
              <dl className="space-y-2 text-sm">
                {selected.company && (
                  <div className="flex items-center gap-2 text-slate-300">
                    <Building2 size={14} className="text-slate-500" aria-hidden="true" />{" "}
                    {selected.company}
                  </div>
                )}
                {selected.email && (
                  <div className="flex items-center gap-2 text-slate-300">
                    <Mail size={14} className="text-slate-500" aria-hidden="true" />{" "}
                    {selected.email}
                  </div>
                )}
                {selected.phone && (
                  <div className="flex items-center gap-2 text-slate-300">
                    <Phone size={14} className="text-slate-500" aria-hidden="true" />{" "}
                    {selected.phone}
                  </div>
                )}
                {selected.address && <div className="text-slate-400">{selected.address}</div>}
                {selected.notes && (
                  <p className="text-slate-300 border-t border-white pt-2">{selected.notes}</p>
                )}
              </dl>
              <div>
                <h3 className="font-display font-bold text-white flex items-center gap-2">
                  <StickyNote size={16} className="text-white" aria-hidden="true" /> Attività
                  &amp; Note
                </h3>
                <div className="mt-3 space-y-2">
                  <Textarea
                    data-testid="note-input"
                    value={newNote}
                    onChange={(e) => setNewNote(e.target.value)}
                    placeholder="Aggiungi una nota, chiamata o attività…"
                    className="bg-transparent border border-white text-white placeholder:text-slate-300"
                    rows={3}
                  />
                  <Button
                    type="button"
                    data-testid="add-note-btn"
                    onClick={addNote}
                    size="sm"
                    className="bg-transparent border border-white hover:bg-white/10 text-white font-bold"
                  >
                    Aggiungi
                  </Button>
                </div>
                <ul className="mt-4 space-y-2 max-h-80 overflow-y-auto pr-1">
                  {notes.map((n) => (
                    <li
                      key={n.id}
                      data-testid={`note-${n.id}`}
                      className="p-3 rounded-lg bg-transparent border border-white"
                    >
                      <p className="text-white text-sm">{n.content}</p>
                      <div className="flex items-center justify-between mt-2">
                        <span className="text-xs text-slate-300 font-mono">
                          {new Date(n.created_at).toLocaleString("it-IT")}
                        </span>
                        <button
                          type="button"
                          onClick={() => removeNote(n.id)}
                          className="text-rose-300 text-xs hover:underline"
                          aria-label="Elimina nota"
                        >
                          Elimina
                        </button>
                      </div>
                    </li>
                  ))}
                  {notes.length === 0 && (
                    <p className="text-xs text-slate-400">Nessuna nota ancora.</p>
                  )}
                </ul>
              </div>
              <Button
                type="button"
                variant="outline"
                onClick={() => setSelected(null)}
                className="w-full border border-white bg-transparent text-white hover:bg-white/10"
              >
                Chiudi dettaglio
              </Button>
            </aside>
          )}
        </div>
      )}

      {/* TAB 2: CONTATTI EMAIL (UNIFICATI + IMPORT CSV/EXCEL) */}
      {activeTab === "contacts" && (
        <div
          id="panel-email-contacts"
          role="tabpanel"
          aria-labelledby="tab-email-contacts"
          className="space-y-4"
        >
          {/* Action bar inside Contatti Email */}
          <div className="rounded-xl border border-white bg-transparent p-4 flex flex-wrap items-center justify-between gap-3">
            <div className="space-y-0.5">
              <h2 className="text-base font-bold text-white">
                Rubrica Email dei Contatti
              </h2>
              <p className="text-xs text-slate-300">
                Tutte le email dei tuoi contatti in rubrica e iscritti Email Marketing. Carica un
                file CSV o Excel per importarle in blocco.
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <Button
                type="button"
                size="sm"
                data-testid="contacts-tab-import-btn"
                onClick={() => setImportOpen(true)}
                className="bg-transparent border border-white hover:bg-white/10 text-white font-bold gap-1.5 text-xs"
              >
                <Upload size={14} aria-hidden="true" /> Carica CSV / Excel
              </Button>
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => handleExport("csv")}
                className="border border-white bg-transparent text-white hover:bg-white/10 gap-1.5 text-xs"
              >
                <Download size={14} aria-hidden="true" /> Esporta CSV
              </Button>
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={handleBidirectionalSync}
                disabled={syncing}
                className="border border-white bg-transparent text-white hover:bg-white/10 gap-1.5 text-xs"
              >
                <RefreshCw
                  size={13}
                  className={syncing ? "animate-spin" : ""}
                  aria-hidden="true"
                />{" "}
                Sincronizza tutto
              </Button>
            </div>
          </div>

          {/* Contacts Email Table */}
          <div className="rounded-2xl border border-white bg-transparent overflow-hidden">
            {emailContacts.length === 0 ? (
              <div className="p-10 text-center space-y-3 text-slate-300">
                <Mail size={28} className="mx-auto text-white" aria-hidden="true" />
                <p>Nessun contatto email presente. Importa un file CSV o Excel per iniziare.</p>
                <Button
                  type="button"
                  onClick={() => setImportOpen(true)}
                  className="bg-transparent border border-white hover:bg-white/10 text-white font-bold gap-2"
                >
                  <Upload size={15} aria-hidden="true" /> Importa Contatti CSV / Excel
                </Button>
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table
                  className="w-full text-left border-collapse"
                  aria-label="Elenco email dei contatti CRM"
                >
                  <thead>
                    <tr className="border-b border-white bg-transparent text-xs uppercase font-semibold text-white">
                      <th className="p-4 pl-5">Contatto</th>
                      <th className="p-4">Email</th>
                      <th className="p-4">Origine</th>
                      <th className="p-4">Tag</th>
                      <th className="p-4">Sincronizzazione</th>
                      <th className="p-4 text-right pr-5">Azioni</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-white/40 text-sm">
                    {emailContacts.map((c) => (
                      <tr
                        key={c.email}
                        data-testid={`contact-email-row-${c.email}`}
                        className="hover:bg-white/5 transition-colors"
                      >
                        <td className="p-4 pl-5">
                          <p className="font-semibold text-white">{c.name}</p>
                          {(c.company || c.phone) && (
                            <p className="text-xs text-slate-300">
                              {[c.company, c.phone].filter(Boolean).join(" · ")}
                            </p>
                          )}
                        </td>
                        <td className="p-4 font-mono text-xs text-sky-300">{c.email}</td>
                        <td className="p-4">
                          <Badge
                            variant="outline"
                            className="border border-white bg-transparent text-white text-[11px]"
                          >
                            {c.source}
                          </Badge>
                        </td>
                        <td className="p-4">
                          <div className="flex flex-wrap gap-1">
                            {c.tags.length > 0 ? (
                              c.tags.slice(0, 3).map((t, i) => (
                                <span
                                  key={i}
                                  className="text-[10px] bg-transparent text-white border border-white px-2 py-0.5 rounded"
                                >
                                  {t}
                                </span>
                              ))
                            ) : (
                              <span className="text-xs text-slate-400">—</span>
                            )}
                          </div>
                        </td>
                        <td className="p-4">
                          {c.inCustomers && c.inEmailMarketing ? (
                            <span className="inline-flex items-center gap-1.5 text-xs text-emerald-400 font-medium">
                              <CheckCircle2 size={13} aria-hidden="true" /> Contatti + Email
                            </span>
                          ) : c.inCustomers ? (
                            <span className="text-xs text-amber-400 font-medium">
                              Solo in Contatti
                            </span>
                          ) : (
                            <span className="text-xs text-sky-400 font-medium">
                              Solo in Email Marketing
                            </span>
                          )}
                        </td>
                        <td className="p-4 pr-5">
                          <div className="flex items-center justify-end gap-1.5">
                            <Button
                              type="button"
                              variant="outline"
                              size="sm"
                              onClick={() => handleCopyEmail(c.email)}
                              title="Copia email"
                              aria-label={`Copia email ${c.email}`}
                              className="border border-white bg-transparent text-white hover:bg-white/10 h-8 px-2"
                            >
                              <Copy size={13} aria-hidden="true" />
                            </Button>
                            {c.customerObj && (
                              <Button
                                type="button"
                                variant="outline"
                                size="sm"
                                onClick={() => openEdit(c.customerObj)}
                                title="Modifica contatto"
                                aria-label={`Modifica ${c.name}`}
                                className="border border-white bg-transparent text-white hover:bg-white/10 h-8 px-2"
                              >
                                <Pencil size={13} aria-hidden="true" />
                              </Button>
                            )}
                            {(c.customerId || c.subscriberId) && (
                              <Button
                                type="button"
                                variant="outline"
                                size="sm"
                                onClick={() =>
                                  setConfirmDelete({
                                    type: c.customerId ? "customer" : "subscriber",
                                    id: c.customerId || c.subscriberId,
                                    name: c.name || c.email,
                                  })
                                }
                                title="Elimina contatto"
                                aria-label={`Elimina ${c.name || c.email}`}
                                className="border border-white bg-transparent text-rose-300 hover:bg-white/10 h-8 px-2"
                              >
                                <Trash2 size={13} aria-hidden="true" />
                              </Button>
                            )}
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </div>
      )}

      {/* Dialog: Crea / Modifica Contatto */}
      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="bg-slate-950 border-2 border-white text-white max-w-lg">
          <DialogHeader>
            <DialogTitle className="font-display text-2xl">
              {editing ? "Modifica contatto" : "Nuovo contatto"}
            </DialogTitle>
          </DialogHeader>
          <div className="space-y-3">
            {[
              ["name", "Nome *", "Nome e cognome"],
              ["company", "Azienda", "Nome azienda"],
              ["email", "Email", "email@dominio.it"],
              ["phone", "Telefono", "+39 …"],
              ["address", "Indirizzo", "Via / Città"],
              ["tags", "Tag (separati da virgola)", "Tag separati da virgola"],
            ].map(([k, l, p]) => (
              <div key={k}>
                <Label className="text-white">{l}</Label>
                <Input
                  data-testid={`customer-form-${k}`}
                  value={form[k] || ""}
                  onChange={(e) => setForm({ ...form, [k]: e.target.value })}
                  placeholder={p}
                  className="mt-1 bg-transparent border border-white text-white placeholder:text-slate-400"
                />
              </div>
            ))}
            <div>
              <Label className="text-white">Note</Label>
              <Textarea
                data-testid="customer-form-notes"
                value={form.notes || ""}
                onChange={(e) => setForm({ ...form, notes: e.target.value })}
                className="mt-1 bg-transparent border border-white text-white placeholder:text-slate-400"
                rows={3}
              />
            </div>
          </div>
          <DialogFooter>
            <Button
              type="button"
              variant="outline"
              onClick={() => setOpen(false)}
              className="border border-white bg-transparent text-white hover:bg-white/10"
            >
              Annulla
            </Button>
            <Button
              type="button"
              data-testid="save-customer-btn"
              onClick={save}
              className="border-2 border-white bg-transparent hover:bg-white/10 text-white font-bold"
            >
              Salva
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Dialog: Conferma eliminazione (accessibile, senza window.confirm) */}
      <Dialog
        open={Boolean(confirmDelete)}
        onOpenChange={(isOpen) => !isOpen && setConfirmDelete(null)}
      >
        <DialogContent className="bg-slate-950 border-2 border-white text-white max-w-md">
          <DialogHeader>
            <DialogTitle className="font-display text-xl">Conferma eliminazione</DialogTitle>
            <DialogDescription className="text-slate-300 text-sm">
              Vuoi eliminare definitivamente{" "}
              <strong className="text-white">{confirmDelete?.name}</strong>? L&apos;operazione
              non può essere annullata.
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button
              type="button"
              variant="outline"
              onClick={() => setConfirmDelete(null)}
              className="border border-white bg-transparent text-white hover:bg-white/10"
            >
              Annulla
            </Button>
            <Button
              type="button"
              data-testid="confirm-delete-btn"
              onClick={handleConfirmDelete}
              className="border-2 border-white bg-transparent hover:bg-white/10 text-rose-300 font-bold"
            >
              Elimina
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Dialog: Importa CSV / Excel */}
      <ImportContactsDialog
        open={importOpen}
        onOpenChange={setImportOpen}
        onImportSubmit={handleBulkImport}
        existingEmails={allExistingEmails}
        mode={activeTab === "contacts" ? "subscribers" : "customers"}
      />
    </div>
  );
}
