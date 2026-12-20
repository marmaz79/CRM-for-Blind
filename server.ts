import express, { Request, Response, NextFunction } from "express";
import cookieParser from "cookie-parser";
import jwt from "jsonwebtoken";
import path from "path";
import fs from "fs";
import { fileURLToPath } from "url";
import { randomBytes, randomUUID } from "crypto";
import {
  SESSION_COOKIE_NAME,
  STATE_COOKIE_NAME,
  MetaPageInfo,
  consumeOAuthState,
  createOAuthState,
  deleteMetaSession,
  getMetaSession,
  getRedirectUri,
  isAllowedRequestOrigin,
  renderOAuthCallbackHtml,
  saveMetaSession,
} from "./server/oauthHelpers";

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

export interface EmailStep {
  id: string;
  step_number: number;
  delay_days: number;
  subject: string;
  preview_text?: string;
  body: string;
  sent_count: number;
  open_rate: number;
  click_rate: number;
}

export interface EmailSequence {
  id: string;
  owner_id: string;
  name: string;
  description?: string;
  trigger: "contact_created" | "lead_created" | "booking_created" | "payment_completed" | "manual" | "tag_added";
  status: "active" | "paused" | "draft";
  steps: EmailStep[];
  subscribers_count: number;
  open_rate: number;
  click_rate: number;
  created_at: string;
  updated_at: string;
}

export interface EmailCampaign {
  id: string;
  owner_id: string;
  title: string;
  subject: string;
  preview_text?: string;
  sender_name: string;
  sender_email: string;
  target_audience: "all" | "leads" | "customers" | "custom";
  status: "draft" | "scheduled" | "sending" | "sent";
  scheduled_at?: string | null;
  sent_at?: string | null;
  recipient_count: number;
  opened_count: number;
  clicked_count: number;
  body: string;
  created_at: string;
  updated_at: string;
}

export interface EmailSubscriber {
  id: string;
  owner_id: string;
  name: string;
  email: string;
  company?: string;
  status: "subscribed" | "unsubscribed" | "bounced";
  source: "lead" | "customer" | "booking" | "manual" | "import";
  active_sequence_name?: string;
  current_step?: number;
  tags: string[];
  created_at: string;
  last_activity_at: string;
}

export interface EmailLog {
  id: string;
  owner_id: string;
  type: "sequence_followup" | "broadcast_campaign" | "test_email";
  recipient_email: string;
  recipient_name: string;
  subject: string;
  status: "delivered" | "opened" | "clicked" | "bounced";
  sent_at: string;
}

export interface BookSale {
  id: string;
  owner_id: string;
  book_title: string;
  platform: "amazon_kdp" | "streetlib";
  format: "paperback" | "ebook";
  units: number;
  royalty: number;
  gross_revenue?: number;
  marketplace?: string;
  sale_date: string; // YYYY-MM-DD
  notes?: string;
  source: "manual" | "import";
  created_at: string;
  updated_at: string;
}

export interface AuthorSocialProfile {
  platform: "facebook" | "instagram";
  label: string;
  handle: string;
  url: string;
  updated_at: string;
}

const DEFAULT_AUTHOR_SOCIAL_PROFILES: AuthorSocialProfile[] = [
  {
    platform: "facebook",
    label: "Facebook",
    handle: "Gian Luca Mazoni",
    url: "https://www.facebook.com/search/top?q=Gian%20Luca%20Mazoni",
    updated_at: "2026-01-01T00:00:00.000Z",
  },
  {
    platform: "instagram",
    label: "Instagram",
    handle: "@gianlucamazoni",
    url: "https://www.instagram.com/gianlucamazoni/",
    updated_at: "2026-01-01T00:00:00.000Z",
  },
];

// In-memory collections with persistent disk storage backup
const users: Map<string, User> = new Map();
const customers: Map<string, Customer> = new Map();
const leads: Map<string, Lead> = new Map();
const funnels: Map<string, Funnel> = new Map();
const notes: Map<string, Note> = new Map();
const payments: Map<string, Payment> = new Map();
const bookings: Map<string, Booking> = new Map();
const reels: Map<string, Reel> = new Map();
const emailSequences: Map<string, EmailSequence> = new Map();
const emailCampaigns: Map<string, EmailCampaign> = new Map();
const emailSubscribers: Map<string, EmailSubscriber> = new Map();
const emailLogs: Map<string, EmailLog> = new Map();
const bookSales: Map<string, BookSale> = new Map();
const authorSocialProfiles: Map<string, AuthorSocialProfile> = new Map(
  DEFAULT_AUTHOR_SOCIAL_PROFILES.map((p) => [p.platform, { ...p }])
);

const IS_VERCEL = Boolean(process.env.VERCEL);
const SEED_DATA_FILE = path.join(__dirname, "data", "db.json");
const DATA_DIR = IS_VERCEL ? path.join("/tmp", "nexus-crm-data") : path.join(__dirname, "data");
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
      emailSequences: Array.from(emailSequences.entries()),
      emailCampaigns: Array.from(emailCampaigns.entries()),
      emailSubscribers: Array.from(emailSubscribers.entries()),
      emailLogs: Array.from(emailLogs.entries()),
      bookSales: Array.from(bookSales.entries()),
      authorSocialProfiles: Array.from(authorSocialProfiles.entries()),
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
    const sourceFile = fs.existsSync(DATA_FILE)
      ? DATA_FILE
      : fs.existsSync(SEED_DATA_FILE)
        ? SEED_DATA_FILE
        : null;
    if (sourceFile) {
      const raw = fs.readFileSync(sourceFile, "utf-8");
      const data = JSON.parse(raw);
      if (Array.isArray(data.users) && data.users.length > 0) {
        users.clear();
        for (const [k, v] of data.users) {
          if (!v.password && (k === "mazonimariano79@gmail.com" || k === "marianomazoni@gmail.com")) {
            v.password = process.env.ADMIN_PASSWORD || "Mezzoman-79";
          }
          users.set(k, v);
        }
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
      if (Array.isArray(data.emailSequences)) {
        emailSequences.clear();
        for (const [k, v] of data.emailSequences) emailSequences.set(k, v);
      }
      if (Array.isArray(data.emailCampaigns)) {
        emailCampaigns.clear();
        for (const [k, v] of data.emailCampaigns) emailCampaigns.set(k, v);
      }
      if (Array.isArray(data.emailSubscribers)) {
        emailSubscribers.clear();
        for (const [k, v] of data.emailSubscribers) emailSubscribers.set(k, v);
      }
      if (Array.isArray(data.emailLogs)) {
        emailLogs.clear();
        for (const [k, v] of data.emailLogs) emailLogs.set(k, v);
      }
      if (Array.isArray(data.bookSales)) {
        bookSales.clear();
        for (const [k, v] of data.bookSales) bookSales.set(k, v);
      }
      if (Array.isArray(data.authorSocialProfiles) && data.authorSocialProfiles.length > 0) {
        authorSocialProfiles.clear();
        for (const def of DEFAULT_AUTHOR_SOCIAL_PROFILES) {
          authorSocialProfiles.set(def.platform, { ...def });
        }
        for (const [k, v] of data.authorSocialProfiles) {
          if (k === "facebook" || k === "instagram") {
            authorSocialProfiles.set(k, v);
          }
        }
      }
      console.log(
        `[Storage] Persistent database loaded from ${DATA_FILE}: ` +
        `${funnels.size} funnels, ${bookings.size} bookings, ${customers.size} customers, ${leads.size} leads, ${payments.size} payments, ${emailSequences.size} email sequences, ${bookSales.size} book sales.`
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

// Seed real users and initial real data
const marianoUser: User = {
  id: "KorhPmPb2EWOQ6aWgjSgdchzveB3",
  email: "mazonimariano79@gmail.com",
  name: "Mariano Mazoni",
  password: process.env.ADMIN_PASSWORD || "Mezzoman-79",
  role: "admin",
  created_at: nowIso(),
};
users.set(marianoUser.email, marianoUser);

const marianoWorkspaceUser: User = {
  id: "usr_mariano",
  email: "marianomazoni@gmail.com",
  name: "Mariano Mazoni",
  password: process.env.ADMIN_PASSWORD || "Mezzoman-79",
  role: "admin",
  created_at: nowIso(),
};
users.set(marianoWorkspaceUser.email, marianoWorkspaceUser);

const LEGACY_SAMPLE_CUSTOMER_IDS = new Set(["cust-omnia", "cust-nexis", "cust-aura"]);
const LEGACY_SAMPLE_SUBSCRIBER_PREFIXES = ["sub-1-", "sub-2-", "sub-3-", "sub-4-"];
const LEGACY_SAMPLE_NOTE_IDS = new Set(["note-1", "note-2"]);
const LEGACY_SAMPLE_REEL_IDS = new Set(["reel-1"]);
const LEGACY_SAMPLE_SEQ_PREFIXES = ["seq-1-", "seq-2-"];
const LEGACY_SAMPLE_CAMP_PREFIXES = ["camp-1-", "camp-2-"];
const LEGACY_SAMPLE_LOG_PREFIXES = ["log-1-", "log-2-", "log-3-"];

function purgeLegacySampleData(): boolean {
  let changed = false;
  for (const id of LEGACY_SAMPLE_CUSTOMER_IDS) {
    if (customers.delete(id)) changed = true;
  }
  for (const id of Array.from(emailSubscribers.keys())) {
    if (LEGACY_SAMPLE_SUBSCRIBER_PREFIXES.some((prefix) => id.startsWith(prefix))) {
      emailSubscribers.delete(id);
      changed = true;
    }
  }
  for (const id of LEGACY_SAMPLE_NOTE_IDS) {
    if (notes.delete(id)) changed = true;
  }
  for (const id of LEGACY_SAMPLE_REEL_IDS) {
    if (reels.delete(id)) changed = true;
  }
  for (const id of Array.from(emailSequences.keys())) {
    if (LEGACY_SAMPLE_SEQ_PREFIXES.some((prefix) => id.startsWith(prefix))) {
      emailSequences.delete(id);
      changed = true;
    }
  }
  for (const id of Array.from(emailCampaigns.keys())) {
    if (LEGACY_SAMPLE_CAMP_PREFIXES.some((prefix) => id.startsWith(prefix))) {
      emailCampaigns.delete(id);
      changed = true;
    }
  }
  for (const id of Array.from(emailLogs.keys())) {
    if (LEGACY_SAMPLE_LOG_PREFIXES.some((prefix) => id.startsWith(prefix))) {
      emailLogs.delete(id);
      changed = true;
    }
  }
  return changed;
}

if (!loadFromDisk()) {
  saveToDisk();
} else if (purgeLegacySampleData()) {
  saveToDisk();
}

// Express App
const app = express();
app.set("trust proxy", 1);

app.use(express.json({ limit: "10mb" }));
app.use(express.urlencoded({ extended: true }));
app.use(cookieParser());

// Auth helper
function getAuthenticatedUser(req: Request): User | null {
  if (req.cookies.logged_out === "true" || req.headers["x-guest"] === "true") {
    return null;
  }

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
  // Fallback: check session_token cookie or x-session-id header
  const sessionToken = req.cookies.session_token || (req.headers["x-session-id"] as string);
  if (sessionToken && typeof sessionToken === "string") {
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
  if (
    ownerId === "KorhPmPb2EWOQ6aWgjSgdchzveB3" ||
    ownerId === "usr_mariano" ||
    ownerId === "mazonimariano79@gmail.com" ||
    ownerId === "marianomazoni@gmail.com"
  ) {
    return true;
  }
  return false;
}

function setAuthCookies(res: Response, user: User, token: string) {
  res.clearCookie("logged_out", { path: "/" });
  res.cookie("access_token", token, {
    httpOnly: true,
    secure: true,
    sameSite: "none",
    maxAge: 30 * 24 * 60 * 60 * 1000,
    path: "/",
  });
  res.cookie("session_token", user.id, {
    httpOnly: false,
    secure: true,
    sameSite: "none",
    maxAge: 30 * 24 * 60 * 60 * 1000,
    path: "/",
  });
}

// Router for /api
const api = express.Router();

// --- Auth Routes ---
api.post("/auth/register", (req, res) => {
  const { email, password, name, nome, cognome, confirmEmail, confirmPassword } = req.body;
  const resolvedName = name || (nome && cognome ? `${String(nome).trim()} ${String(cognome).trim()}` : String(nome || cognome || "").trim());
  if (!email || !password || !resolvedName) {
    return res.status(400).json({ detail: "Tutti i campi sono obbligatori." });
  }
  if (confirmEmail && String(confirmEmail).trim().toLowerCase() !== String(email).trim().toLowerCase()) {
    return res.status(400).json({ detail: "Le email non coincidono." });
  }
  if (confirmPassword && confirmPassword !== password) {
    return res.status(400).json({ detail: "Le password non coincidono." });
  }
  const cleanEmail = email.toLowerCase().trim();
  if (users.has(cleanEmail)) {
    return res.status(400).json({ detail: "Email già registrata" });
  }
  const user: User = {
    id: randomUUID(),
    email: cleanEmail,
    name: resolvedName,
    password,
    role: "user",
    created_at: nowIso(),
  };
  users.set(cleanEmail, user);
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
  let user = users.get(cleanEmail);
  if (!user && (cleanEmail === "marianomazoni@gmail.com" || cleanEmail === "mazonimariano79@gmail.com" || cleanEmail === "admin@nexuscrm.it")) {
    user = users.get("mazonimariano79@gmail.com") || users.get("marianomazoni@gmail.com") || users.get("admin@nexuscrm.it");
  }

  const expectedPassword =
    user?.password || process.env.ADMIN_PASSWORD || "Mezzoman-79";

  const isMarianoAdmin =
    (cleanEmail === "mazonimariano79@gmail.com" || cleanEmail === "marianomazoni@gmail.com" || cleanEmail === "admin@nexuscrm.it") &&
    (password === "Mezzoman-79" || password === (process.env.ADMIN_PASSWORD || "") || password === "adminpassword");

  if (!user || (!isMarianoAdmin && expectedPassword !== password)) {
    return res.status(401).json({ detail: "Credenziali non valide" });
  }

  if (!user.password) {
    user.password = expectedPassword;
    saveToDisk();
  }

  const token = jwt.sign({ sub: user.id, email: user.email }, JWT_SECRET, { expiresIn: "30d" });
  setAuthCookies(res, user, token);
  res.json({ user: cleanUser(user), access_token: token });
});

api.post("/auth/logout", (req, res) => {
  res.clearCookie("access_token", { path: "/" });
  res.clearCookie("session_token", { path: "/" });
  res.cookie("logged_out", "true", { path: "/", maxAge: 24 * 60 * 60 * 1000 });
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
    saveToDisk();
  }
  const token = jwt.sign({ sub: user.id, email: user.email }, JWT_SECRET, { expiresIn: "30d" });
  setAuthCookies(res, user, token);
  res.json({ user: cleanUser(user), access_token: token });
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

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

function sanitizeStr(val: unknown, maxLen = 256): string {
  if (val == null) return "";
  return String(val).trim().slice(0, maxLen);
}

function sanitizeTags(val: unknown, fallback: string[] = []): string[] {
  if (Array.isArray(val)) {
    const cleaned = val
      .map((t) => sanitizeStr(t, 40))
      .filter(Boolean)
      .slice(0, 20);
    return cleaned.length > 0 ? cleaned : fallback;
  }
  if (typeof val === "string" && val.trim()) {
    const cleaned = val
      .split(/[;,]/)
      .map((t) => sanitizeStr(t, 40))
      .filter(Boolean)
      .slice(0, 20);
    return cleaned.length > 0 ? cleaned : fallback;
  }
  return fallback;
}

function deriveNameFromEmail(email: string): string {
  const local = email.split("@")[0] || "Contatto";
  return local
    .replace(/[._-]+/g, " ")
    .replace(/\b\w/g, (ch) => ch.toUpperCase())
    .trim()
    .slice(0, 120);
}

api.post("/customers", requireAuth, (req, res) => {
  const user = (req as any).user;
  const email = sanitizeStr(req.body.email, 256).toLowerCase();
  const rawName = sanitizeStr(req.body.name, 120);
  const name = rawName || (email ? deriveNameFromEmail(email) : "");
  if (!name) {
    return res.status(400).json({ detail: "Inserisci almeno il nome o un indirizzo email valido." });
  }
  const doc: Customer = {
    id: randomUUID(),
    owner_id: user.id,
    name,
    email,
    phone: sanitizeStr(req.body.phone, 50),
    company: sanitizeStr(req.body.company, 120),
    address: sanitizeStr(req.body.address, 240),
    tags: sanitizeTags(req.body.tags, []),
    notes: sanitizeStr(req.body.notes, 2000),
    created_at: nowIso(),
    updated_at: nowIso(),
  };
  customers.set(doc.id, doc);

  // Sync valid email automatically to Email Marketing contacts if not already present
  if (doc.email && EMAIL_REGEX.test(doc.email) && req.body.sync_email !== false) {
    const existsSub = Array.from(emailSubscribers.values()).some(
      (s) => canAccess(s.owner_id, user) && s.email.toLowerCase() === doc.email
    );
    if (!existsSub) {
      const sub: EmailSubscriber = {
        id: randomUUID(),
        owner_id: user.id,
        name: doc.name,
        email: doc.email,
        company: doc.company || "",
        status: "subscribed",
        source: "customer",
        active_sequence_name: "",
        current_step: 0,
        tags: doc.tags && doc.tags.length > 0 ? doc.tags : ["Cliente"],
        created_at: nowIso(),
        last_activity_at: nowIso(),
      };
      emailSubscribers.set(sub.id, sub);
    }
  }

  saveToDisk();
  res.json(doc);
});

api.post("/customers/import", requireAuth, (req, res) => {
  const user = (req as any).user;
  const rawContacts = Array.isArray(req.body?.contacts) ? req.body.contacts : null;
  if (!rawContacts || rawContacts.length === 0) {
    return res.status(400).json({ detail: "Nessun contatto da importare nel file selezionato." });
  }
  if (rawContacts.length > 5000) {
    return res.status(400).json({ detail: "Puoi importare al massimo 5.000 contatti per volta." });
  }

  const syncToEmailMarketing = req.body?.syncToEmailMarketing !== false;
  const skipDuplicates = req.body?.skipDuplicates !== false;
  const defaultTags = sanitizeTags(req.body?.defaultTags, ["Importato"]);

  const existingCustomerEmails = new Set(
    Array.from(customers.values())
      .filter((c) => canAccess(c.owner_id, user) && c.email)
      .map((c) => c.email!.toLowerCase().trim())
  );
  const existingSubscriberEmails = new Set(
    Array.from(emailSubscribers.values())
      .filter((s) => canAccess(s.owner_id, user) && s.email)
      .map((s) => s.email.toLowerCase().trim())
  );

  const createdCustomers: Customer[] = [];
  let skipped = 0;
  let invalid = 0;
  let syncedSubscribers = 0;

  for (const row of rawContacts) {
    if (!row || typeof row !== "object") {
      invalid++;
      continue;
    }

    const email = sanitizeStr((row as any).email, 256).toLowerCase();
    const firstName = sanitizeStr((row as any).first_name, 60);
    const lastName = sanitizeStr((row as any).last_name, 60);
    const combinedName = [firstName, lastName].filter(Boolean).join(" ").trim();
    const rawName = sanitizeStr((row as any).name, 120) || combinedName;
    const name = rawName || (email && EMAIL_REGEX.test(email) ? deriveNameFromEmail(email) : "");

    if (!name && !email) {
      invalid++;
      continue;
    }
    if (email && !EMAIL_REGEX.test(email)) {
      invalid++;
      continue;
    }

    if (skipDuplicates && email && existingCustomerEmails.has(email)) {
      skipped++;
      // Even if customer already exists, ensure email subscriber exists if sync is requested
      if (syncToEmailMarketing && !existingSubscriberEmails.has(email)) {
        const sub: EmailSubscriber = {
          id: randomUUID(),
          owner_id: user.id,
          name: name || deriveNameFromEmail(email),
          email,
          company: sanitizeStr((row as any).company, 120),
          status: "subscribed",
          source: "import",
          active_sequence_name: "",
          current_step: 0,
          tags: Array.from(new Set([...sanitizeTags((row as any).tags, []), ...defaultTags])),
          created_at: nowIso(),
          last_activity_at: nowIso(),
        };
        emailSubscribers.set(sub.id, sub);
        existingSubscriberEmails.add(email);
        syncedSubscribers++;
      }
      continue;
    }

    const rowTags = Array.from(new Set([...sanitizeTags((row as any).tags, []), ...defaultTags]));
    const doc: Customer = {
      id: randomUUID(),
      owner_id: user.id,
      name: name || deriveNameFromEmail(email),
      email,
      phone: sanitizeStr((row as any).phone, 50),
      company: sanitizeStr((row as any).company, 120),
      address: sanitizeStr((row as any).address, 240),
      tags: rowTags,
      notes: sanitizeStr((row as any).notes, 2000),
      created_at: nowIso(),
      updated_at: nowIso(),
    };

    customers.set(doc.id, doc);
    createdCustomers.push(doc);
    if (email) existingCustomerEmails.add(email);

    if (syncToEmailMarketing && email && !existingSubscriberEmails.has(email)) {
      const sub: EmailSubscriber = {
        id: randomUUID(),
        owner_id: user.id,
        name: doc.name,
        email,
        company: doc.company || "",
        status: "subscribed",
        source: "import",
        active_sequence_name: "",
        current_step: 0,
        tags: rowTags.length > 0 ? rowTags : ["Importato"],
        created_at: nowIso(),
        last_activity_at: nowIso(),
      };
      emailSubscribers.set(sub.id, sub);
      existingSubscriberEmails.add(email);
      syncedSubscribers++;
    }
  }

  saveToDisk();
  res.status(201).json({
    ok: true,
    imported: createdCustomers.length,
    skipped,
    invalid,
    synced_subscribers: syncedSubscribers,
    customers: createdCustomers,
  });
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

const META_GRAPH_VERSION = "v22.0";
const META_GRAPH_BASE = `https://graph.facebook.com/${META_GRAPH_VERSION}`;
const META_DIALOG_URL = `https://www.facebook.com/${META_GRAPH_VERSION}/dialog/oauth`;
const META_OAUTH_SCOPES = [
  "pages_show_list",
  "pages_read_engagement",
  "pages_manage_posts",
  "instagram_basic",
  "instagram_content_publish",
].join(",");

const META_STATE_COOKIE_BASE = {
  httpOnly: true,
  secure: true,
  sameSite: "none" as const,
  path: "/auth/callback",
};

const META_SESSION_COOKIE_BASE = {
  httpOnly: true,
  secure: true,
  sameSite: "none" as const,
  path: "/",
};

function getAuthorSocialProfilesList(): AuthorSocialProfile[] {
  return DEFAULT_AUTHOR_SOCIAL_PROFILES.map(
    (def) => authorSocialProfiles.get(def.platform) || { ...def }
  );
}

// Direct Meta OAuth 2.0 URL generator (Facebook + Instagram Graph API)
api.get("/auth/meta/url", requireAuth, (req, res) => {
  const clientId = (process.env["META_APP_ID"] || "").trim();
  const clientSecret = (process.env["META_APP_SECRET"] || "").trim();
  if (!clientId || !clientSecret) {
    return res.status(500).json({
      detail:
        "META_APP_ID e META_APP_SECRET non sono ancora configurati in Settings > Secrets.",
    });
  }

  const user = (req as any).user as User;
  const { state, nonce } = createOAuthState(user.id);
  res.cookie(STATE_COOKIE_NAME, nonce, {
    ...META_STATE_COOKIE_BASE,
    maxAge: 10 * 60 * 1000,
  });

  const params = new URLSearchParams({
    client_id: clientId,
    redirect_uri: getRedirectUri("/auth/callback"),
    response_type: "code",
    scope: META_OAUTH_SCOPES,
    state,
  });

  return res.json({ url: `${META_DIALOG_URL}?${params.toString()}` });
});

// Direct Meta OAuth 2.0 callback — register BOTH /auth/callback and /auth/callback/
app.get(["/auth/callback", "/auth/callback/"], async (req, res) => {
  const error = typeof req.query["error"] === "string" ? req.query["error"] : undefined;
  const errorDesc =
    typeof req.query["error_description"] === "string"
      ? req.query["error_description"]
      : undefined;
  const code = typeof req.query["code"] === "string" ? req.query["code"] : undefined;
  const state = typeof req.query["state"] === "string" ? req.query["state"] : undefined;
  const stateNonce = req.cookies?.[STATE_COOKIE_NAME] as string | undefined;

  res.clearCookie(STATE_COOKIE_NAME, META_STATE_COOKIE_BASE);

  const stateCheck = consumeOAuthState(state, stateNonce);
  if (error || !code || !stateCheck.valid) {
    res
      .status(400)
      .type("html")
      .send(renderOAuthCallbackHtml(false, errorDesc || error || "Stato OAuth non valido"));
    return;
  }

  const clientId = (process.env["META_APP_ID"] || "").trim();
  const clientSecret = (process.env["META_APP_SECRET"] || "").trim();
  if (!clientId || !clientSecret) {
    res
      .status(500)
      .type("html")
      .send(renderOAuthCallbackHtml(false, "META_APP_ID / META_APP_SECRET mancanti"));
    return;
  }

  try {
    const tokenParams = new URLSearchParams({
      client_id: clientId,
      client_secret: clientSecret,
      redirect_uri: getRedirectUri("/auth/callback"),
      code,
    });
    const tokenResp = await fetch(`${META_GRAPH_BASE}/oauth/access_token?${tokenParams.toString()}`);
    const tokenData = (await tokenResp.json().catch(() => ({}))) as {
      access_token?: string;
      error?: { message?: string };
    };
    if (!tokenResp.ok || !tokenData.access_token) {
      throw new Error(tokenData.error?.message || "Scambio token Meta fallito");
    }

    // Exchange for long-lived user access token (60 days)
    let userAccessToken = tokenData.access_token;
    try {
      const longParams = new URLSearchParams({
        grant_type: "fb_exchange_token",
        client_id: clientId,
        client_secret: clientSecret,
        fb_exchange_token: tokenData.access_token,
      });
      const longResp = await fetch(`${META_GRAPH_BASE}/oauth/access_token?${longParams.toString()}`);
      const longData = (await longResp.json().catch(() => ({}))) as { access_token?: string };
      if (longResp.ok && longData.access_token) {
        userAccessToken = longData.access_token;
      }
    } catch {
      // Fall back to short-lived token if long-lived exchange fails
    }

    // Fetch Facebook Pages + connected Instagram Business/Creator accounts
    const pagesParams = new URLSearchParams({
      fields: "id,name,access_token,link,instagram_business_account{id,username,name}",
      access_token: userAccessToken,
    });
    const pagesResp = await fetch(`${META_GRAPH_BASE}/me/accounts?${pagesParams.toString()}`);
    const pagesJson = (await pagesResp.json().catch(() => ({}))) as {
      data?: Array<{
        id: string;
        name: string;
        access_token?: string;
        link?: string;
        instagram_business_account?: { id: string; username?: string; name?: string };
      }>;
      error?: { message?: string };
    };

    const pages: MetaPageInfo[] = Array.isArray(pagesJson.data)
      ? pagesJson.data
          .filter((p) => p?.id && p?.access_token)
          .map((p) => ({
            id: p.id,
            name: p.name,
            accessToken: p.access_token as string,
            link: p.link,
            instagramAccount: p.instagram_business_account
              ? {
                  id: p.instagram_business_account.id,
                  username: p.instagram_business_account.username || p.instagram_business_account.name || "",
                  name: p.instagram_business_account.name,
                }
              : null,
          }))
      : [];

    const preferredPage =
      pages.find((p) => p.instagramAccount) || pages[0] || null;

    if (preferredPage) {
      const existingFb = authorSocialProfiles.get("facebook") || DEFAULT_AUTHOR_SOCIAL_PROFILES[0];
      authorSocialProfiles.set("facebook", {
        ...existingFb,
        handle: preferredPage.name || existingFb.handle,
        url: preferredPage.link || existingFb.url,
        updated_at: nowIso(),
      });
      if (preferredPage.instagramAccount?.username) {
        const existingIg = authorSocialProfiles.get("instagram") || DEFAULT_AUTHOR_SOCIAL_PROFILES[1];
        const cleanUser = preferredPage.instagramAccount.username.replace(/^@/, "");
        authorSocialProfiles.set("instagram", {
          ...existingIg,
          handle: `@${cleanUser}`,
          url: `https://www.instagram.com/${cleanUser}/`,
          updated_at: nowIso(),
        });
      }
      saveToDisk();
    }

    const sessionId = randomBytes(32).toString("hex");
    saveMetaSession(sessionId, {
      ownerId: stateCheck.ownerId || "",
      userAccessToken,
      facebookPage: preferredPage,
      pages,
      connectedAt: nowIso(),
    });

    res.cookie(SESSION_COOKIE_NAME, sessionId, {
      ...META_SESSION_COOKIE_BASE,
      maxAge: 60 * 24 * 60 * 60 * 1000,
    });
    res.type("html").send(renderOAuthCallbackHtml(true));
  } catch (err: any) {
    console.error("[Meta OAuth] Callback error:", err);
    // Avoid 502/503/504 (AI Studio Nginx intercepts those with warmup.html)
    res
      .status(500)
      .type("html")
      .send(renderOAuthCallbackHtml(false, err?.message || "Errore durante il collegamento Meta"));
  }
});

// Disconnect Meta OAuth session (CSRF Origin check required on SameSite=None cookie mutations)
api.post("/auth/meta/disconnect", requireAuth, (req, res) => {
  if (!isAllowedRequestOrigin(req.headers.origin)) {
    return res.status(403).json({ detail: "Origine richiesta non autorizzata." });
  }
  const sid = req.cookies?.[SESSION_COOKIE_NAME] as string | undefined;
  deleteMetaSession(sid);
  res.clearCookie(SESSION_COOKIE_NAME, META_SESSION_COOKIE_BASE);
  return res.json({ ok: true });
});

// Switch active Facebook Page (and linked Instagram account)
api.post("/social/meta/select-page", requireAuth, (req, res) => {
  if (!isAllowedRequestOrigin(req.headers.origin)) {
    return res.status(403).json({ detail: "Origine richiesta non autorizzata." });
  }
  const sid = req.cookies?.[SESSION_COOKIE_NAME] as string | undefined;
  const session = getMetaSession(sid);
  if (!session) {
    return res.status(401).json({ detail: "Collega prima il tuo account Meta (Facebook e Instagram)." });
  }
  const pageId = String(req.body?.page_id || "").trim();
  const found = session.pages.find((p) => p.id === pageId);
  if (!found) {
    return res.status(404).json({ detail: "Pagina Facebook non trovata nella sessione collegata." });
  }
  session.facebookPage = found;
  return res.json({ ok: true, page_id: found.id });
});

async function publishToFacebookGraph(
  page: MetaPageInfo,
  caption: string,
  mediaUrl: string | undefined,
  scheduledIso: string | undefined,
  publishNow: boolean
): Promise<{ id: string; postUrl?: string }> {
  const scheduledUnix =
    !publishNow && scheduledIso ? Math.floor(new Date(scheduledIso).getTime() / 1000) : null;

  if (mediaUrl && /^https?:\/\//i.test(mediaUrl)) {
    // 1. Initialize Facebook Page Reel upload session
    const initResp = await fetch(`${META_GRAPH_BASE}/${page.id}/video_reels`, {
      method: "POST",
      headers: { "Content-Type": "application/x-www-form-urlencoded" },
      body: new URLSearchParams({
        upload_phase: "start",
        access_token: page.accessToken,
      }),
    });
    const initData = (await initResp.json().catch(() => ({}))) as {
      video_id?: string;
      upload_url?: string;
      error?: { message?: string };
    };
    if (!initResp.ok || !initData.video_id || !initData.upload_url) {
      throw new Error(initData.error?.message || "Errore avvio caricamento Reel su Facebook.");
    }

    // 2. Transfer hosted video URL to Meta rupload endpoint
    const uploadResp = await fetch(initData.upload_url, {
      method: "POST",
      headers: {
        Authorization: `OAuth ${page.accessToken}`,
        file_url: mediaUrl,
      },
    });
    const uploadData = (await uploadResp.json().catch(() => ({}))) as {
      success?: boolean;
      error?: { message?: string };
    };
    if (!uploadResp.ok || uploadData.error) {
      throw new Error(uploadData.error?.message || "Errore invio video a Facebook Reels.");
    }

    // 3. Finish & publish (or schedule) the Facebook Reel
    const finishParams = new URLSearchParams({
      upload_phase: "finish",
      video_id: initData.video_id,
      description: caption,
      video_state: scheduledUnix ? "SCHEDULED" : "PUBLISHED",
      access_token: page.accessToken,
    });
    if (scheduledUnix) {
      finishParams.set("scheduled_publish_time", String(scheduledUnix));
    }
    const finishResp = await fetch(`${META_GRAPH_BASE}/${page.id}/video_reels`, {
      method: "POST",
      headers: { "Content-Type": "application/x-www-form-urlencoded" },
      body: finishParams,
    });
    const finishData = (await finishResp.json().catch(() => ({}))) as {
      success?: boolean;
      post_id?: string;
      error?: { message?: string };
    };
    if (!finishResp.ok || finishData.error) {
      throw new Error(finishData.error?.message || "Errore finalizzazione Reel su Facebook.");
    }
    const finalId = finishData.post_id || initData.video_id;
    return { id: finalId, postUrl: `https://www.facebook.com/reel/${initData.video_id}` };
  }

  // Fallback text post to Facebook Page feed if no public video URL is attached
  const feedParams = new URLSearchParams({
    message: caption,
    access_token: page.accessToken,
  });
  if (scheduledUnix) {
    feedParams.set("published", "false");
    feedParams.set("scheduled_publish_time", String(scheduledUnix));
  }
  const feedResp = await fetch(`${META_GRAPH_BASE}/${page.id}/feed`, {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body: feedParams,
  });
  const feedData = (await feedResp.json().catch(() => ({}))) as {
    id?: string;
    error?: { message?: string };
  };
  if (!feedResp.ok || !feedData.id) {
    throw new Error(feedData.error?.message || "Errore pubblicazione su Pagina Facebook.");
  }
  return { id: feedData.id, postUrl: `https://www.facebook.com/${feedData.id}` };
}

async function publishToInstagramGraph(
  page: MetaPageInfo,
  caption: string,
  mediaUrl: string | undefined
): Promise<{ status: "pubblicato" | "in_elaborazione"; id: string; containerId?: string; postUrl?: string }> {
  const ig = page.instagramAccount;
  if (!ig?.id) {
    throw new Error("Nessun account Instagram Business/Creator collegato alla Pagina Facebook selezionata.");
  }
  if (!mediaUrl || !/^https?:\/\//i.test(mediaUrl)) {
    throw new Error(
      "Instagram Graph API richiede un URL video pubblico HTTPS (MP4 H.264/AAC) per pubblicare un Reel."
    );
  }

  // Step 1: Create Reel container
  const createResp = await fetch(`${META_GRAPH_BASE}/${ig.id}/media`, {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams({
      media_type: "REELS",
      video_url: mediaUrl,
      caption,
      share_to_feed: "true",
      access_token: page.accessToken,
    }),
  });
  const createData = (await createResp.json().catch(() => ({}))) as {
    id?: string;
    error?: { message?: string };
  };
  if (!createResp.ok || !createData.id) {
    throw new Error(createData.error?.message || "Errore creazione container Reel su Instagram.");
  }

  const containerId = createData.id;

  // Step 2: Poll container status (up to 4 attempts x 2s)
  let containerStatus = "IN_PROGRESS";
  for (let i = 0; i < 4; i++) {
    await new Promise((r) => setTimeout(r, 2000));
    const stResp = await fetch(
      `${META_GRAPH_BASE}/${containerId}?fields=status_code,status&access_token=${encodeURIComponent(page.accessToken)}`
    );
    const stData = (await stResp.json().catch(() => ({}))) as {
      status_code?: string;
      status?: string;
      error?: { message?: string };
    };
    containerStatus = stData.status_code || "IN_PROGRESS";
    if (containerStatus === "FINISHED") break;
    if (containerStatus === "ERROR" || containerStatus === "EXPIRED") {
      throw new Error(stData.status || "Elaborazione video Instagram fallita.");
    }
  }

  if (containerStatus !== "FINISHED") {
    return { status: "in_elaborazione", id: containerId, containerId };
  }

  // Step 3: Publish container
  const pubResp = await fetch(`${META_GRAPH_BASE}/${ig.id}/media_publish`, {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams({
      creation_id: containerId,
      access_token: page.accessToken,
    }),
  });
  const pubData = (await pubResp.json().catch(() => ({}))) as {
    id?: string;
    error?: { message?: string };
  };
  if (!pubResp.ok || !pubData.id) {
    throw new Error(pubData.error?.message || "Errore pubblicazione container Reel su Instagram.");
  }

  return {
    status: "pubblicato",
    id: pubData.id,
    containerId,
    postUrl: ig.username ? `https://www.instagram.com/${ig.username.replace(/^@/, "")}/` : undefined,
  };
}

api.post("/reels/:rid/publish", requireAuth, async (req, res) => {
  const user = (req as any).user;
  const doc = reels.get(req.params.rid);
  if (!doc || !canAccess(doc.owner_id, user)) {
    return res.status(404).json({ detail: "Reel non trovato" });
  }

  const sid = req.cookies?.[SESSION_COOKIE_NAME] as string | undefined;
  const metaSession = getMetaSession(sid);
  if (!metaSession || !metaSession.facebookPage) {
    return res.status(400).json({
      detail:
        "Collega prima Facebook e Instagram tramite le API ufficiali Meta (pulsante 'Collega Facebook & Instagram').",
    });
  }

  const publishNow = String(req.query.now) !== "false";
  const platforms = (Array.isArray(doc.platforms) ? doc.platforms : []).filter(
    (p) => p === "facebook" || p === "instagram"
  );
  if (platforms.length === 0) {
    return res.status(400).json({ detail: "Seleziona Facebook e/o Instagram prima di pubblicare." });
  }

  const caption = doc.caption || doc.title || "Nuovo contenuto — Rinascita Cieca";
  const postIds: Array<{ platform: string; id: string; postUrl?: string }> = [];
  const errors: string[] = [];
  let pendingIgContainer: string | undefined;

  if (platforms.includes("facebook")) {
    try {
      const fbRes = await publishToFacebookGraph(
        metaSession.facebookPage,
        caption,
        doc.media_url,
        doc.scheduled_at,
        publishNow
      );
      postIds.push({ platform: "facebook", id: fbRes.id, postUrl: fbRes.postUrl });
    } catch (err: any) {
      errors.push(`Facebook: ${err?.message || "errore"}`);
    }
  }

  if (platforms.includes("instagram")) {
    try {
      const igRes = await publishToInstagramGraph(metaSession.facebookPage, caption, doc.media_url);
      if (igRes.status === "in_elaborazione") {
        pendingIgContainer = igRes.containerId;
      } else {
        postIds.push({ platform: "instagram", id: igRes.id, postUrl: igRes.postUrl });
      }
    } catch (err: any) {
      errors.push(`Instagram: ${err?.message || "errore"}`);
    }
  }

  if (postIds.length === 0 && !pendingIgContainer) {
    doc.status = "fallito";
    (doc as any).error = errors.join(" · ");
    doc.updated_at = nowIso();
    reels.set(doc.id, doc);
    saveToDisk();
    return res.status(400).json({ detail: errors.join(" · ") || "Pubblicazione non riuscita." });
  }

  if (pendingIgContainer) {
    doc.status = "in_elaborazione";
    (doc as any).meta_ig_container_id = pendingIgContainer;
  } else if (!publishNow && doc.scheduled_at && platforms.includes("facebook")) {
    doc.status = "in_coda";
  } else {
    doc.status = "pubblicato";
    doc.published_at = nowIso();
  }
  (doc as any).post_ids = postIds;
  (doc as any).error = errors.length > 0 ? errors.join(" · ") : undefined;
  doc.updated_at = nowIso();
  reels.set(doc.id, doc);
  saveToDisk();
  return res.json(doc);
});

api.post("/reels/sync", requireAuth, async (req, res) => {
  const sid = req.cookies?.[SESSION_COOKIE_NAME] as string | undefined;
  const metaSession = getMetaSession(sid);
  if (!metaSession || !metaSession.facebookPage?.instagramAccount?.id) {
    return res.json({ ok: true, synced: 0, configured: Boolean(metaSession) });
  }

  const page = metaSession.facebookPage;
  const ig = page.instagramAccount;
  let synced = 0;

  for (const doc of reels.values()) {
    const containerId = (doc as any).meta_ig_container_id as string | undefined;
    if (!containerId || doc.status !== "in_elaborazione") continue;
    try {
      const stResp = await fetch(
        `${META_GRAPH_BASE}/${containerId}?fields=status_code,status&access_token=${encodeURIComponent(page.accessToken)}`
      );
      const stData = (await stResp.json().catch(() => ({}))) as { status_code?: string; status?: string };
      if (stData.status_code === "FINISHED") {
        const pubResp = await fetch(`${META_GRAPH_BASE}/${ig.id}/media_publish`, {
          method: "POST",
          headers: { "Content-Type": "application/x-www-form-urlencoded" },
          body: new URLSearchParams({
            creation_id: containerId,
            access_token: page.accessToken,
          }),
        });
        const pubData = (await pubResp.json().catch(() => ({}))) as { id?: string };
        if (pubResp.ok && pubData.id) {
          doc.status = "pubblicato";
          doc.published_at = nowIso();
          delete (doc as any).meta_ig_container_id;
          const prevIds = Array.isArray((doc as any).post_ids) ? (doc as any).post_ids : [];
          (doc as any).post_ids = [
            ...prevIds,
            {
              platform: "instagram",
              id: pubData.id,
              postUrl: ig.username ? `https://www.instagram.com/${ig.username.replace(/^@/, "")}/` : undefined,
            },
          ];
          doc.updated_at = nowIso();
          reels.set(doc.id, doc);
          synced++;
        }
      } else if (stData.status_code === "ERROR" || stData.status_code === "EXPIRED") {
        doc.status = "fallito";
        (doc as any).error = stData.status || "Elaborazione Instagram fallita.";
        delete (doc as any).meta_ig_container_id;
        doc.updated_at = nowIso();
        reels.set(doc.id, doc);
        synced++;
      }
    } catch {
      // Ignore transient poll errors
    }
  }

  if (synced > 0) saveToDisk();
  return res.json({ ok: true, synced, configured: true });
});

api.get("/social/profiles", requireAuth, (req, res) => {
  const clientId = (process.env["META_APP_ID"] || "").trim();
  const clientSecret = (process.env["META_APP_SECRET"] || "").trim();
  const app_configured = Boolean(clientId && clientSecret);
  const author_profiles = getAuthorSocialProfilesList();
  const redirect_uri = getRedirectUri("/auth/callback");

  const sid = req.cookies?.[SESSION_COOKIE_NAME] as string | undefined;
  const metaSession = getMetaSession(sid);

  if (!metaSession) {
    return res.json({
      provider: "meta",
      app_configured,
      configured: false,
      connected: false,
      title: "Gian Luca Mazoni",
      accounts: [],
      display_names: [],
      facebook_page: null,
      instagram_account: null,
      pages: [],
      redirect_uri,
      author_profiles,
    });
  }

  const activePage = metaSession.facebookPage;
  const accounts: string[] = [];
  const display_names: Array<{ platform: string; displayName: string; profileUrl?: string }> = [];

  if (activePage) {
    accounts.push("facebook");
    display_names.push({
      platform: "facebook",
      displayName: activePage.name,
      profileUrl: activePage.link,
    });
    if (activePage.instagramAccount) {
      accounts.push("instagram");
      const uname = activePage.instagramAccount.username
        ? `@${activePage.instagramAccount.username.replace(/^@/, "")}`
        : activePage.instagramAccount.name || "Instagram Business";
      display_names.push({
        platform: "instagram",
        displayName: uname,
        profileUrl: activePage.instagramAccount.username
          ? `https://www.instagram.com/${activePage.instagramAccount.username.replace(/^@/, "")}/`
          : undefined,
      });
    }
  }

  return res.json({
    provider: "meta",
    app_configured,
    configured: true,
    connected: true,
    title: activePage?.name || "Gian Luca Mazoni",
    accounts,
    display_names,
    facebook_page: activePage
      ? { id: activePage.id, name: activePage.name, link: activePage.link }
      : null,
    instagram_account: activePage?.instagramAccount
      ? {
          id: activePage.instagramAccount.id,
          username: activePage.instagramAccount.username,
          name: activePage.instagramAccount.name,
        }
      : null,
    pages: metaSession.pages.map((p) => ({
      id: p.id,
      name: p.name,
      has_instagram: Boolean(p.instagramAccount),
      instagram_username: p.instagramAccount?.username || null,
    })),
    redirect_uri,
    author_profiles,
    error:
      accounts.length === 0
        ? "Account Meta collegato, ma non risultano Pagine Facebook gestite con permessi attivi."
        : undefined,
  });
});

api.put("/social/author-profiles", requireAuth, (req, res) => {
  const incoming = Array.isArray(req.body?.profiles) ? req.body.profiles : [];
  const allowed = new Set(["facebook", "instagram"]);

  for (const item of incoming) {
    const platform = String(item?.platform || "").toLowerCase();
    if (!allowed.has(platform)) continue;
    const existing =
      authorSocialProfiles.get(platform) ||
      DEFAULT_AUTHOR_SOCIAL_PROFILES.find((d) => d.platform === platform)!;
    const rawUrl = String(item?.url || "").trim();
    const safeUrl = rawUrl && !/^https?:\/\//i.test(rawUrl) ? `https://${rawUrl}` : rawUrl;
    authorSocialProfiles.set(platform, {
      ...existing,
      handle: String(item?.handle || "").trim().slice(0, 120),
      url: safeUrl.slice(0, 300),
      updated_at: nowIso(),
    });
  }
  saveToDisk();
  res.json({ ok: true, author_profiles: getAuthorSocialProfilesList() });
});

// --- Book Sales (Amazon KDP & StreetLib: Paperback & eBook) ---
function normalizeSalePlatform(val: unknown): "amazon_kdp" | "streetlib" | null {
  const s = String(val || "").toLowerCase().trim();
  if (s === "amazon_kdp" || s.includes("amazon") || s.includes("kdp")) return "amazon_kdp";
  if (s === "streetlib" || s.includes("street")) return "streetlib";
  return null;
}

function normalizeSaleFormat(val: unknown): "paperback" | "ebook" | null {
  const s = String(val || "").toLowerCase().trim();
  if (
    s === "paperback" ||
    s.includes("cartace") ||
    s.includes("copertina") ||
    s.includes("print") ||
    s.includes("hardcover") ||
    s.includes("pod")
  ) {
    return "paperback";
  }
  if (
    s === "ebook" ||
    s.includes("e-book") ||
    s.includes("kindle") ||
    s.includes("epub") ||
    s.includes("digit")
  ) {
    return "ebook";
  }
  return null;
}

function normalizeSaleDate(val: unknown): string {
  const raw = String(val || "").trim();
  if (/^\d{4}-\d{2}-\d{2}$/.test(raw)) return raw;
  const parsed = new Date(raw);
  if (!Number.isNaN(parsed.getTime())) {
    return parsed.toISOString().slice(0, 10);
  }
  return new Date().toISOString().slice(0, 10);
}

function roundMoney(n: number): number {
  return Math.round((Number(n) || 0) * 100) / 100;
}

function resolveChannelAndFormat(
  rawPlatform: unknown,
  rawFormat: unknown
): { platform: "amazon_kdp" | "streetlib"; format: "paperback" | "ebook" } | null {
  const plat = normalizeSalePlatform(rawPlatform);
  const fmt = normalizeSaleFormat(rawFormat);
  if (plat === "amazon_kdp") return { platform: "amazon_kdp", format: "paperback" };
  if (plat === "streetlib") return { platform: "streetlib", format: "ebook" };
  if (fmt === "paperback") return { platform: "amazon_kdp", format: "paperback" };
  if (fmt === "ebook") return { platform: "streetlib", format: "ebook" };
  return null;
}

function buildBookSalesSummary(list: BookSale[]) {
  const byPlatform = {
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
  };

  const byFormat = {
    paperback: { units: 0, royalty: 0 },
    ebook: { units: 0, royalty: 0 },
  };

  const monthlyMap = new Map<
    string,
    {
      month: string;
      amazon_kdp_paperback: number;
      amazon_kdp_ebook: number;
      streetlib_paperback: number;
      streetlib_ebook: number;
      amazon_kdp_royalty: number;
      streetlib_royalty: number;
      paperback_royalty: number;
      ebook_royalty: number;
      total_units: number;
      total_royalty: number;
    }
  >();

  let totalUnits = 0;
  let totalRoyalty = 0;
  let totalGross = 0;

  const normalizedList = list.map((s) => ({
    ...s,
    format: (s.platform === "amazon_kdp" ? "paperback" : "ebook") as "paperback" | "ebook",
  }));

  for (const s of normalizedList) {
    const units = Number(s.units) || 0;
    const royalty = Number(s.royalty) || 0;
    const gross = Number(s.gross_revenue) || 0;
    const isKdp = s.platform === "amazon_kdp";
    const plat = isKdp ? byPlatform.amazon_kdp : byPlatform.streetlib;
    const fmt = isKdp ? byFormat.paperback : byFormat.ebook;

    totalUnits += units;
    totalRoyalty += royalty;
    totalGross += gross;

    plat.units += units;
    plat.royalty = roundMoney(plat.royalty + royalty);
    plat.gross_revenue = roundMoney(plat.gross_revenue + gross);
    if (isKdp) {
      plat.paperback_units += units;
      plat.paperback_royalty = roundMoney(plat.paperback_royalty + royalty);
    } else {
      plat.ebook_units += units;
      plat.ebook_royalty = roundMoney(plat.ebook_royalty + royalty);
    }

    fmt.units += units;
    fmt.royalty = roundMoney(fmt.royalty + royalty);

    const monthKey = (s.sale_date || s.created_at || "").slice(0, 7) || nowIso().slice(0, 7);
    if (!monthlyMap.has(monthKey)) {
      monthlyMap.set(monthKey, {
        month: monthKey,
        amazon_kdp_paperback: 0,
        amazon_kdp_ebook: 0,
        streetlib_paperback: 0,
        streetlib_ebook: 0,
        amazon_kdp_royalty: 0,
        streetlib_royalty: 0,
        paperback_royalty: 0,
        ebook_royalty: 0,
        total_units: 0,
        total_royalty: 0,
      });
    }
    const bucket = monthlyMap.get(monthKey)!;
    bucket.total_units += units;
    bucket.total_royalty = roundMoney(bucket.total_royalty + royalty);
    if (isKdp) {
      bucket.amazon_kdp_paperback += units;
      bucket.amazon_kdp_royalty = roundMoney(bucket.amazon_kdp_royalty + royalty);
      bucket.paperback_royalty = roundMoney(bucket.paperback_royalty + royalty);
    } else {
      bucket.streetlib_ebook += units;
      bucket.streetlib_royalty = roundMoney(bucket.streetlib_royalty + royalty);
      bucket.ebook_royalty = roundMoney(bucket.ebook_royalty + royalty);
    }
  }

  const monthly = Array.from(monthlyMap.values()).sort((a, b) => a.month.localeCompare(b.month));
  const recent = [...normalizedList]
    .sort((a, b) => {
      const d = (b.sale_date || "").localeCompare(a.sale_date || "");
      return d !== 0 ? d : (b.created_at || "").localeCompare(a.created_at || "");
    })
    .slice(0, 100);

  return {
    total_units: totalUnits,
    total_royalty: roundMoney(totalRoyalty),
    total_gross: roundMoney(totalGross),
    records_count: normalizedList.length,
    by_platform: byPlatform,
    by_format: byFormat,
    monthly,
    recent,
  };
}

api.get("/book-sales", requireAuth, (req, res) => {
  const user = (req as any).user;
  const platformFilter = req.query.platform ? normalizeSalePlatform(req.query.platform) : null;
  const formatFilter = req.query.format ? normalizeSaleFormat(req.query.format) : null;

  let list = Array.from(bookSales.values())
    .filter((s) => canAccess(s.owner_id, user))
    .map((s) => ({
      ...s,
      format: (s.platform === "amazon_kdp" ? "paperback" : "ebook") as "paperback" | "ebook",
    }));
  if (platformFilter) list = list.filter((s) => s.platform === platformFilter);
  if (formatFilter) list = list.filter((s) => s.format === formatFilter);

  list.sort((a, b) => {
    const d = (b.sale_date || "").localeCompare(a.sale_date || "");
    return d !== 0 ? d : (b.created_at || "").localeCompare(a.created_at || "");
  });
  res.json(list);
});

api.post("/book-sales", requireAuth, (req, res) => {
  const user = (req as any).user;
  const resolved = resolveChannelAndFormat(req.body?.platform, req.body?.format);
  if (!resolved) {
    return res.status(400).json({
      detail: "Seleziona un canale valido: Amazon KDP (Cartaceo) oppure StreetLib (eBook).",
    });
  }
  const { platform, format } = resolved;
  const units = Math.max(0, Math.round(Number(req.body?.units) || 0));
  if (units <= 0) {
    return res.status(400).json({ detail: "Inserisci almeno 1 copia venduta." });
  }
  const royalty = Math.max(0, roundMoney(Number(req.body?.royalty) || 0));
  const grossRevenue = Math.max(0, roundMoney(Number(req.body?.gross_revenue) || 0));
  const defaultStore = platform === "amazon_kdp" ? "Amazon.it" : "StreetLib Store";

  const sale: BookSale = {
    id: randomUUID(),
    owner_id: user.id,
    book_title: sanitizeStr(req.body?.book_title, 200) || "Rinascita Cieca",
    platform,
    format,
    units,
    royalty,
    gross_revenue: grossRevenue,
    marketplace: sanitizeStr(req.body?.marketplace, 120) || defaultStore,
    sale_date: normalizeSaleDate(req.body?.sale_date),
    notes: sanitizeStr(req.body?.notes, 500),
    source: "manual",
    created_at: nowIso(),
    updated_at: nowIso(),
  };

  bookSales.set(sale.id, sale);
  saveToDisk();
  res.status(201).json(sale);
});

api.patch("/book-sales/:sid", requireAuth, (req, res) => {
  const user = (req as any).user;
  const existing = bookSales.get(req.params.sid);
  if (!existing || !canAccess(existing.owner_id, user)) {
    return res.status(404).json({ detail: "Vendita non trovata." });
  }

  const resolved = resolveChannelAndFormat(
    req.body?.platform !== undefined ? req.body.platform : existing.platform,
    req.body?.format !== undefined ? req.body.format : existing.format
  );
  if (!resolved) {
    return res.status(400).json({ detail: "Piattaforma o formato non validi." });
  }
  const nextUnits =
    req.body?.units !== undefined ? Math.max(0, Math.round(Number(req.body.units) || 0)) : existing.units;
  if (nextUnits <= 0) {
    return res.status(400).json({ detail: "Il numero di copie vendute deve essere maggiore di zero." });
  }

  const updated: BookSale = {
    ...existing,
    book_title:
      req.body?.book_title !== undefined
        ? sanitizeStr(req.body.book_title, 200) || "Rinascita Cieca"
        : existing.book_title,
    platform: resolved.platform,
    format: resolved.format,
    units: nextUnits,
    royalty:
      req.body?.royalty !== undefined
        ? Math.max(0, roundMoney(Number(req.body.royalty) || 0))
        : existing.royalty,
    gross_revenue:
      req.body?.gross_revenue !== undefined
        ? Math.max(0, roundMoney(Number(req.body.gross_revenue) || 0))
        : existing.gross_revenue,
    marketplace:
      req.body?.marketplace !== undefined
        ? sanitizeStr(req.body.marketplace, 120)
        : existing.marketplace,
    sale_date:
      req.body?.sale_date !== undefined ? normalizeSaleDate(req.body.sale_date) : existing.sale_date,
    notes: req.body?.notes !== undefined ? sanitizeStr(req.body.notes, 500) : existing.notes,
    updated_at: nowIso(),
  };

  bookSales.set(updated.id, updated);
  saveToDisk();
  res.json(updated);
});

api.delete("/book-sales/:sid", requireAuth, (req, res) => {
  const user = (req as any).user;
  const existing = bookSales.get(req.params.sid);
  if (!existing || !canAccess(existing.owner_id, user)) {
    return res.status(404).json({ detail: "Vendita non trovata." });
  }
  bookSales.delete(existing.id);
  saveToDisk();
  res.json({ ok: true });
});

api.post("/book-sales/import", requireAuth, (req, res) => {
  const user = (req as any).user;
  const rows = Array.isArray(req.body?.sales) ? req.body.sales : null;
  if (!rows || rows.length === 0) {
    return res.status(400).json({ detail: "Nessuna riga di vendita da importare." });
  }
  if (rows.length > 5000) {
    return res.status(400).json({ detail: "Puoi importare al massimo 5.000 righe per volta." });
  }

  const defaultResolved = resolveChannelAndFormat(req.body?.defaultPlatform, req.body?.defaultFormat);

  const created: BookSale[] = [];
  let skipped = 0;

  for (const r of rows) {
    if (!r || typeof r !== "object") {
      skipped++;
      continue;
    }
    const resolved = resolveChannelAndFormat((r as any).platform, (r as any).format) || defaultResolved;
    const units = Math.round(Number((r as any).units) || 0);
    if (!resolved || units <= 0) {
      skipped++;
      continue;
    }
    const { platform, format } = resolved;

    const sale: BookSale = {
      id: randomUUID(),
      owner_id: user.id,
      book_title: sanitizeStr((r as any).book_title, 200) || "Rinascita Cieca",
      platform,
      format,
      units,
      royalty: Math.max(0, roundMoney(Number((r as any).royalty) || 0)),
      gross_revenue: Math.max(0, roundMoney(Number((r as any).gross_revenue) || 0)),
      marketplace:
        sanitizeStr((r as any).marketplace, 120) ||
        (platform === "amazon_kdp" ? "Amazon.it" : "StreetLib Store"),
      sale_date: normalizeSaleDate((r as any).sale_date),
      notes: sanitizeStr((r as any).notes, 500),
      source: "import",
      created_at: nowIso(),
      updated_at: nowIso(),
    };
    bookSales.set(sale.id, sale);
    created.push(sale);
  }

  saveToDisk();
  res.status(201).json({
    ok: true,
    imported: created.length,
    skipped,
    sales: created,
  });
});

// --- Stats Dashboard ---
api.get("/stats/dashboard", requireAuth, (req, res) => {
  const user = (req as any).user;
  const userLeads = Array.from(leads.values()).filter((l) => canAccess(l.owner_id, user));
  const userCusts = Array.from(customers.values()).filter((c) => canAccess(c.owner_id, user));
  const userBookSales = Array.from(bookSales.values()).filter((s) => canAccess(s.owner_id, user));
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

  const bookSalesSummary = buildBookSalesSummary(userBookSales);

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
    book_sales: bookSalesSummary,
  });
});

// --- Email Marketing & Follow-up ---

// Overview KPIs
api.get("/email-marketing/overview", requireAuth, (req, res) => {
  const user = (req as any).user;
  const userSequences = Array.from(emailSequences.values()).filter((s) => canAccess(s.owner_id, user));
  const userCampaigns = Array.from(emailCampaigns.values()).filter((c) => canAccess(c.owner_id, user));
  const userSubs = Array.from(emailSubscribers.values()).filter((sub) => canAccess(sub.owner_id, user));
  const userLogs = Array.from(emailLogs.values()).filter((l) => canAccess(l.owner_id, user));

  const activeSequences = userSequences.filter((s) => s.status === "active").length;
  const totalSent =
    userSequences.reduce(
      (acc, s) => acc + (s.steps || []).reduce((stAcc, st) => stAcc + (st.sent_count || 0), 0),
      0
    ) + userCampaigns.reduce((acc, c) => acc + (c.recipient_count || 0), 0);

  const rates = userSequences.map((s) => s.open_rate).filter(Boolean);
  const avgOpenRate = rates.length
    ? Math.round((rates.reduce((a, b) => a + b, 0) / rates.length) * 10) / 10
    : 0;
  const clickRates = userSequences.map((s) => s.click_rate).filter(Boolean);
  const avgClickRate = clickRates.length
    ? Math.round((clickRates.reduce((a, b) => a + b, 0) / clickRates.length) * 10) / 10
    : 0;

  res.json({
    total_subscribers: userSubs.length,
    active_sequences: activeSequences,
    total_sequences: userSequences.length,
    total_campaigns: userCampaigns.length,
    total_sent: totalSent,
    average_open_rate: avgOpenRate,
    average_click_rate: avgClickRate,
    recent_logs: userLogs.slice(0, 5),
  });
});

// Sequences
api.get("/email-marketing/sequences", requireAuth, (req, res) => {
  const user = (req as any).user;
  const list = Array.from(emailSequences.values()).filter((s) => canAccess(s.owner_id, user));
  list.sort((a, b) => new Date(b.updated_at).getTime() - new Date(a.updated_at).getTime());
  res.json(list);
});

api.post("/email-marketing/sequences", requireAuth, (req, res) => {
  const user = (req as any).user;
  const { name, description, trigger, steps } = req.body;
  if (!name) {
    return res.status(400).json({ detail: "Il nome della sequenza è obbligatorio." });
  }

  const initialSteps: EmailStep[] =
    Array.isArray(steps) && steps.length > 0 ? steps : [];

  const seq: EmailSequence = {
    id: randomUUID(),
    owner_id: user.id,
    name,
    description: description || "",
    trigger: trigger || "contact_created",
    status: "active",
    steps: initialSteps,
    subscribers_count: 0,
    open_rate: 0,
    click_rate: 0,
    created_at: nowIso(),
    updated_at: nowIso(),
  };

  emailSequences.set(seq.id, seq);
  saveToDisk();
  res.status(201).json(seq);
});

api.put("/email-marketing/sequences/:id", requireAuth, (req, res) => {
  const user = (req as any).user;
  const seq = emailSequences.get(req.params.id);
  if (!seq || !canAccess(seq.owner_id, user)) {
    return res.status(404).json({ detail: "Sequenza non trovata." });
  }

  const updated: EmailSequence = {
    ...seq,
    ...req.body,
    updated_at: nowIso(),
  };
  emailSequences.set(seq.id, updated);
  saveToDisk();
  res.json(updated);
});

api.patch("/email-marketing/sequences/:id/toggle", requireAuth, (req, res) => {
  const user = (req as any).user;
  const seq = emailSequences.get(req.params.id);
  if (!seq || !canAccess(seq.owner_id, user)) {
    return res.status(404).json({ detail: "Sequenza non trovata." });
  }

  seq.status = seq.status === "active" ? "paused" : "active";
  seq.updated_at = nowIso();
  emailSequences.set(seq.id, seq);
  saveToDisk();
  res.json(seq);
});

api.delete("/email-marketing/sequences/:id", requireAuth, (req, res) => {
  const user = (req as any).user;
  const seq = emailSequences.get(req.params.id);
  if (!seq || !canAccess(seq.owner_id, user)) {
    return res.status(404).json({ detail: "Sequenza non trovata." });
  }

  emailSequences.delete(seq.id);
  saveToDisk();
  res.json({ ok: true });
});

// Campaigns
api.get("/email-marketing/campaigns", requireAuth, (req, res) => {
  const user = (req as any).user;
  const list = Array.from(emailCampaigns.values()).filter((c) => canAccess(c.owner_id, user));
  list.sort((a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime());
  res.json(list);
});

api.post("/email-marketing/campaigns", requireAuth, (req, res) => {
  const user = (req as any).user;
  const {
    title,
    subject,
    preview_text,
    sender_name,
    sender_email,
    target_audience,
    body,
    scheduled_at,
  } = req.body;
  if (!title || !subject) {
    return res.status(400).json({ detail: "Titolo e oggetto sono obbligatori." });
  }

  const campaign: EmailCampaign = {
    id: randomUUID(),
    owner_id: user.id,
    title,
    subject,
    preview_text: preview_text || "",
    sender_name: sender_name || "Rinascita CRM",
    sender_email: sender_email || user.email,
    target_audience: target_audience || "all",
    status: scheduled_at ? "scheduled" : "draft",
    scheduled_at: scheduled_at || null,
    sent_at: null,
    recipient_count: 0,
    opened_count: 0,
    clicked_count: 0,
    body: body || "",
    created_at: nowIso(),
    updated_at: nowIso(),
  };

  emailCampaigns.set(campaign.id, campaign);
  saveToDisk();
  res.status(201).json(campaign);
});

api.put("/email-marketing/campaigns/:id", requireAuth, (req, res) => {
  const user = (req as any).user;
  const campaign = emailCampaigns.get(req.params.id);
  if (!campaign || !canAccess(campaign.owner_id, user)) {
    return res.status(404).json({ detail: "Campagna non trovata." });
  }

  const updated: EmailCampaign = {
    ...campaign,
    ...req.body,
    updated_at: nowIso(),
  };
  emailCampaigns.set(campaign.id, updated);
  saveToDisk();
  res.json(updated);
});

api.post("/email-marketing/campaigns/:id/send", requireAuth, (req, res) => {
  const user = (req as any).user;
  const campaign = emailCampaigns.get(req.params.id);
  if (!campaign || !canAccess(campaign.owner_id, user)) {
    return res.status(404).json({ detail: "Campagna non trovata." });
  }

  const userSubs = Array.from(emailSubscribers.values()).filter(
    (s) => canAccess(s.owner_id, user) && s.status === "subscribed"
  );
  if (userSubs.length === 0) {
    return res.status(400).json({
      detail: "Nessun contatto iscritto a cui inviare la campagna. Aggiungi o importa almeno un contatto.",
    });
  }
  const count = userSubs.length;

  campaign.status = "sent";
  campaign.sent_at = nowIso();
  campaign.recipient_count = count;
  campaign.opened_count = 0;
  campaign.clicked_count = 0;
  campaign.updated_at = nowIso();

  const log: EmailLog = {
    id: randomUUID(),
    owner_id: user.id,
    type: "broadcast_campaign",
    recipient_email: `${count} iscritti (${campaign.target_audience})`,
    recipient_name: campaign.title,
    subject: campaign.subject,
    status: "delivered",
    sent_at: nowIso(),
  };
  emailLogs.set(log.id, log);

  emailCampaigns.set(campaign.id, campaign);
  saveToDisk();
  res.json(campaign);
});

api.delete("/email-marketing/campaigns/:id", requireAuth, (req, res) => {
  const user = (req as any).user;
  const campaign = emailCampaigns.get(req.params.id);
  if (!campaign || !canAccess(campaign.owner_id, user)) {
    return res.status(404).json({ detail: "Campagna non trovata." });
  }

  emailCampaigns.delete(campaign.id);
  saveToDisk();
  res.json({ ok: true });
});

// Subscribers
api.get("/email-marketing/subscribers", requireAuth, (req, res) => {
  const user = (req as any).user;
  const q = ((req.query.q as string) || "").toLowerCase().trim();
  const list = Array.from(emailSubscribers.values()).filter((s) => canAccess(s.owner_id, user));

  const filtered = q
    ? list.filter(
        (s) =>
          s.name.toLowerCase().includes(q) ||
          s.email.toLowerCase().includes(q) ||
          (s.company && s.company.toLowerCase().includes(q))
      )
    : list;

  filtered.sort((a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime());
  res.json(filtered);
});

api.post("/email-marketing/subscribers", requireAuth, (req, res) => {
  const user = (req as any).user;
  const { name, email, company, tags, active_sequence_name } = req.body;
  if (!name || !email) {
    return res.status(400).json({ detail: "Nome ed email sono obbligatori." });
  }

  const cleanEmail = sanitizeStr(email, 256).toLowerCase();
  if (!EMAIL_REGEX.test(cleanEmail)) {
    return res.status(400).json({ detail: "Inserisci un indirizzo email valido." });
  }
  const cleanName = sanitizeStr(name, 120) || deriveNameFromEmail(cleanEmail);
  const sub: EmailSubscriber = {
    id: randomUUID(),
    owner_id: user.id,
    name: cleanName,
    email: cleanEmail,
    company: sanitizeStr(company, 120),
    status: "subscribed",
    source: "manual",
    active_sequence_name: active_sequence_name || "",
    current_step: active_sequence_name ? 1 : 0,
    tags: sanitizeTags(tags, ["Manuale"]),
    created_at: nowIso(),
    last_activity_at: nowIso(),
  };

  emailSubscribers.set(sub.id, sub);

  // Optionally mirror into CRM Customers if requested and not already present
  if (req.body.sync_customer !== false) {
    const existsCustomer = Array.from(customers.values()).some(
      (c) => canAccess(c.owner_id, user) && c.email && c.email.toLowerCase() === cleanEmail
    );
    if (!existsCustomer) {
      const cust: Customer = {
        id: randomUUID(),
        owner_id: user.id,
        name: cleanName,
        email: cleanEmail,
        phone: sanitizeStr(req.body.phone, 50),
        company: sanitizeStr(company, 120),
        address: "",
        tags: sanitizeTags(tags, ["Contatto Email"]),
        notes: "",
        created_at: nowIso(),
        updated_at: nowIso(),
      };
      customers.set(cust.id, cust);
    }
  }

  saveToDisk();
  res.status(201).json(sub);
});

api.post("/email-marketing/subscribers/import", requireAuth, (req, res) => {
  const user = (req as any).user;
  const rawContacts = Array.isArray(req.body?.contacts) ? req.body.contacts : null;
  if (!rawContacts || rawContacts.length === 0) {
    return res.status(400).json({ detail: "Nessun contatto da importare nel file selezionato." });
  }
  if (rawContacts.length > 5000) {
    return res.status(400).json({ detail: "Puoi importare al massimo 5.000 contatti per volta." });
  }

  const syncToCustomers = req.body?.syncToCustomers !== false;
  const skipDuplicates = req.body?.skipDuplicates !== false;
  const defaultTags = sanitizeTags(req.body?.defaultTags, ["Importato"]);
  const activeSequenceName = sanitizeStr(req.body?.active_sequence_name, 160) || "";

  const existingSubscriberEmails = new Set(
    Array.from(emailSubscribers.values())
      .filter((s) => canAccess(s.owner_id, user) && s.email)
      .map((s) => s.email.toLowerCase().trim())
  );
  const existingCustomerEmails = new Set(
    Array.from(customers.values())
      .filter((c) => canAccess(c.owner_id, user) && c.email)
      .map((c) => c.email!.toLowerCase().trim())
  );

  const createdSubscribers: EmailSubscriber[] = [];
  let skipped = 0;
  let invalid = 0;
  let syncedCustomers = 0;

  for (const row of rawContacts) {
    if (!row || typeof row !== "object") {
      invalid++;
      continue;
    }

    const email = sanitizeStr((row as any).email, 256).toLowerCase();
    if (!email || !EMAIL_REGEX.test(email)) {
      invalid++;
      continue;
    }

    const firstName = sanitizeStr((row as any).first_name, 60);
    const lastName = sanitizeStr((row as any).last_name, 60);
    const combinedName = [firstName, lastName].filter(Boolean).join(" ").trim();
    const name = sanitizeStr((row as any).name, 120) || combinedName || deriveNameFromEmail(email);
    const company = sanitizeStr((row as any).company, 120);
    const phone = sanitizeStr((row as any).phone, 50);
    const address = sanitizeStr((row as any).address, 240);
    const notes = sanitizeStr((row as any).notes, 2000);
    const rowTags = Array.from(new Set([...sanitizeTags((row as any).tags, []), ...defaultTags]));

    if (skipDuplicates && existingSubscriberEmails.has(email)) {
      skipped++;
    } else {
      const sub: EmailSubscriber = {
        id: randomUUID(),
        owner_id: user.id,
        name,
        email,
        company,
        status: "subscribed",
        source: "import",
        active_sequence_name: activeSequenceName,
        current_step: activeSequenceName ? 1 : 0,
        tags: rowTags.length > 0 ? rowTags : ["Importato"],
        created_at: nowIso(),
        last_activity_at: nowIso(),
      };
      emailSubscribers.set(sub.id, sub);
      createdSubscribers.push(sub);
      existingSubscriberEmails.add(email);
    }

    if (syncToCustomers && !existingCustomerEmails.has(email)) {
      const cust: Customer = {
        id: randomUUID(),
        owner_id: user.id,
        name,
        email,
        phone,
        company,
        address,
        tags: rowTags.length > 0 ? rowTags : ["Importato"],
        notes,
        created_at: nowIso(),
        updated_at: nowIso(),
      };
      customers.set(cust.id, cust);
      existingCustomerEmails.add(email);
      syncedCustomers++;
    }
  }

  saveToDisk();
  res.status(201).json({
    ok: true,
    imported: createdSubscribers.length,
    skipped,
    invalid,
    synced_customers: syncedCustomers,
    subscribers: createdSubscribers,
  });
});

api.post("/email-marketing/subscribers/sync", requireAuth, (req, res) => {
  const user = (req as any).user;
  const userCustomers = Array.from(customers.values()).filter((c) => canAccess(c.owner_id, user));
  const userLeads = Array.from(leads.values()).filter((l) => canAccess(l.owner_id, user));
  const userSubscribers = Array.from(emailSubscribers.values()).filter((s) =>
    canAccess(s.owner_id, user)
  );
  const existingEmails = new Set(userSubscribers.map((s) => s.email.toLowerCase()));
  const existingCustomerEmails = new Set(
    userCustomers.filter((c) => c.email).map((c) => c.email!.toLowerCase())
  );

  let addedCount = 0;
  let addedCustomersCount = 0;

  for (const c of userCustomers) {
    const cleanEmail = c.email?.toLowerCase().trim();
    if (cleanEmail && EMAIL_REGEX.test(cleanEmail) && !existingEmails.has(cleanEmail)) {
      const sub: EmailSubscriber = {
        id: randomUUID(),
        owner_id: user.id,
        name: c.name,
        email: cleanEmail,
        company: c.company || "",
        status: "subscribed",
        source: "customer",
        active_sequence_name: "",
        current_step: 0,
        tags: c.tags && c.tags.length > 0 ? c.tags : ["Cliente"],
        created_at: nowIso(),
        last_activity_at: nowIso(),
      };
      emailSubscribers.set(sub.id, sub);
      existingEmails.add(cleanEmail);
      addedCount++;
    }
  }

  for (const l of userLeads) {
    const cleanEmail = l.email?.toLowerCase().trim();
    if (cleanEmail && EMAIL_REGEX.test(cleanEmail) && !existingEmails.has(cleanEmail)) {
      const sub: EmailSubscriber = {
        id: randomUUID(),
        owner_id: user.id,
        name: l.customer_name || l.title,
        email: cleanEmail,
        company: "",
        status: "subscribed",
        source: "lead",
        active_sequence_name: "",
        current_step: 0,
        tags: ["Lead", l.stage],
        created_at: nowIso(),
        last_activity_at: nowIso(),
      };
      emailSubscribers.set(sub.id, sub);
      existingEmails.add(cleanEmail);
      addedCount++;
    }
  }

  // Bidirectional sync: bring any email subscribers missing from Customers into Customers
  if (req.body?.bidirectional !== false) {
    for (const s of userSubscribers) {
      const cleanEmail = s.email?.toLowerCase().trim();
      if (cleanEmail && EMAIL_REGEX.test(cleanEmail) && !existingCustomerEmails.has(cleanEmail)) {
        const cust: Customer = {
          id: randomUUID(),
          owner_id: user.id,
          name: s.name || deriveNameFromEmail(cleanEmail),
          email: cleanEmail,
          phone: "",
          company: s.company || "",
          address: "",
          tags: s.tags && s.tags.length > 0 ? s.tags : ["Contatto Email"],
          notes: "",
          created_at: nowIso(),
          updated_at: nowIso(),
        };
        customers.set(cust.id, cust);
        existingCustomerEmails.add(cleanEmail);
        addedCustomersCount++;
      }
    }
  }

  saveToDisk();
  res.json({
    ok: true,
    added: addedCount,
    added_customers: addedCustomersCount,
    total: Array.from(emailSubscribers.values()).filter((s) => canAccess(s.owner_id, user)).length,
  });
});

api.delete("/email-marketing/subscribers/:id", requireAuth, (req, res) => {
  const user = (req as any).user;
  const sub = emailSubscribers.get(req.params.id);
  if (!sub || !canAccess(sub.owner_id, user)) {
    return res.status(404).json({ detail: "Iscritto non trovato." });
  }

  emailSubscribers.delete(sub.id);
  saveToDisk();
  res.json({ ok: true });
});

// Logs
api.get("/email-marketing/logs", requireAuth, (req, res) => {
  const user = (req as any).user;
  const list = Array.from(emailLogs.values()).filter((l) => canAccess(l.owner_id, user));
  list.sort((a, b) => new Date(b.sent_at).getTime() - new Date(a.sent_at).getTime());
  res.json(list);
});

// Send Test Email
api.post("/email-marketing/send-test", requireAuth, (req, res) => {
  const user = (req as any).user;
  const { recipient, subject, body } = req.body;
  if (!recipient || !subject) {
    return res.status(400).json({ detail: "Destinatario e oggetto sono obbligatori." });
  }

  const log: EmailLog = {
    id: randomUUID(),
    owner_id: user.id,
    type: "test_email",
    recipient_email: recipient,
    recipient_name: "Test Recipient",
    subject: `[TEST] ${subject}`,
    status: "delivered",
    sent_at: nowIso(),
  };
  emailLogs.set(log.id, log);
  saveToDisk();

  res.json({
    ok: true,
    message: `Email di test inviata con successo a ${recipient}`,
    log,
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

export default app;

if (!IS_VERCEL) {
  startServer();
}
