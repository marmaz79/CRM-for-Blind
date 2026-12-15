import React, { useCallback, useEffect, useMemo, useState } from "react";
import { toast } from "sonner";
import { doc, setDoc } from "firebase/firestore";
import { api, formatApiError } from "@/lib/api";
import { db } from "@/lib/firebase";
import { useAuth } from "@/contexts/AuthContext";
import {
  BookOpen,
  Tablet,
  ShoppingBag,
  Store,
  Plus,
  Upload,
  FileSpreadsheet,
  Pencil,
  Trash2,
  Coins,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  BookSaleFormDialog,
  ImportBookSalesDialog,
} from "@/components/BookSalesDialogs";
import { exportBookSalesXlsx } from "@/lib/bookSalesImporter";
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  ResponsiveContainer,
  CartesianGrid,
  Legend,
} from "recharts";

// Stable style objects (module-scope) to avoid re-creating on every render.
const CHART_WRAPPER_STYLE = { width: "100%", height: 300, minHeight: 240 };
const CHART_WRAPPER_STYLE_SM = { width: "100%", height: 280, minHeight: 220 };
const CHART_MARGIN = { left: -10 };
const BAR_RADIUS_SM = [6, 6, 0, 0];
const TOOLTIP_STYLE = {
  background: "#0f172a",
  border: "1px solid #334155",
  borderRadius: 8,
  color: "#f8fafc",
};

function Kpi({ icon: Icon, label, value, sub, testid, accent }) {
  return (
    <article
      data-testid={testid}
      aria-label={`${label}: ${value}${sub ? `, ${sub}` : ""}`}
      className="rounded-2xl border border-slate-800/90 bg-[#080d21] p-5 sm:p-6 shadow-sm flex items-center justify-between hover:border-slate-700/80 transition-all"
    >
      <div className="min-w-0">
        <p
          className="text-[11px] sm:text-xs uppercase tracking-wider text-slate-400 font-bold"
          id={`${testid}-lbl`}
        >
          {label}
        </p>
        <p
          className="font-display text-3xl sm:text-4xl font-black text-white mt-2 tracking-tight truncate"
          aria-describedby={`${testid}-lbl`}
        >
          {value}
        </p>
        {sub && <p className="text-xs text-slate-400 mt-2 font-medium">{sub}</p>}
      </div>
      <div
        className="w-13 h-13 sm:w-14 sm:h-14 rounded-2xl border-2 flex items-center justify-center shrink-0 ml-4"
        style={{ borderColor: accent, background: `${accent}15` }}
        aria-hidden="true"
      >
        <Icon size={25} strokeWidth={2.2} style={{ color: accent }} />
      </div>
      <span className="sr-only">
        Metrica {label}: {value}. {sub || ""}
      </span>
    </article>
  );
}

const EMPTY_BOOK_SALES = {
  total_units: 0,
  total_royalty: 0,
  total_gross: 0,
  records_count: 0,
  by_platform: {
    amazon_kdp: {
      units: 0,
      royalty: 0,
      gross_revenue: 0,
      paperback_units: 0,
      paperback_royalty: 0,
      ebook_units: 0,
      ebook_royalty: 0,
    },
    streetlib: {
      units: 0,
      royalty: 0,
      gross_revenue: 0,
      paperback_units: 0,
      paperback_royalty: 0,
      ebook_units: 0,
      ebook_royalty: 0,
    },
  },
  by_format: {
    paperback: { units: 0, royalty: 0 },
    ebook: { units: 0, royalty: 0 },
  },
  monthly: [],
  recent: [],
};

export default function Dashboard() {
  const { user } = useAuth();
  const [data, setData] = useState(null);
  const [platformFilter, setPlatformFilter] = useState("all"); // "all" | "amazon_kdp" | "streetlib"
  const [chartMetric, setChartMetric] = useState("units"); // "units" | "royalty"
  const [saleDialogOpen, setSaleDialogOpen] = useState(false);
  const [importDialogOpen, setImportDialogOpen] = useState(false);
  const [editingSale, setEditingSale] = useState(null);
  const [confirmDeleteSale, setConfirmDeleteSale] = useState(null);

  const loadDashboard = useCallback(async () => {
    try {
      const r = await api.get("/stats/dashboard");
      setData(r.data);
    } catch {
      // ignore transient error
    }
  }, []);

  useEffect(() => {
    loadDashboard();
  }, [loadDashboard]);

  const mirrorSalesToFirestore = async (salesList) => {
    if (!Array.isArray(salesList) || salesList.length === 0) return;
    for (const s of salesList.slice(0, 100)) {
      try {
        await setDoc(
          doc(db, "book_sales", s.id),
          {
            id: s.id,
            owner_id: s.owner_id || user?.id || "",
            book_title: s.book_title || "Rinascita Cieca",
            platform: s.platform,
            format: s.format,
            units: Number(s.units) || 0,
            royalty: Number(s.royalty) || 0,
            gross_revenue: Number(s.gross_revenue) || 0,
            marketplace: s.marketplace || "",
            sale_date: s.sale_date || "",
            notes: s.notes || "",
            created_at: s.created_at || new Date().toISOString(),
          },
          { merge: true }
        );
      } catch {
        // Non-blocking Firestore sync
      }
    }
  };

  const handleSaveSale = async (payload) => {
    try {
      if (editingSale) {
        const { data: updated } = await api.patch(`/book-sales/${editingSale.id}`, payload);
        mirrorSalesToFirestore([updated]);
        toast.success("Vendita aggiornata.");
      } else {
        const { data: created } = await api.post("/book-sales", payload);
        mirrorSalesToFirestore([created]);
        toast.success("Vendita registrata nella dashboard.");
      }
      setEditingSale(null);
      await loadDashboard();
    } catch (e) {
      toast.error(formatApiError(e.response?.data?.detail));
      throw e;
    }
  };

  const handleImportSales = async ({ sales, defaultPlatform, defaultFormat }) => {
    const { data: res } = await api.post("/book-sales/import", {
      sales,
      defaultPlatform,
      defaultFormat,
    });
    if (Array.isArray(res?.sales) && res.sales.length > 0) {
      mirrorSalesToFirestore(res.sales);
    }
    toast.success(
      `Report importato: ${res.imported} righe di vendita caricate${
        res.skipped ? ` (${res.skipped} righe saltate)` : ""
      }.`
    );
    await loadDashboard();
  };

  const handleDeleteSale = async () => {
    if (!confirmDeleteSale) return;
    try {
      await api.delete(`/book-sales/${confirmDeleteSale.id}`);
      toast.success("Vendita eliminata.");
      setConfirmDeleteSale(null);
      await loadDashboard();
    } catch (e) {
      toast.error(formatApiError(e.response?.data?.detail));
    }
  };

  const bookSales = data?.book_sales || EMPTY_BOOK_SALES;

  const filteredRecentSales = useMemo(() => {
    return (bookSales.recent || []).filter((s) => {
      if (platformFilter !== "all" && s.platform !== platformFilter) return false;
      return true;
    });
  }, [bookSales.recent, platformFilter]);

  const filteredTotals = useMemo(() => {
    if (platformFilter === "amazon_kdp") {
      return {
        units: bookSales.by_platform.amazon_kdp.units,
        royalty: bookSales.by_platform.amazon_kdp.royalty,
      };
    }
    if (platformFilter === "streetlib") {
      return {
        units: bookSales.by_platform.streetlib.units,
        royalty: bookSales.by_platform.streetlib.royalty,
      };
    }
    return {
      units: bookSales.total_units,
      royalty: bookSales.total_royalty,
    };
  }, [bookSales, platformFilter]);

  if (!data)
    return (
      <p
        className="text-slate-400"
        data-testid="dashboard-loading"
        role="status"
        aria-live="polite"
      >
        Caricamento metriche dashboard…
      </p>
    );

  const fmtEurExact = (n) =>
    `${(Number(n) || 0).toLocaleString("it-IT", {
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    })} €`;

  const pctOf = (a, b) => (b > 0 ? Math.round((a / b) * 100) : 0);

  const kdp = bookSales.by_platform.amazon_kdp;
  const sl = bookSales.by_platform.streetlib;
  const breakdownRows = [
    {
      key: "kdp_paperback",
      label: "Amazon KDP · Cartaceo",
      units: kdp.units,
      royalty: kdp.royalty,
      color: "#F59E0B",
      icon: BookOpen,
    },
    {
      key: "streetlib_ebook",
      label: "StreetLib · eBook",
      units: sl.units,
      royalty: sl.royalty,
      color: "#38BDF8",
      icon: Tablet,
    },
  ];

  const handleExportSales = () => {
    if (!filteredRecentSales.length) {
      toast.error("Nessuna vendita registrata da esportare.");
      return;
    }
    exportBookSalesXlsx(filteredRecentSales);
    toast.success(`Esportate ${filteredRecentSales.length} righe di vendita in Excel.`);
  };

  return (
    <div data-testid="dashboard-page" className="space-y-8 w-full max-w-7xl mx-auto">
      {/* Screen Reader Executive Summary: Read automatically by screen readers on page load */}
      <div
        className="sr-only"
        role="region"
        aria-label="Riepilogo vocale per screen reader"
        aria-live="polite"
      >
        <h2>Riepilogo accessibile vendite libri Amazon KDP e StreetLib</h2>
        <p>
          Vendite libri: {bookSales.total_units} copie totali vendute per{" "}
          {fmtEurExact(bookSales.total_royalty)} di royalty.
          Formato Cartaceo su Amazon KDP: {kdp.units} copie per {fmtEurExact(kdp.royalty)} di royalty.
          Formato eBook su StreetLib: {sl.units} copie per {fmtEurExact(sl.royalty)} di royalty.
        </p>
      </div>

      <header className="flex flex-col lg:flex-row lg:items-end justify-between gap-4">
        <div>
          <p
            className="text-xs uppercase tracking-[0.25em] text-amber-500 font-semibold mb-1"
            aria-hidden="true"
          >
            Panoramica Editoriale
          </p>
          <h1 className="font-display text-4xl sm:text-5xl font-black text-white tracking-tight">
            Dashboard.
          </h1>
          <p className="text-slate-400 text-sm sm:text-base mt-2 max-w-2xl leading-relaxed">
            Monitora le vendite e le royalty del formato Cartaceo su Amazon KDP e del formato eBook
            su StreetLib.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <Button
            type="button"
            variant="outline"
            data-testid="import-book-sales-btn"
            onClick={() => setImportDialogOpen(true)}
            className="border-amber-500/60 bg-amber-500/10 text-amber-300 hover:bg-amber-500/20 font-semibold gap-2"
          >
            <Upload size={16} aria-hidden="true" /> Importa Report KDP / StreetLib
          </Button>
          <Button
            type="button"
            variant="outline"
            data-testid="export-book-sales-btn"
            onClick={handleExportSales}
            className="border-slate-700 bg-slate-900 text-slate-200 hover:bg-slate-800 gap-2"
          >
            <FileSpreadsheet size={16} aria-hidden="true" /> Esporta Excel
          </Button>
          <Button
            type="button"
            data-testid="add-book-sale-btn"
            onClick={() => {
              setEditingSale(null);
              setSaleDialogOpen(true);
            }}
            className="bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold gap-2"
          >
            <Plus size={18} aria-hidden="true" /> Registra Vendita
          </Button>
        </div>
      </header>

      {/* ============================================================
          SEZIONE VENDITE LIBRI: AMAZON KDP & STREETLIB (CARTACEO / EBOOK)
          ============================================================ */}
      <section
        aria-label="Tracciamento vendite libri Amazon KDP e StreetLib"
        data-testid="book-sales-section"
        className="space-y-5"
      >
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <BookOpen size={20} className="text-amber-400" aria-hidden="true" />
            <h2 className="font-display text-2xl font-bold text-white tracking-tight">
              Vendite Libri · Amazon KDP &amp; StreetLib
            </h2>
          </div>

          {/* Unified Channel & Format filter */}
          <div className="flex flex-wrap items-center gap-2">
            <div
              role="group"
              aria-label="Filtra per canale e formato"
              className="inline-flex rounded-lg border border-slate-800 bg-slate-900/80 p-1 gap-1"
            >
              {[
                { key: "all", label: "Tutti" },
                { key: "amazon_kdp", label: "Amazon KDP · Cartaceo" },
                { key: "streetlib", label: "StreetLib · eBook" },
              ].map((opt) => (
                <button
                  key={opt.key}
                  type="button"
                  data-testid={`filter-platform-${opt.key}`}
                  aria-pressed={platformFilter === opt.key}
                  onClick={() => setPlatformFilter(opt.key)}
                  className={`px-3 py-1.5 rounded-md text-xs font-semibold transition-colors ${
                    platformFilter === opt.key
                      ? "bg-amber-500 text-slate-950 font-bold"
                      : "text-slate-300 hover:text-white"
                  }`}
                >
                  {opt.label}
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* 4 Book Sales KPI Cards */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 sm:gap-5">
          <Kpi
            icon={BookOpen}
            label="Copie Vendute"
            value={filteredTotals.units.toLocaleString("it-IT")}
            sub={`Amazon Cartaceo: ${kdp.units} · StreetLib eBook: ${sl.units}`}
            accent="#10B981"
            testid="kpi-book-total-units"
          />
          <Kpi
            icon={Coins}
            label="Royalty Totali"
            value={fmtEurExact(filteredTotals.royalty)}
            sub={`Cartaceo: ${fmtEurExact(kdp.royalty)} · eBook: ${fmtEurExact(sl.royalty)}`}
            accent="#C084FC"
            testid="kpi-book-total-royalty"
          />
          <Kpi
            icon={ShoppingBag}
            label="Amazon KDP · Cartaceo"
            value={`${kdp.units} copie`}
            sub={`Formato Cartaceo · Royalty ${fmtEurExact(kdp.royalty)}`}
            accent="#F59E0B"
            testid="kpi-book-kdp"
          />
          <Kpi
            icon={Store}
            label="StreetLib · eBook"
            value={`${sl.units} copie`}
            sub={`Formato eBook · Royalty ${fmtEurExact(sl.royalty)}`}
            accent="#38BDF8"
            testid="kpi-book-streetlib"
          />
        </div>

        {/* Book Sales Charts & Channel × Format Breakdown */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Monthly Book Sales Stacked Chart */}
          <div className="lg:col-span-2 surface rounded-xl border-2 border-slate-800 bg-slate-900/60 p-6">
            <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
              <div>
                <h3 className="font-display text-xl font-bold text-slate-100">
                  Andamento Mensile Vendite Libri
                </h3>
                <p className="text-xs text-slate-400 mt-0.5">
                  Confronto tra formato Cartaceo (Amazon KDP) e formato eBook (StreetLib)
                </p>
              </div>
              <div
                role="group"
                aria-label="Metrica grafico vendite"
                className="inline-flex rounded-lg border border-slate-800 bg-slate-950 p-1 gap-1"
              >
                <button
                  type="button"
                  onClick={() => setChartMetric("units")}
                  aria-pressed={chartMetric === "units"}
                  className={`px-2.5 py-1 rounded text-xs font-semibold ${
                    chartMetric === "units"
                      ? "bg-amber-500 text-slate-950 font-bold"
                      : "text-slate-300 hover:text-white"
                  }`}
                >
                  Copie
                </button>
                <button
                  type="button"
                  onClick={() => setChartMetric("royalty")}
                  aria-pressed={chartMetric === "royalty"}
                  className={`px-2.5 py-1 rounded text-xs font-semibold ${
                    chartMetric === "royalty"
                      ? "bg-amber-500 text-slate-950 font-bold"
                      : "text-slate-300 hover:text-white"
                  }`}
                >
                  Royalty (€)
                </button>
              </div>
            </div>

            {bookSales.monthly.length === 0 ? (
              <div
                data-testid="book-sales-empty-chart"
                className="h-[260px] rounded-xl border-2 border-dashed border-slate-800 flex flex-col items-center justify-center text-center p-6 space-y-3"
              >
                <BookOpen size={28} className="text-slate-600" aria-hidden="true" />
                <div className="space-y-1 max-w-md">
                  <p className="text-sm font-semibold text-slate-200">
                    Nessuna vendita registrata ancora
                  </p>
                  <p className="text-xs text-slate-400">
                    Registra una vendita manuale oppure importa un report Excel/CSV esportato da
                    Amazon KDP o StreetLib per vedere subito grafici e royalty.
                  </p>
                </div>
                <div className="flex flex-wrap justify-center gap-2 pt-1">
                  <Button
                    type="button"
                    size="sm"
                    onClick={() => {
                      setEditingSale(null);
                      setSaleDialogOpen(true);
                    }}
                    className="bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold text-xs gap-1.5"
                  >
                    <Plus size={14} aria-hidden="true" /> Registra Vendita
                  </Button>
                  <Button
                    type="button"
                    size="sm"
                    variant="outline"
                    onClick={() => setImportDialogOpen(true)}
                    className="border-slate-700 bg-slate-950 text-slate-200 hover:bg-slate-800 text-xs gap-1.5"
                  >
                    <Upload size={14} aria-hidden="true" /> Importa Report
                  </Button>
                </div>
              </div>
            ) : (
              <>
                {/* Accessible table for screen readers */}
                <div className="sr-only">
                  <table>
                    <caption>Vendite mensili di libri: Cartaceo Amazon KDP ed eBook StreetLib</caption>
                    <thead>
                      <tr>
                        <th scope="col">Mese</th>
                        <th scope="col">Amazon KDP · Cartaceo</th>
                        <th scope="col">StreetLib · eBook</th>
                        <th scope="col">Royalty Totali</th>
                      </tr>
                    </thead>
                    <tbody>
                      {bookSales.monthly.map((m) => (
                        <tr key={m.month}>
                          <th scope="row">{m.month}</th>
                          <td>{m.amazon_kdp_paperback} copie</td>
                          <td>{m.streetlib_ebook} copie</td>
                          <td>{fmtEurExact(m.total_royalty)}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>

                <div style={CHART_WRAPPER_STYLE} aria-hidden="true" role="presentation">
                  <ResponsiveContainer>
                    <BarChart data={bookSales.monthly} margin={CHART_MARGIN}>
                      <CartesianGrid stroke="#1e293b" strokeDasharray="3 3" />
                      <XAxis dataKey="month" stroke="#94a3b8" fontSize={12} />
                      <YAxis
                        stroke="#94a3b8"
                        fontSize={12}
                        allowDecimals={chartMetric === "royalty"}
                      />
                      <Tooltip
                        contentStyle={TOOLTIP_STYLE}
                        formatter={(val, name) =>
                          chartMetric === "royalty"
                            ? [fmtEurExact(val), name]
                            : [`${val} copie`, name]
                        }
                      />
                      <Legend wrapperStyle={{ fontSize: "12px", color: "#cbd5e1" }} />
                      {chartMetric === "units" ? (
                        <>
                          <Bar
                            dataKey="amazon_kdp_paperback"
                            name="Amazon KDP · Cartaceo"
                            stackId="a"
                            fill="#F59E0B"
                          />
                          <Bar
                            dataKey="streetlib_ebook"
                            name="StreetLib · eBook"
                            stackId="a"
                            fill="#38BDF8"
                            radius={[6, 6, 0, 0]}
                          />
                        </>
                      ) : (
                        <>
                          <Bar
                            dataKey="amazon_kdp_royalty"
                            name="Royalty Cartaceo · Amazon KDP"
                            stackId="r"
                            fill="#F59E0B"
                          />
                          <Bar
                            dataKey="streetlib_royalty"
                            name="Royalty eBook · StreetLib"
                            stackId="r"
                            fill="#38BDF8"
                            radius={[6, 6, 0, 0]}
                          />
                        </>
                      )}
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              </>
            )}
          </div>

          {/* Channel × Format Breakdown Card */}
          <div className="surface rounded-xl border-2 border-slate-800 bg-slate-900/60 p-6 flex flex-col justify-between">
            <div>
              <h3 className="font-display text-xl font-bold text-slate-100 mb-1">
                Ripartizione Canale &amp; Formato
              </h3>
              <p className="text-xs text-slate-400 mb-5">
                Dettaglio copie vendute e royalty nette
              </p>

              <ul className="space-y-4" aria-label="Ripartizione vendite per canale e formato">
                {breakdownRows.map((row) => {
                  const Icon = row.icon;
                  const share = pctOf(row.units, bookSales.total_units);
                  return (
                    <li key={row.key} className="space-y-1.5">
                      <div className="flex items-center justify-between gap-2 text-sm">
                        <span className="flex items-center gap-2 text-slate-200 font-medium">
                          <Icon size={14} style={{ color: row.color }} aria-hidden="true" />
                          {row.label}
                        </span>
                        <span className="font-mono text-xs text-slate-100 font-bold">
                          {row.units} copie{" "}
                          <span className="text-slate-400 font-normal">({share}%)</span>
                        </span>
                      </div>
                      <div className="h-2 rounded-full bg-slate-800 overflow-hidden">
                        <div
                          className="h-full rounded-full transition-all duration-300"
                          style={{ width: `${share}%`, backgroundColor: row.color }}
                        />
                      </div>
                      <p className="text-[11px] text-slate-400 text-right font-mono">
                        Royalty: <span className="text-emerald-400">{fmtEurExact(row.royalty)}</span>
                      </p>
                    </li>
                  );
                })}
              </ul>
            </div>

            <div className="mt-6 pt-4 border-t border-slate-800 flex items-center justify-between text-xs">
              <span className="text-slate-400">Incasso lordo rilevato</span>
              <span className="font-mono font-bold text-slate-100">
                {fmtEurExact(bookSales.total_gross)}
              </span>
            </div>
          </div>
        </div>

        {/* Recent Book Sales Log Table */}
        <div className="surface rounded-xl border-2 border-slate-800 bg-slate-900/60 overflow-hidden">
          <div className="p-5 border-b border-slate-800 flex flex-wrap items-center justify-between gap-3">
            <div>
              <h3 className="font-display text-lg font-bold text-slate-100">
                Registro Vendite Libri ({filteredRecentSales.length})
              </h3>
              <p className="text-xs text-slate-400">
                Elenco cronologico delle vendite registrate o importate da Amazon KDP e StreetLib
              </p>
            </div>
            {platformFilter !== "all" && (
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => setPlatformFilter("all")}
                className="border-slate-700 bg-slate-950 text-slate-300 text-xs h-8"
              >
                Mostra tutti
              </Button>
            )}
          </div>

          {filteredRecentSales.length === 0 ? (
            <p className="p-6 text-center text-sm text-slate-400" data-testid="book-sales-empty-table">
              Nessuna vendita trovata per i filtri selezionati.
            </p>
          ) : (
            <div className="overflow-x-auto">
              <table
                className="w-full text-left border-collapse"
                aria-label="Registro delle vendite libri Amazon KDP e StreetLib"
              >
                <thead>
                  <tr className="border-b border-slate-800 bg-slate-950/60 text-xs uppercase font-semibold text-slate-400">
                    <th className="p-3.5 pl-5">Data</th>
                    <th className="p-3.5">Piattaforma</th>
                    <th className="p-3.5">Formato</th>
                    <th className="p-3.5">Titolo &amp; Store</th>
                    <th className="p-3.5 text-right">Copie</th>
                    <th className="p-3.5 text-right">Royalty</th>
                    <th className="p-3.5 text-right pr-5">Azioni</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-800/80 text-sm">
                  {filteredRecentSales.slice(0, 25).map((s) => (
                    <tr
                      key={s.id}
                      data-testid={`book-sale-row-${s.id}`}
                      className="hover:bg-slate-800/30 transition-colors"
                    >
                      <td className="p-3.5 pl-5 font-mono text-xs text-slate-300 whitespace-nowrap">
                        {s.sale_date}
                      </td>
                      <td className="p-3.5 whitespace-nowrap">
                        <Badge
                          variant="outline"
                          className={
                            s.platform === "amazon_kdp"
                              ? "border-amber-500/50 bg-amber-950/40 text-amber-300 text-xs font-semibold"
                              : "border-sky-500/50 bg-sky-950/40 text-sky-300 text-xs font-semibold"
                          }
                        >
                          {s.platform === "amazon_kdp" ? "Amazon KDP" : "StreetLib"}
                        </Badge>
                      </td>
                      <td className="p-3.5 whitespace-nowrap">
                        <span
                          className={`inline-flex items-center gap-1.5 text-xs font-semibold ${
                            s.platform === "amazon_kdp" ? "text-amber-300" : "text-sky-300"
                          }`}
                        >
                          {s.platform === "amazon_kdp" ? (
                            <BookOpen size={13} aria-hidden="true" />
                          ) : (
                            <Tablet size={13} aria-hidden="true" />
                          )}
                          {s.platform === "amazon_kdp" ? "Cartaceo" : "eBook"}
                        </span>
                      </td>
                      <td className="p-3.5">
                        <p className="font-semibold text-slate-100 text-xs sm:text-sm">
                          {s.book_title || "Rinascita Cieca"}
                        </p>
                        <p className="text-xs text-slate-400">
                          {s.marketplace || (s.platform === "amazon_kdp" ? "Amazon.it" : "StreetLib")}
                          {s.notes ? ` · ${s.notes}` : ""}
                        </p>
                      </td>
                      <td className="p-3.5 text-right font-mono font-bold text-slate-100">
                        {s.units}
                      </td>
                      <td className="p-3.5 text-right font-mono font-bold text-emerald-400 whitespace-nowrap">
                        {fmtEurExact(s.royalty)}
                      </td>
                      <td className="p-3.5 pr-5">
                        <div className="flex items-center justify-end gap-1.5">
                          <Button
                            type="button"
                            variant="outline"
                            size="sm"
                            aria-label={`Modifica vendita del ${s.sale_date}`}
                            onClick={() => {
                              setEditingSale(s);
                              setSaleDialogOpen(true);
                            }}
                            className="border-slate-700 bg-slate-950 text-slate-200 h-8 px-2"
                          >
                            <Pencil size={13} aria-hidden="true" />
                          </Button>
                          <Button
                            type="button"
                            variant="outline"
                            size="sm"
                            aria-label={`Elimina vendita del ${s.sale_date}`}
                            onClick={() => setConfirmDeleteSale(s)}
                            className="border-rose-900 bg-slate-950 text-rose-400 hover:bg-rose-950 h-8 px-2"
                          >
                            <Trash2 size={13} aria-hidden="true" />
                          </Button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </section>

      {/* ============================================================
          GRAFICI DEDICATI PER FORMATO: CARTACEO (AMAZON KDP) & EBOOK (STREETLIB)
          ============================================================ */}
      <section
        aria-label="Grafici vendite per formato Cartaceo Amazon KDP ed eBook StreetLib"
        data-testid="book-format-charts"
        className="space-y-6 pt-2 border-t border-slate-800/80"
      >
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {/* Chart 1: Formato Cartaceo (solo Amazon KDP) */}
          <article
            aria-label="Grafico vendite formato Cartaceo su Amazon KDP"
            data-testid="chart-paperback-sales"
            className="surface rounded-xl border-2 border-slate-800 bg-slate-900/60 p-6"
          >
            <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
              <div>
                <h2 className="font-display text-xl font-bold text-slate-100 flex items-center gap-2">
                  <BookOpen size={18} className="text-amber-400" aria-hidden="true" />
                  Vendite Cartaceo · Amazon KDP
                </h2>
                <p className="text-xs text-slate-400 mt-0.5">
                  Copie cartacee mensili vendute esclusivamente su Amazon KDP
                </p>
              </div>
              <Badge
                variant="outline"
                className="border-amber-500/40 bg-amber-950/40 text-amber-300 font-mono text-xs"
              >
                {kdp.units} copie · {fmtEurExact(kdp.royalty)}
              </Badge>
            </div>

            {bookSales.monthly.length === 0 ? (
              <div className="h-[260px] rounded-xl border-2 border-dashed border-slate-800 flex flex-col items-center justify-center text-center p-6 text-slate-400 text-xs">
                <BookOpen size={24} className="text-slate-600 mb-2" aria-hidden="true" />
                Nessuna vendita cartacea registrata su Amazon KDP. Registra o importa vendite per
                visualizzare il grafico.
              </div>
            ) : (
              <>
                <div className="sr-only">
                  <table>
                    <caption>Vendite mensili in formato Cartaceo su Amazon KDP</caption>
                    <thead>
                      <tr>
                        <th scope="col">Mese</th>
                        <th scope="col">Copie Cartaceo (Amazon KDP)</th>
                        <th scope="col">Royalty</th>
                      </tr>
                    </thead>
                    <tbody>
                      {bookSales.monthly.map((m) => (
                        <tr key={m.month}>
                          <th scope="row">{m.month}</th>
                          <td>{m.amazon_kdp_paperback} copie</td>
                          <td>{fmtEurExact(m.amazon_kdp_royalty)}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>

                <div style={CHART_WRAPPER_STYLE_SM} aria-hidden="true" role="presentation">
                  <ResponsiveContainer>
                    <BarChart data={bookSales.monthly} margin={CHART_MARGIN}>
                      <CartesianGrid stroke="#1e293b" strokeDasharray="3 3" />
                      <XAxis dataKey="month" stroke="#94a3b8" fontSize={12} />
                      <YAxis stroke="#94a3b8" fontSize={12} allowDecimals={false} />
                      <Tooltip
                        contentStyle={TOOLTIP_STYLE}
                        formatter={(val, name) => [`${val} copie`, name]}
                      />
                      <Legend wrapperStyle={{ fontSize: "12px", color: "#cbd5e1" }} />
                      <Bar
                        dataKey="amazon_kdp_paperback"
                        name="Cartaceo · Amazon KDP"
                        fill="#F59E0B"
                        radius={BAR_RADIUS_SM}
                      />
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              </>
            )}
          </article>

          {/* Chart 2: Formato eBook (solo StreetLib) */}
          <article
            aria-label="Grafico vendite formato eBook su StreetLib"
            data-testid="chart-ebook-sales"
            className="surface rounded-xl border-2 border-slate-800 bg-slate-900/60 p-6"
          >
            <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
              <div>
                <h2 className="font-display text-xl font-bold text-slate-100 flex items-center gap-2">
                  <Tablet size={18} className="text-sky-400" aria-hidden="true" />
                  Vendite eBook · StreetLib
                </h2>
                <p className="text-xs text-slate-400 mt-0.5">
                  Copie eBook mensili vendute esclusivamente su StreetLib
                </p>
              </div>
              <Badge
                variant="outline"
                className="border-sky-500/40 bg-sky-950/40 text-sky-300 font-mono text-xs"
              >
                {sl.units} copie · {fmtEurExact(sl.royalty)}
              </Badge>
            </div>

            {bookSales.monthly.length === 0 ? (
              <div className="h-[260px] rounded-xl border-2 border-dashed border-slate-800 flex flex-col items-center justify-center text-center p-6 text-slate-400 text-xs">
                <Tablet size={24} className="text-slate-600 mb-2" aria-hidden="true" />
                Nessuna vendita eBook registrata su StreetLib. Registra o importa vendite per
                visualizzare il grafico.
              </div>
            ) : (
              <>
                <div className="sr-only">
                  <table>
                    <caption>Vendite mensili in formato eBook su StreetLib</caption>
                    <thead>
                      <tr>
                        <th scope="col">Mese</th>
                        <th scope="col">Copie eBook (StreetLib)</th>
                        <th scope="col">Royalty</th>
                      </tr>
                    </thead>
                    <tbody>
                      {bookSales.monthly.map((m) => (
                        <tr key={m.month}>
                          <th scope="row">{m.month}</th>
                          <td>{m.streetlib_ebook} copie</td>
                          <td>{fmtEurExact(m.streetlib_royalty)}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>

                <div style={CHART_WRAPPER_STYLE_SM} aria-hidden="true" role="presentation">
                  <ResponsiveContainer>
                    <BarChart data={bookSales.monthly} margin={CHART_MARGIN}>
                      <CartesianGrid stroke="#1e293b" strokeDasharray="3 3" />
                      <XAxis dataKey="month" stroke="#94a3b8" fontSize={12} />
                      <YAxis stroke="#94a3b8" fontSize={12} allowDecimals={false} />
                      <Tooltip
                        contentStyle={TOOLTIP_STYLE}
                        formatter={(val, name) => [`${val} copie`, name]}
                      />
                      <Legend wrapperStyle={{ fontSize: "12px", color: "#cbd5e1" }} />
                      <Bar
                        dataKey="streetlib_ebook"
                        name="eBook · StreetLib"
                        fill="#38BDF8"
                        radius={BAR_RADIUS_SM}
                      />
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              </>
            )}
          </article>
        </div>

        {/* Chart 3: Royalty Mensili — Cartaceo (Amazon KDP) vs eBook (StreetLib) */}
        <article
          aria-label="Royalty mensili: Cartaceo Amazon KDP contro eBook StreetLib"
          data-testid="chart-format-royalties"
          className="surface rounded-xl border-2 border-slate-800 bg-slate-900/60 p-6"
        >
          <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
            <div>
              <h2 className="font-display text-xl font-bold text-slate-100 flex items-center gap-2">
                <Coins size={18} className="text-amber-400" aria-hidden="true" />
                Royalty Mensili: Cartaceo (Amazon KDP) vs eBook (StreetLib)
              </h2>
              <p className="text-xs text-slate-400 mt-0.5">
                Confronto mensile delle royalty maturate dal Cartaceo su Amazon KDP e dagli eBook su
                StreetLib
              </p>
            </div>
            <span className="font-mono text-xs text-slate-300">
              Totale:{" "}
              <strong className="text-emerald-400">{fmtEurExact(bookSales.total_royalty)}</strong>
            </span>
          </div>

          {bookSales.monthly.length === 0 ? (
            <div className="h-[240px] rounded-xl border-2 border-dashed border-slate-800 flex flex-col items-center justify-center text-center p-6 text-slate-400 text-xs">
              <Coins size={24} className="text-slate-600 mb-2" aria-hidden="true" />
              Le royalty mensili di Cartaceo (Amazon KDP) ed eBook (StreetLib) appariranno qui non
              appena registrerai o importerai le prime vendite.
            </div>
          ) : (
            <>
              <div className="sr-only">
                <table>
                  <caption>Royalty mensili in euro: Cartaceo Amazon KDP ed eBook StreetLib</caption>
                  <thead>
                    <tr>
                      <th scope="col">Mese</th>
                      <th scope="col">Royalty Cartaceo (Amazon KDP)</th>
                      <th scope="col">Royalty eBook (StreetLib)</th>
                    </tr>
                  </thead>
                  <tbody>
                    {bookSales.monthly.map((m) => (
                      <tr key={m.month}>
                        <th scope="row">{m.month}</th>
                        <td>{fmtEurExact(m.amazon_kdp_royalty)}</td>
                        <td>{fmtEurExact(m.streetlib_royalty)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              <div style={CHART_WRAPPER_STYLE_SM} aria-hidden="true" role="presentation">
                <ResponsiveContainer>
                  <BarChart data={bookSales.monthly} margin={CHART_MARGIN}>
                    <CartesianGrid stroke="#1e293b" strokeDasharray="3 3" />
                    <XAxis dataKey="month" stroke="#94a3b8" fontSize={12} />
                    <YAxis stroke="#94a3b8" fontSize={12} />
                    <Tooltip
                      contentStyle={TOOLTIP_STYLE}
                      formatter={(val, name) => [fmtEurExact(val), name]}
                    />
                    <Legend wrapperStyle={{ fontSize: "12px", color: "#cbd5e1" }} />
                    <Bar
                      dataKey="amazon_kdp_royalty"
                      name="Cartaceo · Amazon KDP (€)"
                      fill="#F59E0B"
                      radius={BAR_RADIUS_SM}
                    />
                    <Bar
                      dataKey="streetlib_royalty"
                      name="eBook · StreetLib (€)"
                      fill="#38BDF8"
                      radius={BAR_RADIUS_SM}
                    />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </>
          )}
        </article>
      </section>

      {/* Dialogs for logging, editing, importing, and deleting book sales */}
      <BookSaleFormDialog
        open={saleDialogOpen}
        onOpenChange={(isOpen) => {
          setSaleDialogOpen(isOpen);
          if (!isOpen) setEditingSale(null);
        }}
        editingSale={editingSale}
        onSubmit={handleSaveSale}
      />

      <ImportBookSalesDialog
        open={importDialogOpen}
        onOpenChange={setImportDialogOpen}
        onImportSubmit={handleImportSales}
      />

      <Dialog
        open={Boolean(confirmDeleteSale)}
        onOpenChange={(isOpen) => !isOpen && setConfirmDeleteSale(null)}
      >
        <DialogContent className="bg-slate-900 border-2 border-slate-700 text-slate-100 max-w-md">
          <DialogHeader>
            <DialogTitle className="font-display text-xl">Elimina vendita</DialogTitle>
            <DialogDescription className="text-slate-400 text-sm">
              Vuoi eliminare la vendita del{" "}
              <strong className="text-slate-100">{confirmDeleteSale?.sale_date}</strong> (
              {confirmDeleteSale?.units} copie ·{" "}
              {confirmDeleteSale?.platform === "amazon_kdp"
                ? "Amazon KDP · Cartaceo"
                : "StreetLib · eBook"}
              )?
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button
              type="button"
              variant="outline"
              onClick={() => setConfirmDeleteSale(null)}
              className="border-slate-700 bg-slate-950 text-slate-200"
            >
              Annulla
            </Button>
            <Button
              type="button"
              data-testid="confirm-delete-book-sale-btn"
              onClick={handleDeleteSale}
              className="bg-rose-600 hover:bg-rose-500 text-white font-bold"
            >
              Elimina
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
