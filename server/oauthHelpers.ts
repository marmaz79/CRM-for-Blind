import crypto from "node:crypto";

const STATE_TTL_MS = 10 * 60 * 1000; // 10 minutes
const MAX_PENDING_STATES = 1000;
const SESSION_TTL_MS = 60 * 24 * 60 * 60 * 1000; // 60 days (long-lived Meta token)
const MAX_SESSIONS = 5000;

interface PendingStateEntry {
  nonceHash: string;
  ownerId: string;
  expiresAt: number;
}

export interface MetaPageInfo {
  id: string;
  name: string;
  accessToken: string;
  link?: string;
  instagramAccount?: {
    id: string;
    username: string;
    name?: string;
  } | null;
}

export interface MetaSessionEntry {
  ownerId: string;
  userAccessToken: string;
  facebookPage: MetaPageInfo | null;
  pages: MetaPageInfo[];
  connectedAt: string;
  expiresAt: number;
}

const globalStore = globalThis as typeof globalThis & {
  __metaOAuthPendingStates?: Map<string, PendingStateEntry>;
  __metaOAuthSessions?: Map<string, MetaSessionEntry>;
};

const pendingStates = (globalStore.__metaOAuthPendingStates ??= new Map());
const sessions = (globalStore.__metaOAuthSessions ??= new Map());

export const STATE_COOKIE_NAME = "oauth_state_nonce";
export const SESSION_COOKIE_NAME = "oauth_session";

export function getAppUrl(): string {
  const raw =
    process.env["APP_URL"] ||
    (process.env["VERCEL_PROJECT_PRODUCTION_URL"]
      ? `https://${process.env["VERCEL_PROJECT_PRODUCTION_URL"]}`
      : process.env["VERCEL_URL"]
        ? `https://${process.env["VERCEL_URL"]}`
        : "http://localhost:3000");
  return raw.replace(/\/+$/, "");
}

export function getExpectedOrigin(): string {
  return new URL(getAppUrl()).origin;
}

export function isAllowedRequestOrigin(originHeader: string | undefined): boolean {
  if (!originHeader) return false;
  try {
    const allowed = new Set<string>([getExpectedOrigin()]);
    if (process.env["VERCEL_PROJECT_PRODUCTION_URL"]) {
      allowed.add(`https://${process.env["VERCEL_PROJECT_PRODUCTION_URL"]}`);
    }
    if (process.env["VERCEL_URL"]) {
      allowed.add(`https://${process.env["VERCEL_URL"]}`);
    }
    return allowed.has(originHeader);
  } catch {
    return false;
  }
}

export function getRedirectUri(callbackPath = "/auth/callback"): string {
  return `${getAppUrl()}${callbackPath}`;
}

function sha256Hex(value: string): string {
  return crypto.createHash("sha256").update(value, "utf8").digest("hex");
}

export function createOAuthState(ownerId: string): { state: string; nonce: string } {
  const now = Date.now();
  for (const [key, entry] of pendingStates.entries()) {
    if (entry.expiresAt <= now) pendingStates.delete(key);
  }
  while (pendingStates.size >= MAX_PENDING_STATES) {
    const oldestKey = pendingStates.keys().next().value;
    if (!oldestKey) break;
    pendingStates.delete(oldestKey);
  }
  const state = crypto.randomBytes(32).toString("hex");
  const nonce = crypto.randomBytes(32).toString("hex");
  pendingStates.set(state, {
    nonceHash: sha256Hex(nonce),
    ownerId,
    expiresAt: now + STATE_TTL_MS,
  });
  return { state, nonce };
}

export function consumeOAuthState(
  incomingState: string | undefined,
  cookieNonce: string | undefined
): { valid: boolean; ownerId?: string } {
  if (!incomingState || !cookieNonce) return { valid: false };
  const entry = pendingStates.get(incomingState);
  if (!entry) return { valid: false };
  pendingStates.delete(incomingState); // Single-use
  if (entry.expiresAt <= Date.now()) return { valid: false };

  const expectedBuf = Buffer.from(entry.nonceHash, "utf8");
  const actualBuf = Buffer.from(sha256Hex(cookieNonce), "utf8");
  const valid =
    expectedBuf.length === actualBuf.length &&
    crypto.timingSafeEqual(expectedBuf, actualBuf);
  return valid ? { valid: true, ownerId: entry.ownerId } : { valid: false };
}

export function saveMetaSession(sessionId: string, data: Omit<MetaSessionEntry, "expiresAt">): void {
  const now = Date.now();
  for (const [key, entry] of sessions.entries()) {
    if (entry.expiresAt <= now) sessions.delete(key);
  }
  while (sessions.size >= MAX_SESSIONS) {
    const oldestKey = sessions.keys().next().value;
    if (!oldestKey) break;
    sessions.delete(oldestKey);
  }
  sessions.set(sessionId, { ...data, expiresAt: now + SESSION_TTL_MS });
}

export function getMetaSession(sessionId: string | undefined): MetaSessionEntry | null {
  if (!sessionId) return null;
  const entry = sessions.get(sessionId);
  if (!entry) return null;
  if (entry.expiresAt <= Date.now()) {
    sessions.delete(sessionId);
    return null;
  }
  return entry;
}

export function deleteMetaSession(sessionId: string | undefined): void {
  if (sessionId) sessions.delete(sessionId);
}

export function renderOAuthCallbackHtml(success: boolean, errorMessage?: string): string {
  const payload = success
    ? { type: "OAUTH_AUTH_SUCCESS" }
    : { type: "OAUTH_AUTH_ERROR", error: errorMessage || "Autenticazione Meta non riuscita" };
  const safeJson = JSON.stringify(payload).replace(/</g, "\\u003c");
  const statusText = success
    ? "Collegamento con Facebook e Instagram completato. Questa finestra si chiuderà automaticamente."
    : "Collegamento non riuscito. Puoi chiudere questa finestra e riprovare.";

  return `<!doctype html>
<html lang="it">
  <head><meta charset="utf-8" /><title>Meta OAuth Callback</title></head>
  <body style="font-family:sans-serif;background:#020617;color:#f8fafc;padding:24px;">
    <script>
      (function () {
        var msg = ${safeJson};
        if (window.opener) {
          window.opener.postMessage(msg, window.location.origin);
          window.close();
        } else {
          window.location.href = '/reel';
        }
      })();
    </script>
    <p>${statusText}</p>
  </body>
</html>`;
}
