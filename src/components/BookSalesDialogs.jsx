import React, { useEffect, useMemo, useRef, useState } from "react";
import { toast } from "sonner";
import {
  BookOpen,
  Tablet,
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
import { Textarea } from "@/components/ui/textarea";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  SALE_FIELDS,
  parseBookSalesFile,
  buildBookSalesFromMapping,
  downloadBookSalesTemplateCsv,
  downloadBookSalesTemplateXlsx,
} from "@/lib/bookSalesImporter";

const EMPTY_FORM = {
  book_title: "Rinascita Cieca",
  platform: "amazon_kdp",
  format: "paperback",
  units: "1",
  royalty: "",
  gross_revenue: "",
  marketplace: "Amazon.it",
  sale_date: new Date().toISOString().slice(0, 10),
  notes: "",
};

export function BookSaleFormDialog({ open, onOpenChange, editingSale, onSubmit }) {
  const [form, setForm] = useState(EMPTY_FORM);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (open) {
      if (editingSale) {
        setForm({
          book_title: editingSale.book_title || "Rinascita Cieca",
          platform: editingSale.platform || "amazon_kdp",
          format: editingSale.format || "paperback",
          units: String(editingSale.units ?? 1),
          royalty: editingSale.royalty != null ? String(editingSale.royalty) : "",
          gross_revenue: editingSale.gross_revenue != null ? String(editingSale.gross_revenue) : "",
          marketplace: editingSale.marketplace || "",
          sale_date: editingSale.sale_date || new Date().toISOString().slice(0, 10),
          notes: editingSale.notes || "",
        });
      } else {
        setForm({
          ...EMPTY_FORM,
          sale_date: new Date().toISOString().slice(0, 10),
        });
      }
    }
  }, [open, editingSale]);

  const handlePlatformChange = (platform) => {
    setForm((prev) => {
      const nextStore =
        !prev.marketplace ||
        prev.marketplace === "Amazon.it" ||
        prev.marketplace === "StreetLib Store"
          ? platform === "amazon_kdp"
            ? "Amazon.it"
            : "StreetLib Store"
          : prev.marketplace;
      return { ...prev, platform, marketplace: nextStore };
    });
  };

  const handleSave = async (e) => {
    e.preventDefault();
    const unitsNum = Math.round(Number(form.units) || 0);
    if (unitsNum <= 0) {
      toast.error("Inserisci almeno 1 copia venduta.");
      return;
    }
    setSaving(true);
    try {
      await onSubmit({
        book_title: form.book_title.trim() || "Rinascita Cieca",
        platform: form.platform,
        format: form.format,
        units: unitsNum,
        royalty: Number(String(form.royalty).replace(",", ".")) || 0,
        gross_revenue: Number(String(form.gross_revenue).replace(",", ".")) || 0,
        marketplace: form.marketplace.trim(),
        sale_date: form.sale_date || new Date().toISOString().slice(0, 10),
        notes: form.notes.trim(),
      });
      onOpenChange(false);
    } finally {
      setSaving(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent
        data-testid="book-sale-form-dialog"
        className="bg-slate-900 border-2 border-slate-700 text-slate-100 max-w-lg"
      >
        <DialogHeader>
          <DialogTitle className="font-display text-2xl text-slate-50">
            {editingSale ? "Modifica vendita libro" : "Registra vendita libro"}
          </DialogTitle>
          <DialogDescription className="text-slate-400 text-xs">
            Traccia le vendite di copie cartacee o eBook da Amazon KDP o StreetLib.
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={handleSave} className="space-y-4">
          {/* Platform selector */}
          <div>
            <Label className="text-slate-300 text-xs uppercase tracking-wider font-semibold">
              Piattaforma *
            </Label>
            <div className="grid grid-cols-2 gap-2.5 mt-1.5" role="radiogroup" aria-label="Piattaforma di vendita">
              {[
                { key: "amazon_kdp", label: "Amazon KDP", active: "border-amber-400 bg-amber-500/20 text-amber-300" },
                { key: "streetlib", label: "StreetLib", active: "border-sky-400 bg-sky-500/20 text-sky-300" },
              ].map((p) => (
                <button
                  key={p.key}
                  type="button"
                  role="radio"
                  aria-checked={form.platform === p.key}
                  data-testid={`sale-platform-${p.key}`}
                  onClick={() => handlePlatformChange(p.key)}
                  className={`h-11 rounded-lg border-2 font-bold text-sm transition-colors ${
                    form.platform === p.key
                      ? p.active
                      : "border-slate-700 bg-slate-950 text-slate-300 hover:border-slate-600"
                  }`}
                >
                  {p.label}
                </button>
              ))}
            </div>
          </div>

          {/* Format selector */}
          <div>
            <Label className="text-slate-300 text-xs uppercase tracking-wider font-semibold">
              Formato *
            </Label>
            <div className="grid grid-cols-2 gap-2.5 mt-1.5" role="radiogroup" aria-label="Formato del libro">
              <button
                type="button"
                role="radio"
                aria-checked={form.format === "paperback"}
                data-testid="sale-format-paperback"
                onClick={() => setForm((prev) => ({ ...prev, format: "paperback" }))}
                className={`h-11 rounded-lg border-2 font-bold text-sm flex items-center justify-center gap-2 transition-colors ${
                  form.format === "paperback"
                    ? "border-emerald-400 bg-emerald-500/20 text-emerald-300"
                    : "border-slate-700 bg-slate-950 text-slate-300 hover:border-slate-600"
                }`}
              >
                <BookOpen size={16} aria-hidden="true" /> Cartaceo
              </button>
              <button
                type="button"
                role="radio"
                aria-checked={form.format === "ebook"}
                data-testid="sale-format-ebook"
                onClick={() => setForm((prev) => ({ ...prev, format: "ebook" }))}
                className={`h-11 rounded-lg border-2 font-bold text-sm flex items-center justify-center gap-2 transition-colors ${
                  form.format === "ebook"
                    ? "border-purple-400 bg-purple-500/20 text-purple-300"
                    : "border-slate-700 bg-slate-950 text-slate-300 hover:border-slate-600"
                }`}
              >
                <Tablet size={16} aria-hidden="true" /> eBook
              </button>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <Label htmlFor="sale-title" className="text-slate-300 text-xs">
                Titolo libro
              </Label>
              <Input
                id="sale-title"
                data-testid="sale-form-title"
                value={form.book_title}
                onChange={(e) => setForm({ ...form, book_title: e.target.value })}
                className="mt-1 bg-slate-950 border-slate-700 text-slate-100"
              />
            </div>
            <div>
              <Label htmlFor="sale-date" className="text-slate-300 text-xs">
                Data vendita *
              </Label>
              <Input
                id="sale-date"
                type="date"
                data-testid="sale-form-date"
                value={form.sale_date}
                onChange={(e) => setForm({ ...form, sale_date: e.target.value })}
                className="mt-1 bg-slate-950 border-slate-700 text-slate-100"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div>
              <Label htmlFor="sale-units" className="text-slate-300 text-xs">
                Copie vendute *
              </Label>
              <Input
                id="sale-units"
                type="number"
                min="1"
                step="1"
                data-testid="sale-form-units"
                value={form.units}
                onChange={(e) => setForm({ ...form, units: e.target.value })}
                className="mt-1 bg-slate-950 border-slate-700 text-slate-100"
              />
            </div>
            <div>
              <Label htmlFor="sale-royalty" className="text-slate-300 text-xs">
                Royalty netta (€)
              </Label>
              <Input
                id="sale-royalty"
                type="text"
                inputMode="decimal"
                placeholder="es. 14,50"
                data-testid="sale-form-royalty"
                value={form.royalty}
                onChange={(e) => setForm({ ...form, royalty: e.target.value })}
                className="mt-1 bg-slate-950 border-slate-700 text-slate-100"
              />
            </div>
            <div>
              <Label htmlFor="sale-gross" className="text-slate-300 text-xs">
                Incasso lordo (€)
              </Label>
              <Input
                id="sale-gross"
                type="text"
                inputMode="decimal"
                placeholder="es. 48,00"
                data-testid="sale-form-gross"
                value={form.gross_revenue}
                onChange={(e) => setForm({ ...form, gross_revenue: e.target.value })}
                className="mt-1 bg-slate-950 border-slate-700 text-slate-100"
              />
            </div>
          </div>

          <div>
            <Label htmlFor="sale-store" className="text-slate-300 text-xs">
              Marketplace / Libreria
            </Label>
            <Input
              id="sale-store"
              data-testid="sale-form-marketplace"
              value={form.marketplace}
              onChange={(e) => setForm({ ...form, marketplace: e.target.value })}
              placeholder={
                form.platform === "amazon_kdp"
                  ? "Amazon.it, Amazon.de, Amazon.com…"
                  : "IBS, Feltrinelli, Kobo, Apple Books, Mondadori…"
              }
              className="mt-1 bg-slate-950 border-slate-700 text-slate-100"
            />
          </div>

          <div>
            <Label htmlFor="sale-notes" className="text-slate-300 text-xs">
              Note
            </Label>
            <Textarea
              id="sale-notes"
              value={form.notes}
              onChange={(e) => setForm({ ...form, notes: e.target.value })}
              rows={2}
              placeholder="Es. Report mensile, promozione lancio, campagna social…"
              className="mt-1 bg-slate-950 border-slate-700 text-slate-100"
            />
          </div>

          <DialogFooter className="gap-2 pt-2">
            <Button
              type="button"
              variant="outline"
              onClick={() => onOpenChange(false)}
              className="border-slate-700 bg-slate-950 text-slate-200"
            >
              Annulla
            </Button>
            <Button
              type="submit"
              disabled={saving}
              data-testid="save-book-sale-btn"
              className="bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold"
            >
              {saving ? "Salvataggio…" : editingSale ? "Aggiorna vendita" : "Salva vendita"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}

export function ImportBookSalesDialog({ open, onOpenChange, onImportSubmit }) {
  const fileInputRef = useRef(null);
  const [dragging, setDragging] = useState(false);
  const [parsed, setParsed] = useState(null);
  const [mapping, setMapping] = useState({});
  const [defaultPlatform, setDefaultPlatform] = useState("amazon_kdp");
  const [defaultFormat, setDefaultFormat] = useState("paperback");
  const [parseError, setParseError] = useState("");
  const [submitting, setSubmitting] = useState(false);

  const reset = () => {
    setParsed(null);
    setMapping({});
    setParseError("");
    setSubmitting(false);
    if (fileInputRef.current) fileInputRef.current.value = "";
  };

  const handleOpenChange = (next) => {
    if (!next) reset();
    onOpenChange(next);
  };

  const handleFile = async (file) => {
    if (!file) return;
    setParseError("");
    try {
      const res = await parseBookSalesFile(file);
      setParsed(res);
      setMapping(res.mapping);
      setDefaultPlatform(res.inferredPlatform);
    } catch (err) {
      setParsed(null);
      setParseError(err?.message || "Impossibile leggere il file selezionato.");
    }
  };

  const previewSales = useMemo(() => {
    if (!parsed) return [];
    return buildBookSalesFromMapping(parsed.rows, mapping, defaultPlatform, defaultFormat);
  }, [parsed, mapping, defaultPlatform, defaultFormat]);

  const totals = useMemo(() => {
    let units = 0;
    let royalty = 0;
    let kdpUnits = 0;
    let streetlibUnits = 0;
    for (const s of previewSales) {
      units += s.units;
      royalty += s.royalty;
      if (s.platform === "amazon_kdp") kdpUnits += s.units;
      else streetlibUnits += s.units;
    }
    return {
      rows: previewSales.length,
      units,
      royalty: Math.round(royalty * 100) / 100,
      kdpUnits,
      streetlibUnits,
    };
  }, [previewSales]);

  const handleConfirm = async () => {
    if (!previewSales.length) {
      toast.error("Nessuna riga di vendita valida trovata. Verifica la mappatura della colonna Copie.");
      return;
    }
    setSubmitting(true);
    try {
      await onImportSubmit({
        sales: previewSales,
        defaultPlatform,
        defaultFormat,
      });
      handleOpenChange(false);
    } catch (err) {
      toast.error(err?.message || "Errore durante l'importazione delle vendite.");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={handleOpenChange}>
      <DialogContent
        data-testid="import-book-sales-dialog"
        className="bg-slate-900 border-2 border-slate-700 text-slate-100 max-w-3xl max-h-[90vh] overflow-y-auto"
      >
        <DialogHeader>
          <DialogTitle className="font-display text-2xl flex items-center gap-2.5 text-slate-50">
            <FileSpreadsheet className="text-amber-400 shrink-0" size={24} aria-hidden="true" />
            Importa Report Vendite Amazon KDP / StreetLib
          </DialogTitle>
          <DialogDescription className="text-slate-400 text-sm">
            Carica i file esportati da <strong className="text-slate-200">Amazon KDP</strong> o{" "}
            <strong className="text-slate-200">StreetLib</strong> (.xlsx, .xls o .csv). Il sistema
            riconosce automaticamente formato Cartaceo/eBook, copie e royalty.
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-5 py-2">
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-800 bg-slate-950/70 px-4 py-3">
            <p className="text-xs text-slate-300">
              Scarica un modello di esempio compatibile con KDP e StreetLib:
            </p>
            <div className="flex flex-wrap items-center gap-2">
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={downloadBookSalesTemplateCsv}
                className="border-slate-700 bg-slate-900 text-slate-200 hover:bg-slate-800 text-xs gap-1.5 h-8"
              >
                <Download size={13} aria-hidden="true" /> Modello CSV
              </Button>
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={downloadBookSalesTemplateXlsx}
                className="border-slate-700 bg-slate-900 text-slate-200 hover:bg-slate-800 text-xs gap-1.5 h-8"
              >
                <Download size={13} aria-hidden="true" /> Modello Excel (.xlsx)
              </Button>
            </div>
          </div>

          {/* Dropzone */}
          <div
            onDragOver={(e) => {
              e.preventDefault();
              setDragging(true);
            }}
            onDragLeave={() => setDragging(false)}
            onDrop={(e) => {
              e.preventDefault();
              setDragging(false);
              const f = e.dataTransfer?.files?.[0];
              if (f) handleFile(f);
            }}
            className={`rounded-xl border-2 border-dashed p-6 text-center transition-colors ${
              dragging
                ? "border-amber-400 bg-amber-500/10"
                : "border-slate-700 bg-slate-950/60 hover:border-slate-600"
            }`}
          >
            <input
              ref={fileInputRef}
              type="file"
              accept=".csv,.xlsx,.xls,.ods"
              data-testid="book-sales-file-input"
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
                    Trascina qui il report Amazon KDP o StreetLib
                  </p>
                  <p className="text-xs text-slate-400 mt-1">
                    Supporta report Excel (.xlsx, .xls) e file .csv
                  </p>
                </div>
                <Button
                  type="button"
                  onClick={() => fileInputRef.current?.click()}
                  className="bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold gap-2"
                >
                  <Upload size={16} aria-hidden="true" /> Seleziona report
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
                      {parsed.rows.length} righe nel file · {totals.rows} vendite pronte
                    </p>
                  </div>
                </div>
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={reset}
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

          {parsed && (
            <>
              {/* Defaults for files missing explicit platform/format columns */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 rounded-xl border border-slate-800 bg-slate-950/70 p-4">
                <div>
                  <Label htmlFor="import-default-platform" className="text-xs text-slate-300">
                    Piattaforma predefinita (se non presente nel file)
                  </Label>
                  <select
                    id="import-default-platform"
                    value={defaultPlatform}
                    onChange={(e) => setDefaultPlatform(e.target.value)}
                    className="mt-1 w-full h-9 rounded-md border border-slate-700 bg-slate-900 px-2.5 text-xs text-slate-100"
                  >
                    <option value="amazon_kdp">Amazon KDP</option>
                    <option value="streetlib">StreetLib</option>
                  </select>
                </div>
                <div>
                  <Label htmlFor="import-default-format" className="text-xs text-slate-300">
                    Formato predefinito (se non presente nel file)
                  </Label>
                  <select
                    id="import-default-format"
                    value={defaultFormat}
                    onChange={(e) => setDefaultFormat(e.target.value)}
                    className="mt-1 w-full h-9 rounded-md border border-slate-700 bg-slate-900 px-2.5 text-xs text-slate-100"
                  >
                    <option value="paperback">Cartaceo</option>
                    <option value="ebook">eBook</option>
                  </select>
                </div>
              </div>

              {/* Summary metrics */}
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                <div className="rounded-lg border border-slate-800 bg-slate-950 p-3">
                  <p className="text-[11px] uppercase tracking-wider text-slate-400">Copie totali</p>
                  <p className="text-xl font-extrabold text-slate-100 mt-0.5">{totals.units}</p>
                </div>
                <div className="rounded-lg border border-slate-800 bg-slate-950 p-3">
                  <p className="text-[11px] uppercase tracking-wider text-slate-400">Royalty totali</p>
                  <p className="text-xl font-extrabold text-emerald-400 mt-0.5">
                    {totals.royalty.toLocaleString("it-IT", { minimumFractionDigits: 2 })} €
                  </p>
                </div>
                <div className="rounded-lg border border-slate-800 bg-slate-950 p-3">
                  <p className="text-[11px] uppercase tracking-wider text-slate-400">Amazon KDP</p>
                  <p className="text-xl font-extrabold text-amber-400 mt-0.5">{totals.kdpUnits}</p>
                </div>
                <div className="rounded-lg border border-slate-800 bg-slate-950 p-3">
                  <p className="text-[11px] uppercase tracking-wider text-slate-400">StreetLib</p>
                  <p className="text-xl font-extrabold text-sky-400 mt-0.5">
                    {totals.streetlibUnits}
                  </p>
                </div>
              </div>

              {/* Column mapping */}
              <div className="space-y-2">
                <h3 className="text-xs uppercase tracking-wider font-bold text-amber-400">
                  Mappatura Colonne Report
                </h3>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  {SALE_FIELDS.map((field) => (
                    <div key={field.key}>
                      <Label htmlFor={`sale-map-${field.key}`} className="text-xs text-slate-300">
                        {field.label}
                      </Label>
                      <select
                        id={`sale-map-${field.key}`}
                        value={mapping[field.key] ?? -1}
                        onChange={(e) =>
                          setMapping((prev) => ({
                            ...prev,
                            [field.key]: Number(e.target.value),
                          }))
                        }
                        className="mt-1 w-full h-9 rounded-md border border-slate-700 bg-slate-950 px-2.5 text-xs text-slate-100"
                      >
                        <option value={-1}>— Usa predefinito / ignora —</option>
                        {parsed.headers.map((h, i) => (
                          <option key={i} value={i}>
                            {h}
                          </option>
                        ))}
                      </select>
                    </div>
                  ))}
                </div>
              </div>

              {/* Preview */}
              <div className="rounded-lg border border-slate-800 overflow-x-auto">
                <table className="w-full text-left text-xs border-collapse">
                  <thead>
                    <tr className="bg-slate-950 text-slate-400 border-b border-slate-800">
                      <th className="p-2.5">Data</th>
                      <th className="p-2.5">Canale</th>
                      <th className="p-2.5">Formato</th>
                      <th className="p-2.5">Store</th>
                      <th className="p-2.5 text-right">Copie</th>
                      <th className="p-2.5 text-right">Royalty</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-800/70">
                    {previewSales.slice(0, 5).map((s, idx) => (
                      <tr key={idx} className="bg-slate-900/50">
                        <td className="p-2.5 font-mono text-slate-300">{s.sale_date}</td>
                        <td className="p-2.5 font-semibold text-slate-100">
                          {s.platform === "amazon_kdp" ? "Amazon KDP" : "StreetLib"}
                        </td>
                        <td className="p-2.5 text-slate-300">
                          {s.format === "paperback" ? "Cartaceo" : "eBook"}
                        </td>
                        <td className="p-2.5 text-slate-400">{s.marketplace}</td>
                        <td className="p-2.5 text-right font-mono font-bold text-slate-100">
                          {s.units}
                        </td>
                        <td className="p-2.5 text-right font-mono text-emerald-400">
                          {s.royalty.toLocaleString("it-IT", { minimumFractionDigits: 2 })} €
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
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
            disabled={!parsed || submitting || totals.rows === 0}
            data-testid="confirm-import-book-sales-btn"
            onClick={handleConfirm}
            className="bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold gap-2"
          >
            {submitting ? (
              <>
                <RefreshCw size={15} className="animate-spin" aria-hidden="true" /> Importazione…
              </>
            ) : (
              <>
                <Upload size={15} aria-hidden="true" /> Importa vendite ({totals.rows})
              </>
            )}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
