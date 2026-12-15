import * as XLSX from "xlsx";

export const SALE_PLATFORMS = [
  { key: "amazon_kdp", label: "Amazon KDP", short: "KDP", color: "#F59E0B" },
  { key: "streetlib", label: "StreetLib", short: "StreetLib", color: "#38BDF8" },
];

export const SALE_FORMATS = [
  { key: "paperback", label: "Cartaceo", color: "#10B981" },
  { key: "ebook", label: "eBook", color: "#C084FC" },
];

export const SALE_FIELDS = [
  { key: "sale_date", label: "Data vendita" },
  { key: "platform", label: "Piattaforma (KDP / StreetLib)" },
  { key: "format", label: "Formato (Cartaceo / eBook)" },
  { key: "units", label: "Copie vendute *" },
  { key: "royalty", label: "Royalty / Guadagno (€)" },
  { key: "gross_revenue", label: "Incasso lordo (€)" },
  { key: "book_title", label: "Titolo libro" },
  { key: "marketplace", label: "Negozio / Store" },
  { key: "notes", label: "Note" },
];

function normalizeHeader(str) {
  return String(str || "")
    .trim()
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[_\-./()]+/g, " ")
    .replace(/\s+/g, " ");
}

function parseLocaleNumber(val) {
  if (typeof val === "number") return Number.isFinite(val) ? val : 0;
  let s = String(val ?? "").trim();
  if (!s) return 0;
  // Remove currency symbols and spaces
  s = s.replace(/[€$£\s]/g, "");
  // Handle European format like "1.234,56" vs US "1,234.56"
  if (s.includes(",") && s.includes(".")) {
    if (s.lastIndexOf(",") > s.lastIndexOf(".")) {
      s = s.replace(/\./g, "").replace(",", ".");
    } else {
      s = s.replace(/,/g, "");
    }
  } else if (s.includes(",")) {
    s = s.replace(",", ".");
  }
  const n = Number(s);
  return Number.isFinite(n) ? n : 0;
}

function parseLocaleDate(val) {
  if (val instanceof Date && !Number.isNaN(val.getTime())) {
    return val.toISOString().slice(0, 10);
  }
  if (typeof val === "number" && val > 20000 && val < 80000) {
    // Excel serial date
    const utcDays = Math.floor(val - 25569);
    const d = new Date(utcDays * 86400 * 1000);
    if (!Number.isNaN(d.getTime())) return d.toISOString().slice(0, 10);
  }
  const raw = String(val ?? "").trim();
  if (!raw) return new Date().toISOString().slice(0, 10);

  if (/^\d{4}-\d{2}-\d{2}/.test(raw)) return raw.slice(0, 10);
  if (/^\d{4}-\d{2}$/.test(raw)) return `${raw}-01`;

  // DD/MM/YYYY or DD-MM-YYYY
  const dmy = raw.match(/^(\d{1,2})[/-](\d{1,2})[/-](\d{2,4})$/);
  if (dmy) {
    const day = dmy[1].padStart(2, "0");
    const month = dmy[2].padStart(2, "0");
    const year = dmy[3].length === 2 ? `20${dmy[3]}` : dmy[3];
    return `${year}-${month}-${day}`;
  }

  const parsed = new Date(raw);
  if (!Number.isNaN(parsed.getTime())) {
    return parsed.toISOString().slice(0, 10);
  }
  return new Date().toISOString().slice(0, 10);
}

export function detectPlatformValue(raw) {
  const s = normalizeHeader(raw);
  if (!s) return "";
  if (s.includes("amazon") || s.includes("kdp") || s.includes("kindle")) return "amazon_kdp";
  if (
    s.includes("streetlib") ||
    s.includes("street lib") ||
    s.includes("ibs") ||
    s.includes("feltrinelli") ||
    s.includes("kobo") ||
    s.includes("mondadori") ||
    s.includes("apple books") ||
    s.includes("google play")
  ) {
    return "streetlib";
  }
  return "";
}

export function detectFormatValue(raw) {
  const s = normalizeHeader(raw);
  if (!s) return "";
  if (
    s.includes("cartace") ||
    s.includes("paperback") ||
    s.includes("copertina") ||
    s.includes("hardcover") ||
    s.includes("print") ||
    s.includes("pod")
  ) {
    return "paperback";
  }
  if (
    s.includes("ebook") ||
    s.includes("e book") ||
    s.includes("kindle") ||
    s.includes("epub") ||
    s.includes("digit")
  ) {
    return "ebook";
  }
  return "";
}

function detectDelimiter(text) {
  const sampleLines = text
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter(Boolean)
    .slice(0, 5);
  const candidates = [";", ",", "\t"];
  let best = ",";
  let bestScore = -1;
  for (const delim of candidates) {
    const score = sampleLines.reduce((sum, line) => sum + (line.split(delim).length - 1), 0);
    if (score > bestScore) {
      bestScore = score;
      best = delim;
    }
  }
  return bestScore > 0 ? best : ",";
}

function parseDelimitedText(text) {
  const cleanText = text.replace(/^\uFEFF/, "");
  const delimiter = detectDelimiter(cleanText);
  const rows = [];
  let row = [];
  let cell = "";
  let inQuotes = false;

  for (let i = 0; i < cleanText.length; i++) {
    const ch = cleanText[i];
    const next = cleanText[i + 1];
    if (inQuotes) {
      if (ch === '"' && next === '"') {
        cell += '"';
        i++;
      } else if (ch === '"') {
        inQuotes = false;
      } else {
        cell += ch;
      }
    } else if (ch === '"') {
      inQuotes = true;
    } else if (ch === delimiter) {
      row.push(cell.trim());
      cell = "";
    } else if (ch === "\r" || ch === "\n") {
      if (ch === "\r" && next === "\n") i++;
      row.push(cell.trim());
      if (row.some((v) => v !== "")) rows.push(row);
      row = [];
      cell = "";
    } else {
      cell += ch;
    }
  }

  row.push(cell.trim());
  if (row.some((v) => v !== "")) rows.push(row);
  return rows;
}

function autoDetectSalesMapping(headers) {
  const normalized = headers.map((h) => normalizeHeader(h));
  const findIdx = (matchers) =>
    normalized.findIndex((h) => matchers.some((m) => (typeof m === "string" ? h === m : m.test(h))));

  return {
    sale_date: findIdx([
      "data",
      "data vendita",
      "date",
      "royalty date",
      "order date",
      "mese",
      "month",
      "periodo",
      /\b(date|data)\b/,
    ]),
    platform: findIdx([
      "piattaforma",
      "canale",
      "distributore",
      "platform",
      "channel",
      "distributor",
      "fonte",
      "source",
    ]),
    format: findIdx([
      "formato",
      "format",
      "tipo",
      "product type",
      "transaction type",
      "tipo di transazione",
      "edizione",
      "binding",
      /\b(format|formato|type)\b/,
    ]),
    units: findIdx([
      "copie",
      "copie vendute",
      "quantita",
      "unita",
      "unita nette vendute",
      "net units sold",
      "units sold",
      "units",
      "quantity",
      "qty",
      /\b(units|copie|quantit|unita)\b/,
    ]),
    royalty: findIdx([
      "royalty",
      "diritti d autore",
      "diritti",
      "guadagno",
      "ricavo netto",
      "net revenue",
      "earnings",
      "author share",
      "quota autore",
      /\b(royalt|guadagn|diritti|net revenue)\b/,
    ]),
    gross_revenue: findIdx([
      "lordo",
      "incasso lordo",
      "ricavo lordo",
      "prezzo",
      "gross",
      "gross revenue",
      "list price",
      "totale",
    ]),
    book_title: findIdx(["titolo", "titolo libro", "libro", "title", "book title", "book"]),
    marketplace: findIdx([
      "marketplace",
      "negozio",
      "store",
      "retailer",
      "libreria",
      "paese",
      "country",
    ]),
    notes: findIdx(["note", "notes", "descrizione", "commenti"]),
  };
}

export async function parseBookSalesFile(file) {
  const ext = (file.name.split(".").pop() || "").toLowerCase();
  let grid = [];

  if (ext === "csv" || ext === "txt" || ext === "tsv") {
    const text = await file.text();
    grid = parseDelimitedText(text);
  } else if (ext === "xlsx" || ext === "xls" || ext === "ods") {
    const buffer = await file.arrayBuffer();
    const wb = XLSX.read(buffer, { type: "array" });
    // Prefer a sheet named "Combined Sales" or "Royalties" if present (Amazon KDP multi-sheet export)
    const preferredSheet =
      wb.SheetNames.find((name) => /combined|royalt|sales|vendit/i.test(name)) || wb.SheetNames[0];
    if (!preferredSheet) {
      throw new Error("Il file Excel non contiene alcun foglio di lavoro.");
    }
    const ws = wb.Sheets[preferredSheet];
    const rawGrid = XLSX.utils.sheet_to_json(ws, { header: 1, defval: "" });
    grid = rawGrid
      .map((r) => (Array.isArray(r) ? r.map((cell) => (cell instanceof Date ? cell : cell ?? "")) : []))
      .filter((r) => r.some((cell) => String(cell).trim() !== ""));
  } else {
    throw new Error("Formato non supportato. Carica un report .xlsx, .xls o .csv.");
  }

  if (grid.length < 2) {
    throw new Error("Il file non contiene righe di vendita valide oltre all'intestazione.");
  }

  // Some KDP exports have 1-2 metadata lines before the actual header row
  let headerRowIdx = 0;
  for (let i = 0; i < Math.min(5, grid.length - 1); i++) {
    const rowText = grid[i].map((c) => normalizeHeader(c)).join(" ");
    if (/(royalty|units|copie|quantit|titolo|title|formato|format|data|date)/.test(rowText)) {
      headerRowIdx = i;
      break;
    }
  }

  const headers = grid[headerRowIdx].map((h, i) => String(h || "").trim() || `Colonna ${i + 1}`);
  const rows = grid.slice(headerRowIdx + 1);
  const mapping = autoDetectSalesMapping(headers);

  // Infer default platform from filename or headers
  const fileHint = normalizeHeader(`${file.name} ${headers.join(" ")}`);
  const inferredPlatform = fileHint.includes("streetlib")
    ? "streetlib"
    : fileHint.includes("kdp") || fileHint.includes("amazon") || fileHint.includes("kindle")
    ? "amazon_kdp"
    : "amazon_kdp";

  return {
    fileName: file.name,
    headers,
    rows,
    mapping,
    inferredPlatform,
  };
}

export function buildBookSalesFromMapping(rows, mapping, fallbackPlatform) {
  const result = [];
  for (const row of rows) {
    const getRaw = (idx) => (idx >= 0 && idx < row.length ? row[idx] : "");
    const getStr = (idx) => String(getRaw(idx) ?? "").trim();

    const units = Math.round(parseLocaleNumber(getRaw(mapping.units)));
    if (units <= 0) continue;

    const royalty = Math.max(0, Math.round(parseLocaleNumber(getRaw(mapping.royalty)) * 100) / 100);
    const gross_revenue = Math.max(
      0,
      Math.round(parseLocaleNumber(getRaw(mapping.gross_revenue)) * 100) / 100
    );

    const marketplace = getStr(mapping.marketplace);
    const rawPlatform = getStr(mapping.platform);
    const rawFormat = getStr(mapping.format);

    const detectedPlatform = detectPlatformValue(rawPlatform) || detectPlatformValue(marketplace);
    const detectedFormat = detectFormatValue(rawFormat);

    // Canonical rule: Amazon KDP = Cartaceo (paperback), StreetLib = eBook (ebook)
    const platform =
      detectedPlatform ||
      (detectedFormat === "paperback"
        ? "amazon_kdp"
        : detectedFormat === "ebook"
        ? "streetlib"
        : fallbackPlatform || "amazon_kdp");
    const format = platform === "amazon_kdp" ? "paperback" : "ebook";
    const sale_date = parseLocaleDate(getRaw(mapping.sale_date));
    const book_title = getStr(mapping.book_title) || "Rinascita Cieca";
    const notes = getStr(mapping.notes);

    result.push({
      sale_date,
      platform,
      format,
      units,
      royalty,
      gross_revenue,
      book_title,
      marketplace: marketplace || (platform === "amazon_kdp" ? "Amazon.it" : "StreetLib Store"),
      notes,
    });
  }
  return result;
}

const SAMPLE_BOOK_SALES = [
  ["Data", "Piattaforma", "Formato", "Titolo", "Store", "Copie", "Royalty (€)", "Incasso Lordo (€)", "Note"],
  ["2026-10-05", "Amazon KDP", "Cartaceo", "Rinascita Cieca", "Amazon.it", 14, "61,60", "224,00", "Report mensile Amazon KDP"],
  ["2026-10-12", "Amazon KDP", "Cartaceo", "Rinascita Cieca", "Amazon.it", 9, "39,60", "144,00", "Vendite cartaceo"],
  ["2026-10-15", "StreetLib", "eBook", "Rinascita Cieca", "Kobo / Apple Books", 18, "63,00", "89,82", "Report mensile StreetLib"],
  ["2026-10-22", "StreetLib", "eBook", "Rinascita Cieca", "IBS / Feltrinelli eBook", 11, "38,50", "54,89", "Store digitali"],
];

function triggerDownload(blob, fileName) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = fileName;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}

export function downloadBookSalesTemplateCsv() {
  const csv =
    "\uFEFF" +
    SAMPLE_BOOK_SALES.map((r) => r.map((c) => `"${String(c).replace(/"/g, '""')}"`).join(";")).join(
      "\r\n"
    );
  triggerDownload(new Blob([csv], { type: "text/csv;charset=utf-8;" }), "modello-vendite-libri-kdp-streetlib.csv");
}

export function downloadBookSalesTemplateXlsx() {
  const ws = XLSX.utils.aoa_to_sheet(SAMPLE_BOOK_SALES);
  const wb = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(wb, ws, "Vendite Libri");
  XLSX.writeFile(wb, "modello-vendite-libri-kdp-streetlib.xlsx");
}

export function exportBookSalesXlsx(sales, fileName = "vendite-libri-kdp-streetlib.xlsx") {
  const rows = sales.map((s) => ({
    Data: s.sale_date || "",
    Piattaforma: s.platform === "amazon_kdp" ? "Amazon KDP" : "StreetLib",
    Formato: s.format === "paperback" ? "Cartaceo" : "eBook",
    Titolo: s.book_title || "Rinascita Cieca",
    Store: s.marketplace || "",
    Copie: Number(s.units) || 0,
    "Royalty (€)": Number(s.royalty) || 0,
    "Incasso Lordo (€)": Number(s.gross_revenue) || 0,
    Note: s.notes || "",
  }));
  const ws = XLSX.utils.json_to_sheet(rows);
  const wb = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(wb, ws, "Vendite Libri");
  XLSX.writeFile(wb, fileName);
}
