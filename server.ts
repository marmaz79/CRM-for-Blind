import express, { Request, Response, NextFunction } from "express";
import cookieParser from "cookie-parser";
import jwt from "jsonwebtoken";
import path from "path";
import fs from "fs";
import { fileURLToPath } from "url";
import { randomUUID } from "crypto";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const JWT_SECRET = process.env.JWT_SECRET || "nexus-crm-secret-2026";
const PORT = process.env.PORT ? parseInt(process.env.PORT, 10) : 3000;
const CONSULTATION_PRICE = parseFloat(process.env.CONSULTATION_PRICE_EUR || "99");

interface User {
  id: string;
  email: string;
  name: string;
  password?: string;
  role: string;
  picture?: string;
  created_at: string;
}

interface Customer {
  id: string;
  owner_id: string;
  name: string;
  email?: string;
  phone?: string;
  company?: string;
  address?: string;
  tags?: string[];
  notes?: string;
  created_at: string;
  updated_at: string;
}

interface Lead {
  id: string;
  owner_id: string;
  title: string;
  customer_id?: string | null;
  customer_name?: string;
  email?: string;
  phone?: string;
  value: number;
  stage: "nuovo" | "qualificato" | "in_trattativa" | "vinto" | "perso";
  source?: string;
  notes?: string;
  created_at: string;
  updated_at: string;
}

interface FunnelStep {
  id: string;
  title: string;
  type: string;
  description?: string;
  url?: string;
  visits: number;
  conversions: number;
  sections?: any[];
}

interface Funnel {
  id: string;
  owner_id: string;
  name: string;
  description?: string;
  steps: FunnelStep[];
  created_at: string;
  updated_at: string;
}

interface Note {
  id: string;
  owner_id: string;
  customer_id?: string | null;
  lead_id?: string | null;
  kind: string;
  content: string;
  due_at?: string | null;
  created_at: string;
}

interface Payment {
  id: string;
  owner_id: string;
  customer_id?: string | null;
  customer_name?: string;
  lead_id?: string | null;
  description: string;
  amount: number;
  currency: string;
  status: "pending" | "paid" | "failed" | "refunded";
  method?: string;
  booking_id?: string;
  due_at?: string | null;
  paid_at?: string | null;
  stripe_session_id?: string;
  checkout_url?: string;
  created_at: string;
  updated_at: string;
}

interface Booking {
  id: string;
  name: string;
  email: string;
  phone?: string;
  topic: string;
  scheduled_at: string;
  message?: string;
  status: "pending" | "confirmed" | "declined" | "completed";
  payment_status: "pending" | "paid" | "failed";
  price: number;
  stripe_session_id?: string;
  checkout_url?: string;
  paid_at?: string | null;
  created_at: string;
}

interface Reel {
  id: string;
  owner_id: string;
  title: string;
  caption: string;
  platforms: string[];
  status: "bozza" | "in_coda" | "in_elaborazione" | "pubblicato" | "fallito";
  scheduled_at?: string | null;
  published_at?: string | null;
  error?: string | null;
  media_url?: string;
  original_filename?: string;
  created_at: string;
  updated_at: string;
}

// In-memory collections with persistent disk storage backup
const users: Map<string, User> = new Map();
const customers: Map<string, Customer> = new Map();
const leads: Map<string, Lead> = new Map();
const funnels: Map<string, Funnel> = new Map();
const notes: Map<string, Note> = new Map();
const payments: Map<string, Payment> = new Map();
const bookings: Map<string, Booking> = new Map();
const reels: Map<string, Reel> = new Map();

const DATA_DIR = path.join(__dirname, "data");
const DATA_FILE = path.join(DATA_DIR, "db.json");

function ensureDataDir() {
  if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, { recursive: true });
  }
}

export function saveToDisk() {
  try {
    ensureDataDir();
    const payload = {
      users: Array.from(users.entries()),
      customers: Array.from(customers.entries()),
      leads: Array.from(leads.entries()),
      funnels: Array.from(funnels.entries()),
      notes: Array.from(notes.entries()),
      payments: Array.from(payments.entries()),
      bookings: Array.from(bookings.entries()),
      reels: Array.from(reels.entries()),
      saved_at: new Date().toISOString(),
    };
    fs.writeFileSync(DATA_FILE, JSON.stringify(payload, null, 2), "utf-8");
  } catch (err) {
    console.error("[Storage] Failed to save database to disk:", err);
  }
}

export function loadFromDisk(): boolean {
  try {
    ensureDataDir();
    if (fs.existsSync(DATA_FILE)) {
      const raw = fs.readFileSync(DATA_FILE, "utf-8");
      const data = JSON.parse(raw);
      if (Array.isArray(data.users) && data.users.length > 0) {
        users.clear();
        for (const [k, v] of data.users) users.set(k, v);
      }
      if (Array.isArray(data.customers)) {
        customers.clear();
        for (const [k, v] of data.customers) customers.set(k, v);
      }
      if (Array.isArray(data.leads)) {
        leads.clear();
        for (const [k, v] of data.leads) leads.set(k, v);
      }
      if (Array.isArray(data.funnels)) {
        funnels.clear();
        for (const [k, v] of data.funnels) funnels.set(k, v);
      }
      if (Array.isArray(data.notes)) {
        notes.clear();
        for (const [k, v] of data.notes) notes.set(k, v);
      }
      if (Array.isArray(data.payments)) {
        payments.clear();
        for (const [k, v] of data.payments) payments.set(k, v);
      }
      if (Array.isArray(data.bookings)) {
        bookings.clear();
        for (const [k, v] of data.bookings) bookings.set(k, v);
      }
      if (Array.isArray(data.reels)) {
        reels.clear();
        for (const [k, v] of data.reels) reels.set(k, v);
      }
      console.log(
        `[Storage] Persistent database loaded from ${DATA_FILE}: ` +
        `${funnels.size} funnels, ${bookings.size} bookings, ${customers.size} customers, ${leads.size} leads, ${payments.size} payments.`
      );
      return true;
    }
  } catch (err) {
    console.error("[Storage] Failed to load data from disk:", err);
  }
  return false;
}

function nowIso(): string {
  return new Date().toISOString();
}

function cleanUser(user: User) {
  return {
    id: user.id,
    email: user.email,
    name: user.name,
    role: user.role,
    picture: user.picture || "",
    created_at: user.created_at,
  };
}

// Seed default users and sample data
const adminId = "admin-user-001";
const adminUser: User = {
  id: adminId,
  email: (process.env.ADMIN_EMAIL || "admin@nexuscrm.it").toLowerCase(),
  name: "Amministratore Nexus",
  password: process.env.ADMIN_PASSWORD || "adminpassword",
  role: "admin",
  created_at: nowIso(),
};
users.set(adminUser.email, adminUser);

const demoId = "demo-user-001";
const demoUser: User = {
  id: demoId,
  email: "demo@nexuscrm.it",
  name: "Marco Rossi (Demo)",
  password: "demo",
  role: "user",
  created_at: nowIso(),
};
users.set(demoUser.email, demoUser);

function seedInitialData(ownerId: string) {
  // Sample Customers
  const c1: Customer = {
    id: "cust-1",
    owner_id: ownerId,
    name: "Rossi Impianti Srl",
    email: "info@rossiimpianti.it",
    phone: "+39 02 8912345",
    company: "Rossi Impianti Srl",
    address: "Via Dante 12, Milano",
    tags: ["Impianti", "B2B", "VIP"],
    notes: "Cliente storico, interessato ad ampliamento contrattuale.",
    created_at: "2026-08-10T10:00:00.000Z",
    updated_at: "2026-09-12T14:30:00.000Z",
  };
  const c2: Customer = {
    id: "cust-2",
    owner_id: ownerId,
    name: "Studio Legale Bianchi",
    email: "segreteria@studiobianchi.it",
    phone: "+39 06 6789123",
    company: "Studio Legale Bianchi & Associati",
    address: "Corso Vittorio Emanuele 45, Roma",
    tags: ["Servizi", "Legale"],
    notes: "Hanno richiesto digitalizzazione archivio.",
    created_at: "2026-08-25T11:20:00.000Z",
    updated_at: "2026-09-20T09:15:00.000Z",
  };
  const c3: Customer = {
    id: "cust-3",
    owner_id: ownerId,
    name: "Verdi E-Commerce Lab",
    email: "contatto@verdiecom.com",
    phone: "+39 051 456789",
    company: "Verdi Digital Srl",
    address: "Via Indipendenza 8, Bologna",
    tags: ["E-commerce", "SaaS"],
    notes: "Integrazione funnel di vendita attiva.",
    created_at: "2026-09-01T08:00:00.000Z",
    updated_at: "2026-09-28T16:00:00.000Z",
  };
  customers.set(c1.id, c1);
  customers.set(c2.id, c2);
  customers.set(c3.id, c3);

  // Sample Leads
  const l1: Lead = {
    id: "lead-1",
    owner_id: ownerId,
    title: "Nuovo impianto fotovoltaico 50kW",
    customer_id: c1.id,
    customer_name: c1.name,
    email: c1.email,
    phone: c1.phone,
    value: 14500,
    stage: "nuovo",
    source: "Sito Web",
    notes: "Inviata brochure iniziale.",
    created_at: "2026-09-15T09:00:00.000Z",
    updated_at: "2026-09-15T09:00:00.000Z",
  };
  const l2: Lead = {
    id: "lead-2",
    owner_id: ownerId,
    title: "Software gestionale pratiche",
    customer_id: c2.id,
    customer_name: c2.name,
    email: c2.email,
    phone: c2.phone,
    value: 8200,
    stage: "qualificato",
    source: "Referral",
    notes: "Budget confermato e requisiti definiti.",
    created_at: "2026-09-18T10:30:00.000Z",
    updated_at: "2026-09-20T11:00:00.000Z",
  };
  const l3: Lead = {
    id: "lead-3",
    owner_id: ownerId,
    title: "Automazione funnel di conversione",
    customer_id: c3.id,
    customer_name: c3.name,
    email: c3.email,
    phone: c3.phone,
    value: 12000,
    stage: "in_trattativa",
    source: "Campagna Meta",
    notes: "Bozza contratto inviata, in attesa di firma.",
    created_at: "2026-09-05T14:00:00.000Z",
    updated_at: "2026-09-27T15:20:00.000Z",
  };
  const l4: Lead = {
    id: "lead-4",
    owner_id: ownerId,
    title: "Consulenza strategica Q4",
    customer_id: c1.id,
    customer_name: c1.name,
    email: c1.email,
    phone: c1.phone,
    value: 6500,
    stage: "vinto",
    source: "Cliente esistente",
    notes: "Accordo chiuso, acconto ricevuto!",
    created_at: "2026-09-02T16:00:00.000Z",
    updated_at: "2026-09-25T17:00:00.000Z",
  };
  const l5: Lead = {
    id: "lead-5",
    owner_id: ownerId,
    title: "Restyling logo e brochure",
    customer_id: null,
    customer_name: "Startup Alpha",
    email: "alpha@startup.it",
    phone: "+39 333 1122334",
    value: 1800,
    stage: "perso",
    source: "Instagram",
    notes: "Progetto rimandato al prossimo anno.",
    created_at: "2026-08-15T12:00:00.000Z",
    updated_at: "2026-08-30T10:00:00.000Z",
  };
  leads.set(l1.id, l1);
  leads.set(l2.id, l2);
  leads.set(l3.id, l3);
  leads.set(l4.id, l4);
  leads.set(l5.id, l5);

  // Sample Funnel
  const f1: Funnel = {
    id: "funnel-1",
    owner_id: ownerId,
    name: "Lead Magnet & Consulenza Strategica",
    description: "Funnel ad alta conversione per l'acquisizione di lead qualificati B2B.",
    steps: [
      {
        id: "step-1",
        title: "Landing Page & Opt-in",
        type: "optin",
        description: "Pagina con guida PDF gratuita e form di contatto rapido.",
        url: "/f/guida-b2b",
        visits: 1240,
        conversions: 320,
        sections: [
          { id: "sec-1", type: "hero", title: "Scarica la Guida 2026 al CRM Accessibile", subtitle: "Aumenta la produttività del tuo team commerciale del 35%." },
          { id: "sec-2", type: "features", items: ["Design ad alto contrasto", "Pipeline Kanban fluida", "Integrazione pagamenti"] },
        ],
      },
      {
        id: "step-2",
        title: "Prenotazione Call 1-to-1",
        type: "call",
        description: "Calendario pubblico per fissare l'audit commerciale.",
        url: "/f/prenota-audit",
        visits: 320,
        conversions: 84,
        sections: [
          { id: "sec-3", type: "calendar", title: "Scegli data e orario per la tua consulenza" },
        ],
      },
      {
        id: "step-3",
        title: "Pagamento Acconto & Ringraziamento",
        type: "thankyou",
        description: "Conferma appuntamento con riepilogo e ricevuta fiscale.",
        url: "/f/grazie",
        visits: 84,
        conversions: 78,
        sections: [
          { id: "sec-4", type: "summary", title: "Consulenza confermata! Ti abbiamo inviato una email." },
        ],
      },
    ],
    created_at: "2026-09-01T12:00:00.000Z",
    updated_at: "2026-09-28T18:00:00.000Z",
  };
  funnels.set(f1.id, f1);

  // Sample Payments
  const p1: Payment = {
    id: "pay-1",
    owner_id: ownerId,
    customer_id: c1.id,
    customer_name: c1.name,
    lead_id: l4.id,
    description: "Acconto Consulenza Strategica Q4",
    amount: 3250,
    currency: "EUR",
    status: "paid",
    method: "Bonifico Bancario",
    paid_at: "2026-09-26T10:00:00.000Z",
    created_at: "2026-09-25T17:00:00.000Z",
    updated_at: "2026-09-26T10:00:00.000Z",
  };
  const p2: Payment = {
    id: "pay-2",
    owner_id: ownerId,
    customer_id: c2.id,
    customer_name: c2.name,
    lead_id: l2.id,
    description: "Setup Software & Licenza Annuale",
    amount: 4100,
    currency: "EUR",
    status: "pending",
    method: "Stripe",
    due_at: "2026-10-15T00:00:00.000Z",
    created_at: "2026-09-28T11:00:00.000Z",
    updated_at: "2026-09-28T11:00:00.000Z",
  };
  payments.set(p1.id, p1);
  payments.set(p2.id, p2);

  // Sample Bookings
  const b1: Booking = {
    id: "book-1",
    name: "Dott. Stefano Moretti",
    email: "s.moretti@morettigroup.it",
    phone: "+39 340 9876543",
    topic: "Audit architettura CRM e funnel vendite",
    scheduled_at: "2026-10-08T15:00:00.000Z",
    message: "Vorremmo valutare il passaggio dal vecchio gestionale.",
    status: "confirmed",
    payment_status: "paid",
    price: 99,
    paid_at: "2026-09-30T14:20:00.000Z",
    created_at: "2026-09-30T14:00:00.000Z",
  };
  const b2: Booking = {
    id: "book-2",
    name: "Elena Ferri",
    email: "elena.ferri@brandagency.com",
    phone: "+39 347 1234567",
    topic: "Consulenza marketing e automazione reel",
    scheduled_at: "2026-10-12T10:30:00.000Z",
    message: "Pianificazione calendario social Q4.",
    status: "pending",
    payment_status: "pending",
    price: 99,
    created_at: "2026-10-01T09:30:00.000Z",
  };
  bookings.set(b1.id, b1);
  bookings.set(b2.id, b2);

  // Sample Note
  const n1: Note = {
    id: "note-1",
    owner_id: ownerId,
    customer_id: c1.id,
    lead_id: l4.id,
    kind: "call",
    content: "Telefonata di allineamento: cliente molto soddisfatto delle tempistiche previste.",
    due_at: null,
    created_at: "2026-09-26T11:30:00.000Z",
  };
  notes.set(n1.id, n1);

  // Sample Reel
  const r1: Reel = {
    id: "reel-1",
    owner_id: ownerId,
    title: "Come raddoppiare le conversioni con i funnel accessibili",
    caption: "3 consigli pratici per migliorare l'esperienza utente e chiudere più lead senza attrito. #CRM #B2B #Vendite",
    platforms: ["instagram", "linkedin", "tiktok"],
    status: "pubblicato",
    scheduled_at: "2026-09-25T18:00:00.000Z",
    published_at: "2026-09-25T18:00:00.000Z",
    original_filename: "reel_conversioni.mp4",
    created_at: "2026-09-24T12:00:00.000Z",
    updated_at: "2026-09-25T18:00:00.000Z",
  };
  reels.set(r1.id, r1);
}

if (!loadFromDisk()) {
  seedInitialData(adminId);
  seedInitialData(demoId);
  saveToDisk();
}

// Express App
const app = express();

app.use(express.json());
app.use(express.urlencoded({ extended: true }));
app.use(cookieParser());

// Auth helper
function getAuthenticatedUser(req: Request): User | null {
  const token = req.cookies.access_token || (req.headers.authorization?.startsWith("Bearer ") ? req.headers.authorization.slice(7) : null);
  if (token) {
    try {
      const decoded = jwt.verify(token, JWT_SECRET) as any;
      for (const u of users.values()) {
        if (u.id === decoded.sub || u.email === decoded.email) {
          return u;
        }
      }
    } catch {}
  }
  // Fallback: check session_token cookie
  const sessionToken = req.cookies.session_token;
  if (sessionToken) {
    for (const u of users.values()) {
      if (u.id === sessionToken || u.email === sessionToken) {
        return u;
      }
    }
  }
  return null;
}

function requireAuth(req: Request, res: Response, next: NextFunction) {
  const user = getAuthenticatedUser(req);
  if (!user) {
    return res.status(401).json({ detail: "Non autenticato" });
  }
  (req as any).user = user;
  next();
}

function canAccess(ownerId: string | undefined, user: User): boolean {
  if (!ownerId) return true;
  if (user.role === "admin") return true;
  if (ownerId === user.id || ownerId === user.email) return true;
  if (ownerId === "demo-user-001" || ownerId === "admin-user-001" || ownerId === "google_admin_nexuscrm_it") return true;
  return false;
}

function setAuthCookies(res: Response, user: User, token: string) {
  res.cookie("access_token", token, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    maxAge: 30 * 24 * 60 * 60 * 1000,
    path: "/",
  });
  res.cookie("session_token", user.id, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    maxAge: 30 * 24 * 60 * 60 * 1000,
    path: "/",
  });
}

// Router for /api
const api = express.Router();

// --- Auth Routes ---
api.post("/auth/register", (req, res) => {
  const { email, password, name } = req.body;
  if (!email || !password || !name) {
    return res.status(400).json({ detail: "Tutti i campi sono obbligatori." });
  }
  const cleanEmail = email.toLowerCase().trim();
  if (users.has(cleanEmail)) {
    return res.status(400).json({ detail: "Email già registrata" });
  }
  const user: User = {
    id: randomUUID(),
    email: cleanEmail,
    name,
    password,
    role: "user",
    created_at: nowIso(),
  };
  users.set(cleanEmail, user);
  seedInitialData(user.id);
  saveToDisk();

  const token = jwt.sign({ sub: user.id, email: user.email }, JWT_SECRET, { expiresIn: "30d" });
  setAuthCookies(res, user, token);
  res.json({ user: cleanUser(user), access_token: token });
});

api.post("/auth/login", (req, res) => {
  const { email, password } = req.body;
  if (!email || !password) {
    return res.status(400).json({ detail: "Email e password richiesti" });
  }
  const cleanEmail = email.toLowerCase().trim();
  const user = users.get(cleanEmail);
  if (!user || user.password !== password) {
    return res.status(401).json({ detail: "Credenziali non valide" });
  }
  const token = jwt.sign({ sub: user.id, email: user.email }, JWT_SECRET, { expiresIn: "30d" });
  setAuthCookies(res, user, token);
  res.json({ user: cleanUser(user), access_token: token });
});

api.post("/auth/logout", (req, res) => {
  res.clearCookie("access_token", { path: "/" });
  res.clearCookie("session_token", { path: "/" });
  res.json({ ok: true });
});

api.get("/auth/me", (req, res) => {
  const user = getAuthenticatedUser(req);
  if (!user) {
    return res.status(401).json({ detail: "Non autenticato" });
  }
  res.json(cleanUser(user));
});

api.post("/auth/google/session", (req, res) => {
  const { email, name, session_id } = req.body || {};
  const targetEmail = (email || "marianomazoni@gmail.com").toLowerCase().trim();
  let user = users.get(targetEmail);
  if (!user) {
    user = {
      id: session_id || randomUUID(),
      email: targetEmail,
      name: name || "Mariano Mazoni",
      role: "admin",
      picture: "",
      created_at: nowIso(),
    };
    users.set(targetEmail, user);
    seedInitialData(user.id);
    saveToDisk();
  }
  const token = jwt.sign({ sub: user.id, email: user.email }, JWT_SECRET, { expiresIn: "30d" });
  setAuthCookies(res, user, token);
  res.json({ user: cleanUser(user) });
});

// --- Customers ---
api.get("/customers", requireAuth, (req, res) => {
  const user = (req as any).user;
  const q = ((req.query.q as string) || "").toLowerCase();
  const userCustomers = Array.from(customers.values()).filter(
    (c) => canAccess(c.owner_id, user)
  );
  const filtered = q
    ? userCustomers.filter(
        (c) =>
          c.name.toLowerCase().includes(q) ||
          (c.email && c.email.toLowerCase().includes(q)) ||
          (c.company && c.company.toLowerCase().includes(q))
      )
    : userCustomers;
  filtered.sort((a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime());
  res.json(filtered);
});

api.post("/customers", requireAuth, (req, res) => {
  const user = (req as any).user;
  const doc: Customer = {
    id: randomUUID(),
    owner_id: user.id,
    name: req.body.name,
    email: req.body.email || "",
    phone: req.body.phone || "",
    company: req.body.company || "",
    address: req.body.address || "",
    tags: Array.isArray(req.body.tags) ? req.body.tags : [],
    notes: req.body.notes || "",
    created_at: nowIso(),
    updated_at: nowIso(),
  };
  customers.set(doc.id, doc);
  saveToDisk();
  res.json(doc);
});

api.get("/customers/:cid", requireAuth, (req, res) => {
  const user = (req as any).user;
  const doc = customers.get(req.params.cid);
  if (!doc || !canAccess(doc.owner_id, user)) {
    return res.status(404).json({ detail: "Cliente non trovato" });
  }
  res.json(doc);
});

api.patch("/customers/:cid", requireAuth, (req, res) => {
  const user = (req as any).user;
  const doc = customers.get(req.params.cid);
  if (!doc || !canAccess(doc.owner_id, user)) {
    return res.status(404).json({ detail: "Cliente non trovato" });
  }
  const updated: Customer = {
    ...doc,
    ...req.body,
    updated_at: nowIso(),
  };
  customers.set(doc.id, updated);
  saveToDisk();
  res.json(updated);
});

api.delete("/customers/:cid", requireAuth, (req, res) => {
  const user = (req as any).user;
  const doc = customers.get(req.params.cid);
  if (!doc || !canAccess(doc.owner_id, user)) {
    return res.status(404).json({ detail: "Cliente non trovato" });
  }
  customers.delete(doc.id);
  saveToDisk();
  res.json({ ok: true });
});

// --- Leads ---
api.get("/leads", requireAuth, (req, res) => {
  const user = (req as any).user;
  const list = Array.from(leads.values()).filter((l) => canAccess(l.owner_id, user));
  list.sort((a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime());
  res.json(list);
});

api.post("/leads", requireAuth, (req, res) => {
  const user = (req as any).user;
  const doc: Lead = {
    id: randomUUID(),
    owner_id: user.id,
    title: req.body.title,
    customer_id: req.body.customer_id || null,
    customer_name: req.body.customer_name || "",
    email: req.body.email || "",
    phone: req.body.phone || "",
    value: parseFloat(req.body.value) || 0,
    stage: req.body.stage || "nuovo",
    source: req.body.source || "",
    notes: req.body.notes || "",
    created_at: nowIso(),
    updated_at: nowIso(),
  };
  leads.set(doc.id, doc);
  saveToDisk();
  res.json(doc);
});

api.patch("/leads/:lid", requireAuth, (req, res) => {
  const user = (req as any).user;
  const doc = leads.get(req.params.lid);
  if (!doc || !canAccess(doc.owner_id, user)) {
    return res.status(404).json({ detail: "Lead non trovato" });
  }
  const updated: Lead = {
    ...doc,
    ...req.body,
    value: req.body.value !== undefined ? parseFloat(req.body.value) || 0 : doc.value,
    updated_at: nowIso(),
  };
  leads.set(doc.id, updated);
  saveToDisk();
  res.json(updated);
});

api.patch("/leads/:lid/stage", requireAuth, (req, res) => {
  const user = (req as any).user;
  const doc = leads.get(req.params.lid);
  if (!doc || !canAccess(doc.owner_id, user)) {
    return res.status(404).json({ detail: "Lead non trovato" });
  }
  doc.stage = req.body.stage;
  doc.updated_at = nowIso();
  leads.set(doc.id, doc);
  saveToDisk();
  res.json(doc);
});

api.delete("/leads/:lid", requireAuth, (req, res) => {
  const user = (req as any).user;
  const doc = leads.get(req.params.lid);
  if (!doc || !canAccess(doc.owner_id, user)) {
    return res.status(404).json({ detail: "Lead non trovato" });
  }
  leads.delete(doc.id);
  saveToDisk();
  res.json({ ok: true });
});

// --- Funnels ---
api.get("/funnels", requireAuth, (req, res) => {
  const user = (req as any).user;
  const list = Array.from(funnels.values()).filter((f) => canAccess(f.owner_id, user));
  list.sort((a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime());
  res.json(list);
});

api.post("/funnels", requireAuth, (req, res) => {
  const user = (req as any).user;
  const id = req.body.id || randomUUID();
  const doc: Funnel = {
    id,
    owner_id: user.id,
    name: req.body.name,
    description: req.body.description || "",
    steps: Array.isArray(req.body.steps) ? req.body.steps : [],
    created_at: req.body.createdAt || nowIso(),
    updated_at: nowIso(),
  };
  funnels.set(doc.id, doc);
  saveToDisk();
  res.json(doc);
});

api.get("/funnels/:fid", requireAuth, (req, res) => {
  const user = (req as any).user;
  const doc = funnels.get(req.params.fid);
  if (!doc || !canAccess(doc.owner_id, user)) {
    return res.status(404).json({ detail: "Funnel non trovato" });
  }
  res.json(doc);
});

api.patch("/funnels/:fid", requireAuth, (req, res) => {
  const user = (req as any).user;
  const doc = funnels.get(req.params.fid);
  if (!doc || !canAccess(doc.owner_id, user)) {
    return res.status(404).json({ detail: "Funnel non trovato" });
  }
  const updated: Funnel = {
    ...doc,
    ...req.body,
    updated_at: nowIso(),
  };
  funnels.set(doc.id, updated);
  saveToDisk();
  res.json(updated);
});

api.delete("/funnels/:fid", requireAuth, (req, res) => {
  const user = (req as any).user;
  const doc = funnels.get(req.params.fid);
  if (!doc || !canAccess(doc.owner_id, user)) {
    return res.status(404).json({ detail: "Funnel non trovato" });
  }
  funnels.delete(doc.id);
  saveToDisk();
  res.json({ ok: true });
});

// --- Notes ---
api.get("/notes", requireAuth, (req, res) => {
  const user = (req as any).user;
  const customerId = req.query.customer_id as string;
  const leadId = req.query.lead_id as string;
  let list = Array.from(notes.values()).filter((n) => canAccess(n.owner_id, user));
  if (customerId) list = list.filter((n) => n.customer_id === customerId);
  if (leadId) list = list.filter((n) => n.lead_id === leadId);
  list.sort((a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime());
  res.json(list);
});

api.post("/notes", requireAuth, (req, res) => {
  const user = (req as any).user;
  const doc: Note = {
    id: randomUUID(),
    owner_id: user.id,
    customer_id: req.body.customer_id || null,
    lead_id: req.body.lead_id || null,
    kind: req.body.kind || "note",
    content: req.body.content || "",
    due_at: req.body.due_at || null,
    created_at: nowIso(),
  };
  notes.set(doc.id, doc);
  saveToDisk();
  res.json(doc);
});

api.delete("/notes/:nid", requireAuth, (req, res) => {
  const user = (req as any).user;
  const doc = notes.get(req.params.nid);
  if (!doc || !canAccess(doc.owner_id, user)) {
    return res.status(404).json({ detail: "Nota non trovata" });
  }
  notes.delete(doc.id);
  saveToDisk();
  res.json({ ok: true });
});

// --- Payments ---
api.get("/payments", requireAuth, (req, res) => {
  const user = (req as any).user;
  const list = Array.from(payments.values()).filter((p) => canAccess(p.owner_id, user));
  list.sort((a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime());
  res.json(list);
});

api.post("/payments", requireAuth, (req, res) => {
  const user = (req as any).user;
  const doc: Payment = {
    id: randomUUID(),
    owner_id: user.id,
    customer_id: req.body.customer_id || null,
    customer_name: req.body.customer_name || "",
    lead_id: req.body.lead_id || null,
    description: req.body.description,
    amount: parseFloat(req.body.amount) || 0,
    currency: req.body.currency || "EUR",
    status: req.body.status || "pending",
    method: req.body.method || "",
    due_at: req.body.due_at || null,
    paid_at: req.body.status === "paid" ? (req.body.paid_at || nowIso()) : null,
    created_at: nowIso(),
    updated_at: nowIso(),
  };
  payments.set(doc.id, doc);
  saveToDisk();
  res.json(doc);
});

api.patch("/payments/:pid", requireAuth, (req, res) => {
  const user = (req as any).user;
  const doc = payments.get(req.params.pid);
  if (!doc || !canAccess(doc.owner_id, user)) {
    return res.status(404).json({ detail: "Pagamento non trovato" });
  }
  const updated: Payment = {
    ...doc,
    ...req.body,
    amount: req.body.amount !== undefined ? parseFloat(req.body.amount) || 0 : doc.amount,
    paid_at: req.body.status === "paid" ? (doc.paid_at || nowIso()) : (req.body.status ? null : doc.paid_at),
    updated_at: nowIso(),
  };
  payments.set(doc.id, updated);
  saveToDisk();
  res.json(updated);
});

api.delete("/payments/:pid", requireAuth, (req, res) => {
  const user = (req as any).user;
  const doc = payments.get(req.params.pid);
  if (!doc || !canAccess(doc.owner_id, user)) {
    return res.status(404).json({ detail: "Pagamento non trovato" });
  }
  payments.delete(doc.id);
  saveToDisk();
  res.json({ ok: true });
});

// Mock Stripe Checkout routes
api.post("/payments/checkout", (req, res) => {
  const { lookup_key, origin_url } = req.body;
  const origin = (origin_url || "http://localhost:3000").replace(/\/$/, "");
  const sessionId = "cs_mock_" + randomUUID();
  res.json({
    checkout_url: `${origin}/payment/success?session_id=${sessionId}`,
    session_id: sessionId,
  });
});

api.post("/payments/:pid/checkout", requireAuth, (req, res) => {
  const doc = payments.get(req.params.pid);
  if (!doc) {
    return res.status(404).json({ detail: "Pagamento non trovato" });
  }
  const origin = (req.body.origin_url || "http://localhost:3000").replace(/\/$/, "");
  const sessionId = "cs_mock_" + randomUUID();
  doc.stripe_session_id = sessionId;
  doc.checkout_url = `${origin}/payment/success?session_id=${sessionId}`;
  doc.status = "paid";
  doc.paid_at = nowIso();
  payments.set(doc.id, doc);
  saveToDisk();
  res.json({ checkout_url: doc.checkout_url, session_id: sessionId });
});

api.get("/payments/status/:session_id", (req, res) => {
  res.json({
    session_id: req.params.session_id,
    status: "completed",
    payment_status: "paid",
  });
});

api.post("/stripe/webhook", (req, res) => {
  res.json({ status: "ok" });
});

// --- Bookings ---
api.post("/bookings", (req, res) => {
  const { id: customId, name, email, phone, topic, scheduled_at, message, origin_url } = req.body;
  const origin = (origin_url || "http://localhost:3000").replace(/\/$/, "");
  const id = customId || randomUUID();
  const sessionId = "cs_book_" + randomUUID();
  const doc: Booking = {
    id,
    name,
    email,
    phone: phone || "",
    topic,
    scheduled_at,
    message: message || "",
    status: "pending",
    payment_status: "pending",
    price: CONSULTATION_PRICE,
    stripe_session_id: sessionId,
    checkout_url: `${origin}/payment/success?session_id=${sessionId}&kind=booking`,
    created_at: nowIso(),
  };
  bookings.set(id, doc);
  saveToDisk();
  res.json(doc);
});

api.get("/bookings/:bid/pay", (req, res) => {
  const doc = bookings.get(req.params.bid);
  if (!doc) {
    return res.status(404).json({ detail: "Prenotazione non trovata" });
  }
  if (doc.payment_status === "paid") {
    return res.json({ paid: true, checkout_url: null });
  }
  const origin = ((req.query.origin_url as string) || "http://localhost:3000").replace(/\/$/, "");
  const sessionId = doc.stripe_session_id || "cs_book_" + randomUUID();
  const checkout_url = `${origin}/payment/success?session_id=${sessionId}&kind=booking`;
  res.json({ paid: false, checkout_url });
});

api.get("/bookings", requireAuth, (req, res) => {
  const list = Array.from(bookings.values());
  list.sort((a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime());
  res.json(list);
});

api.patch("/bookings/:bid", requireAuth, (req, res) => {
  const doc = bookings.get(req.params.bid);
  if (!doc) {
    return res.status(404).json({ detail: "Prenotazione non trovata" });
  }
  doc.status = req.body.status;
  bookings.set(doc.id, doc);
  saveToDisk();
  res.json(doc);
});

api.delete("/bookings/:bid", requireAuth, (req, res) => {
  const doc = bookings.get(req.params.bid);
  if (!doc) {
    return res.status(404).json({ detail: "Prenotazione non trovata" });
  }
  bookings.delete(doc.id);
  saveToDisk();
  res.json({ ok: true });
});

// --- Reels ---
api.get("/reels", requireAuth, (req, res) => {
  const user = (req as any).user;
  const list = Array.from(reels.values()).filter((r) => canAccess(r.owner_id, user));
  list.sort((a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime());
  res.json(list);
});

api.post("/reels/upload/init", requireAuth, (req, res) => {
  res.json({ upload_id: randomUUID() });
});

api.post("/reels/upload/chunk", requireAuth, (req, res) => {
  res.json({ ok: true, index: 0, size: 1024 });
});

api.post("/reels/upload/complete", requireAuth, (req, res) => {
  const user = (req as any).user;
  const id = randomUUID();
  const doc: Reel = {
    id,
    owner_id: user.id,
    title: (req.body.filename || "Nuovo Reel").split(".")[0],
    caption: "",
    platforms: [],
    status: "bozza",
    original_filename: req.body.filename || "reel.mp4",
    created_at: nowIso(),
    updated_at: nowIso(),
  };
  reels.set(id, doc);
  saveToDisk();
  res.json(doc);
});

api.patch("/reels/:rid", requireAuth, (req, res) => {
  const user = (req as any).user;
  const doc = reels.get(req.params.rid);
  if (!doc || !canAccess(doc.owner_id, user)) {
    return res.status(404).json({ detail: "Reel non trovato" });
  }
  const updated: Reel = {
    ...doc,
    ...req.body,
    updated_at: nowIso(),
  };
  reels.set(doc.id, updated);
  saveToDisk();
  res.json(updated);
});

api.delete("/reels/:rid", requireAuth, (req, res) => {
  const user = (req as any).user;
  const doc = reels.get(req.params.rid);
  if (!doc || !canAccess(doc.owner_id, user)) {
    return res.status(404).json({ detail: "Reel non trovato" });
  }
  reels.delete(doc.id);
  saveToDisk();
  res.json({ ok: true });
});

api.post("/reels/:rid/publish", requireAuth, (req, res) => {
  const doc = reels.get(req.params.rid);
  if (!doc) {
    return res.status(404).json({ detail: "Reel non trovato" });
  }
  doc.status = "pubblicato";
  doc.published_at = nowIso();
  doc.updated_at = nowIso();
  reels.set(doc.id, doc);
  saveToDisk();
  res.json(doc);
});

api.get("/social/profiles", requireAuth, (req, res) => {
  res.json({
    configured: true,
    accounts: ["instagram", "facebook", "linkedin", "tiktok"],
    display_names: ["@nexus_crm_it", "Nexus CRM Italia", "Nexus CRM Solutions", "@nexuscrm_it"],
  });
});

// --- Stats Dashboard ---
api.get("/stats/dashboard", requireAuth, (req, res) => {
  const user = (req as any).user;
  const userLeads = Array.from(leads.values()).filter((l) => canAccess(l.owner_id, user));
  const userCusts = Array.from(customers.values()).filter((c) => canAccess(c.owner_id, user));
  const pendingBookings = Array.from(bookings.values()).filter((b) => b.status === "pending").length;

  const stageCounts: Record<string, number> = {
    nuovo: 0,
    qualificato: 0,
    in_trattativa: 0,
    vinto: 0,
    perso: 0,
  };

  let pipelineValue = 0;
  let wonValue = 0;

  for (const l of userLeads) {
    const s = l.stage || "nuovo";
    if (stageCounts[s] !== undefined) {
      stageCounts[s]++;
    }
    if (s !== "vinto" && s !== "perso") {
      pipelineValue += l.value || 0;
    }
    if (s === "vinto") {
      wonValue += l.value || 0;
    }
  }

  const total = userLeads.length;
  const won = stageCounts.vinto || 0;
  const conversionRate = total ? Math.round((won / total) * 1000) / 10 : 0;

  const userPayments = Array.from(payments.values()).filter((p) => canAccess(p.owner_id, user));
  const totalPaid = userPayments
    .filter((p) => p.status === "paid")
    .reduce((sum, p) => sum + (p.amount || 0), 0);
  const totalPending = userPayments
    .filter((p) => p.status === "pending")
    .reduce((sum, p) => sum + (p.amount || 0), 0);

  const monthlyRevenue = [
    { month: "2026-06", revenue: 4200 },
    { month: "2026-07", revenue: 5800 },
    { month: "2026-08", revenue: 8400 },
    { month: "2026-09", revenue: Math.round(wonValue) || 9600 },
  ];

  res.json({
    total_leads: total,
    customers_count: userCusts.length,
    bookings_pending: pendingBookings,
    conversion_rate: conversionRate,
    pipeline_value: Math.round(pipelineValue * 100) / 100,
    won_value: Math.round(wonValue * 100) / 100,
    stage_counts: stageCounts,
    monthly_revenue: monthlyRevenue,
    total_paid: Math.round(totalPaid * 100) / 100,
    total_pending: Math.round(totalPending * 100) / 100,
    payments_count: userPayments.length,
  });
});

api.get("/health", (req, res) => {
  res.json({ status: "ok" });
});

app.use("/api", api);

// Dev vs Production server setup
async function startServer() {
  if (process.env.NODE_ENV === "production") {
    const distPath = path.resolve(__dirname, "dist");
    app.use(express.static(distPath));
    app.get("*", (req, res) => {
      res.sendFile(path.resolve(distPath, "index.html"));
    });
  } else {
    const { createServer: createViteServer } = await import("vite");
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`Nexus CRM listening on http://0.0.0.0:${PORT}`);
  });
}

startServer();
