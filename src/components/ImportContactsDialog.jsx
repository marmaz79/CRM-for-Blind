import React, { useMemo, useRef, useState } from "react";
import { toast } from "sonner";
import {
  Upload,
  FileSpreadsheet,
  Download,
  CheckCircle2,
  AlertCircle,
  X,
  RefreshCw,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  CONTACT_FIELDS,
  parseContactsFile,
  buildContactsFromMapping,
  downloadSampleCsv,
  downloadSampleXlsx,
} from "@/lib/contactImporter";

export default function ImportContactsDialog({
  open,
  onOpenChange,
  onImportSubmit,
  existingEmails = [],
  mode = "customers", // "customers" | "subscribers"
}) {
  const fileInputRef = useRef(null);
  const [dragging, setDragging] = useState(false);
  const [parsed, setParsed] = useState(null);
  const [mapping, setMapping] = useState({});
  const [parseError, setParseError] = useState("");
  const [skipDuplicates, setSkipDuplicates] = useState(true);
  const [syncOtherSection, setSyncOtherSection] = useState(true);
  const [defaultTag, setDefaultTag] = useState("Importato");
  const [submitting, setSubmitting] = useState(false);

  const existingSet = useMemo(
    () => new Set(existingEmails.filter(Boolean).map((e) => String(e).toLowerCase().trim())),
    [existingEmails]
  );

  const resetState = () => {
    setParsed(null);
    setMapping({});
    setParseError("");
    setSubmitting(false);
    if (fileInputRef.current) fileInputRef.current.value = "";
  };

  const handleOpenChange = (nextOpen) => {
    if (!nextOpen) resetState();
    onOpenChange(nextOpen);
  };

  const handleFile = async (file) => {
    if (!file) return;
    setParseError("");
    try {
      const result = await parseContactsFile(file);
      setParsed(result);
      setMapping(result.mapping);
    } catch (err) {
      setParsed(null);
      setParseError(err?.message || "Impossibile leggere il file selezionato.");
    }
  };

  const handleDrop = (e) => {
    e.preventDefault();
    setDragging(false);
    const file = e.dataTransfer?.files?.[0];
    if (file) handleFile(file);
  };

  const mappedContacts = useMemo(() => {
    if (!parsed) return [];
    return buildContactsFromMapping(parsed.rows, mapping);
  }, [parsed, mapping]);

  const stats = useMemo(() => {
    let withValidEmail = 0;
    let invalidEmail = 0;
    let duplicates = 0;
    const seen = new Set();

    for (const c of mappedContacts) {
      if (c.email) {
        if (c.validEmail) {
          withValidEmail++;
          if (existingSet.has(c.email) || seen.has(c.email)) {
            duplicates++;
          } else {
            seen.add(c.email);
          }
        } else {
          invalidEmail++;
        }
      }
    }

    const importable = mappedContacts.filter((c) => {
      if (mode === "subscribers") {
        if (!c.validEmail) return false;
      } else {
        if (!c.name && !c.validEmail) return false;
        if (c.email && !c.validEmail) return false;
      }
      return true;
    });

    return {
      total: mappedContacts.length,
      withValidEmail,
      invalidEmail,
      duplicates,
      importableCount: importable.length,
      importable,
    };
  }, [mappedContacts, existingSet, mode]);

  const handleConfirmImport = async () => {
    if (!stats.importable.length) {
      toast.error(
        mode === "subscribers"
          ? "Nessun contatto con email valida trovato. Controlla la mappatura della colonna Email."
          : "Nessun contatto valido da importare. Controlla la mappatura delle colonne."
      );
      return;
    }

    setSubmitting(true);
    try {
      const tags = defaultTag
        .split(/[;,]/)
        .map((t) => t.trim())
        .filter(Boolean);

      await onImportSubmit({
        contacts: stats.importable,
        skipDuplicates,
        syncOtherSection,
        defaultTags: tags,
      });
      handleOpenChange(false);
    } catch (err) {
      toast.error(err?.message || "Errore durante l'importazione dei contatti.");
    } finally {
      setSubmitting(false);
    }
  };

  const targetTitle =
    mode === "subscribers"
      ? "Importa Contatti Email da CSV o Excel"
      : "Importa Clienti e Contatti Email da CSV o Excel";

  return (
    <Dialog open={open} onOpenChange={handleOpenChange}>
      <DialogContent
        data-testid="import-contacts-dialog"
        className="bg-slate-900 border-2 border-slate-700 text-slate-100 max-w-3xl max-h-[90vh] overflow-y-auto"
      >
        <DialogHeader>
          <DialogTitle className="font-display text-2xl flex items-center gap-2.5 text-slate-50">
            <FileSpreadsheet className="text-amber-400 shrink-0" size={24} aria-hidden="true" />
            {targetTitle}
          </DialogTitle>
          <DialogDescription className="text-slate-400 text-sm">
            Carica un file esterno in formato <strong className="text-slate-200">.csv</strong>,{" "}
            <strong className="text-slate-200">.xlsx</strong> o{" "}
            <strong className="text-slate-200">.xls</strong>. Le colonne (Nome, Email, Telefono,
            Azienda, Tag) vengono riconosciute automaticamente.
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-5 py-2">
          {/* Template download bar */}
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-800 bg-slate-950/70 px-4 py-3">
            <p className="text-xs text-slate-300">
              Hai bisogno di un file di esempio già pronto?
            </p>
            <div className="flex flex-wrap items-center gap-2">
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={downloadSampleCsv}
                data-testid="download-sample-csv"
                className="border-slate-700 bg-slate-900 text-slate-200 hover:bg-slate-800 text-xs gap-1.5 h-8"
              >
                <Download size={13} aria-hidden="true" /> Modello CSV
              </Button>
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={downloadSampleXlsx}
                data-testid="download-sample-xlsx"
                className="border-slate-700 bg-slate-900 text-slate-200 hover:bg-slate-800 text-xs gap-1.5 h-8"
              >
                <Download size={13} aria-hidden="true" /> Modello Excel (.xlsx)
              </Button>
            </div>
          </div>

          {/* File dropzone */}
          <div
            onDragOver={(e) => {
              e.preventDefault();
              setDragging(true);
            }}
            onDragLeave={() => setDragging(false)}
            onDrop={handleDrop}
            className={`rounded-xl border-2 border-dashed p-6 text-center transition-colors ${
              dragging
                ? "border-amber-400 bg-amber-500/10"
                : "border-slate-700 bg-slate-950/60 hover:border-slate-600"
            }`}
          >
            <input
              ref={fileInputRef}
              id="contacts-file-upload"
              data-testid="contacts-file-input"
              type="file"
              accept=".csv,.xlsx,.xls,.ods,.txt"
              onChange={(e) => handleFile(e.target.files?.[0])}
              className="sr-only"
            />
            {!parsed ? (
              <div className="space-y-3">
                <div className="w-12 h-12 rounded-full bg-amber-500/15 border border-amber-500/40 flex items-center justify-center mx-auto">
                  <Upload className="text-amber-400" size={22} aria-hidden="true" />
                </div>
                <div>
                  <p className="text-sm font-semibold text-slate-100">
                    Trascina qui il tuo file CSV o Excel
                  </p>
                  <p className="text-xs text-slate-400 mt-1">
                    Supporta .xlsx, .xls, .csv (separatore virgola o punto e virgola) e liste di
                    email .txt
                  </p>
                </div>
                <Button
                  type="button"
                  onClick={() => fileInputRef.current?.click()}
                  data-testid="choose-import-file-btn"
                  className="bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold gap-2"
                >
                  <Upload size={16} aria-hidden="true" /> Seleziona file dal dispositivo
                </Button>
              </div>
            ) : (
              <div className="flex flex-wrap items-center justify-between gap-3 text-left">
                <div className="flex items-center gap-3 min-w-0">
                  <div className="w-10 h-10 rounded-lg bg-emerald-500/15 border border-emerald-500/40 flex items-center justify-center shrink-0">
                    <CheckCircle2 className="text-emerald-400" size={20} aria-hidden="true" />
                  </div>
                  <div className="min-w-0">
                    <p className="text-sm font-bold text-slate-100 truncate">{parsed.fileName}</p>
                    <p className="text-xs text-slate-400">
                      {parsed.rows.length} righe lette · {parsed.headers.length} colonne
                      {!parsed.hasHeaders && " (nessuna intestazione rilevata)"}
                    </p>
                  </div>
                </div>
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={resetState}
                  className="border-slate-700 bg-slate-900 text-slate-200 hover:bg-slate-800 gap-1.5 text-xs"
                >
                  <X size={14} aria-hidden="true" /> Cambia file
                </Button>
              </div>
            )}
          </div>

          {parseError && (
            <div
              role="alert"
              className="rounded-lg border border-rose-500/40 bg-rose-950/40 p-3 text-sm text-rose-200 flex items-center gap-2"
            >
              <AlertCircle size={16} className="shrink-0 text-rose-400" aria-hidden="true" />
              <span>{parseError}</span>
            </div>
          )}

          {/* Column mapping & preview */}
          {parsed && (
            <>
              {/* Stats summary */}
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                <div className="rounded-lg border border-slate-800 bg-slate-950 p-3">
                  <p className="text-[11px] uppercase tracking-wider text-slate-400">Righe trovate</p>
                  <p className="text-xl font-extrabold text-slate-100 mt-0.5">{stats.total}</p>
                </div>
                <div className="rounded-lg border border-slate-800 bg-slate-950 p-3">
                  <p className="text-[11px] uppercase tracking-wider text-slate-400">Email valide</p>
                  <p className="text-xl font-extrabold text-emerald-400 mt-0.5">
                    {stats.withValidEmail}
                  </p>
                </div>
                <div className="rounded-lg border border-slate-800 bg-slate-950 p-3">
                  <p className="text-[11px] uppercase tracking-wider text-slate-400">Già presenti</p>
                  <p className="text-xl font-extrabold text-amber-400 mt-0.5">{stats.duplicates}</p>
                </div>
                <div className="rounded-lg border border-slate-800 bg-slate-950 p-3">
                  <p className="text-[11px] uppercase tracking-wider text-slate-400">
                    Email non valide
                  </p>
                  <p className="text-xl font-extrabold text-rose-400 mt-0.5">
                    {stats.invalidEmail}
                  </p>
                </div>
              </div>

              {/* Column mapping grid */}
              <div className="space-y-2.5">
                <h3 className="text-xs uppercase tracking-wider font-bold text-amber-400">
                  Mappatura Colonne
                </h3>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  {CONTACT_FIELDS.map((field) => (
                    <div key={field.key}>
                      <Label
                        htmlFor={`map-${field.key}`}
                        className="text-xs text-slate-300 block mb-1"
                      >
                        {field.label}
                        {field.key === "email" && (
                          <span className="text-amber-400 ml-1">*</span>
                        )}
                      </Label>
                      <select
                        id={`map-${field.key}`}
                        data-testid={`map-select-${field.key}`}
                        value={mapping[field.key] ?? -1}
                        onChange={(e) =>
                          setMapping((prev) => ({
                            ...prev,
                            [field.key]: Number(e.target.value),
                          }))
                        }
                        className="w-full h-9 rounded-md border border-slate-700 bg-slate-950 px-2.5 text-xs text-slate-100 focus:outline-none focus:ring-2 focus:ring-amber-400"
                      >
                        <option value={-1}>— Non importare —</option>
                        {parsed.headers.map((h, idx) => (
                          <option key={idx} value={idx}>
                            {h}
                          </option>
                        ))}
                      </select>
                    </div>
                  ))}
                </div>
              </div>

              {/* Options */}
              <div className="rounded-xl border border-slate-800 bg-slate-950/70 p-4 space-y-3">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 items-center">
                  <label className="flex items-start gap-2.5 text-xs text-slate-200 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={skipDuplicates}
                      onChange={(e) => setSkipDuplicates(e.target.checked)}
                      className="mt-0.5 h-4 w-4 rounded border-slate-600 accent-amber-500"
                    />
                    <span>
                      <strong>Evita duplicati</strong>: salta i contatti con un&apos;email già
                      presente nel CRM
                    </span>
                  </label>

                  <label className="flex items-start gap-2.5 text-xs text-slate-200 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={syncOtherSection}
                      onChange={(e) => setSyncOtherSection(e.target.checked)}
                      className="mt-0.5 h-4 w-4 rounded border-slate-600 accent-amber-500"
                    />
                    <span>
                      {mode === "subscribers" ? (
                        <>
                          <strong>Salva anche in Clienti</strong>: aggiungi i contatti importati
                          nella rubrica Clienti
                        </>
                      ) : (
                        <>
                          <strong>Sincronizza Email Marketing</strong>: aggiungi le email valide
                          anche alla lista contatti Email Marketing
                        </>
                      )}
                    </span>
                  </label>
                </div>

                <div>
                  <Label htmlFor="import-default-tag" className="text-xs text-slate-300">
                    Etichetta / Tag da assegnare ai contatti importati (separati da virgola)
                  </Label>
                  <Input
                    id="import-default-tag"
                    value={defaultTag}
                    onChange={(e) => setDefaultTag(e.target.value)}
                    placeholder="es. Importato, Newsletter, Fiera 2026"
                    className="mt-1 h-9 bg-slate-900 border-slate-700 text-slate-100 text-xs"
                  />
                </div>
              </div>

              {/* Preview Table */}
              <div className="space-y-2">
                <p className="text-xs uppercase tracking-wider font-bold text-slate-400">
                  Anteprima (prime {Math.min(5, mappedContacts.length)} righe)
                </p>
                <div className="rounded-lg border border-slate-800 overflow-x-auto">
                  <table className="w-full text-left text-xs border-collapse">
                    <thead>
                      <tr className="bg-slate-950 text-slate-400 border-b border-slate-800">
                        <th className="p-2.5">Nome</th>
                        <th className="p-2.5">Email</th>
                        <th className="p-2.5">Azienda</th>
                        <th className="p-2.5">Telefono</th>
                        <th className="p-2.5">Stato</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-800/70">
                      {mappedContacts.slice(0, 5).map((c, idx) => {
                        const isDup = c.email && existingSet.has(c.email);
                        return (
                          <tr key={idx} className="bg-slate-900/50">
                            <td className="p-2.5 text-slate-100 font-medium">
                              {c.name || <span className="text-slate-500 italic">da email</span>}
                            </td>
                            <td className="p-2.5 font-mono text-slate-300">
                              {c.email || <span className="text-slate-500">—</span>}
                            </td>
                            <td className="p-2.5 text-slate-400">{c.company || "—"}</td>
                            <td className="p-2.5 text-slate-400">{c.phone || "—"}</td>
                            <td className="p-2.5">
                              {c.email && !c.validEmail ? (
                                <span className="text-rose-400 font-semibold">Email non valida</span>
                              ) : isDup ? (
                                <span className="text-amber-400 font-semibold">Già presente</span>
                              ) : (
                                <span className="text-emerald-400 font-semibold">Pronto</span>
                              )}
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              </div>
            </>
          )}
        </div>

        <DialogFooter className="gap-2 pt-2">
          <Button
            type="button"
            variant="outline"
            onClick={() => handleOpenChange(false)}
            className="border-slate-700 bg-slate-950 text-slate-200"
          >
            Annulla
          </Button>
          <Button
            type="button"
            data-testid="confirm-import-contacts-btn"
            disabled={!parsed || submitting || stats.importableCount === 0}
            onClick={handleConfirmImport}
            className="bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold gap-2"
          >
            {submitting ? (
              <>
                <RefreshCw size={15} className="animate-spin" aria-hidden="true" /> Importazione…
              </>
            ) : (
              <>
                <Upload size={15} aria-hidden="true" /> Importa{" "}
                {parsed ? `(${stats.importableCount})` : ""}
              </>
            )}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
