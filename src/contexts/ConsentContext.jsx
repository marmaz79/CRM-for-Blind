import React, {
  createContext,
  useContext,
  useState,
  useEffect,
  useCallback,
} from "react";

export const CONSENT_STORAGE_KEY = "rinascita_gdpr_consent_v1";
export const CONSENT_POLICY_VERSION = "2026-01";

const DEFAULT_CONSENT = {
  necessary: true,
  preferences: false,
  analytics: false,
  externalMedia: false,
  decidedAt: null,
  version: CONSENT_POLICY_VERSION,
};

function readStoredConsent() {
  if (typeof window === "undefined") return null;
  try {
    const raw = window.localStorage.getItem(CONSENT_STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    if (
      !parsed ||
      typeof parsed !== "object" ||
      parsed.version !== CONSENT_POLICY_VERSION ||
      !parsed.decidedAt
    ) {
      return null;
    }
    return {
      necessary: true,
      preferences: Boolean(parsed.preferences),
      analytics: Boolean(parsed.analytics),
      externalMedia: Boolean(parsed.externalMedia),
      decidedAt: parsed.decidedAt,
      version: parsed.version,
    };
  } catch {
    return null;
  }
}

const ConsentContext = createContext({
  consent: DEFAULT_CONSENT,
  hasDecided: false,
  isPreferencesOpen: false,
  openPreferences: () => {},
  closePreferences: () => {},
  acceptAll: () => {},
  rejectNonEssential: () => {},
  savePreferences: () => {},
  resetConsent: () => {},
});

export function ConsentProvider({ children }) {
  const [storedConsent, setStoredConsent] = useState(readStoredConsent);
  const [isPreferencesOpen, setIsPreferencesOpen] = useState(false);

  const persistConsent = useCallback((next) => {
    const record = {
      necessary: true,
      preferences: Boolean(next.preferences),
      analytics: Boolean(next.analytics),
      externalMedia: Boolean(next.externalMedia),
      decidedAt: new Date().toISOString(),
      version: CONSENT_POLICY_VERSION,
    };
    setStoredConsent(record);
    setIsPreferencesOpen(false);
    try {
      window.localStorage.setItem(CONSENT_STORAGE_KEY, JSON.stringify(record));
      if (!record.preferences) {
        window.localStorage.removeItem("nexus_hc");
      }
    } catch {
      // Ignore storage errors in restricted environments
    }
  }, []);

  const acceptAll = useCallback(() => {
    persistConsent({
      necessary: true,
      preferences: true,
      analytics: true,
      externalMedia: true,
    });
  }, [persistConsent]);

  const rejectNonEssential = useCallback(() => {
    persistConsent({
      necessary: true,
      preferences: false,
      analytics: false,
      externalMedia: false,
    });
  }, [persistConsent]);

  const savePreferences = useCallback(
    (prefs) => {
      persistConsent({
        necessary: true,
        preferences: Boolean(prefs.preferences),
        analytics: Boolean(prefs.analytics),
        externalMedia: Boolean(prefs.externalMedia),
      });
    },
    [persistConsent]
  );

  const resetConsent = useCallback(() => {
    setStoredConsent(null);
    try {
      window.localStorage.removeItem(CONSENT_STORAGE_KEY);
    } catch {
      // Ignore storage errors
    }
  }, []);

  const openPreferences = useCallback(() => {
    setIsPreferencesOpen(true);
  }, []);

  const closePreferences = useCallback(() => {
    setIsPreferencesOpen(false);
  }, []);

  useEffect(() => {
    if (!isPreferencesOpen) return;
    const onKeyDown = (e) => {
      if (e.key === "Escape") setIsPreferencesOpen(false);
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [isPreferencesOpen]);

  const value = {
    consent: storedConsent || DEFAULT_CONSENT,
    hasDecided: Boolean(storedConsent?.decidedAt),
    isPreferencesOpen,
    openPreferences,
    closePreferences,
    acceptAll,
    rejectNonEssential,
    savePreferences,
    resetConsent,
  };

  return (
    <ConsentContext.Provider value={value}>{children}</ConsentContext.Provider>
  );
}

export function useConsent() {
  return useContext(ConsentContext);
}
