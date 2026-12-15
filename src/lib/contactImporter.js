import * as XLSX from "xlsx";

export const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export const CONTACT_FIELDS = [
  { key: "email", label: "Email" },
  { key: "name", label: "Nome / Nome completo" },
  { key: "first_name", label: "Nome (se separato)" },
  { key: "last_name", label: "Cognome (se separato)" },
  { key: "company", label: "Azienda / Società" },
  { key: "phone", label: "Telefono / Cellulare" },
  { key: "address", label: "Indirizzo / Città" },
  { key: "tags", label: "Tag / Etichette" },
  { key: "notes", label: "Note" },
];

function normalizeHeader(str) {
  return String(str || "")
    .trim()
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[_\-./]+/g, " ")
    .replace(/\s+/g, " ");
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
    const counts = sampleLines.map((line) => line.split(delim).length - 1);
    const total = counts.reduce((a, b) => a + b, 0);
    if (total > bestScore) {
      bestScore = total;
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

function looksLikeHeaderRow(row) {
  if (!row || row.length === 0) return false;
  // If any cell in row 0 is already an email address, row 0 is data, not headers
  if (row.some((cell) => EMAIL_REGEX.test(String(cell || "").trim()))) {
    return false;
  }
  const knownTokens = [
    "email",
    "e mail",
    "mail",
    "posta",
    "nome",
    "cognome",
    "name",
    "first name",
    "last name",
    "nominativo",
    "contatto",
    "cliente",
    "azienda",
    "company",
    "societa",
    "telefono",
    "phone",
    "tel",
    "cellulare",
    "mobile",
    "indirizzo",
    "address",
    "citta",
    "city",
    "tag",
    "tags",
    "note",
    "notes",
  ];
  return row.some((cell) => {
    const norm = normalizeHeader(cell);
    return knownTokens.some((tok) => norm === tok || norm.includes(tok));
  });
}

export function autoDetectMapping(headers, dataRows) {
  const mapping = {
    email: -1,
    name: -1,
    first_name: -1,
    last_name: -1,
    company: -1,
    phone: -1,
    address: -1,
    tags: -1,
    notes: -1,
  };

  const normalized = headers.map((h) => normalizeHeader(h));

  const findIndex = (matchers) =>
    normalized.findIndex((h) => matchers.some((m) => (typeof m === "string" ? h === m : m.test(h))));

  mapping.email = findIndex([
    "email",
    "e mail",
    "mail",
    "indirizzo email",
    "email address",
    "posta",
    "posta elettronica",
    /e[\s-]?mail/,
  ]);

  const lastNameIdx = findIndex([
    "cognome",
    "last name",
    "lastname",
    "surname",
    "family name",
    /\bcognome\b/,
  ]);
  const firstNameIdx = findIndex([
    "first name",
    "firstname",
    "given name",
    ...(lastNameIdx >= 0 ? ["nome"] : []),
  ]);

  if (lastNameIdx >= 0) {
    mapping.last_name = lastNameIdx;
    if (firstNameIdx >= 0 && firstNameIdx !== lastNameIdx) {
      mapping.first_name = firstNameIdx;
    }
  }

  mapping.name = findIndex([
    "nome completo",
    "nome e cognome",
    "nominativo",
    "full name",
    "fullname",
    "contatto",
    "cliente",
    "ragione sociale",
    ...(lastNameIdx < 0 ? ["nome", "name"] : []),
  ]);

  if (mapping.name === mapping.first_name || mapping.name === mapping.last_name) {
    mapping.name = -1;
  }

  mapping.company = findIndex([
    "azienda",
    "societa",
    "impresa",
    "ditta",
    "company",
    "organization",
    "organizzazione",
    "org",
    /\bazienda\b/,
  ]);

  mapping.phone = findIndex([
    "telefono",
    "tel",
    "cellulare",
    "cell",
    "mobile",
    "phone",
    "whatsapp",
    "numero di telefono",
    /\b(tel|phone|cell)\b/,
  ]);

  mapping.address = findIndex([
    "indirizzo",
    "citta",
    "via",
    "sede",
    "address",
    "city",
    "location",
    /\bindi?rizzo\b/,
  ]);

  mapping.tags = findIndex([
    "tag",
    "tags",
    "etichette",
    "etichetta",
    "categoria",
    "lista",
    "gruppo",
    "segmento",
    "labels",
  ]);

  mapping.notes = findIndex(["note", "notes", "commenti", "commento", "descrizione", "appunti"]);

  // Content-based fallback for email column if no header matched
  if (mapping.email < 0 && dataRows.length > 0) {
    const colCount = headers.length;
    let bestCol = -1;
    let bestMatches = 0;
    const sample = dataRows.slice(0, 20);
    for (let col = 0; col < colCount; col++) {
      const matches = sample.filter((r) => EMAIL_REGEX.test(String(r[col] || "").trim())).length;
      if (matches > bestMatches) {
        bestMatches = matches;
        bestCol = col;
      }
    }
    if (bestCol >= 0) {
      mapping.email = bestCol;
    }
  }

  return mapping;
}

export async function parseContactsFile(file) {
  const ext = (file.name.split(".").pop() || "").toLowerCase();
  let grid = [];

  if (ext === "csv" || ext === "txt" || ext === "tsv") {
    const text = await file.text();
    grid = parseDelimitedText(text);
  } else if (ext === "xlsx" || ext === "xls" || ext === "ods") {
    const buffer = await file.arrayBuffer();
    const workbook = XLSX.read(buffer, { type: "array" });
    const firstSheetName = workbook.SheetNames[0];
    if (!firstSheetName) {
      throw new Error("Il file Excel non contiene alcun foglio di lavoro.");
    }
    const sheet = workbook.Sheets[firstSheetName];
    const rawGrid = XLSX.utils.sheet_to_json(sheet, { header: 1, defval: "" });
    grid = rawGrid
      .map((r) => (Array.isArray(r) ? r.map((cell) => String(cell ?? "").trim()) : []))
      .filter((r) => r.some((cell) => cell !== ""));
  } else {
    throw new Error("Formato file non supportato. Carica un file .csv, .xlsx, .xls o .txt.");
  }

  if (grid.length === 0) {
    throw new Error("Il file selezionato è vuoto.");
  }

  const maxCols = Math.max(...grid.map((r) => r.length));
  const paddedGrid = grid.map((r) => {
    const copy = [...r];
    while (copy.length < maxCols) copy.push("");
    return copy;
  });

  const hasHeaders = looksLikeHeaderRow(paddedGrid[0]);
  const headers = hasHeaders
    ? paddedGrid[0].map((h, idx) => h || `Colonna ${idx + 1}`)
    : Array.from({ length: maxCols }, (_, idx) => `Colonna ${idx + 1}`);
  const rows = hasHeaders ? paddedGrid.slice(1) : paddedGrid;

  const mapping = autoDetectMapping(headers, rows);

  return {
    fileName: file.name,
    hasHeaders,
    headers,
    rows,
    mapping,
  };
}

export function buildContactsFromMapping(rows, mapping) {
  const contacts = [];
  for (const row of rows) {
    const getVal = (idx) => (idx >= 0 && idx < row.length ? String(row[idx] ?? "").trim() : "");

    const email = getVal(mapping.email).toLowerCase();
    const firstName = getVal(mapping.first_name);
    const lastName = getVal(mapping.last_name);
    const fullName = getVal(mapping.name) || [firstName, lastName].filter(Boolean).join(" ").trim();
    const company = getVal(mapping.company);
    const phone = getVal(mapping.phone);
    const address = getVal(mapping.address);
    const rawTags = getVal(mapping.tags);
    const notes = getVal(mapping.notes);

    if (!fullName && !email && !phone && !company) continue;

    const tags = rawTags
      ? rawTags
          .split(/[;,]/)
          .map((t) => t.trim())
          .filter(Boolean)
      : [];

    contacts.push({
      name: fullName,
      first_name: firstName,
      last_name: lastName,
      email,
      company,
      phone,
      address,
      tags,
      notes,
      validEmail: email ? EMAIL_REGEX.test(email) : false,
    });
  }
  return contacts;
}

const SAMPLE_ROWS = [
  ["Nome", "Cognome", "Email", "Telefono", "Azienda", "Indirizzo", "Tag", "Note"],
  [
    "Giulia",
    "Ferrara",
    "giulia.ferrara@esempio.it",
    "+39 333 1234567",
    "Studio Ferrara S.r.l.",
    "Via Roma 12, Milano",
    "Newsletter, VIP",
    "Contatto interessato al libro e consulenza",
  ],
  [
    "Marco",
    "Conti",
    "marco.conti@esempio.it",
    "+39 347 7654321",
    "Conti Consulting",
    "Corso Italia 45, Torino",
    "Cliente",
    "Partecipante evento 2026",
  ],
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

export function downloadSampleCsv() {
  const csv = "\uFEFF" + SAMPLE_ROWS.map((r) => r.map((c) => `"${String(c).replace(/"/g, '""')}"`).join(";")).join("\r\n");
  triggerDownload(new Blob([csv], { type: "text/csv;charset=utf-8;" }), "modello-contatti-crm.csv");
}

export function downloadSampleXlsx() {
  const ws = XLSX.utils.aoa_to_sheet(SAMPLE_ROWS);
  const wb = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(wb, ws, "Contatti");
  XLSX.writeFile(wb, "modello-contatti-crm.xlsx");
}

export function exportContactsCsv(contacts, fileName = "contatti-crm.csv") {
  const header = ["Nome", "Email", "Telefono", "Azienda", "Indirizzo", "Tag", "Note"];
  const lines = [
    header,
    ...contacts.map((c) => [
      c.name || "",
      c.email || "",
      c.phone || "",
      c.company || "",
      c.address || "",
      Array.isArray(c.tags) ? c.tags.join(", ") : "",
      c.notes || "",
    ]),
  ];
  const csv = "\uFEFF" + lines.map((r) => r.map((v) => `"${String(v).replace(/"/g, '""')}"`).join(";")).join("\r\n");
  triggerDownload(new Blob([csv], { type: "text/csv;charset=utf-8;" }), fileName);
}

export function exportContactsXlsx(contacts, fileName = "contatti-crm.xlsx") {
  const rows = contacts.map((c) => ({
    Nome: c.name || "",
    Email: c.email || "",
    Telefono: c.phone || "",
    Azienda: c.company || "",
    Indirizzo: c.address || "",
    Tag: Array.isArray(c.tags) ? c.tags.join(", ") : "",
    Note: c.notes || "",
  }));
  const ws = XLSX.utils.json_to_sheet(rows);
  const wb = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(wb, ws, "Contatti");
  XLSX.writeFile(wb, fileName);
}
